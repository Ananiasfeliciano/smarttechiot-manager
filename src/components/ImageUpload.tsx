import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { cn } from '../lib/utils';

interface ImageUploadProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  description?: string;
}

export default function ImageUpload({ value, onChange, label, description }: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onChange(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">{label}</label>}
      <div 
        className={cn(
          "relative group transition-all duration-300",
          isDragging ? "bg-blue-600/10 border-blue-500" : "bg-slate-800/40 border-slate-800",
          "border-2 border-dashed rounded-[32px] overflow-hidden"
        )}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {value ? (
          <div className="relative aspect-video w-full group">
            <img src={value} className="w-full h-full object-cover" alt="Preview" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-white/10 backdrop-blur-md text-white p-3 rounded-2xl hover:bg-white/20 transition-all shadow-xl"
              >
                <Upload size={20} />
              </button>
              <button 
                type="button"
                onClick={() => onChange('')}
                className="bg-red-500/20 backdrop-blur-md text-red-500 p-3 rounded-2xl hover:bg-red-500/30 transition-all shadow-xl border border-red-500/20"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-video flex flex-col items-center justify-center p-8 gap-4 hover:bg-slate-800/60 transition-all"
          >
            <div className="w-16 h-16 rounded-[24px] bg-slate-900 flex items-center justify-center text-slate-700 shadow-inner group-hover:text-blue-500 transition-colors">
              <ImageIcon size={32} />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-300">Clique ou arraste a imagem</p>
              <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mt-1">PNG, JPG até 1MB</p>
            </div>
            {description && <p className="text-[10px] text-slate-600 italic mt-2">{description}</p>}
          </button>
        )}
        <input 
          type="file" 
          ref={fileInputRef}
          className="hidden" 
          accept="image/*"
          onChange={onFileSelect}
        />
      </div>
    </div>
  );
}
