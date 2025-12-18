
import React from 'react';
import { EducationSection } from '../../types';
import { BookOpen, Activity, Beaker, HelpCircle, GraduationCap, Quote, Code, Image as ImageIcon } from 'lucide-react';

interface LessonRendererProps {
  section: EducationSection;
  moduleTitle: string;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ section, moduleTitle }) => {
  const imageUrl = section.generatedImageUrl;
  const isGenerating = section.isGeneratingImage;
  const PREVIEW_WIDTH = 750; // Slightly wider for double column feel
  const PREVIEW_HEIGHT = 1000;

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
        className="education-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden border border-gray-200" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header - Academic Style */}
        <div className="h-20 border-b-2 border-slate-800 flex items-center justify-between px-10 bg-white shrink-0">
            <div className="flex flex-col">
                <span className="text-[10px] font-serif uppercase tracking-widest text-slate-500 mb-1">{moduleTitle}</span>
                <span className="font-serif font-bold text-xl text-slate-900 leading-none">{section.title}</span>
            </div>
            <div className="text-3xl font-black font-serif text-slate-200">
                {String(section.section_number).padStart(2, '0')}
            </div>
        </div>

        {/* Content Body - Multi Column */}
        <div className="flex-1 p-10 overflow-y-auto bg-white">
            
            {/* The Diagram / Figure (Hybrid Approach) */}
            <figure className="mb-8 w-full border border-slate-100 rounded-lg overflow-hidden bg-slate-50 p-2">
                {imageUrl ? (
                    <img src={imageUrl} className="w-full h-auto max-h-[350px] object-contain mix-blend-multiply" alt="Figure" />
                ) : isGenerating ? (
                    <div className="w-full h-48 flex flex-col items-center justify-center bg-slate-100 animate-pulse text-slate-400">
                        <ImageIcon className="w-8 h-8 mb-2 animate-bounce" />
                        <span className="text-xs uppercase tracking-widest font-bold">Drafting Diagram...</span>
                    </div>
                ) : (
                    <div className="w-full h-32 flex items-center justify-center text-slate-300 border-2 border-dashed border-slate-200 rounded">
                        <span className="text-xs font-mono">Figure Placeholder</span>
                    </div>
                )}
                <figcaption className="text-xs font-serif italic text-slate-500 mt-2 text-center border-t border-slate-100 pt-2">
                    {section.figure_caption || "Figure 1.1: Generated Diagram"}
                </figcaption>
            </figure>

            {/* Text Content */}
            <div className="columns-2 gap-8 text-justify">
                {/* Introduction / Learning Goal */}
                <div className="mb-6 break-inside-avoid">
                    <h3 className="font-sans font-bold text-xs uppercase text-slate-400 mb-2 tracking-widest">Learning Objective</h3>
                    <p className="font-serif text-sm font-medium text-slate-800 leading-relaxed border-l-2 border-blue-500 pl-3">
                        {section.learning_goal}
                    </p>
                </div>

                {/* Main Content Blocks */}
                {section.content_blocks && section.content_blocks.map((block, idx) => (
                    <div key={idx} className="mb-6 break-inside-avoid">
                        {block.block_type !== 'theory' && (
                            <div className="flex items-center gap-2 mb-1">
                                {renderIcon(block.block_type)}
                                <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">
                                    {block.block_type.replace('_', ' ')}
                                </span>
                            </div>
                        )}
                        
                        <div className={`text-sm font-serif leading-6 text-slate-700 ${
                            block.block_type === 'code_snippet' ? 'font-mono bg-slate-50 p-3 rounded border border-slate-100 text-xs' :
                            block.block_type === 'example' ? 'bg-blue-50 p-3 rounded border-l-2 border-blue-200 italic' :
                            ''
                        }`}>
                            {block.content}
                        </div>
                    </div>
                ))}

                {/* Activities */}
                {section.activities && section.activities.length > 0 && (
                    <div className="mt-8 break-inside-avoid bg-slate-50 p-4 rounded border border-slate-200">
                        <h4 className="font-sans font-bold text-xs uppercase text-slate-900 mb-3 flex items-center gap-2">
                            <Activity className="w-3 h-3" /> Assessment
                        </h4>
                        <div className="space-y-3">
                            {section.activities.map((act, i) => (
                                <div key={i} className="text-xs font-serif text-slate-700">
                                    <span className="font-bold mr-1">{i+1}.</span> {act.instruction}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* Footer */}
        <div className="h-10 border-t border-slate-100 flex items-center justify-center bg-white shrink-0">
            <span className="text-[10px] text-slate-400 font-serif">Page {section.section_number}</span>
        </div>
      </div>
    </div>
  );
};
