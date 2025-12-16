import React from 'react';
import { StorybookPage, StorybookMetadata } from '../../types';

interface StorybookPageRendererProps {
  page: StorybookPage;
  metadata: StorybookMetadata;
}

export const StorybookPageRenderer: React.FC<StorybookPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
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
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                   <span className="text-4xl mb-4">📖</span>
                   <div className="text-sm font-serif text-gray-400 italic">
                      Waiting for Illustration...
                   </div>
                </div>
             )}

             {!imageUrl && page.text && (
               <div className="absolute bottom-0 left-0 right-0 p-8 bg-white/90 text-center">
                  <p className="font-serif text-lg">{page.text}</p>
               </div>
             )}
        </div>
      </div>
    </div>
  );
};