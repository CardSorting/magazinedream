
import React from 'react';
import { ManhwaStrip, ManhwaMetadata } from '../../types';
import { Smartphone, Zap, MessageCircle, RefreshCw } from 'lucide-react';

interface ManhwaRendererProps {
  strip: ManhwaStrip;
  metadata: ManhwaMetadata;
}

export const ManhwaRenderer: React.FC<ManhwaRendererProps> = ({ strip, metadata }) => {
  const imageUrl = strip.generatedImageUrl;
  const isGenerating = strip.isGeneratingImage;
  // Mobile Webtoon Ratio approximation
  const PREVIEW_WIDTH = 360;
  const PREVIEW_HEIGHT = 640;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="manhwa-strip bg-white shadow-2xl relative shrink-0 flex flex-col overflow-hidden border-x-4 border-black" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Mobile Header Simulation */}
        <div className="bg-black text-white px-4 py-2 flex justify-between items-center text-xs z-10 sticky top-0">
            <span className="font-bold truncate max-w-[200px]">{metadata.title}</span>
            <span className="text-gray-400">Ep. {strip.strip_number}</span>
        </div>

        {/* Scroll Content */}
        <div className="w-full h-full relative bg-white group overflow-hidden">
             {imageUrl ? (
                <img 
                    src={imageUrl} 
                    className="w-full h-full object-cover" 
                    alt={`Episode ${strip.strip_number}`} 
                />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 animate-pulse relative overflow-hidden">
                   <div className="absolute inset-0 top-0 h-full w-full bg-gradient-to-b from-transparent via-gray-200 to-transparent animate-[shimmer_2s_infinite]"></div>
                   <div className="z-10 flex flex-col items-center">
                      <RefreshCw className="w-8 h-8 text-gray-400 animate-spin" />
                      <div className="mt-4 text-xs font-bold text-gray-500 uppercase tracking-widest">
                         Rendering Scroll...
                      </div>
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-gray-300 space-y-4">
                   <Smartphone className="w-12 h-12 opacity-20" />
                   <div className="text-sm font-sans font-medium uppercase tracking-widest">
                      Drawing Scroll...
                   </div>
                </div>
             )}
             
             {/* Interaction Overlay (Like/Comment Simulation) */}
             {imageUrl && (
                <div className="absolute bottom-4 right-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-black/50 text-white p-2 rounded-full backdrop-blur-sm">
                        <Zap className="w-4 h-4 text-yellow-400" />
                    </div>
                    <div className="bg-black/50 text-white p-2 rounded-full backdrop-blur-sm">
                        <MessageCircle className="w-4 h-4" />
                    </div>
                </div>
             )}

             {/* Script Overlay Preview */}
             {!imageUrl && !isGenerating && strip.panels.length > 0 && (
                 <div className="absolute inset-0 top-10 overflow-y-auto p-4 space-y-6">
                     {strip.panels.map((p, i) => (
                         <div key={i} className="border-l-2 border-gray-200 pl-3">
                             <span className="text-[10px] font-bold text-gray-400 uppercase">Panel {p.panel_number} • {p.type}</span>
                             <p className="text-xs text-gray-600 mt-1">{p.description}</p>
                             {p.dialogue && (
                                 <div className="mt-2 bg-gray-100 p-2 rounded-lg text-xs italic text-gray-800 border border-gray-200">
                                     "{p.dialogue}"
                                 </div>
                             )}
                             {p.sfx && (
                                 <div className="mt-1 text-xs font-black text-gray-400 uppercase tracking-widest">
                                     SFX: {p.sfx}
                                 </div>
                             )}
                         </div>
                     ))}
                 </div>
             )}
        </div>
      </div>
    </div>
  );
};
