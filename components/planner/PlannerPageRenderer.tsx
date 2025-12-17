
import React from 'react';
import { PlannerPage, PlannerMetadata } from '../../types';
import { CheckSquare, Layout, CalendarDays, ClipboardList, Download, PenTool } from 'lucide-react';

interface PlannerPageRendererProps {
  page: PlannerPage;
  metadata: PlannerMetadata;
}

export const PlannerPageRenderer: React.FC<PlannerPageRendererProps> = ({ page, metadata }) => {
  const imageUrl = page.generatedImageUrl;
  const isGenerating = page.isGeneratingImage;
  // A4 / Letter Ratio
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 850;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="planner-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden border border-gray-200" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-white group flex flex-col">
             {imageUrl ? (
                <div className="flex-1 p-0 flex items-center justify-center bg-gray-50">
                    <img 
                        src={imageUrl} 
                        className="w-full h-full object-contain" 
                        alt={`Planner Page - ${page.title}`} 
                    />
                </div>
             ) : isGenerating ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white animate-pulse">
                   <div className="w-full h-8 bg-gray-100 rounded mb-8"></div>
                   <div className="w-full grid grid-cols-2 gap-6 mb-6">
                      <div className="h-32 bg-gray-100 rounded"></div>
                      <div className="h-32 bg-gray-100 rounded"></div>
                   </div>
                   <div className="w-full h-48 bg-gray-100 rounded mb-6"></div>
                   <div className="w-full h-24 bg-gray-100 rounded"></div>
                   <div className="mt-8 flex items-center gap-2 text-gray-400 text-xs uppercase tracking-widest font-medium">
                      <PenTool className="w-4 h-4 animate-bounce" />
                      Structuring Layout...
                   </div>
                </div>
             ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-gray-300 space-y-6">
                   <div className="grid grid-cols-2 gap-4 opacity-20">
                      <div className="w-24 h-32 border-2 border-dashed border-gray-400 rounded"></div>
                      <div className="w-24 h-32 border-2 border-dashed border-gray-400 rounded"></div>
                      <div className="w-24 h-32 border-2 border-dashed border-gray-400 rounded"></div>
                      <div className="w-24 h-32 border-2 border-dashed border-gray-400 rounded"></div>
                   </div>
                   <div className="text-sm font-sans font-medium uppercase tracking-widest">
                      Drafting Layout...
                   </div>
                </div>
             )}
             
             {/* Hover Overlay with Section Info */}
             {imageUrl && page.sections && page.sections.length > 0 && (
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm p-4 rounded-lg shadow-lg border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Layout className="w-3 h-3" /> Page Structure
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                        {page.sections.map((section, i) => (
                            <div key={i} className="flex items-start gap-2">
                                <div className="mt-0.5 text-blue-500">
                                    {section.type === 'list' && <ClipboardList className="w-3 h-3" />}
                                    {section.type === 'tracker' && <CheckSquare className="w-3 h-3" />}
                                    {section.type === 'schedule' && <CalendarDays className="w-3 h-3" />}
                                    {section.type === 'grid' && <Layout className="w-3 h-3" />}
                                </div>
                                <div>
                                    <span className="text-xs font-bold text-gray-800 block">{section.title}</span>
                                    <span className="text-[10px] text-gray-500 leading-tight block">{section.description}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
             )}

             {/* Download Button */}
             {imageUrl && (
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a 
                        href={imageUrl} 
                        download={`planner-${page.title.replace(/\s+/g, '-').toLowerCase()}.png`}
                        className="bg-black/80 text-white p-2.5 rounded-full flex items-center justify-center hover:bg-black shadow-lg"
                        title="Download Page"
                    >
                        <Download className="w-4 h-4" />
                    </a>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};
