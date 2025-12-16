import React from 'react';
import { ComicPage, ComicMetadata } from '../../types';

interface ComicPageRendererProps {
  page: ComicPage;
  metadata: ComicMetadata;
}

export const ComicPageRenderer: React.FC<ComicPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  // Dimensions for standard comic page ratio
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="comic-page bg-white shadow-2xl relative shrink-0 flex flex-col" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Folio */}
        <div className="absolute top-1 left-2 z-10 text-[8px] font-mono bg-white px-1 border border-black">
           {metadata.title} | P. {page.page_number}
        </div>

        {/* Full Page Render */}
        <div className="w-full h-full relative border-4 border-black box-border bg-gray-100 group">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Comic Page" />
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-white">
                   <div className="text-sm font-comic text-gray-400 italic">
                      "Waiting for Inker..."
                   </div>
                </div>
             )}
             
             {/* If no image, show script preview */}
             {!imageUrl && page.panels && page.panels.length > 0 && (
                <div className="absolute inset-0 p-8 overflow-y-auto bg-white/95 text-left space-y-4">
                  <h4 className="font-bold border-b border-black pb-2 mb-4 font-display">Script Preview</h4>
                  {page.panels.map(p => (
                    <div key={p.panel_number} className="text-xs font-mono border-l-2 border-gray-300 pl-3">
                       <span className="font-bold">Panel {p.panel_number}:</span> {p.description}
                       <div className="mt-1 text-blue-600">"{p.dialogue}"</div>
                    </div>
                  ))}
                </div>
             )}
        </div>
      </div>
    </div>
  );
};