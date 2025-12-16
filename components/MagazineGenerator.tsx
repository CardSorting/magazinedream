import React, { useRef, useState } from 'react';
import { ImageAttachment, MagazineState, MagazinePage } from '../types';
import { generateMagazinePlan, generateProAsset } from '../services/gemini';
import { Button } from './ui/Button';
import { Upload, FileText, Image as ImageIcon, X, ChevronLeft, ChevronRight, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Loader2 } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'The Narrative', icon: FileText, desc: 'Input your source text' },
  { id: 2, title: 'The Visuals', icon: ImageIcon, desc: 'Upload imagery' },
  { id: 3, title: 'Production', icon: LayoutTemplate, desc: 'Generate layout' },
];

export const MagazineGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<MagazineState>({
    transcript: '',
    images: [],
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });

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
  };

  const handleGenerate = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      // 1. Generate the Text Plan
      const layoutPlan = await generateMagazinePlan(state.transcript, state.images);
      
      // Initialize with no images generated yet
      const pagesWithStatus = layoutPlan.pages.map(p => ({
        ...p,
        isGeneratingImage: true 
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...layoutPlan, pages: pagesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4); // Move to result view immediately

      // 2. Trigger Asset Generation for each page
      // We process them one by one or in small batches to be nice to the API
      pagesWithStatus.forEach((page, index) => {
        generatePageAsset(page, index);
      });

    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  const generatePageAsset = async (page: MagazinePage, index: number) => {
    try {
      // Determine Aspect Ratio based on layout
      let ratio: '3:4' | '16:9' | '4:3' = '3:4'; // default portrait
      if (page.type === 'spread' || page.layout === 'full-bleed') {
        ratio = '16:9'; // Wider for spreads/impact
      } else if (page.layout === 'inset') {
        ratio = '4:3';
      }

      // Generate using Nano Banana Pro
      const assetUrl = await generateProAsset(page.imagePrompt, ratio);

      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[index] = {
          ...newPages[index],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        return {
          ...prev,
          layout: { ...prev.layout, pages: newPages }
        };
      });

    } catch (error) {
      console.error(`Failed to generate asset for page ${index + 1}`, error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[index] = {
          ...newPages[index],
          isGeneratingImage: false, // Stop spinner even if failed
        };
        return {
          ...prev,
          layout: { ...prev.layout, pages: newPages }
        };
      });
    }
  };

  const goNext = () => {
    if (step === 1 && !state.transcript.trim()) return;
    setStep(prev => Math.min(prev + 1, 4));
  };

  const goBack = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  // --- RENDER STEPS ---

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

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">The Visuals</h2>
           <p className="text-gray-500 mt-1">Optional: Upload photography to influence the AI.</p>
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
          <Sparkles className="w-12 h-12 mb-3 text-emerald-500" />
          <span className="font-medium text-gray-900">Auto-Generation Enabled</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            If you don't upload images, "Nano Banana Pro" will generate bespoke photorealistic assets for every page automatically.
          </span>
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
            Next: Production <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
       <div className="text-center max-w-lg mx-auto py-8">
          <LayoutTemplate className="w-16 h-16 mx-auto text-magazine-800 mb-6" />
          <h2 className="text-3xl font-serif font-bold text-gray-900 mb-2">Ready to Publish?</h2>
          <p className="text-gray-600 mb-8">
            The AI will rewrite your text and <span className="text-emerald-700 font-bold">generate custom artwork</span> for every page using Nano Banana Pro.
          </p>

          <div className="bg-magazine-50 rounded-xl p-6 mb-8 text-left border border-magazine-200">
             <h3 className="font-sans text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">Production Manifest</h3>
             <div className="flex items-center gap-3 mb-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span className="text-gray-900 font-medium">Editor: Gemini 3 Pro (Plan & Copy)</span>
             </div>
             <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span className="text-gray-900 font-medium">Art Director: Nano Banana Pro (Visuals)</span>
             </div>
          </div>

          <div className="flex gap-4 justify-center">
             <Button variant="secondary" onClick={goBack} disabled={state.isGeneratingPlan}>
                Back
             </Button>
             <Button 
                onClick={handleGenerate} 
                isLoading={state.isGeneratingPlan}
                className="px-12 bg-gray-900 text-white"
             >
                Generate Issue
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

  const renderPage = (page: MagazinePage) => {
    // Styles based on layout type
    const isCover = page.type === 'cover';
    const isSplit = page.layout === 'split-half';
    const isFull = page.layout === 'full-bleed';

    return (
      <div key={page.pageNumber} className="bg-white shadow-xl rounded-sm overflow-hidden mb-12 border border-gray-200 min-h-[800px] flex flex-col md:flex-row relative group">
        
        {/* Folio */}
        <div className="absolute top-4 right-4 z-20 text-[10px] font-mono tracking-widest text-gray-400">
          P. {page.pageNumber.toString().padStart(2, '0')}
        </div>

        {/* --- VISUAL LAYER --- */}
        <div className={`relative overflow-hidden bg-gray-100 ${
          isCover ? 'w-full h-[600px] md:h-auto md:absolute md:inset-0' :
          isFull ? 'w-full h-[400px] md:h-[500px]' :
          isSplit ? 'md:w-1/2 min-h-[400px]' :
          'w-full h-64 md:h-80' // inset
        } ${isCover ? 'z-0' : 'z-0'}`}>
          
          {page.generatedImageUrl ? (
            <img 
              src={page.generatedImageUrl} 
              alt={page.imagePrompt}
              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 p-8 text-center bg-gray-50">
               {page.isGeneratingImage ? (
                  <>
                    <Loader2 className="w-8 h-8 animate-spin mb-3 text-emerald-600" />
                    <span className="text-xs font-mono uppercase tracking-widest animate-pulse">Painting Pixels...</span>
                  </>
               ) : (
                  <span className="text-xs font-mono">Image Generation Failed</span>
               )}
            </div>
          )}
          
          {/* Cover Overlay Gradient */}
          {isCover && <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />}
        </div>

        {/* --- CONTENT LAYER --- */}
        <div className={`relative p-8 md:p-12 flex flex-col justify-center ${
          isCover ? 'z-10 mt-auto h-full justify-end text-white w-full' : 
          isFull ? 'bg-white' :
          isSplit ? 'md:w-1/2 bg-white' :
          'bg-white'
        }`}>
           {/* Section Divider */}
           {!isCover && (
             <div className="w-8 h-1 bg-gray-900 mb-6" />
           )}

           {page.subtitle && (
             <span className={`text-xs font-bold uppercase tracking-[0.2em] mb-3 block ${isCover ? 'text-emerald-400' : 'text-emerald-700'}`}>
               {page.subtitle}
             </span>
           )}
           
           <h2 className={`font-serif font-bold leading-tight mb-6 ${
             isCover ? 'text-5xl md:text-7xl mb-4' : 'text-3xl md:text-4xl text-gray-900'
           }`}>
             {page.title}
           </h2>

           {page.content && (
             <div className={`prose max-w-none leading-relaxed font-serif ${
               isCover ? 'hidden' : 'text-gray-600 prose-p:mb-4'
             }`}>
               <p className="whitespace-pre-line">{page.content}</p>
             </div>
           )}

           {page.pullQuote && !isCover && (
             <blockquote className="mt-8 border-l-2 border-emerald-500 pl-6 italic text-xl font-serif text-gray-800">
               "{page.pullQuote}"
             </blockquote>
           )}
        </div>

      </div>
    );
  };

  const renderStep4 = () => (
    <div className="max-w-4xl mx-auto animate-in zoom-in-95 duration-500">
        
        <div className="flex justify-between items-center mb-8 sticky top-20 z-30 bg-white/90 backdrop-blur-sm p-4 rounded-lg border border-gray-100 shadow-sm">
           <div>
              <h2 className="font-bold text-gray-900 text-lg">{state.layout?.title}</h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest">{state.layout?.tagline}</p>
           </div>
           <Button variant="secondary" onClick={() => setStep(1)} className="text-xs h-9">
              Create New Issue
           </Button>
        </div>

        <div className="space-y-4">
           {state.layout?.pages.map(page => renderPage(page))}
        </div>

        <div className="text-center py-12 text-gray-400 text-sm font-mono uppercase tracking-widest">
           — End of Issue —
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
