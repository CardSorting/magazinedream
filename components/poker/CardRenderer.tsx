
import React from 'react';
import { PokerCard } from '../../types';
import { Spade, Club, Diamond, Heart, Eye } from 'lucide-react';

interface CardRendererProps {
  card: PokerCard;
}

export const CardRenderer: React.FC<CardRendererProps> = ({ card }) => {
  const imageUrl = card.generatedImageUrl;
  const isGenerating = card.isGeneratingImage;
  // Poker size: 2.5" x 3.5" -> Aspect Ratio 5:7
  const PREVIEW_WIDTH = 350;
  const PREVIEW_HEIGHT = 490;

  const getSuitIcon = (suit: string) => {
    const s = suit.toLowerCase();
    if (s.includes('spade')) return <Spade className="w-4 h-4 fill-current" />;
    if (s.includes('club')) return <Club className="w-4 h-4 fill-current" />;
    if (s.includes('diamond')) return <Diamond className="w-4 h-4 fill-current" />;
    if (s.includes('heart')) return <Heart className="w-4 h-4 fill-current" />;
    return <span className="text-xs">{suit[0]}</span>;
  };

  const isRed = card.suit.toLowerCase().includes('heart') || card.suit.toLowerCase().includes('diamond');
  const textColor = isRed ? 'text-red-600' : 'text-black';

  return (
    <div className="w-full flex justify-center mb-16 gap-8 flex-wrap">
        
      {/* THE CARD */}
      <div 
        className={`poker-card relative shrink-0 flex flex-col overflow-hidden rounded-xl shadow-2xl border border-gray-200 bg-white group transition-transform hover:scale-105 duration-500 ${textColor}`}
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        
        {/* Top Left Index */}
        <div className="absolute top-2 left-2 flex flex-col items-center z-20 bg-white/80 rounded p-1 backdrop-blur-sm">
            <span className="text-xl font-bold font-serif leading-none">{card.rank}</span>
            <div className="mt-0.5">{getSuitIcon(card.suit)}</div>
        </div>

        {/* Bottom Right Index (Rotated) */}
        <div className="absolute bottom-2 right-2 flex flex-col items-center z-20 transform rotate-180 bg-white/80 rounded p-1 backdrop-blur-sm">
            <span className="text-xl font-bold font-serif leading-none">{card.rank}</span>
            <div className="mt-0.5">{getSuitIcon(card.suit)}</div>
        </div>

        {/* Image Area */}
        <div className="flex-1 relative overflow-hidden bg-gray-100 flex items-center justify-center">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt={card.name} />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-200 animate-pulse">
                   <div className="w-12 h-16 bg-gray-300 rounded mb-4 animate-bounce"></div>
                   <div className="text-xs font-sans uppercase tracking-widest text-gray-400">
                      Illustrating...
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-gray-300">
                   <Eye className="w-12 h-12 mb-4 opacity-20" />
                   <div className="text-xs font-sans uppercase tracking-widest">
                      Generating Art...
                   </div>
                </div>
             )}
        </div>
      </div>

      {/* Details Panel */}
      <div className="w-full max-w-sm bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-center animate-in fade-in slide-in-from-left-4">
          <div className="mb-4">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Visual Concept</h4>
              <p className="text-gray-800 text-sm leading-relaxed">
                  {card.visual_description}
              </p>
          </div>
          
          <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Theme Elements</h4>
              <div className="flex flex-wrap gap-2">
                  {card.theme_elements?.map((el, i) => (
                      <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] uppercase tracking-wide rounded-md">
                          {el}
                      </span>
                  ))}
              </div>
          </div>
      </div>

    </div>
  );
};
