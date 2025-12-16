import React from 'react';
import { MagazinePage, MagazineMetadata } from '../../types';

interface PageRendererProps {
  page: MagazinePage;
  metadata: MagazineMetadata;
}

export const PageRenderer: React.FC<PageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="magazine-page bg-white shadow-xl overflow-hidden relative shrink-0" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-gray-50 group">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Magazine Spread" />
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                   <div className="text-sm font-serif text-gray-400 italic">
                      Waiting for Layout...
                   </div>
                </div>
             )}
             
             {/* Text Fallback / Preview if no image */}
             {!imageUrl && page.main_content && (
                <div className="absolute inset-0 p-12 overflow-hidden bg-white">
                  <h1 className="font-serif text-4xl font-bold mb-6">{page.title}</h1>
                  <div className="prose prose-sm font-serif text-gray-600 columns-2 gap-6 text-justify">
                    {page.main_content}
                  </div>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};