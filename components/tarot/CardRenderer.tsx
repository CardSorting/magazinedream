
import React from 'react';
import { TarotCard } from '../../types';
import { Sparkles, Eye, Repeat, Moon } from 'lucide-react';

interface CardRendererProps {
  card: TarotCard;
}

export const CardRenderer: React.FC<CardRendererProps> = ({ card }) => {
  const imageUrl = card.generatedImageUrl;
  const isGenerating = card.isGeneratingImage;
  // Tarot ratio roughly 2.75 : 4.75
  const PREVIEW_WIDTH = 320;
  const PREVIEW_HEIGHT = 550;

  return (
    <div className="w-full flex justify-center mb-16 gap-8 flex-wrap">
        
      {/* THE CARD */}
      <div 
        className="tarot-card relative shrink-0 flex flex-col overflow-hidden rounded-2xl shadow-2xl border-[8px] border-white bg-white group transition-transform hover:scale-105 duration-500" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Inner Border Frame */}
        <div className="absolute inset-2 border border-gray-300 pointer-events-none z-20 rounded-lg"></div>
        
        {/* Image Area */}
        <div className="flex-1 relative bg-gray-100 overflow-hidden">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt={card.name} />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-purple-50/50 animate-pulse p-8">
                   <div className="w-20 h-20 bg-purple-100 rounded-full mb-4 flex items-center justify-center animate-ping-slow">
                      <Moon className="w-8 h-8 text-purple-200" />
                   </div>
                   <div className="text-xs font-serif uppercase tracking-widest text-purple-300">
                      Divining...
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-gray-400">
                   <Eye className="w-12 h-12 mb-4 opacity-30" />
                   <div className="text-xs font-serif uppercase tracking-widest">
                      Vision Manifesting...
                   </div>
                </div>
             )}
        </div>

        {/* Card Label Bottom */}
        <div className="h-16 bg-white flex flex-col items-center justify-center border-t border-gray-100 z-30">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">{card.number}</span>
            <h3 className="font-serif text-lg font-bold text-gray-900">{card.name}</h3>
        </div>
      </div>

      {/* THE MEANING (Side Panel) */}
      {card.meaning_upright && (
          <div className="w-full max-w-sm bg-white p-6 rounded-xl shadow-sm border border-purple-100 flex flex-col justify-center animate-in fade-in slide-in-from-left-4">
              <div className="mb-6">
                  <h4 className="text-xs font-bold text-purple-600 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Sparkles className="w-3 h-3" /> Upright
                  </h4>
                  <p className="text-gray-700 text-sm font-serif leading-relaxed italic">
                      "{card.meaning_upright}"
                  </p>
              </div>
              
              <div className="mb-6">
                  <h4 className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Repeat className="w-3 h-3" /> Reversed
                  </h4>
                  <p className="text-gray-600 text-sm font-serif leading-relaxed">
                      {card.meaning_reversed}
                  </p>
              </div>

              <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Symbols</h4>
                  <div className="flex flex-wrap gap-2">
                      {card.symbols?.map((sym, i) => (
                          <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] uppercase tracking-wide rounded-md">
                              {sym}
                          </span>
                      ))}
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};
