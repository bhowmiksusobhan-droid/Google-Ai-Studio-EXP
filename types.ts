
export interface FashionItem {
  id: string;
  name: string;
  imageUrl: string;
  type: 'upper' | 'lower' | 'shoes' | 'accessory';
  file?: File;
}

export interface PoseOption {
  id: string;
  label: string;
  description: string;
  icon: string;
}

export interface BackgroundOption {
  id: string;
  label: string;
  description: string;
  previewColor: string;
}

export interface TryOnState {
  // We keep the original to allow "Reset"
  originalUserImage: File | null;
  
  // The current working image (initially = original, later = generated result)
  userImage: File | null;
  userImagePreview: string | null;
  
  // Progressive Workflow Stage: 1 = Clothes, 2 = Accessories
  stage: 1 | 2;

  // Specific slots
  upperWear: FashionItem | null;
  lowerWear: FashionItem | null;
  shoes: FashionItem | null;
  accessory: FashionItem | null;
  
  // Customization
  selectedPose: PoseOption | null;
  selectedBackground: BackgroundOption | null;
  customPrompt: string; 

  // System State
  isGenerating: boolean;
  generatedImage: string | null;
  error: string | null;
  warning: string | null;
}

export interface SavedLook {
  id: string;
  timestamp: number;
  generatedImage: string;
  details: {
    upper: string | null;
    lower: string | null;
    shoes: string | null;
    accessory: string | null;
    prompt: string;
  };
}
