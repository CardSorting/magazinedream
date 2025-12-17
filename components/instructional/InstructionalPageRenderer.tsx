
import React from 'react';
import { InstructionalPage, InstructionalMetadata } from '../../types';
import { AlertTriangle, Wrench, ChevronRight, FileText, Settings } from 'lucide-react';

interface InstructionalPageRendererProps {
  page: InstructionalPage;
  metadata: InstructionalMetadata;
}

export const InstructionalPageRenderer: React.FC<InstructionalPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
  // A4 Ratio
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 850;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="instructional-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden border border-gray-300" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Header */}
        <div className="h-16 border-b-2 border-black flex items-center justify-between px-8 bg-gray-50">
            <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">{metadata.title}</span>
                <span className="font-mono font-bold text-lg leading-none">{page.title}</span>
            </div>
            <div className="text-2xl font-black font-mono text-gray-300">
                {String(page.page_number).padStart(2, '0')}
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col">
            
            {/* Visual Diagram Area (Top Half) */}
            <div className="h-[55%] relative bg-white border-b border-gray-200 p-8 flex items-center justify-center overflow-hidden group">
                {imageUrl ? (
                    <img 
                        src={imageUrl} 
                        className="max-w-full max-h-full object-contain mix-blend-multiply" 
                        alt={`Diagram for ${page.title}`} 
                    />
                ) : isGenerating ? (
                    <div className="flex flex-col items-center justify-center w-full h-full animate-pulse">
                       <div className="w-32 h-32 border-4 border-gray-200 rounded-lg flex items-center justify-center mb-4">
                          <Settings className="w-12 h-12 text-gray-300 animate-spin-slow" />
                       </div>
                       <div className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">
                          Drafting Blueprint...
                       </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-gray-300">
                        <FileText className="w-16 h-16 mb-4 opacity-20" />
                        <span className="font-mono text-xs uppercase tracking-widest">Figure {page.page_number}.1 Pending</span>
                    </div>
                )}
            </div>

            {/* Steps & Tools (Bottom Half) */}
            <div className="flex-1 bg-white p-8 flex gap-8">
                
                {/* Steps List */}
                <div className="flex-1 space-y-4">
                    {page.steps && page.steps.map((step, idx) => (
                        <div key={idx} className="flex gap-3">
                            <div className="shrink-0 w-6 h-6 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold font-mono">
                                {step.step_number}
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 leading-snug">{step.instruction}</p>
                                {step.warning && (
                                    <div className="mt-1 flex items-start gap-1 text-xs text-amber-600 font-bold">
                                        <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                                        {step.warning}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Sidebar (Tools) */}
                {page.tools_needed && page.tools_needed.length > 0 && (
                    <div className="w-32 shrink-0 border-l border-gray-200 pl-4">
                        <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                            <Wrench className="w-3 h-3" /> Tools
                        </div>
                        <ul className="space-y-2">
                            {page.tools_needed.map((tool, i) => (
                                <li key={i} className="text-xs text-gray-700 font-mono flex items-start gap-1">
                                    <ChevronRight className="w-3 h-3 shrink-0 text-gray-300" />
                                    {tool}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};
