import React, { useRef, useMemo } from 'react';
import { ImageAttachment, MagazineState } from '../types';
import { generateMagazinePlan } from '../services/gemini';
import { Button } from './ui/Button';
import ReactMarkdown from 'react-markdown';
import { Upload, FileText, Image as ImageIcon, X, ChevronLeft, ChevronRight, LayoutTemplate } from 'lucide-react';

export const MagazineGenerator: React.FC = () => {
  const [state, setState] = React.useState<MagazineState>({
    transcript: '',
    images: [],
    isGenerating: false,
    result: null,
    error: null,
  });

  const [coverIndex, setCoverIndex] = React.useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      const files: File[] = Array.from(fileList);
      const newImages: ImageAttachment[] = [];
      let processedCount = 0;

      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            newImages.push({
              file,
              previewUrl: reader.result,
              base64: reader.result,
              mimeType: file.type,
            });
          }
          
          processedCount++;
          
          if (processedCount === files.length) {
            setState((prev) => ({
              ...prev,
              images: [...prev.images, ...newImages],
            }));
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setState((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
    // Adjust cover index if needed to prevent out of bounds or shift
    if (coverIndex === index) {
         setCoverIndex(0); // Reset to first if current cover is deleted
    } else if (coverIndex > index) {
         setCoverIndex(prev => prev - 1);
    }
  };

  const handleGenerate = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGenerating: true, error: null, result: null }));
    setCoverIndex(0);

    try {
      const result = await generateMagazinePlan(state.transcript, state.images);
      setState(prev => ({ ...prev, result, isGenerating: false }));
    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGenerating: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  // Extract metadata for the cover
  const { title, tagline } = useMemo(() => {
    if (!state.result) return { title: '', tagline: '' };
    const titleMatch = state.result.match(/# MAGAZINE TITLE:\s*(.*)/);
    const taglineMatch = state.result.match(/## TAGLINE:\s*(.*)/);
    return {
        title: titleMatch ? titleMatch[1].trim() : 'MAGAZINE',
        tagline: taglineMatch ? taglineMatch[1].trim() : 'Editorial Edition'
    };
  }, [state.result]);

  // Clean content for display (remove metadata headers)
  const displayContent = useMemo(() => {
    if (!state.result) return '';
    return state.result
        .replace(/# MAGAZINE TITLE:.*\n?/, '')
        .replace(/## TAGLINE:.*\n?/, '')
        .replace(/\*\*ESTIMATED PAGE COUNT:\*\*.*\n?/, '')
        .replace(/\*\*OVERALL TONE:\*\*.*\n?/, '');
  }, [state.result]);

  const nextCover = () => {
    if (state.images.length === 0) return;
    setCoverIndex((prev) => (prev + 1) % state.images.length);
  };

  const prevCover = () => {
    if (state.images.length === 0) return;
    setCoverIndex((prev) => (prev - 1 + state.images.length) % state.images.length);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="space-y-6">
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-magazine-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-serif font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-500" />
                Transcript
              </h2>
            </div>
            <textarea
              className="w-full h-64 p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none resize-none font-mono text-sm"
              placeholder="Paste your interview transcript, essay, or raw notes here..."
              value={state.transcript}
              onChange={(e) => setState(prev => ({ ...prev, transcript: e.target.value }))}
            />
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-magazine-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-serif font-semibold text-gray-900 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-gray-500" />
                Visual Assets
              </h2>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                Add Images
              </button>
            </div>
            
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              multiple
              accept="image/*"
              onChange={handleFileChange}
            />

            {state.images.length === 0 ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg h-32 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <Upload className="w-8 h-8 mb-2" />
                <span>Click to upload narrative imagery</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-2">
                {state.images.map((img, idx) => (
                  <div key={idx} className="relative group aspect-square">
                    <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover rounded-md" />
                    <button
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button 
            onClick={handleGenerate} 
            isLoading={state.isGenerating}
            className="w-full text-lg shadow-lg hover:shadow-xl transform transition-transform active:scale-[0.98]"
          >
            Generate Editorial Plan
          </Button>
          
          {state.error && (
            <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm">
              {state.error}
            </div>
          )}
        </div>

        {/* Right Column: Output */}
        <div className="bg-white p-8 rounded-xl shadow-lg border border-magazine-200 min-h-[800px] overflow-hidden flex flex-col">
           {state.result ? (
            <div className="flex flex-col h-full overflow-hidden">
                {/* Magazine Cover Preview */}
                <div className="relative aspect-[3/4] w-full bg-gray-900 rounded-lg shadow-2xl overflow-hidden mb-8 shrink-0 group">
                    {state.images.length > 0 && state.images[coverIndex] ? (
                       <img 
                         src={state.images[coverIndex].previewUrl} 
                         alt="Cover"
                         className="w-full h-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-105"
                       />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                            <span className="text-white/20 font-serif text-4xl">NO IMAGE</span>
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
                    
                    {/* Masthead */}
                    <div className="absolute top-12 left-0 right-0 text-center px-8">
                       <h1 className="font-serif text-5xl md:text-6xl font-bold text-white tracking-tight mb-3 uppercase drop-shadow-lg leading-tight">
                           {title}
                       </h1>
                       <p className="font-sans text-white/90 tracking-[0.3em] text-xs md:text-sm font-semibold uppercase border-t border-b border-white/30 py-2 inline-block">
                           {tagline}
                       </p>
                    </div>

                    {/* Footer Info */}
                    <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end text-white/70 font-mono text-[10px] tracking-widest uppercase">
                        <div className="flex flex-col gap-1">
                            <span>Issue 01</span>
                            <span>Vol. 01</span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                            <span>{new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                            <span>U.S. $15.99</span>
                        </div>
                    </div>

                    {/* Image Controls */}
                    {state.images.length > 1 && (
                        <>
                            <button 
                                onClick={(e) => { e.stopPropagation(); prevCover(); }} 
                                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/30 p-2 rounded-full text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 transform hover:scale-110"
                                title="Previous visual hook"
                            >
                                <ChevronLeft className="w-6 h-6" />
                            </button>
                            <button 
                                onClick={(e) => { e.stopPropagation(); nextCover(); }} 
                                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/30 p-2 rounded-full text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 transform hover:scale-110"
                                title="Next visual hook"
                            >
                                <ChevronRight className="w-6 h-6" />
                            </button>
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
                                {state.images.map((_, idx) => (
                                    <div 
                                        key={idx} 
                                        className={`w-1.5 h-1.5 rounded-full shadow-sm transition-all ${idx === coverIndex ? 'bg-white scale-125' : 'bg-white/40'}`} 
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* Editorial Plan Content */}
                <div className="prose prose-stone prose-lg max-w-none overflow-y-auto pr-2 custom-scrollbar flex-1">
                   <div className="font-serif border-b-2 border-black pb-4 mb-6 sticky top-0 bg-white/95 backdrop-blur-sm z-10 pt-2">
                      <span className="text-xs font-bold tracking-widest uppercase text-gray-400 block mb-1">In This Issue</span>
                      <h3 className="text-lg font-bold text-gray-900 m-0">Table of Contents & Layout Plan</h3>
                   </div>
                   <ReactMarkdown 
                     components={{
                       h1: ({node, ...props}) => <h1 className="font-serif text-3xl font-bold mb-4 text-gray-900 mt-8" {...props} />,
                       h2: ({node, ...props}) => <h2 className="font-serif text-xl font-semibold mt-6 mb-3 text-gray-800" {...props} />,
                       h3: ({node, ...props}) => <h3 className="font-sans text-xs font-bold uppercase tracking-widest mt-10 mb-2 text-gray-500 border-t pt-4" {...props} />,
                       strong: ({node, ...props}) => <strong className="font-semibold text-gray-900" {...props} />,
                       ul: ({node, ...props}) => <ul className="list-none space-y-2 pl-0 my-4" {...props} />,
                       li: ({node, ...props}) => <li className="pl-4 border-l-2 border-gray-200 text-gray-700" {...props} />,
                       p: ({node, ...props}) => <p className="leading-relaxed text-gray-600 mb-4" {...props} />,
                     }}
                   >
                     {displayContent}
                   </ReactMarkdown>
                </div>
            </div>
           ) : (
             <div className="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-4">
               {state.isGenerating ? (
                  <div className="text-center">
                    <p className="font-serif text-xl text-gray-800 animate-pulse">Thinking deeply...</p>
                    <p className="text-sm mt-2">Analyzing narrative arc & visual semantics</p>
                  </div>
               ) : (
                 <>
                  <div className="w-16 h-16 bg-magazine-100 rounded-full flex items-center justify-center mb-4">
                    <LayoutTemplate className="w-8 h-8 text-magazine-300" />
                  </div>
                  <p className="font-serif text-lg">Your editorial plan will appear here.</p>
                 </>
               )}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};