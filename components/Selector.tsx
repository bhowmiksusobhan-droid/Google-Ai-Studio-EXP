import React, { useRef } from 'react';
import { FashionItem } from '../types';
import { Upload, X, RotateCcw } from 'lucide-react';

interface SelectorProps {
  title: string;
  item: FashionItem | null;
  onUpload: (file: File) => void;
  onRemove: () => void;
  icon?: React.ReactNode;
}

export const Selector: React.FC<SelectorProps> = ({ title, item, onUpload, onRemove, icon }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUpload(file);
    }
    if (event.target) event.target.value = '';
  };

  return (
    <div className="mb-6 group">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold text-white/50 uppercase tracking-widest flex items-center gap-2">
          {icon} {title}
        </h3>
        {item && (
          <button onClick={onRemove} className="text-[10px] text-red-400 hover:text-red-300 uppercase font-bold tracking-wider">
            Clear
          </button>
        )}
      </div>

      <div 
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative w-full h-24 rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden
          ${item 
            ? 'border-neon-cyan/50 bg-neon-cyan/5' 
            : 'border-white/10 hover:border-white/30 hover:bg-white/5'
          }
        `}
      >
        {item ? (
          <div className="flex items-center h-full px-4 gap-4">
            <div className="w-16 h-16 rounded-xl bg-black/50 overflow-hidden shrink-0 border border-white/10">
              <img src={item.imageUrl} alt="Selected" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate">{item.name}</p>
              <p className="text-[10px] text-neon-cyan font-medium uppercase tracking-wider">Ready to style</p>
            </div>
            <div className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors">
              <RotateCcw size={16} className="text-white" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-white/40 group-hover:text-white/80 transition-colors gap-2">
            <Upload size={20} />
            <span className="text-xs font-medium">Select Image</span>
          </div>
        )}

        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*" 
          className="hidden" 
        />
      </div>
    </div>
  );
};