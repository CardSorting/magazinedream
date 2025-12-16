import React from 'react';
import { MagazinePage, MagazineMetadata } from '../../types';

interface PageRendererProps {
  page: MagazinePage;
  metadata: MagazineMetadata;
}

export const PageRenderer: React.FC<PageRendererProps> = ({ page, metadata }) => {
  // Map new schema types to layout logic
  const isCover = page.page_type === 'Cover';
  const primaryPlacement = page.images[0]?.placement || 'inset';
  const isSplit = primaryPlacement === 'half';
  const isFull = primaryPlacement === 'full-bleed';
  const isInset = primaryPlacement === 'inset' || primaryPlacement === 'collage';

  // KDP Page Dimensions for preview (50% scale of 1200x1920)
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 960;

  const imageUrl = page.generatedImageUrl;
  const imageStatus = page.isGeneratingImage ? 'Generating AI Asset...' : 'Missing Visual';
  const caption = page.captions?.[0] || page.images[0]?.editorial_rationale || 'Fig. 1';
  const quote = page.pull_quotes?.[0];

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="magazine-page bg-white shadow-xl overflow-hidden relative shrink-0" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Folio */}
        <div className={`absolute top-6 right-8 z-30 text-[10px] font-mono tracking-widest ${isCover ? 'text-white/80' : 'text-gray-400'}`}>
          {metadata.title} | P. {page.page_number.toString().padStart(2, '0')}
        </div>

        <div className="w-full h-full">
          {/* COVER LAYOUT */}
          {isCover && (
            <>
              <div className="absolute inset-0 z-0">
                {imageUrl ? (
                  <img src={imageUrl} className="w-full h-full object-cover" alt="Cover" />
                ) : <div className="w-full h-full bg-gray-100 animate-pulse" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
              </div>
              <div className="relative z-10 text-white p-10 h-full flex flex-col justify-end pb-24">
                <h1 className="font-serif text-7xl font-bold uppercase tracking-tight mb-4 leading-none break-words">{metadata.title}</h1>
                <div className="h-1 w-24 bg-emerald-500 mb-6"></div>
                <h2 className="font-sans text-lg tracking-[0.3em] font-light uppercase mb-8 opacity-90">{metadata.tagline}</h2>
                <div className="max-w-md">
                    <p className="font-serif text-2xl leading-tight italic">{page.title}</p>
                </div>
              </div>
            </>
          )}

          {/* SPLIT LAYOUT */}
          {isSplit && !isCover && (
              <div className="flex flex-col h-full">
                <div className="h-[55%] bg-gray-50 relative group">
                    {imageUrl ? (
                        <img src={imageUrl} className="w-full h-full object-cover" alt="Visual" />
                    ) : <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">{imageStatus}</div>}
                    
                    <div className="absolute bottom-4 left-4 right-4 text-white/80 text-[10px] uppercase tracking-widest bg-black/30 p-2 backdrop-blur-sm rounded truncate">
                        {caption}
                    </div>
                </div>

                <div className="h-[45%] p-10 flex flex-col justify-center bg-white">
                    <span className="text-emerald-700 font-bold text-xs uppercase tracking-widest mb-3">{page.page_type}</span>
                    <h2 className="font-serif text-3xl font-bold text-gray-900 mb-6 leading-tight">{page.title}</h2>
                    <div className="prose prose-sm font-serif text-gray-600 leading-relaxed text-justify line-clamp-[10]">
                      {page.main_content}
                    </div>
                </div>
              </div>
          )}

          {/* FULL BLEED LAYOUT */}
          {isFull && !isCover && (
            <div className="relative h-full">
                <div className="absolute inset-0 z-0 bg-gray-100">
                  {imageUrl ? (
                      <img src={imageUrl} className="w-full h-full object-cover" alt="Visual" />
                  ) : <div className="w-full h-full bg-gray-100" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-white via-white/90 to-transparent top-[45%]" />
                </div>
                
                <div className="relative z-10 h-full flex flex-col justify-end p-10 pb-16">
                  <div className="max-w-xl">
                      <span className="bg-black text-white px-2 py-1 text-[10px] uppercase tracking-widest mb-4 inline-block">{page.page_type}</span>
                      <h2 className="font-serif text-4xl font-bold text-gray-900 mb-6">{page.title}</h2>
                      <div className="prose prose-sm font-serif text-gray-800 leading-relaxed columns-2 gap-6">
                          {page.main_content}
                      </div>
                  </div>
                </div>
            </div>
          )}

          {/* INSET/TEXT LAYOUT */}
          {isInset && !isCover && (
              <div className="p-10 pt-16 h-full flex flex-col bg-white">
                <span className="text-emerald-700 font-bold text-xs uppercase tracking-widest mb-2">{page.page_type}</span>
                <h2 className="font-serif text-4xl font-bold text-gray-900 mb-8 border-b-4 border-gray-900 pb-4">{page.title}</h2>
                
                <div className="flex-1 block">
                    <div className="float-right w-[50%] ml-6 mb-4">
                      <div className="aspect-[3/4] bg-gray-100 w-full mb-2 shadow-md border-4 border-white ring-1 ring-gray-100">
                        {imageUrl && (
                          <img src={imageUrl} className="w-full h-full object-cover" alt="Detail" />
                        )}
                      </div>
                      <p className="text-[9px] uppercase tracking-widest text-gray-400 text-right">
                          {caption}
                      </p>
                    </div>

                    <div className="text-base font-serif leading-relaxed text-gray-700 text-justify">
                      <span className="float-left text-6xl font-bold font-serif leading-[0.8] mr-3 mt-[-2px] text-gray-900">
                        {page.main_content.charAt(0)}
                      </span>
                      {page.main_content.substring(1)}
                      
                      {quote && (
                        <blockquote className="my-8 border-l-4 border-emerald-500 pl-4 italic text-xl text-gray-800 font-serif leading-tight clear-both">
                          "{quote}"
                        </blockquote>
                      )}
                    </div>
                </div>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};