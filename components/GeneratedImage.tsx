import React, { useState } from 'react';
import { ImageGeneration } from '../types';
import { ImageIcon } from './icons/ImageIcon';
import { motion } from 'motion/react';
import { Loader2, ZoomIn } from 'lucide-react';

interface GeneratedImageProps {
  image: ImageGeneration;
}

export const GeneratedImage: React.FC<GeneratedImageProps> = ({ image }) => {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="my-3 overflow-hidden bg-gray-950/60 border border-gray-800 rounded-2xl shadow-lg hover:border-gray-700/55 transition-all duration-300"
    >
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900/40 border-b border-gray-800/40">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-500 tracking-wider uppercase font-sans">
          <ImageIcon className="w-4 h-4 text-amber-500 animate-pulse-slow" />
          <span>Visual Manifestation</span>
        </div>
        {!isLoading && (
          <span className="text-[10px] text-gray-500 font-sans font-medium flex items-center gap-1">
            <ZoomIn className="w-3 h-3 text-gray-500" /> Click to view
          </span>
        )}
      </div>
      
      <div className="relative aspect-[16/9] bg-gray-950 flex items-center justify-center cursor-pointer group overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-950 z-10">
            <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
          </div>
        )}
        <img 
          src={image.url} 
          alt={image.prompt} 
          onLoad={() => setIsLoading(false)}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
          <p className="text-white text-xs font-medium font-serif leading-relaxed line-clamp-2">
            {image.prompt}
          </p>
        </div>
      </div>
      
      <div className="p-3.5 bg-gray-950/40 text-center border-t border-gray-900">
        <p className="text-xs text-gray-400 italic font-serif leading-relaxed px-2">
          "{image.prompt}"
        </p>
      </div>
    </motion.div>
  );
};
