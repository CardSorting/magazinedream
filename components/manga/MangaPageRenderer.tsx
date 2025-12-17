
import React from 'react';
import { MangaPage, MangaMetadata } from '../../types';
import { PenTool, MessageSquare, Zap, Layers } from 'lucide-react';

interface MangaPageRendererProps {
  page: MangaPage;
  metadata: MangaMetadata;
}

export const MangaPageRenderer: React.FC<MangaPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
  // B5 Manga Ratio approx
  const PREVIEW_WIDTH = 500;
  const PREVIEW_HEIGHT = 707;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="manga-page bg-white shadow-2xl relative shrink-0 flex flex-col overflow-hidden border-2 border-zinc-200" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-white group">
             {imageUrl ? (
                <div className="w-full h-full relative">
                    <img 
                        src={imageUrl} 
                        className="w-full h-full object-cover filter contrast-125 grayscale" 
                        alt={`Manga Page ${page.page_number}`} 
                    />
                    {/* Simulated Bleed/Crop marks for aesthetic */}
                    <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-black opacity-20"></div>
                    <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-black opacity-20"></div>
                    <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-black opacity-20"></div>
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-black opacity-20"></div>
                </div>
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-zinc-50 animate-pulse">
                   <div className="grid grid-cols-2 gap-2 w-3/4 mb-4">
                      <div className="h-32 bg-zinc-200 border-2 border-zinc-300"></div>
                      <div className="h-32 bg-zinc-200 border-2 border-zinc-300"></div>
                      <div className="h-48 bg-zinc-200 border-2 border-zinc-300 col-span-2"></div>
                   </div>
                   <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-zinc-400">
                      <Layers className="w-4 h-4 animate-spin" />
                      Applying Screentones...
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-zinc-300">
                   <div className="grid grid-cols-2 gap-2 w-3/4 opacity-20 mb-4">
                      <div className="h-32 border-2 border-black"></div>
                      <div className="h-32 border-2 border-black"></div>
                      <div className="h-32 border-2 border-black col-span-2"></div>
                   </div>
                   <div className="text-sm font-sans font-bold uppercase tracking-widest text-zinc-400">
                      Inking Page...
                   </div>
                </div>
             )}
             
             {/* Script Overlay on Hover */}
             {!imageUrl && !isGenerating && page.panels && page.panels.length > 0 && (
                 <div className="absolute inset-0 p-6 overflow-y-auto space-y-4 bg-white">
                     <h3 className="text-xl font-bold font-serif text-black uppercase border-b-2 border-black pb-2 mb-4">Page {page.page_number} Name</h3>
                     {page.panels.map((p, i) => (
                         <div key={i} className="flex gap-4 items-start">
                             <span className="font-bold text-lg text-black">{p.panel_number}</span>
                             <div className="flex-1">
                                 <p className="text-xs text-zinc-600 font-medium mb-1">{p.description}</p>
                                 {p.dialogue && (
                                     <div className="flex items-center gap-2 text-[10px] text-zinc-500 bg-zinc-100 p-2 rounded">
                                         <MessageSquare className="w-3 h-3" />
                                         "{p.dialogue}"
                                     </div>
                                 )}
                                 {p.sfx && (
                                     <div className="flex items-center gap-2 text-[10px] font-black text-black mt-1 uppercase">
                                         <Zap className="w-3 h-3" />
                                         {p.sfx}
                                     </div>
                                 )}
                             </div>
                         </div>
                     ))}
                 </div>
             )}
             
             {/* Page Number Folio */}
             <div className="absolute bottom-2 right-2 text-[10px] font-bold text-zinc-400">
                 {page.page_number}
             </div>
        </div>
      </div>
    </div>
  );
};
