
import React from 'react';
import { NovelChapter, NovelMetadata } from '../../types';
import { Book, Feather } from 'lucide-react';

interface ChapterRendererProps {
  chapter: NovelChapter;
  metadata: NovelMetadata;
}

export const ChapterRenderer: React.FC<ChapterRendererProps> = ({ chapter, metadata }) => {
  const isGenerating = chapter.isGenerating;
  const content = chapter.content;
  
  // A5-ish Ratio for book page feel
  const PREVIEW_WIDTH = 550;
  const PREVIEW_HEIGHT = 800;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="novel-page bg-[#fdfbf7] shadow-xl relative shrink-0 flex flex-col overflow-hidden border-l border-gray-200" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header / Running Head */}
        <div className="h-16 flex items-center justify-between px-8 pt-4">
            <span className="text-[10px] text-gray-400 font-serif tracking-widest uppercase">{metadata.author_pen_name}</span>
            <span className="text-[10px] text-gray-400 font-serif tracking-widest uppercase">{metadata.title}</span>
        </div>

        {/* Content Area */}
        <div className="flex-1 px-10 pb-12 overflow-y-auto custom-scrollbar">
            
            {/* Chapter Heading */}
            <div className="text-center mb-8 mt-4">
                <span className="block text-xs font-bold tracking-[0.2em] text-gray-500 uppercase mb-2">Chapter {chapter.chapter_number}</span>
                <h2 className="text-3xl font-serif font-bold text-gray-900 leading-tight">{chapter.title}</h2>
                <div className="w-8 h-px bg-gray-300 mx-auto mt-6"></div>
            </div>

            {/* Text Body */}
            {isGenerating ? (
                <div className="space-y-4 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-11/12"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="flex justify-center mt-12 text-gray-400 gap-2 items-center">
                        <Feather className="w-4 h-4 animate-bounce" />
                        <span className="text-xs font-serif italic">Writing...</span>
                    </div>
                </div>
            ) : content ? (
                <div className="prose prose-p:font-serif prose-p:text-gray-800 prose-p:text-[15px] prose-p:leading-7 text-justify prose-headings:font-serif prose-headings:font-bold">
                    {/* Render content paragraphs. Simple split for now, assuming standard text. */}
                    {content.split('\n').map((para, i) => (
                        <p key={i} className={i === 0 ? "first-letter:text-3xl first-letter:font-bold first-letter:mr-0.5 first-letter:float-left" : ""}>
                            {para}
                        </p>
                    ))}
                    
                    {/* End Mark */}
                    <div className="flex justify-center mt-8 text-gray-300">
                        <Book className="w-4 h-4" />
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-48 text-gray-300">
                    <Feather className="w-8 h-8 mb-2 opacity-20" />
                    <span className="text-xs font-serif italic">Chapter content pending...</span>
                </div>
            )}

        </div>
        
        {/* Footer / Page Num */}
        <div className="h-10 flex items-center justify-center">
            <span className="text-xs font-serif text-gray-400">{chapter.chapter_number + 6}</span> 
            {/* +6 is arbitrary offset to simulate starting mid-book */}
        </div>
      </div>
    </div>
  );
};
