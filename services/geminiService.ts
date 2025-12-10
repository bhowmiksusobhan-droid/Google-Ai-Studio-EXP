
import { GoogleGenAI } from "@google/genai";
import { TryOnState } from "../types";

export interface GenerationResult {
  imageUrl: string;
  warning?: string;
}

// --- UTILS ---

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Resize and compress images.
 * Updated: Increased maxDim for User Image to preserve face details.
 */
const optimizeImage = async (file: File, maxDim: number, quality: number = 0.9): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;

        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject("Canvas error");

        // Fill white background to handle transparent PNGs
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        resolve(canvas.toDataURL('image/jpeg', quality).split(',')[1]);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

/**
 * FALLBACK ENGINE: Smart Canvas Compositor
 */
const generateSmartMock = async (state: TryOnState): Promise<string> => {
  console.log("Starting Smart Mock Compositor...");
  await wait(800);

  if (!state.userImage) return "";

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  const userImg = await loadImage(state.userImage);
  canvas.width = userImg.width;
  canvas.height = userImg.height;
  if (!ctx) return "";

  ctx.drawImage(userImg, 0, 0);

  const overlayItem = async (file: File | undefined, type: 'upper' | 'lower' | 'shoes' | 'acc') => {
    if (!file) return;
    const img = await loadImage(file);
    
    // Heuristic Positioning
    let targetW = canvas.width * 0.5;
    let targetX = (canvas.width - targetW) / 2;
    let targetY = canvas.height * 0.3;
    let targetH = (img.height / img.width) * targetW;

    if (type === 'upper') {
      targetW = canvas.width * 0.45;
      targetX = (canvas.width - targetW) / 2;
      targetY = canvas.height * 0.18;
      targetH = (img.height / img.width) * targetW;
    } 
    else if (type === 'lower') {
      targetW = canvas.width * 0.42;
      targetX = (canvas.width - targetW) / 2;
      targetY = canvas.height * 0.45;
      targetH = (img.height / img.width) * targetW;
    }
    else if (type === 'shoes') {
      targetW = canvas.width * 0.3;
      targetX = (canvas.width - targetW) / 2;
      targetY = canvas.height * 0.8;
      targetH = (img.height / img.width) * targetW;
    }
    else if (type === 'acc') {
      targetW = canvas.width * 0.25;
      targetX = canvas.width * 0.6;
      targetY = canvas.height * 0.4;
      targetH = (img.height / img.width) * targetW;
    }

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 10;
    ctx.drawImage(img, targetX, targetY, targetW, targetH);
    ctx.restore();
  };

  await overlayItem(state.lowerWear?.file, 'lower');
  await overlayItem(state.upperWear?.file, 'upper');
  await overlayItem(state.shoes?.file, 'shoes');
  await overlayItem(state.accessory?.file, 'acc');

  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
  ctx.fillStyle = "#fff";
  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PREVIEW MODE (API Offline)", canvas.width/2, canvas.height - 15);

  return canvas.toDataURL('image/jpeg', 0.85);
};

const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = URL.createObjectURL(file);
  });
};

/**
 * PRIMARY ENGINE: Gemini AI
 */
export const generateTryOnImage = async (state: TryOnState, retryCount = 0): Promise<GenerationResult> => {
  if (!state.userImage) throw new Error("Missing User Photo");

  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey.includes('your-api-key')) {
    const mock = await generateSmartMock(state);
    return { imageUrl: mock, warning: "Offline Mode: No API Key detected." };
  }

  try {
    const parts: any[] = [];
    
    // 1. Image 1: USER (Higher Quality = Better Identity Preservation)
    // We increase maxDim to 1280 to ensure the face is clear.
    const userB64 = await optimizeImage(state.userImage, 1280, 0.95);
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: userB64 } });
    
    // 2. Build Instructions
    // We use a "Masking/Editing" approach in the prompt.
    let instruction = `
      TASK: HIGH-FIDELITY VIRTUAL TRY-ON.
      
      INPUTS:
      - IMAGE 1 (MASTER REFERENCE): The User (or current look).
    `;
    
    let imgIndex = 2;

    if (state.upperWear?.file) {
      const b64 = await optimizeImage(state.upperWear.file, 640, 0.85);
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
      instruction += `\n- IMAGE ${imgIndex}: UPPER WEAR.`;
      imgIndex++;
    }

    if (state.lowerWear?.file) {
      const b64 = await optimizeImage(state.lowerWear.file, 640, 0.85);
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
      instruction += `\n- IMAGE ${imgIndex}: LOWER WEAR.`;
      imgIndex++;
    }

    if (state.shoes?.file) {
      const b64 = await optimizeImage(state.shoes.file, 640, 0.85);
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
      instruction += `\n- IMAGE ${imgIndex}: SHOES.`;
      imgIndex++;
    }

    if (state.accessory?.file) {
      const b64 = await optimizeImage(state.accessory.file, 640, 0.85);
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
      instruction += `\n- IMAGE ${imgIndex}: ACCESSORY.`;
      imgIndex++;
    }

    // CRITICAL: IDENTITY PRESERVATION PROMPT
    instruction += `
      
      CRITICAL INSTRUCTIONS:
      1. ANCHOR IMAGE: IMAGE 1 is the Master Reference. It dictates the body, face, and environment.
      2. IDENTITY LOCK: DO NOT change the person's face, hair, body shape, or skin tone. Copy the face from Image 1 pixel-perfectly.
      3. BACKGROUND LOCK: DO NOT change the background, floor, or environment. Keep Image 1's lighting.
      4. ACTION:
         - Detect the clothing/body regions.
         - Replace ONLY the target clothing areas (e.g. feet for shoes, torso for shirts) with the new textures.
         - If adding accessories (glasses, bags), composite them naturally onto Image 1.
         - Warp the items to fit the body of Image 1 naturally.
         - Cast realistic shadows from the new clothes onto the body/floor, but do not change the floor texture.
      
      ${state.selectedPose?.id !== 'original' ? `EXCEPTION: Modify the body pose to ${state.selectedPose?.label}, but KEEP THE FACE IDENTITY.` : 'POSE: Keep the exact original pose.'}
      ${state.selectedBackground?.id !== 'original' ? `EXCEPTION: Replace background with ${state.selectedBackground?.label}.` : ''}
    `;

    if (state.customPrompt) {
      instruction += `\n\nUSER OVERRIDES: ${state.customPrompt}`;
    }

    parts.push({ text: instruction });

    // 3. Call API
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', 
      contents: { parts },
      config: { 
        imageConfig: { aspectRatio: "3:4" } 
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return { imageUrl: `data:image/png;base64,${part.inlineData.data}` };
      }
    }

    throw new Error("Empty response from AI");

  } catch (error: any) {
    console.warn("API Error:", error);
    
    const errStr = error.toString().toLowerCase();
    let warning = "AI Service Busy. Showing Preview.";

    if (errStr.includes("429") || errStr.includes("quota")) {
      if (retryCount === 0) {
        console.log("Quota hit, retrying once...");
        await wait(5000);
        return generateTryOnImage(state, 1);
      }
      warning = "High Traffic (Quota). Showing Preview.";
    } 
    else if (errStr.includes("403")) warning = "Permission Denied. Showing Preview.";
    else if (errStr.includes("safety")) warning = "Safety Filter Triggered. Showing Preview.";

    const mock = await generateSmartMock(state);
    return { imageUrl: mock, warning };
  }
};
