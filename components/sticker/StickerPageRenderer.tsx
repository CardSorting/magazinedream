
import React from 'react';
import { StickerPage, StickerBookMetadata } from '../../types';
import { Sticker, Download, Scissors, RefreshCw } from 'lucide-react';

interface StickerPageRendererProps {
  page: StickerPage;
  metadata: StickerBookMetadata;
}

export const StickerPageRenderer: React.FC<StickerPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
  // A4 Ratio roughly 1:1.414 -> using 600x850
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 850;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="sticker-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden border-8 border-white" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Sheet Render */}
        <div className="w-full h-full relative bg-gray-50 group">
             {imageUrl ? (
                <div className="w-full h-full p-4 flex items-center justify-center bg-gray-100">
                    <img 
                        src={imageUrl} 
                        className="max-w-full max-h-full object-contain shadow-sm rounded-sm" 
                        alt={`Sticker Sheet - ${page.theme_title}`} 
                    />
                </div>
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gray-50 animate-pulse">
                   <div className="grid grid-cols-3 gap-4 w-3/4 mb-8">
                      <div className="aspect-square bg-gray-200 rounded-full animate-bounce delay-75"></div>
                      <div className="aspect-square bg-gray-200 rounded-lg animate-bounce delay-150"></div>
                      <div className="aspect-square bg-gray-200 rounded-full animate-bounce delay-100"></div>
                      <div className="aspect-square bg-gray-200 rounded-lg animate-bounce delay-200"></div>
                      <div className="aspect-square bg-gray-200 rounded-full animate-bounce delay-300"></div>
                      <div className="aspect-square bg-gray-200 rounded-lg animate-bounce delay-100"></div>
                   </div>
                   <div className="flex items-center gap-2 text-sm font-sans font-medium uppercase tracking-widest text-gray-400">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Cutting Stickers...
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-gray-300">
                   <Sticker className="w-16 h-16 mb-4 opacity-20" />
                   <div className="text-sm font-sans font-medium uppercase tracking-widest">
                      Printing Sheet...
                   </div>
                </div>
             )}
             
             {/* Header Label (Simulating a branded header on the physical sheet) */}
             <div className="absolute top-0 left-0 w-full h-12 bg-white/90 backdrop-blur-sm border-b border-gray-200 flex items-center justify-between px-6 z-10">
                <span className="text-xs font-bold text-gray-800 uppercase tracking-widest">{metadata.title}</span>
                <div className="flex items-center gap-2 text-gray-400">
                    <Scissors className="w-3 h-3" />
                    <span className="text-[10px] font-mono">DIE-CUT SERIES {String(page.page_number).padStart(2, '0')}</span>
                </div>
             </div>

             {/* Content List Overlay on Hover */}
             {imageUrl && page.stickers_list.length > 0 && (
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-md p-4 rounded-lg shadow-lg border border-gray-200 max-w-xs opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Included Stickers</h4>
                    <ul className="text-xs space-y-1 text-gray-700">
                        {page.stickers_list.slice(0, 5).map((s, i) => (
                            <li key={i} className="flex gap-2">
                                <span className="text-gray-400">•</span>
                                {s.description}
                            </li>
                        ))}
                        {page.stickers_list.length > 5 && (
                            <li className="text-gray-400 italic text-[10px]">+ {page.stickers_list.length - 5} more</li>
                        )}
                    </ul>
                </div>
             )}

             {/* Download Button */}
             {imageUrl && (
                <div className="absolute top-16 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a 
                        href={imageUrl} 
                        download={`sticker-sheet-${page.page_number}.png`}
                        className="bg-black/80 text-white p-2.5 rounded-full flex items-center justify-center hover:bg-black shadow-lg"
                        title="Download Sheet"
                    >
                        <Download className="w-4 h-4" />
                    </a>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};
