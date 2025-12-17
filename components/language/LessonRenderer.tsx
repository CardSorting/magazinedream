
import React from 'react';
import { LanguageLesson } from '../../types';
import { BookOpen, Mic, PenTool, HelpCircle, GraduationCap, Volume2, Globe } from 'lucide-react';

interface LessonRendererProps {
  lesson: LanguageLesson;
  unitTitle: string;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ lesson, unitTitle }) => {
  const imageUrl = lesson.generatedImageUrl;
  const isGenerating = lesson.isGeneratingImage;
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  const renderIcon = (type: string) => {
    switch (type) {
      case 'dialogue': return <Volume2 className="w-4 h-4 text-blue-500" />;
      case 'cultural_note': return <Globe className="w-4 h-4 text-green-500" />;
      case 'explanation': return <BookOpen className="w-4 h-4 text-gray-500" />;
      default: return <GraduationCap className="w-4 h-4 text-purple-500" />;
    }
  };

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="language-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-gray-50 group">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Lesson Page" />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col p-0 bg-white animate-pulse">
                   <div className="h-32 bg-blue-50 w-full mb-8 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 opacity-50 animate-[shimmer_2s_infinite]"></div>
                   </div>
                   <div className="p-8 space-y-6">
                      <div className="flex gap-4">
                         <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                         <div className="flex-1 space-y-2">
                            <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                            <div className="h-4 bg-gray-200 rounded w-full"></div>
                            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                         </div>
                      </div>
                      <div className="flex gap-4">
                         <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                         <div className="flex-1 space-y-2">
                            <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                            <div className="h-4 bg-gray-200 rounded w-full"></div>
                         </div>
                      </div>
                      <div className="mt-8 p-6 border border-gray-100 rounded-xl">
                         <div className="h-5 bg-gray-200 rounded w-1/3 mb-4"></div>
                         <div className="space-y-3">
                            <div className="h-10 bg-gray-100 rounded w-full"></div>
                            <div className="h-10 bg-gray-100 rounded w-full"></div>
                         </div>
                      </div>
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gray-50">
                   <div className="text-sm font-serif text-gray-400 italic">
                      Waiting for Layout...
                   </div>
                </div>
             )}

             {/* Fallback Text View */}
             {!imageUrl && !isGenerating && lesson.content_blocks && lesson.content_blocks.length > 0 && (
                <div className="absolute inset-0 overflow-y-auto bg-white">
                  {/* Header */}
                  <div className="bg-indigo-600 text-white p-6 relative overflow-hidden shrink-0">
                     <div className="absolute top-0 right-0 p-4 opacity-10">
                        <GraduationCap className="w-32 h-32" />
                     </div>
                     <div className="relative z-10">
                        <span className="text-indigo-200 text-xs font-bold uppercase tracking-widest">{unitTitle}</span>
                        <h2 className="text-2xl font-bold mt-1 mb-2">{lesson.lesson_title}</h2>
                        <div className="inline-block bg-indigo-700 rounded-full px-3 py-1 text-xs font-medium">
                          Focus: {lesson.lesson_focus}
                        </div>
                     </div>
                  </div>

                  <div className="p-8 space-y-8">
                    {/* Content Blocks */}
                    <section className="space-y-6">
                      <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-2">Learn</h3>
                      {lesson.content_blocks.map((block, idx) => (
                        <div key={idx} className="flex gap-4">
                          <div className="mt-1 shrink-0 bg-gray-50 p-2 rounded-lg h-fit border border-gray-100">
                              {renderIcon(block.block_type)}
                          </div>
                          <div className="flex-1">
                              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wide mb-1 block">
                                {block.block_type.replace('_', ' ')}
                              </span>
                              <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                                {block.content}
                              </p>
                          </div>
                        </div>
                      ))}
                    </section>

                    {/* Practice Section */}
                    <section className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                       <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                          <PenTool className="w-5 h-5 text-indigo-500" />
                          Practice
                       </h3>
                       <div className="space-y-4">
                         {lesson.practice?.map((ex, idx) => (
                           <div key={idx} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                              <div className="flex justify-between items-start mb-2">
                                 <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase">
                                    {ex.exercise_type.replace('_', ' ')}
                                 </span>
                              </div>
                              <p className="text-gray-900 font-medium mb-3">{ex.prompt}</p>
                           </div>
                         ))}
                       </div>
                    </section>
                  </div>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};
