import React from 'react';
import { StorybookPage, StorybookMetadata } from '../../types';

interface StorybookPageRendererProps {
  page: StorybookPage;
  metadata: StorybookMetadata;
}

export const StorybookPageRenderer: React.FC<StorybookPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;

  // Book Dimensions (Square-ish for children's books)
  const PREVIEW_SIZE = 600;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="storybook-page bg-white shadow-2xl relative shrink-0 flex flex-col overflow-hidden rounded-r-lg border-l-4 border-gray-200" 
        style={{ width: `${PREVIEW_SIZE}px`, height: `${PREVIEW_SIZE}px` }} 
      >
        {/* Full Bleed Image Area - Added padding to frame the 1:1 image better without cropping top/bottom */}
        <div className="h-[75%] w-full relative bg-gray-50 p-8">
           <div className="w-full h-full relative rounded-xl overflow-hidden shadow-sm bg-white border border-gray-100">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Illustration" />
             ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50">
                   {isGenerating ? (
                      <div className="flex flex-col items-center">
                         <div className="animate-spin text-4xl mb-2">🎨</div>
                         <span className="font-comic text-sm">Painting...</span>
                      </div>
                   ) : (
                      <div className="p-8 text-center">
                          <p className="text-xs uppercase tracking-widest mb-2">Illustration Concept</p>
                          <p className="font-serif italic text-gray-500">{page.illustration_description}</p>
                      </div>
                   )}
                </div>
             )}
             
             {/* Emotional Beat Indicator */}
             <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-gray-600 shadow-sm">
                {page.emotional_beat}
             </div>
           </div>
        </div>

        {/* Text Area */}
        <div className="h-[25%] p-6 flex flex-col justify-center items-center text-center bg-white relative">
           <p className="font-serif text-xl md:text-2xl text-gray-800 leading-relaxed max-w-lg">
              {page.text}
           </p>
           
           {page.read_aloud_notes && (
             <p className="text-[10px] text-gray-400 mt-2 uppercase tracking-wide">
               Note: {page.read_aloud_notes}
             </p>
           )}

           <div className="absolute bottom-3 left-0 right-0 text-center">
              <span className="text-[10px] text-gray-300 font-mono">
                 {page.page_number}
              </span>
           </div>
        </div>

      </div>
    </div>
  );
};