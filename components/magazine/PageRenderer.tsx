
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { MagazinePage, MagazineMetadata } from '../../types';
import { RefreshCw } from 'lucide-react';

interface PageRendererProps {
  page: MagazinePage;
  metadata: MagazineMetadata;
}

export const PageRenderer: React.FC<PageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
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
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-12 bg-gray-100 animate-pulse">
                   <div className="w-full h-64 bg-gray-200 rounded-lg mb-8 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_1.5s_infinite]"></div>
                   </div>
                   <div className="space-y-4 w-full">
                      <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                      <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                   </div>
                   <div className="mt-auto flex items-center gap-2 text-gray-400 text-xs font-medium uppercase tracking-widest">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Typesetting Layout...
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                   <div className="text-sm font-serif text-gray-400 italic">
                      Waiting for Layout...
                   </div>
                </div>
             )}
             
             {/* Text Fallback / Preview if no image. Z-10 ensures it sits on top if background is weird. */}
             {!imageUrl && !isGenerating && page.main_content && (
                <div className="absolute inset-0 p-12 overflow-hidden bg-white z-10">
                  <h1 className="font-serif text-4xl font-bold mb-6 text-gray-900">{page.title}</h1>
                  <div className="prose prose-sm font-serif text-gray-600 columns-2 gap-6 text-justify">
                    <ReactMarkdown>
                      {page.main_content}
                    </ReactMarkdown>
                  </div>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};
