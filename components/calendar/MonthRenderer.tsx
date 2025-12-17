
import React from 'react';
import { CalendarMonth, CalendarMetadata } from '../../types';
import { Calendar as CalendarIcon, Quote, Image as ImageIcon } from 'lucide-react';

interface MonthRendererProps {
  month: CalendarMonth;
  metadata: CalendarMetadata;
}

export const MonthRenderer: React.FC<MonthRendererProps> = ({ month, metadata }) => {
  const imageUrl = month.generatedImageUrl;
  const isGenerating = month.isGeneratingImage;
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  // Helper to calculate days in month and start day
  const getDaysInMonth = (year: number, monthIdx: number) => {
    return new Date(year, monthIdx, 0).getDate();
  };
  
  const getStartDay = (year: number, monthIdx: number) => {
    // monthIdx is 1-based from our type, Date needs 0-based
    return new Date(year, monthIdx - 1, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(metadata.year, month.month_number);
  const startDay = getStartDay(metadata.year, month.month_number);
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: startDay }, (_, i) => i);

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="calendar-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* TOP HALF: IMAGE */}
        <div className="h-[50%] relative bg-gray-100 overflow-hidden group">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt={`${month.month_name} Visual`} />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-200 animate-pulse">
                   <ImageIcon className="w-16 h-16 text-gray-300 animate-bounce" />
                   <div className="mt-4 text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Composing Artwork...
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-gray-400">
                   <CalendarIcon className="w-12 h-12 mb-4 opacity-50" />
                   <div className="text-sm font-serif italic">
                      Waiting for Visuals...
                   </div>
                </div>
             )}
             
             {!isGenerating && month.quote && (
               <div className="absolute bottom-6 right-6 max-w-xs text-right text-white drop-shadow-md">
                 <Quote className="w-4 h-4 text-white/80 inline-block mr-1 transform rotate-180" />
                 <span className="font-serif text-sm italic">{month.quote}</span>
               </div>
             )}
        </div>

        {/* BOTTOM HALF: GRID */}
        <div className="h-[50%] bg-white p-8 flex flex-col">
            <div className="flex justify-between items-end mb-6 border-b-2 border-rose-500 pb-2">
                <h2 className="text-5xl font-display text-gray-900 uppercase tracking-tighter">{month.month_name}</h2>
                <span className="text-xl font-bold text-rose-500">{metadata.year}</span>
            </div>

            <div className="flex-1 flex flex-col">
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 mb-2 text-center">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                        <div key={d} className="text-xs font-bold text-gray-400 uppercase tracking-widest">{d}</div>
                    ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 flex-1 auto-rows-fr gap-px bg-gray-100 border border-gray-100">
                    {blanks.map((_, i) => (
                        <div key={`blank-${i}`} className="bg-white" />
                    ))}
                    {daysArray.map(day => {
                        const event = month.featured_events?.find(e => e.date === day);
                        return (
                            <div key={day} className="bg-white p-1 relative min-h-[40px] flex flex-col items-start group hover:bg-rose-50 transition-colors">
                                <span className={`text-sm font-medium ${event ? 'text-rose-600 font-bold' : 'text-gray-700'}`}>
                                    {day}
                                </span>
                                {event && (
                                    <div className="mt-auto w-full">
                                        <div className="text-[8px] leading-tight text-rose-500 truncate font-medium">
                                            {event.title}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
            
            <div className="mt-4 text-center">
               <span className="text-[10px] uppercase tracking-[0.2em] text-gray-300 font-bold">{metadata.title}</span>
            </div>
        </div>
      </div>
    </div>
  );
};
