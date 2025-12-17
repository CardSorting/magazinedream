
import React from 'react';
import { EducationSection } from '../../types';
import { BookOpen, Activity, Beaker, HelpCircle, GraduationCap, Quote, Code } from 'lucide-react';

interface LessonRendererProps {
  section: EducationSection;
  moduleTitle: string;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ section, moduleTitle }) => {
  const imageUrl = section.generatedImageUrl;
  const isGenerating = section.isGeneratingImage;
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  const renderIcon = (type: string) => {
    switch (type) {
      case 'theory': return <BookOpen className="w-4 h-4 text-gray-500" />;
      case 'code_snippet': return <Code className="w-4 h-4 text-blue-500" />;
      case 'diagram_desc': return <Beaker className="w-4 h-4 text-purple-500" />;
      case 'historical_context': return <GraduationCap className="w-4 h-4 text-amber-600" />;
      case 'critical_thinking': return <HelpCircle className="w-4 h-4 text-emerald-500" />;
      default: return <Quote className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="education-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-gray-50 group">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Lesson Page" />
             ) : isGenerating ? (
                <div className="w-full h-full flex flex-col p-0 bg-white animate-pulse">
                   <div className="h-32 bg-slate-100 w-full mb-8 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-slate-100 via-white to-slate-100 opacity-50 animate-[shimmer_2s_infinite]"></div>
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
                      <div className="mt-8 p-6 border border-gray-100 rounded-xl">
                         <div className="h-5 bg-gray-200 rounded w-1/3 mb-4"></div>
                         <div className="space-y-3">
                            <div className="h-12 bg-gray-100 rounded w-full"></div>
                            <div className="h-12 bg-gray-100 rounded w-full"></div>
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
             {!imageUrl && !isGenerating && section.content_blocks && section.content_blocks.length > 0 && (
                <div className="absolute inset-0 overflow-y-auto bg-white">
                  {/* Header */}
                  <div className="bg-slate-900 text-white p-6 relative overflow-hidden shrink-0">
                     <div className="absolute top-0 right-0 p-4 opacity-10">
                        <GraduationCap className="w-32 h-32" />
                     </div>
                     <div className="relative z-10">
                        <span className="text-slate-300 text-xs font-bold uppercase tracking-widest">{moduleTitle}</span>
                        <h2 className="text-2xl font-bold mt-1 mb-2 font-serif">{section.title}</h2>
                        <div className="inline-block bg-slate-800 rounded-full px-3 py-1 text-xs font-medium">
                          Obj: {section.learning_goal}
                        </div>
                     </div>
                  </div>

                  <div className="p-8 space-y-8">
                    {/* Content Blocks */}
                    <section className="space-y-6">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-gray-100 pb-2">Core Content</h3>
                      {section.content_blocks.map((block, idx) => (
                        <div key={idx} className="flex gap-4">
                          <div className="mt-1 shrink-0 bg-gray-50 p-2 rounded-lg h-fit border border-gray-100">
                              {renderIcon(block.block_type)}
                          </div>
                          <div className="flex-1">
                              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wide mb-1 block">
                                {block.block_type.replace('_', ' ')}
                              </span>
                              <div className={`text-sm leading-relaxed whitespace-pre-wrap font-medium ${block.block_type === 'code_snippet' ? 'font-mono bg-slate-50 p-2 rounded text-xs' : 'text-gray-800'}`}>
                                {block.content}
                              </div>
                          </div>
                        </div>
                      ))}
                    </section>

                    {/* Activities Section */}
                    {section.activities && section.activities.length > 0 && (
                      <section className="bg-slate-50 rounded-xl p-6 border border-gray-100">
                         <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-wider">
                            <Activity className="w-4 h-4 text-slate-500" />
                            Application
                         </h3>
                         <div className="space-y-4">
                           {section.activities.map((act, idx) => (
                             <div key={idx} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                                <div className="flex justify-between items-start mb-2">
                                   <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded uppercase">
                                      {act.activity_type.replace('_', ' ')}
                                   </span>
                                </div>
                                <p className="text-gray-900 font-medium mb-3 text-sm">{act.instruction}</p>
                             </div>
                           ))}
                         </div>
                      </section>
                    )}
                  </div>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};
