
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { EducationSection, EducationContentBlock } from '../../types';
import { 
  BookOpen, 
  Activity, 
  Beaker, 
  HelpCircle, 
  GraduationCap, 
  Quote, 
  Code, 
  Image as ImageIcon, 
  Lightbulb, 
  History, 
  Calculator,
  BrainCircuit,
  ArrowRight,
  Info,
  Loader2
} from 'lucide-react';

interface LessonRendererProps {
  section: EducationSection;
  moduleTitle: string;
  isLoading?: boolean;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ section, moduleTitle, isLoading }) => {
  const imageUrl = section.generatedImageUrl;
  const isImageGenerating = section.isGeneratingImage;
  const PREVIEW_WIDTH = 800; 
  const PREVIEW_HEIGHT = 1100;
  // We remove fixed height to allow content to flow naturally without clustering
  
  // Custom Markdown Components for consistent styling
  const MarkdownComponents = {
    p: ({children}: any) => <p className="mb-4 leading-relaxed text-slate-800">{children}</p>,
    strong: ({children}: any) => <span className="font-bold text-slate-900 bg-yellow-100/80 px-1 rounded-sm">{children}</span>,
    ul: ({children}: any) => <ul className="list-disc pl-5 mb-6 space-y-2 text-slate-800">{children}</ul>,
    ol: ({children}: any) => <ol className="list-decimal pl-5 mb-6 space-y-2 text-slate-800">{children}</ol>,
    li: ({children}: any) => <li className="pl-1 leading-relaxed">{children}</li>,
    h1: ({children}: any) => <h3 className="font-serif font-bold text-2xl mb-4 mt-8 text-slate-900 border-b border-slate-100 pb-2">{children}</h3>,
    h2: ({children}: any) => <h4 className="font-serif font-bold text-xl mb-3 mt-6 text-slate-800">{children}</h4>,
    h3: ({children}: any) => <h5 className="font-bold text-lg mb-2 mt-4 text-slate-800">{children}</h5>,
    blockquote: ({children}: any) => (
      <blockquote className="border-l-4 border-blue-200 pl-4 italic text-slate-600 my-6 bg-slate-50 py-2 pr-2 rounded-r">
        {children}
      </blockquote>
    ),
    code: ({children}: any) => <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600">{children}</code>
  };

  const renderBlock = (block: EducationContentBlock, idx: number) => {
    switch (block.block_type) {
      case 'example':
        return (
          <div key={idx} className="my-8 break-inside-avoid rounded-xl bg-blue-50/50 border border-blue-100 overflow-hidden shadow-sm">
            <div className="bg-blue-100/50 px-6 py-3 flex items-center gap-2 border-b border-blue-100">
              <div className="bg-blue-500 text-white p-1 rounded-md">
                 <Lightbulb className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-blue-700">Real World Application</span>
            </div>
            <div className="p-6 text-[15px] text-slate-700 font-sans leading-relaxed">
              <ReactMarkdown components={MarkdownComponents}>{block.content}</ReactMarkdown>
            </div>
          </div>
        );
      
      case 'historical_context':
        return (
          <div key={idx} className="my-8 break-inside-avoid rounded-xl bg-amber-50 border border-amber-100 overflow-hidden shadow-sm">
            <div className="p-6 relative z-10 flex gap-5">
              <div className="shrink-0 mt-1">
                 <div className="bg-amber-200 text-amber-800 p-2 rounded-lg">
                    <History className="w-5 h-5" />
                 </div>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-amber-800 mb-2">Historical Context</h4>
                <div className="text-[15px] text-amber-900/90 font-serif leading-relaxed italic">
                   <ReactMarkdown components={MarkdownComponents}>{block.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
        );

      case 'code_snippet':
        return (
          <div key={idx} className="my-8 break-inside-avoid rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shadow-md">
            <div className="bg-slate-950 px-4 py-2 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-mono text-slate-400">Source Code</span>
              </div>
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20" />
              </div>
            </div>
            <div className="p-6 overflow-x-auto">
              <pre className="text-sm font-mono text-emerald-50 leading-relaxed whitespace-pre-wrap">
                {block.content}
              </pre>
            </div>
          </div>
        );

      case 'formula':
        return (
          <div key={idx} className="my-10 break-inside-avoid flex justify-center">
            <div className="bg-white px-12 py-8 rounded-xl border-2 border-slate-100 shadow-[4px_4px_0px_rgba(0,0,0,0.05)] min-w-[70%] text-center relative group hover:border-blue-200 transition-colors">
               <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-slate-200 px-3 py-1 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Calculator className="w-3 h-3" /> Formula
               </div>
               <div className="font-serif text-2xl font-bold text-slate-800 tracking-wide">
                 <ReactMarkdown components={MarkdownComponents}>{block.content}</ReactMarkdown>
               </div>
            </div>
          </div>
        );

      case 'critical_thinking':
        return (
          <div key={idx} className="my-8 break-inside-avoid p-8 bg-emerald-50/30 rounded-xl border-l-4 border-emerald-500">
             <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-800 mb-3 uppercase tracking-wide">
                <BrainCircuit className="w-4 h-4" /> 
                Critical Analysis
             </h4>
             <div className="text-[15px] text-slate-700 italic font-medium leading-relaxed">
               <ReactMarkdown components={MarkdownComponents}>{block.content}</ReactMarkdown>
             </div>
          </div>
        );

      case 'diagram_desc':
        return null; // Hidden, used for image gen only

      case 'theory':
      default:
        // Enhanced default text block with better typography
        return (
          <div key={idx} className="mb-8 text-[17px] font-serif leading-8 text-slate-800 text-left">
            <ReactMarkdown components={MarkdownComponents}>
                {block.content}
            </ReactMarkdown>
          </div>
        );
    }
  };

  const renderLoadingSkeleton = () => (
    <div className="p-12 animate-pulse space-y-8 min-h-[800px]">
       {/* Fake Figure */}
       <div className="w-full h-64 bg-slate-100 rounded-xl flex items-center justify-center">
          <Beaker className="w-12 h-12 text-slate-200" />
       </div>
       
       {/* Text Lines */}
       <div className="space-y-4 pt-4">
          <div className="h-4 bg-slate-100 rounded w-full"></div>
          <div className="h-4 bg-slate-100 rounded w-5/6"></div>
          <div className="h-4 bg-slate-100 rounded w-full"></div>
          <div className="h-4 bg-slate-100 rounded w-4/5"></div>
       </div>

       {/* Fake Info Block */}
       <div className="h-40 bg-blue-50 rounded-xl w-full border border-blue-100 mt-8"></div>

       <div className="space-y-4 pt-4">
          <div className="h-4 bg-slate-100 rounded w-full"></div>
          <div className="h-4 bg-slate-100 rounded w-11/12"></div>
          <div className="h-4 bg-slate-100 rounded w-full"></div>
       </div>

       <div className="flex justify-center mt-12 text-slate-400 gap-2 items-center text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Analyzing source material & formatting...</span>
       </div>
    </div>
  );

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="education-page bg-white shadow-xl relative shrink-0 flex flex-col" 
        style={{ width: `${PREVIEW_WIDTH}px`, minHeight: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header - Modern Academic */}
        <header className="px-14 pt-16 pb-10 bg-white shrink-0">
            <div className="flex items-center gap-4 mb-8">
               <div className="h-px bg-slate-200 flex-1"></div>
               <span className="text-[11px] font-bold tracking-[0.25em] text-slate-400 uppercase">{moduleTitle}</span>
               <div className="h-px bg-slate-200 flex-1"></div>
            </div>
            
            <h1 className="text-5xl font-serif font-bold text-slate-900 leading-tight mb-8 text-center tracking-tight">
              {section.title}
            </h1>

            {section.learning_goal && (
              <div className="bg-slate-50/80 rounded-xl p-6 flex gap-5 items-start border border-slate-100">
                 <div className="mt-1 p-2 bg-white rounded-lg shadow-sm text-slate-500 border border-slate-100">
                    <GraduationCap className="w-5 h-5" />
                 </div>
                 <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Learning Objective</h3>
                    <p className="text-sm font-medium text-slate-700 leading-relaxed">{section.learning_goal}</p>
                 </div>
              </div>
            )}
        </header>

        {/* Content Flow */}
        <div className="flex-1 px-14 pb-20">
            
            {isLoading ? renderLoadingSkeleton() : (
              <>
                {/* Visual Anchor */}
                <div className="mb-14">
                  <figure className="w-full rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shadow-sm group relative">
                      {imageUrl ? (
                          <img src={imageUrl} className="w-full h-auto max-h-[500px] object-contain mix-blend-multiply p-6" alt="Figure" />
                      ) : isImageGenerating ? (
                          <div className="w-full h-72 flex flex-col items-center justify-center bg-slate-50 animate-pulse text-slate-400">
                              <Beaker className="w-12 h-12 mb-4 text-slate-300 animate-bounce" />
                              <span className="text-xs uppercase tracking-widest font-bold">Researching Visuals...</span>
                          </div>
                      ) : (
                          <div className="w-full h-64 flex items-center justify-center text-slate-300">
                              <span className="text-xs font-mono uppercase border-2 border-dashed border-slate-200 p-4 rounded">Figure Area</span>
                          </div>
                      )}
                      
                      {/* Caption */}
                      <div className="bg-white/90 backdrop-blur-sm border-t border-slate-100 p-4 text-center">
                        <figcaption className="text-xs font-medium text-slate-600 flex items-center justify-center gap-3">
                            <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">Fig {section.section_number}.1</span> 
                            {section.figure_caption || "Illustrative Diagram"}
                        </figcaption>
                      </div>
                  </figure>
                </div>

                {/* Main Content Stream */}
                <div className="mx-auto">
                    {section.content_blocks && section.content_blocks.length > 0 ? (
                        section.content_blocks.map((block, idx) => renderBlock(block, idx))
                    ) : (
                        <div className="text-center text-slate-400 italic py-12">
                           Waiting for content generation...
                        </div>
                    )}
                </div>

                {/* Assessment Section at Bottom */}
                {section.activities && section.activities.length > 0 && (
                    <div className="mt-20 pt-12 border-t-2 border-slate-100">
                        <div className="flex items-center justify-center gap-4 mb-10">
                            <div className="h-px bg-slate-200 w-16"></div>
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Knowledge Check</h3>
                            <div className="h-px bg-slate-200 w-16"></div>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-6">
                            {section.activities.map((act, i) => (
                                <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all hover:border-slate-300 group">
                                    <div className="flex justify-between items-start mb-4">
                                       <div className="flex items-center gap-3">
                                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold">{i+1}</span>
                                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                              {act.activity_type.replace('_', ' ')}
                                          </span>
                                       </div>
                                    </div>
                                    <p className="text-[15px] text-slate-800 font-medium leading-relaxed mb-6 pl-9">
                                        {act.instruction}
                                    </p>
                                    {act.solution_key && (
                                      <div className="ml-9 pt-4 border-t border-slate-50">
                                        <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center gap-2 cursor-pointer hover:text-emerald-600 transition-colors">
                                          <HelpCircle className="w-3.5 h-3.5" /> 
                                          <span>Reveal Answer</span>
                                          <span className="text-emerald-600 normal-case font-normal opacity-0 group-hover:opacity-100 transition-opacity">
                                            — {act.solution_key}
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
              </>
            )}
        </div>

        {/* Footer */}
        <div className="h-16 border-t border-slate-100 flex items-center justify-between px-14 bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-widest shrink-0 mt-auto">
            <span>{moduleTitle}</span>
            <span>{section.section_number}</span>
        </div>
      </div>
    </div>
  );
};
