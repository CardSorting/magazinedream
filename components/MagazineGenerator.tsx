import React, { useRef, useMemo, useState } from 'react';
import { ImageAttachment, MagazineState } from '../types';
import { generateMagazinePlan } from '../services/gemini';
import { Button } from './ui/Button';
import ReactMarkdown from 'react-markdown';
import { Upload, FileText, Image as ImageIcon, X, ChevronLeft, ChevronRight, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'The Narrative', icon: FileText, desc: 'Input your source text' },
  { id: 2, title: 'The Visuals', icon: ImageIcon, desc: 'Upload imagery' },
  { id: 3, title: 'Production', icon: LayoutTemplate, desc: 'Generate layout' },
];

export const MagazineGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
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
    if (coverIndex === index) {
         setCoverIndex(0);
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
      setStep(4); // Move to result view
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

  // Clean content for display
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

  const goNext = () => {
    if (step === 1 && !state.transcript.trim()) return;
    setStep(prev => Math.min(prev + 1, 4));
  };

  const goBack = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  // --- RENDER STEPS ---

  // STEP 1: TRANSCRIPT
  const renderStep1 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-4">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">The Narrative</h2>
           <p className="text-gray-500 mt-1">Paste your interview, article, or raw notes.</p>
        </div>
        <FileText className="w-8 h-8 text-magazine-300" />
      </div>
      <textarea
        className="w-full h-80 p-6 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none resize-none font-mono text-sm leading-relaxed"
        placeholder="Paste your content here..."
        value={state.transcript}
        onChange={(e) => setState(prev => ({ ...prev, transcript: e.target.value }))}
      />
      <div className="flex justify-end mt-6">
         <Button onClick={goNext} disabled={!state.transcript.trim()}>
            Next: Visuals <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  // STEP 2: IMAGES
  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">The Visuals</h2>
           <p className="text-gray-500 mt-1">Upload photography to anchor your story.</p>
        </div>
        <div className="text-right">
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4" /> Upload
          </Button>
        </div>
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
          className="border-2 border-dashed border-gray-300 rounded-lg h-64 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors"
        >
          <ImageIcon className="w-12 h-12 mb-3 text-magazine-300" />
          <span className="font-medium">Drop images here or click to browse</span>
          <span className="text-sm mt-2 text-gray-400">Optional — AI can generate placeholders if empty</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-2">
          {state.images.map((img, idx) => (
            <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden shadow-sm">
              <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              <button
                onClick={() => removeImage(idx)}
                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="aspect-square rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 hover:border-magazine-300 transition-all"
          >
             <Upload className="w-6 h-6 mb-1" />
             <span className="text-xs font-medium">Add More</span>
          </div>
        </div>
      )}

      <div className="flex justify-between mt-8">
         <Button variant="secondary" onClick={goBack}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={goNext}>
            Next: Review <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  // STEP 3: REVIEW
  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
       <div className="text-center max-w-lg mx-auto py-8">
          <LayoutTemplate className="w-16 h-16 mx-auto text-magazine-800 mb-6" />
          <h2 className="text-3xl font-serif font-bold text-gray-900 mb-2">Ready to Publish?</h2>
          <p className="text-gray-600 mb-8">
            The AI will now analyze <span className="font-bold">{state.transcript.split(' ').length} words</span> and <span className="font-bold">{state.images.length} images</span> to construct your editorial plan.
          </p>

          <div className="bg-magazine-50 rounded-xl p-6 mb-8 text-left border border-magazine-200">
             <h3 className="font-sans text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">Manifest</h3>
             <div className="flex items-center gap-3 mb-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span className="text-gray-900 font-medium">Transcript Loaded</span>
             </div>
             <div className="flex items-center gap-3">
                {state.images.length > 0 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
                )}
                <span className="text-gray-900 font-medium">
                    {state.images.length > 0 ? `${state.images.length} Visual Assets Ready` : 'No Custom Visuals (AI will generate)'}
                </span>
             </div>
          </div>

          <div className="flex gap-4 justify-center">
             <Button variant="secondary" onClick={goBack} disabled={state.isGenerating}>
                Back
             </Button>
             <Button 
                onClick={handleGenerate} 
                isLoading={state.isGenerating}
                className="px-12"
             >
                Generate Layout
             </Button>
          </div>
          {state.error && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">
              {state.error}
            </div>
          )}
       </div>
    </div>
  );

  // STEP 4: RESULT
  const renderStep4 = () => (
    <div className="bg-white p-0 rounded-xl shadow-2xl border border-magazine-200 overflow-hidden flex flex-col md:flex-row h-[800px] animate-in zoom-in-95 duration-500">
        {/* LEFT: COVER VIEW */}
        <div className="md:w-5/12 relative bg-gray-900 h-full group">
            {state.images.length > 0 && state.images[coverIndex] ? (
                <img 
                    src={state.images[coverIndex].previewUrl} 
                    alt="Cover"
                    className="w-full h-full object-cover opacity-85"
                />
            ) : (
                <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                    <span className="text-white/20 font-serif text-4xl">NO IMAGE</span>
                </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
            
            <div className="absolute top-12 left-0 right-0 text-center px-8">
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-white tracking-tight mb-3 uppercase drop-shadow-lg leading-tight">
                    {title}
                </h1>
                <p className="font-sans text-white/90 tracking-[0.3em] text-xs font-semibold uppercase border-t border-b border-white/30 py-2 inline-block">
                    {tagline}
                </p>
            </div>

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

            {state.images.length > 1 && (
                <>
                    <button onClick={prevCover} className="absolute left-2 top-1/2 bg-white/10 p-2 rounded-full text-white hover:bg-white/30 transition-all opacity-0 group-hover:opacity-100">
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button onClick={nextCover} className="absolute right-2 top-1/2 bg-white/10 p-2 rounded-full text-white hover:bg-white/30 transition-all opacity-0 group-hover:opacity-100">
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </>
            )}
        </div>

        {/* RIGHT: CONTENT PLAN */}
        <div className="md:w-7/12 bg-white h-full overflow-y-auto custom-scrollbar flex flex-col relative">
            <div className="sticky top-0 bg-white/95 backdrop-blur z-10 px-8 py-6 border-b border-gray-100 flex justify-between items-center">
                 <h3 className="font-sans text-xs font-bold uppercase tracking-widest text-gray-400">Editorial Plan</h3>
                 <Button variant="secondary" onClick={() => setStep(1)} className="text-xs py-1 px-3 h-8">
                    Start Over
                 </Button>
            </div>
            
            <div className="p-8 prose prose-stone max-w-none">
                <ReactMarkdown 
                    components={{
                    h1: ({node, ...props}) => <h1 className="font-serif text-3xl font-bold mb-4 text-gray-900 mt-8" {...props} />,
                    h2: ({node, ...props}) => <h2 className="font-serif text-xl font-semibold mt-6 mb-3 text-gray-800" {...props} />,
                    h3: ({node, ...props}) => <h3 className="font-sans text-xs font-bold uppercase tracking-widest mt-10 mb-2 text-gray-500 border-t pt-4" {...props} />,
                    strong: ({node, ...props}) => <strong className="font-semibold text-gray-900" {...props} />,
                    }}
                >
                    {displayContent}
                </ReactMarkdown>
            </div>
        </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto">
      
      {/* STEPPER HEADER */}
      {step < 4 && (
        <div className="mb-12">
            <div className="flex justify-between items-center relative">
                {/* Connector Line */}
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-200 -z-10" />
                
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent">
                            <div 
                                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                                    isActive ? 'bg-gray-900 border-gray-900 text-white scale-110' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-300 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-2 text-sm font-medium ${isActive ? 'text-gray-900' : 'text-gray-500'}`}>
                                {s.title}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
      )}

      {/* ACTIVE STEP CONTENT */}
      <div className="min-h-[500px]">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </div>
    </div>
  );
};