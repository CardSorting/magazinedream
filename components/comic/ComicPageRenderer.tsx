import React from 'react';
import { ComicPage, ComicMetadata } from '../../types';

interface ComicPageRendererProps {
  page: ComicPage;
  metadata: ComicMetadata;
}

export const ComicPageRenderer: React.FC<ComicPageRendererProps> = ({ page, metadata }) => {
  
  // Calculate grid layout based on panel count
  // Simple responsive grid logic for demo purposes
  const getGridClass = (count: number) => {
    if (count === 1) return 'grid-cols-1 grid-rows-1';
    if (count === 2) return 'grid-cols-1 md:grid-cols-2';
    if (count === 3) return 'grid-cols-1 md:grid-cols-2'; // Needs specific span logic below
    if (count === 4) return 'grid-cols-2 grid-rows-2';
    if (count === 5) return 'grid-cols-2 md:grid-cols-6'; // Complex
    if (count >= 6) return 'grid-cols-2 md:grid-cols-3';
    return 'grid-cols-2';
  };

  // KDP Page Dimensions for preview (scaled down)
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="comic-page bg-white shadow-2xl relative shrink-0 flex flex-col p-8" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header/Folio */}
        <div className="flex justify-between items-center mb-4 text-[10px] font-comic uppercase tracking-wider text-gray-400">
           <span>{metadata.title}</span>
           <span>Page {page.page_number}</span>
        </div>

        {/* Dynamic Grid */}
        <div className={`flex-1 grid gap-4 ${getGridClass(page.panels.length)}`}>
           {page.panels.map((panel, idx) => {
             // Basic collage logic for odd numbers
             const isThreeAndFirst = page.panels.length === 3 && idx === 0;
             const isFiveAndFirst = page.panels.length === 5 && idx === 0;
             const spanClass = (isThreeAndFirst || isFiveAndFirst) ? 'md:col-span-2' : 'col-span-1';

             return (
               <div key={panel.panel_number} className={`relative border-4 border-black box-border overflow-hidden bg-gray-100 flex flex-col ${spanClass}`}>
                  
                  {/* Image Layer */}
                  <div className="flex-1 relative bg-white">
                     {panel.generatedImageUrl ? (
                        <img src={panel.generatedImageUrl} className="w-full h-full object-cover" alt={panel.description} />
                     ) : (
                        <div className="w-full h-full flex items-center justify-center p-4 text-center">
                           {panel.isGenerating ? (
                              <div className="animate-pulse text-xs font-comic text-gray-400">Drawing Panel...</div>
                           ) : (
                              <div className="text-xs text-gray-300 font-comic p-2">{panel.description}</div>
                           )}
                        </div>
                     )}
                     
                     {/* Caption Box */}
                     {panel.caption && (
                       <div className="absolute top-0 left-0 bg-yellow-100 border-r-2 border-b-2 border-black p-2 max-w-[80%]">
                          <p className="font-comic text-[10px] leading-tight text-black uppercase">{panel.caption}</p>
                       </div>
                     )}
                  </div>

                  {/* Speech Bubble Overlay (Simplified visualization) */}
                  {panel.dialogue && (
                    <div className="absolute bottom-4 right-4 bg-white border-2 border-black rounded-[50%] p-3 max-w-[80%] shadow-[2px_2px_0px_rgba(0,0,0,1)] z-10">
                       <p className="font-comic text-[10px] text-center leading-tight">{panel.dialogue}</p>
                    </div>
                  )}

                  {/* Panel Number Debug */}
                  <div className="absolute bottom-1 left-1 bg-black text-white text-[8px] px-1 font-mono opacity-50">
                    {panel.panel_number}
                  </div>
               </div>
             );
           })}
        </div>

      </div>
    </div>
  );
};