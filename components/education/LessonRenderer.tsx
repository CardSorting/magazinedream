
import React from 'react';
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
  ArrowRight
} from 'lucide-react';

interface LessonRendererProps {
  section: EducationSection;
  moduleTitle: string;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ section, moduleTitle }) => {
  const imageUrl = section.generatedImageUrl;
  const isGenerating = section.isGeneratingImage;
  const PREVIEW_WIDTH = 800; 
  const PREVIEW_HEIGHT = 1100; // Taller for better flow

  const renderBlock = (block: EducationContentBlock, idx: number) => {
    switch (block.block_type) {
      case 'example':
        return (
          <div key={idx} className="my-6 break-inside-avoid rounded-xl bg-blue-50 border border-blue-100 overflow-hidden shadow-sm">
            <div className="bg-blue-100/50 px-4 py-2 flex items-center gap-2 border-b border-blue-100">
              <Lightbulb className="w-4 h-4 text-blue-600" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-700">Real World Example</span>
            </div>
            <div className="p-5 text-sm text-slate-700 leading-relaxed font-serif">
              {block.content}
            </div>
          </div>
        );
      
      case 'historical_context':
        return (
          <div key={idx} className="my-6 break-inside-avoid rounded-xl bg-amber-50 border border-amber-100 overflow-hidden shadow-sm relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
               <History className="w-16 h-16 text-amber-900" />
            </div>
            <div className="p-5 relative z-10">
              <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-800 mb-3">
                <History className="w-4 h-4" /> Historical Context
              </h4>
              <p className="text-sm text-amber-900/80 leading-relaxed font-serif italic">
                "{block.content}"
              </p>
            </div>
          </div>
        );

      case 'code_snippet':
        return (
          <div key={idx} className="my-6 break-inside-avoid rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shadow-md">
            <div className="bg-slate-950 px-4 py-1.5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-mono text-slate-400">Syntax</span>
              </div>
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-slate-700" />
                <div className="w-2 h-2 rounded-full bg-slate-700" />
              </div>
            </div>
            <div className="p-4 overflow-x-auto">
              <pre className="text-xs font-mono text-emerald-50 leading-relaxed">
                {block.content}
              </pre>
            </div>
          </div>
        );

      case 'formula':
        return (
          <div key={idx} className="my-8 break-inside-avoid flex justify-center">
            <div className="bg-white px-8 py-6 rounded-xl border-2 border-slate-100 shadow-[4px_4px_0px_rgba(0,0,0,0.05)] min-w-[50%] text-center">
               <Calculator className="w-5 h-5 text-slate-300 mx-auto mb-2" />
               <div className="font-serif text-lg font-bold text-slate-800 tracking-wide">
                 {block.content}
               </div>
            </div>
          </div>
        );

      case 'critical_thinking':
        return (
          <div key={idx} className="my-6 break-inside-avoid pl-6 border-l-4 border-emerald-500 py-2">
             <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-700 mb-2">
                <BrainCircuit className="w-4 h-4" /> Analysis
             </h4>
             <p className="text-sm text-slate-700 italic font-medium leading-relaxed">
               {block.content}
             </p>
          </div>
        );

      case 'diagram_desc':
        // Usually hidden or used for generation, but if we display it:
        return (
          <div key={idx} className="my-4 p-3 bg-gray-50 rounded border border-gray-200 text-xs text-gray-500 flex gap-2 items-start italic">
             <ImageIcon className="w-4 h-4 shrink-0 mt-0.5" />
             <span>Visual Note: {block.content}</span>
          </div>
        );

      case 'theory':
      default:
        // Basic paragraph splitting
        return (
          <div key={idx} className="mb-6 text-[15px] font-serif leading-7 text-slate-800 text-justify">
            {block.content.split('\n').map((paragraph, pIdx) => (
              <p key={pIdx} className="mb-2">{paragraph}</p>
            ))}
          </div>
        );
    }
  };

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="education-page bg-white shadow-2xl relative shrink-0 flex flex-col overflow-hidden" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header - Modern Academic */}
        <header className="px-12 pt-12 pb-6 bg-white shrink-0">
            <div className="flex items-center gap-3 mb-6">
               <div className="h-px bg-slate-200 flex-1"></div>
               <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">{moduleTitle}</span>
               <div className="h-px bg-slate-200 flex-1"></div>
            </div>
            
            <h1 className="text-4xl font-serif font-bold text-slate-900 leading-tight mb-4 text-center">
              {section.title}
            </h1>

            {section.learning_goal && (
              <div className="bg-slate-50 rounded-lg p-4 flex gap-4 items-start border border-slate-100">
                 <div className="mt-1 p-1.5 bg-white rounded-md shadow-sm text-slate-400">
                    <GraduationCap className="w-4 h-4" />
                 </div>
                 <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Learning Objective</h3>
                    <p className="text-sm font-medium text-slate-700 leading-snug">{section.learning_goal}</p>
                 </div>
              </div>
            )}
        </header>

        {/* Two Column Layout for Content */}
        <div className="flex-1 px-12 pb-12 overflow-y-auto">
            
            {/* Featured Figure */}
            <figure className="mb-10 w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 shadow-inner group relative">
                {imageUrl ? (
                    <img src={imageUrl} className="w-full h-auto max-h-[400px] object-contain mix-blend-multiply" alt="Figure" />
                ) : isGenerating ? (
                    <div className="w-full h-64 flex flex-col items-center justify-center bg-slate-50 animate-pulse text-slate-400">
                        <Beaker className="w-12 h-12 mb-4 text-slate-300 animate-bounce" />
                        <span className="text-xs uppercase tracking-widest font-bold">Researching Visuals...</span>
                    </div>
                ) : (
                    <div className="w-full h-48 flex items-center justify-center text-slate-300">
                        <span className="text-xs font-mono uppercase border-2 border-dashed border-slate-200 p-4 rounded">Figure Area</span>
                    </div>
                )}
                
                {/* Caption Overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-slate-100 p-3 text-center">
                   <figcaption className="text-xs font-medium text-slate-600 flex items-center justify-center gap-2">
                      <span className="font-bold text-slate-900">Fig {section.section_number}.1</span> 
                      <span className="w-px h-3 bg-slate-300"></span>
                      {section.figure_caption || "Illustrative Diagram"}
                   </figcaption>
                </div>
            </figure>

            {/* Content Columns */}
            <div className="columns-1 md:columns-2 gap-10 [column-fill:_balance]">
                {section.content_blocks && section.content_blocks.map((block, idx) => renderBlock(block, idx))}
            </div>

            {/* Assessment Section at Bottom */}
            {section.activities && section.activities.length > 0 && (
                <div className="mt-12 pt-8 border-t-2 border-slate-100 break-inside-avoid">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-slate-900 text-white rounded-lg">
                           <Activity className="w-5 h-5" />
                        </div>
                        <h3 className="text-xl font-serif font-bold text-slate-900">Knowledge Check</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {section.activities.map((act, i) => (
                            <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start mb-3">
                                   <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded uppercase tracking-wider">
                                      {act.activity_type.replace('_', ' ')}
                                   </span>
                                   <span className="text-slate-300 font-serif text-2xl font-bold opacity-30">0{i+1}</span>
                                </div>
                                <p className="text-sm text-slate-800 font-medium leading-relaxed mb-4">
                                    {act.instruction}
                                </p>
                                {act.solution_key && (
                                  <div className="mt-auto pt-3 border-t border-slate-50">
                                    <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1 cursor-help group">
                                      <HelpCircle className="w-3 h-3" /> Answer Key
                                      <span className="hidden group-hover:inline-block ml-2 text-emerald-600 normal-case font-normal">
                                        {act.solution_key}
                                      </span>
                                    </div>
                                  </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>

        {/* Footer */}
        <div className="h-14 border-t border-slate-100 flex items-center justify-between px-12 bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-widest shrink-0">
            <span>{moduleTitle}</span>
            <span>{section.section_number}</span>
        </div>
      </div>
    </div>
  );
};
