import React from 'react';
import { LanguageLesson } from '../../types';
import { BookOpen, Mic, PenTool, HelpCircle, GraduationCap, Volume2, Globe } from 'lucide-react';

interface LessonRendererProps {
  lesson: LanguageLesson;
  unitTitle: string;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ lesson, unitTitle }) => {
  const imageUrl = lesson.generatedImageUrl;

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
        className="language-page bg-white shadow-lg relative shrink-0 flex flex-col overflow-hidden rounded-xl border border-gray-200" 
        style={{ width: `700px`, minHeight: `900px` }} 
      >
        {/* Header */}
        <div className="bg-indigo-600 text-white p-6 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-10">
              <GraduationCap className="w-32 h-32" />
           </div>
           <div className="relative z-10">
              <span className="text-indigo-200 text-xs font-bold uppercase tracking-widest">{unitTitle}</span>
              <h2 className="text-3xl font-bold mt-1 mb-2">{lesson.lesson_title}</h2>
              <div className="inline-block bg-indigo-700 rounded-full px-3 py-1 text-xs font-medium">
                Focus: {lesson.lesson_focus}
              </div>
           </div>
        </div>

        {/* Visual Header - Increased height to prevent 16:9 cropping */}
        <div className="h-80 bg-gray-100 w-full relative border-b border-gray-200 group">
           {imageUrl ? (
              <img src={imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="Lesson Context" />
           ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50">
                 {lesson.isGeneratingImage ? (
                    <div className="flex items-center gap-2 animate-pulse">
                       <BookOpen className="w-5 h-5" />
                       <span className="text-sm font-medium">Visualizing Context...</span>
                    </div>
                 ) : (
                    <span className="text-sm italic">Context Image</span>
                 )}
              </div>
           )}
        </div>

        {/* Content Body */}
        <div className="p-8 space-y-8 flex-1">
          
          {/* Content Blocks */}
          <section className="space-y-6">
            <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-2">Learn</h3>
            {lesson.content_blocks?.length > 0 ? (
              lesson.content_blocks.map((block, idx) => (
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
              ))
            ) : (
              <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-500 italic text-center">
                Content is defined in the full course generation stage.
              </div>
            )}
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
                    
                    {ex.expected_answer && (
                       <div className="text-xs text-gray-500 italic border-t border-gray-100 pt-2 mt-2">
                          Answer: {ex.expected_answer}
                       </div>
                    )}
                    {ex.feedback_hint && (
                       <div className="text-xs text-green-600 flex items-center gap-1 mt-1">
                          <HelpCircle className="w-3 h-3" />
                          Hint: {ex.feedback_hint}
                       </div>
                    )}
                 </div>
               ))}
               {(!lesson.practice || lesson.practice.length === 0) && (
                 <p className="text-sm text-gray-400 italic">Practice exercises pending generation.</p>
               )}
             </div>
          </section>

          {/* Assessment Section */}
          {lesson.assessment && (
            <section className="border-t border-dashed border-gray-300 pt-6">
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Check Your Understanding</h3>
              <div className="bg-green-50 text-green-900 p-4 rounded-lg border border-green-100 text-sm">
                  <p className="font-bold mb-2 capitalize">{lesson.assessment.assessment_type}</p>
                  <ul className="list-disc list-inside space-y-1">
                    {lesson.assessment.criteria?.map((crit, i) => (
                        <li key={i}>{crit}</li>
                    ))}
                  </ul>
              </div>
            </section>
          )}

        </div>
        
        {/* Footer */}
        <div className="bg-gray-50 p-4 text-center border-t border-gray-200">
           <span className="text-xs text-gray-400 font-mono">Lesson {lesson.lesson_number} • Visual Storytelling AI</span>
        </div>

      </div>
    </div>
  );
};