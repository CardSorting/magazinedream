
import React from 'react';
import { ColoringBookPage, ColoringBookMetadata } from '../../types';
import { Palette, Download, PenTool } from 'lucide-react';

interface ColoringPageRendererProps {
  page: ColoringBookPage;
  metadata: ColoringBookMetadata;
}

export const ColoringPageRenderer: React.FC<ColoringPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
  // Standard Letter/A4 aspect ratio roughly
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 850;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="coloring-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden border border-gray-200" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-white group flex flex-col">
             {imageUrl ? (
                <div className="flex-1 p-8 flex items-center justify-center">
                    <img 
                        src={imageUrl} 
                        className="max-w-full max-h-full object-contain filter contrast-125" 
                        alt={`Coloring Page - ${page.title}`} 
                    />
                </div>
             ) : isGenerating ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white animate-pulse">
                   <div className="w-32 h-32 border-4 border-gray-100 rounded-full mb-6 flex items-center justify-center animate-spin-slow">
                      <PenTool className="w-12 h-12 text-gray-200" />
                   </div>
                   <div className="text-sm font-sans font-medium uppercase tracking-widest text-gray-300">
                      Drawing Lines...
                   </div>
                </div>
             ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-300">
                   <Palette className="w-16 h-16 mb-4 opacity-20" />
                   <div className="text-sm font-sans font-medium uppercase tracking-widest">
                      Ready to Draw
                   </div>
                </div>
             )}
             
             {/* Footer Info */}
             <div className="h-12 border-t border-gray-100 flex items-center justify-between px-6 text-[10px] text-gray-400 font-sans uppercase tracking-wider">
                <span>{metadata.title}</span>
                <span>Page {page.page_number}</span>
             </div>

             {/* Hover Download Overlay */}
             {imageUrl && (
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a 
                        href={imageUrl} 
                        download={`coloring-page-${page.page_number}.png`}
                        className="bg-black/80 text-white p-2 rounded-full flex items-center justify-center hover:bg-black"
                        title="Download High Res"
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
