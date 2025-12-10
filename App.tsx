
import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, Camera, Sparkles, Download, Save, Check, 
  AlertTriangle, Shirt, Footprints, Glasses, Scissors, Zap, X, ArrowRight, RotateCcw
} from 'lucide-react';
import { TryOnState, FashionItem, SavedLook } from './types';
import { POSE_OPTIONS, BACKGROUND_OPTIONS } from './constants';
import { generateTryOnImage } from './services/geminiService';
import { Selector } from './components/Selector';

export default function App() {
  const [state, setState] = useState<TryOnState>({
    originalUserImage: null,
    userImage: null,
    userImagePreview: null,
    stage: 1,
    upperWear: null,
    lowerWear: null,
    shoes: null,
    accessory: null,
    selectedPose: POSE_OPTIONS[0],
    selectedBackground: BACKGROUND_OPTIONS[0],
    customPrompt: '',
    isGenerating: false,
    generatedImage: null,
    error: null,
    warning: null
  });

  const [isSaved, setIsSaved] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // --- Handlers ---

  const handleUserUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setState(s => ({ 
        ...s, 
        originalUserImage: file,
        userImage: file, 
        userImagePreview: reader.result as string, 
        generatedImage: null,
        stage: 1, // Reset to stage 1 on new photo
        upperWear: null, lowerWear: null, shoes: null, accessory: null 
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleItemUpload = (file: File, type: 'upper' | 'lower' | 'shoes' | 'accessory') => {
    const reader = new FileReader();
    reader.onload = () => {
      const item: FashionItem = {
        id: Date.now().toString(),
        name: file.name.split('.')[0],
        imageUrl: reader.result as string,
        type,
        file
      };
      setState(s => ({
        ...s,
        upperWear: type === 'upper' ? item : s.upperWear,
        lowerWear: type === 'lower' ? item : s.lowerWear,
        shoes: type === 'shoes' ? item : s.shoes,
        accessory: type === 'accessory' ? item : s.accessory,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = (type: 'upper' | 'lower' | 'shoes' | 'accessory') => {
    setState(s => ({
      ...s,
      upperWear: type === 'upper' ? null : s.upperWear,
      lowerWear: type === 'lower' ? null : s.lowerWear,
      shoes: type === 'shoes' ? null : s.shoes,
      accessory: type === 'accessory' ? null : s.accessory,
    }));
  };

  const startCamera = async () => {
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (e) { setIsCameraOpen(false); alert("Camera error"); }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    canvas.toBlob(b => {
      if (b) handleUserUpload(new File([b], "capture.jpg", { type: 'image/jpeg' }));
    }, 'image/jpeg');
    
    // Stop stream
    const stream = videoRef.current.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    setIsCameraOpen(false);
  };

  const handleGenerate = async () => {
    setState(s => ({ ...s, isGenerating: true, error: null, warning: null }));
    try {
      const result = await generateTryOnImage(state);
      setState(s => ({ ...s, isGenerating: false, generatedImage: result.imageUrl, warning: result.warning || null }));
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 200);
    } catch (err: any) {
      setState(s => ({ ...s, isGenerating: false, error: err.message }));
    }
  };

  const handleContinueToAccessories = async () => {
    if (!state.generatedImage) return;

    // Convert generated base64 to File
    const res = await fetch(state.generatedImage);
    const blob = await res.blob();
    const newFile = new File([blob], "generated_stage_1.jpg", { type: "image/jpeg" });

    setState(s => ({
      ...s,
      stage: 2,
      userImage: newFile,
      userImagePreview: s.generatedImage, // Show the generated one as the new "base"
      generatedImage: null, // Clear result to make room for next
      // Clear clothes as they are baked in now
      upperWear: null,
      lowerWear: null,
    }));
    
    // Scroll back top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    if (state.originalUserImage) {
      handleUserUpload(state.originalUserImage);
    } else {
      setState(s => ({ ...s, userImage: null, userImagePreview: null, stage: 1, generatedImage: null }));
    }
  };

  const handleSave = () => {
    if (!state.generatedImage) return;
    const look: SavedLook = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      generatedImage: state.generatedImage,
      details: {
        upper: state.upperWear?.name || null,
        lower: state.lowerWear?.name || null,
        shoes: state.shoes?.name || null,
        accessory: state.accessory?.name || null,
        prompt: state.customPrompt
      }
    };
    const saved = JSON.parse(localStorage.getItem('vibestyler_looks') || '[]');
    if (saved.length > 9) saved.pop();
    localStorage.setItem('vibestyler_looks', JSON.stringify([look, ...saved]));
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  // --- Render ---

  return (
    <div className="min-h-screen pb-20 selection:bg-neon-pink selection:text-white">
      
      {/* Navbar */}
      <header className="fixed top-0 w-full z-50 glass-panel border-b-0 h-20 flex items-center px-6 justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-neon-blue to-neon-pink p-2 rounded-lg"><Zap className="text-white w-5 h-5 fill-white"/></div>
          <h1 className="text-2xl font-bold tracking-tight">Vibe<span className="text-gradient italic font-extrabold">Styler</span></h1>
        </div>
        {state.stage === 2 && (
          <button onClick={handleReset} className="text-xs font-bold text-white/60 hover:text-white flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full transition-colors">
            <RotateCcw size={12} /> Start Over
          </button>
        )}
      </header>

      <main className="pt-32 max-w-7xl mx-auto px-4 grid lg:grid-cols-12 gap-8">
        
        {/* Left: Inputs */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* User Photo */}
          <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
            {state.stage === 2 && <div className="absolute top-0 left-0 right-0 bg-neon-blue/20 text-neon-cyan text-[10px] font-bold text-center py-1 uppercase tracking-widest z-10">Stage 2: Adding Accessories</div>}
            
            <div className="flex justify-between mb-4">
              <h2 className="text-xs font-bold text-white/60 uppercase tracking-widest">
                {state.stage === 1 ? '1. The Model' : '1. Current Look'}
              </h2>
              {state.stage === 1 && !isCameraOpen && <button onClick={startCamera} className="text-[10px] font-bold bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full transition-colors flex gap-1 items-center"><Camera size={12}/> Live Camera</button>}
            </div>

            {isCameraOpen ? (
              <div className="relative rounded-2xl overflow-hidden aspect-[3/4] bg-black">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                <div className="absolute bottom-4 inset-x-0 flex justify-center gap-4">
                  <button onClick={() => setIsCameraOpen(false)} className="bg-red-500/80 p-3 rounded-full text-white"><X size={20}/></button>
                  <button onClick={capturePhoto} className="bg-white p-3 rounded-full text-black"><Camera size={20}/></button>
                </div>
              </div>
            ) : (
              <div className="relative group aspect-[3/4]">
                {state.userImagePreview ? (
                  <>
                    <img src={state.userImagePreview} className="w-full h-full object-cover rounded-2xl" alt="User" />
                    {state.stage === 1 && (
                      <button 
                        onClick={() => document.getElementById('user-upload')?.click()} 
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center font-bold"
                      >Change Photo</button>
                    )}
                  </>
                ) : (
                  <label htmlFor="user-upload" className="w-full h-full border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center hover:bg-white/5 cursor-pointer transition-colors">
                    <Upload size={32} className="text-white/40 mb-2" />
                    <span className="text-sm text-white/60 font-bold">Upload Full Body Photo</span>
                  </label>
                )}
                <input id="user-upload" type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files?.[0] && handleUserUpload(e.target.files[0])} disabled={state.stage === 2} />
              </div>
            )}
          </div>

          {/* Outfit Inputs - Conditional Rendering based on Stage */}
          <div className="glass-panel p-6 rounded-3xl transition-all duration-500">
            <h2 className="text-xs font-bold text-white/60 uppercase tracking-widest mb-6 flex justify-between">
              2. Select Items
              <span className="text-neon-pink">{state.stage === 1 ? 'Phase 1: Clothing' : 'Phase 2: Accessories'}</span>
            </h2>
            
            {state.stage === 1 ? (
              <div className="animate-fade-in space-y-4">
                <Selector 
                  title="Upper Wear (Top/Shirt)" 
                  item={state.upperWear} 
                  onUpload={(f) => handleItemUpload(f, 'upper')} 
                  onRemove={() => handleRemove('upper')}
                  icon={<Shirt size={14}/>}
                />
                
                <Selector 
                  title="Lower Wear (Pants/Skirt)" 
                  item={state.lowerWear} 
                  onUpload={(f) => handleItemUpload(f, 'lower')} 
                  onRemove={() => handleRemove('lower')}
                  icon={<Scissors size={14}/>} 
                />
                <div className="p-4 bg-white/5 rounded-xl text-xs text-white/50 text-center italic">
                  Tip: Generate the outfit first, then add shoes/accessories in the next step!
                </div>
              </div>
            ) : (
               <div className="animate-fade-in space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Selector 
                    title="Footwear" 
                    item={state.shoes} 
                    onUpload={(f) => handleItemUpload(f, 'shoes')} 
                    onRemove={() => handleRemove('shoes')}
                    icon={<Footprints size={14}/>}
                  />
                  <Selector 
                    title="Accessory" 
                    item={state.accessory} 
                    onUpload={(f) => handleItemUpload(f, 'accessory')} 
                    onRemove={() => handleRemove('accessory')}
                    icon={<Glasses size={14}/>}
                  />
                </div>
                <div className="p-4 bg-white/5 rounded-xl text-xs text-white/50 text-center italic">
                  Now adding details to your generated look.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls & Results */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Customization */}
          <div className="glass-panel p-8 rounded-3xl">
             <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div>
                   <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-3 block">3. Pose</label>
                   <div className="grid grid-cols-2 gap-2">
                      {POSE_OPTIONS.map(p => (
                        <button 
                          key={p.id} 
                          onClick={() => setState(s => ({...s, selectedPose: p}))}
                          className={`p-3 rounded-xl border text-left text-xs font-bold transition-all ${state.selectedPose?.id === p.id ? 'bg-neon-blue/20 border-neon-blue text-white' : 'border-white/10 hover:bg-white/5'}`}
                        >
                          {p.label}
                        </button>
                      ))}
                   </div>
                </div>
                <div>
                   <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-3 block">4. Background</label>
                   <div className="grid grid-cols-2 gap-2">
                      {BACKGROUND_OPTIONS.map(b => (
                        <button 
                          key={b.id} 
                          onClick={() => setState(s => ({...s, selectedBackground: b}))}
                          className={`p-3 rounded-xl border text-left text-xs font-bold transition-all relative overflow-hidden ${state.selectedBackground?.id === b.id ? 'border-white shadow-lg' : 'border-white/10 opacity-70 hover:opacity-100'}`}
                        >
                          <div className={`absolute inset-0 ${b.previewColor} opacity-50`}></div>
                          <span className="relative z-10">{b.label}</span>
                        </button>
                      ))}
                   </div>
                </div>
             </div>

             <div className="mb-6">
               <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-3 block">5. Custom Instructions (Optional)</label>
               <textarea 
                  value={state.customPrompt}
                  onChange={(e) => setState(s => ({...s, customPrompt: e.target.value}))}
                  placeholder="e.g., 'Tuck the shirt in', 'Roll up the sleeves', 'Make the lighting dramatic'"
                  className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-neon-pink/50 transition-colors resize-none h-24"
               />
             </div>

             <button 
                onClick={handleGenerate}
                disabled={!state.userImage || state.isGenerating}
                className={`w-full py-4 rounded-xl font-black uppercase tracking-widest text-lg flex items-center justify-center gap-3 transition-all
                  ${!state.userImage 
                    ? 'bg-white/5 text-white/20 cursor-not-allowed' 
                    : state.isGenerating 
                      ? 'bg-white/10 text-white cursor-wait'
                      : 'bg-gradient-to-r from-neon-blue via-purple-600 to-neon-pink shadow-lg shadow-neon-pink/20 hover:scale-[1.01]'
                  }
                `}
             >
                {state.isGenerating ? <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"/> : <Sparkles size={20} className="animate-pulse"/>}
                {state.isGenerating ? (state.stage === 1 ? 'Style Outfit (Phase 1)' : 'Add Accessories (Phase 2)') : 'Generate Look'}
             </button>

             {state.error && <div className="mt-4 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-200 text-sm">{state.error}</div>}
             {state.warning && <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-yellow-100 text-sm flex gap-3"><AlertTriangle size={18} className="shrink-0"/> {state.warning}</div>}
          </div>

          {/* Results */}
          {state.generatedImage && (
            <div ref={resultsRef} className="glass-panel p-8 rounded-3xl animate-fade-in-up">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">
                  {state.stage === 1 ? 'Base Look Ready' : 'Final Look'}
                </h2>
                <div className="flex gap-2">
                   <button onClick={handleSave} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors">
                      {isSaved ? <Check size={16} className="text-green-400"/> : <Save size={16}/>} {isSaved ? 'Saved' : 'Save'}
                   </button>
                   <button onClick={() => {
                      const link = document.createElement('a');
                      link.href = state.generatedImage!;
                      link.download = `vibestyler-look-stage${state.stage}.jpg`;
                      link.click();
                   }} className="bg-white text-black hover:bg-gray-200 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors">
                      <Download size={16}/> Download
                   </button>
                </div>
              </div>
              
              <div className="w-full aspect-[3/4] bg-black/50 rounded-2xl overflow-hidden border border-white/10 shadow-2xl mb-6">
                <img src={state.generatedImage} className="w-full h-full object-contain" alt="Result" />
              </div>

              {/* Progress to Next Stage Button */}
              {state.stage === 1 && (
                <button 
                  onClick={handleContinueToAccessories}
                  className="w-full py-4 bg-neon-cyan/20 border border-neon-cyan/50 hover:bg-neon-cyan/30 text-neon-cyan rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-3 transition-all"
                >
                  Next: Add Shoes & Accessories <ArrowRight size={20}/>
                </button>
              )}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
