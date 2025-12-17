
import React from 'react';
import { StorybookPage, StorybookMetadata } from '../../types';
import { Palette } from 'lucide-react';

interface StorybookPageRendererProps {
  page: StorybookPage;
  metadata: StorybookMetadata;
}

export const StorybookPageRenderer: React.FC<StorybookPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
  const PREVIEW_SIZE = 600;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="storybook-page bg-white shadow-2xl relative shrink-0 flex flex-col overflow-hidden rounded-r-lg border-l-4 border-gray-200" 
        style={{ width: `${PREVIEW_SIZE}px`, height: `${PREVIEW_SIZE}px` }} 
      >
        {/* Full Page Render (Art + Text) */}
        <div className="w-full h-full relative bg-gray-50">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Story Page" />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-white animate-pulse">
                   <div className="w-32 h-32 bg-indigo-50 rounded-full mb-6 flex items-center justify-center">
                      <Palette className="w-12 h-12 text-indigo-200" />
                   </div>
                   <div className="text-sm font-serif text-indigo-300 italic mb-8">
                      Painting the scene...
                   </div>
                   <div className="absolute bottom-8 left-8 right-8 space-y-2">
                      <div className="h-4 bg-gray-100 rounded w-3/4 mx-auto"></div>
                      <div className="h-4 bg-gray-100 rounded w-1/2 mx-auto"></div>
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                   <span className="text-4xl mb-4">📖</span>
                   <div className="text-sm font-serif text-gray-400 italic">
                      Waiting for Illustration...
                   </div>
                </div>
             )}

             {!imageUrl && !isGenerating && page.text && (
               <div className="absolute bottom-0 left-0 right-0 p-8 bg-white/90 text-center">
                  <p className="font-serif text-lg">{page.text}</p>
               </div>
             )}
        </div>
      </div>
    </div>
  );
};
