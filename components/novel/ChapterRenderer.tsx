
import React from 'react';
import { NovelChapter, NovelMetadata } from '../../types';
import { Book, Feather, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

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

  // Custom Markdown Components for novel styling
  const MarkdownComponents = {
    p: ({children}: any) => <p className="mb-6 indent-6 leading-8 text-gray-900 font-serif">{children}</p>,
    h1: ({children}: any) => <h3 className="text-center font-bold text-xl mt-8 mb-4 font-serif text-gray-900">{children}</h3>,
    h2: ({children}: any) => <h4 className="text-center font-bold text-lg mt-6 mb-3 font-serif text-gray-900">{children}</h4>,
    h3: ({children}: any) => <h5 className="text-center font-bold text-md mt-4 mb-2 font-serif text-gray-900">{children}</h5>,
    strong: ({children}: any) => <span className="font-bold text-gray-900">{children}</span>,
    em: ({children}: any) => <span className="italic text-gray-900">{children}</span>,
    blockquote: ({children}: any) => (
        <blockquote className="border-l-2 border-gray-300 pl-4 italic text-gray-700 my-6 mx-4">
            {children}
        </blockquote>
    ),
    hr: () => <div className="w-1/3 h-px bg-gray-300 mx-auto my-8" />
  };

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="novel-page bg-[#fdfbf7] shadow-xl relative shrink-0 flex flex-col overflow-hidden border-l border-gray-200" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header / Running Head */}
        <div className="h-16 flex items-center justify-between px-8 pt-4 shrink-0">
            <span className="text-[10px] text-gray-400 font-serif tracking-widest uppercase">{metadata.author_pen_name}</span>
            <span className="text-[10px] text-gray-400 font-serif tracking-widest uppercase truncate max-w-[200px]">{metadata.title}</span>
        </div>

        {/* Content Area */}
        <div className="flex-1 px-10 pb-12 overflow-y-auto custom-scrollbar">
            
            {/* Chapter Heading */}
            <div className="text-center mb-8 mt-4">
                <span className="block text-xs font-bold tracking-[0.2em] text-gray-500 uppercase mb-2">Chapter {chapter.chapter_number}</span>
                <h2 className="text-3xl font-serif font-bold text-gray-900 leading-tight">{chapter.title}</h2>
                <div className="w-8 h-px bg-gray-900 mx-auto mt-6"></div>
            </div>

            {/* Text Body */}
            {isGenerating ? (
                <div className="space-y-6 animate-pulse px-2">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-11/12"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                    
                    <div className="flex justify-center mt-12 text-gray-400 gap-2 items-center">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-xs font-serif italic">Writing manuscript...</span>
                    </div>
                </div>
            ) : content ? (
                <div>
                    <div className="text-justify font-serif text-[15px]">
                        <ReactMarkdown components={MarkdownComponents}>
                            {content}
                        </ReactMarkdown>
                    </div>
                    
                    {/* End Mark */}
                    <div className="flex justify-center mt-12 mb-8 text-gray-400">
                        <Book className="w-4 h-4" />
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                    <Feather className="w-8 h-8 mb-3 opacity-20" />
                    <span className="text-xs font-serif italic uppercase tracking-widest">Chapter Empty</span>
                </div>
            )}

        </div>
        
        {/* Footer / Page Num */}
        <div className="h-10 flex items-center justify-center shrink-0">
            <span className="text-xs font-serif text-gray-400">{chapter.chapter_number + 6}</span> 
        </div>
      </div>
    </div>
  );
};
