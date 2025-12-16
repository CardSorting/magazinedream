import React, { useRef, useState } from 'react';
import { ImageAttachment, MagazineState, MagazinePage } from '../types';
import { generateMagazinePlan, generateProAsset } from '../services/gemini';
import { Button } from './ui/Button';
import { Upload, FileText, Image as ImageIcon, X, ChevronLeft, ChevronRight, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Loader2, Download, Printer } from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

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
  const [isExporting, setIsExporting] = useState(false);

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
      // Magazine standard is ~3:4 (Portrait)
      // Spreads are ~16:9 (Landscape)
      // We force 3:4 for almost everything to ensure vertical coverage for 17:22 pages
      let ratio: '3:4' | '16:9' | '4:3' = '3:4'; 
      
      if (page.type === 'spread' || page.layout === 'full-bleed') {
        // If it's a spread, we might want wide, but if it's a single page full bleed, 
        // it needs to be vertical 3:4 to cover the page.
        // Let's assume 'spread' in our data model implies a double-page, which we render as one wide block?
        // Actually, our rendering is page-by-page. So even a spread is usually split.
        // However, to be safe and avoid square/landscape images on vertical pages, we default to 3:4.
        
        if (page.type === 'spread') {
             ratio = '16:9';
        } else {
             ratio = '3:4';
        }
      } 
      // For insets, 4:3 (landscape) or 3:4 (portrait) are both fine, 
      // but let's stick to 3:4 to match the user's "vertical" expectation unless explicitly wide.
      else if (page.layout === 'inset') {
        ratio = '3:4'; 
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

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'in',
        format: [8.5, 11] // Standard US Letter (Matches 17:22 ratio)
      });

      const pages = document.querySelectorAll('.magazine-page');
      
      for (let i = 0; i < pages.length; i++) {
        const pageElement = pages[i] as HTMLElement;
        
        // Use html2canvas to capture the visual fidelity
        const canvas = await html2canvas(pageElement, {
          scale: 2, // Higher scale for better quality
          useCORS: true, // Allow cross-origin images (base64 works fine)
          logging: false
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        
        if (i > 0) doc.addPage();
        
        // Add image to PDF filling the 8.5x11 page
        doc.addImage(imgData, 'JPEG', 0, 0, 8.5, 11);
      }

      doc.save(`${state.layout?.title.replace(/\s+/g, '-').toLowerCase() || 'magazine'}-issue.pdf`);
    } catch (error) {
      console.error('PDF Generation failed', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsExporting(false);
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
    const isText = page.layout === 'text-only';
    
    // Determine the flex layout for the page content
    let layoutClass = "flex flex-col";
    if (isSplit) layoutClass = "grid grid-cols-2 h-full";
    if (isText) layoutClass = "p-16 h-full";
    if (isFull) layoutClass = "relative h-full";
    if (isCover) layoutClass = "relative h-full flex flex-col justify-end p-12";

    return (
      <div key={page.pageNumber} className="w-full flex justify-center mb-16">
        {/* Page Container - Enforced 17:22 Aspect Ratio (Matches US Letter 8.5x11) */}
        {/* We use a fixed width for preview and calculate height based on 17/22 ratio (approx 0.77 width/height) */}
        {/* Or we can use aspect-ratio css property if supported, fallback to padding hack or fixed dimensions */}
        {/* 17:22 = 1:1.294. Let's use fixed dimensions for predictable PDF generation: 816px x 1056px (96dpi * 8.5x11) */}
        
        <div 
          className="magazine-page bg-white shadow-xl overflow-hidden relative shrink-0" 
          style={{ width: '816px', height: '1056px' }} // Standard web representation of US Letter
        >
          
          {/* Folio */}
          <div className={`absolute top-8 right-8 z-30 text-[10px] font-mono tracking-widest ${isCover ? 'text-white/80' : 'text-gray-400'}`}>
            {state.layout?.title} | P. {page.pageNumber.toString().padStart(2, '0')}
          </div>

          {/* PAGE CONTENT RENDERING */}
          <div className="w-full h-full">
            
            {/* COVER LAYOUT */}
            {isCover && (
              <>
                <div className="absolute inset-0 z-0">
                  {page.generatedImageUrl ? (
                    <img src={page.generatedImageUrl} className="w-full h-full object-cover" alt="Cover" />
                  ) : <div className="w-full h-full bg-gray-100 animate-pulse" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
                </div>
                <div className="relative z-10 text-white">
                  <h1 className="font-serif text-8xl font-bold uppercase tracking-tight mb-4 leading-none">{state.layout?.title}</h1>
                  <div className="h-1 w-24 bg-emerald-500 mb-6"></div>
                  <h2 className="font-sans text-xl tracking-[0.3em] font-light uppercase mb-8">{state.layout?.tagline}</h2>
                  <div className="max-w-md">
                     <p className="font-serif text-3xl leading-tight italic">{page.title}</p>
                  </div>
                </div>
              </>
            )}

            {/* SPLIT LAYOUT */}
            {isSplit && (
               <div className="grid grid-cols-2 h-full">
                  <div className="relative h-full bg-gray-100">
                    {page.generatedImageUrl ? (
                       <img src={page.generatedImageUrl} className="w-full h-full object-cover" alt="Visual" />
                    ) : <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-300">Generating...</div>}
                  </div>
                  <div className="p-12 flex flex-col justify-center bg-white">
                     <span className="text-emerald-700 font-bold text-xs uppercase tracking-widest mb-4">{page.subtitle || 'Feature'}</span>
                     <h2 className="font-serif text-4xl font-bold text-gray-900 mb-6 leading-tight">{page.title}</h2>
                     <div className="prose prose-sm font-serif text-gray-600 leading-relaxed whitespace-pre-line">
                       {page.content}
                     </div>
                  </div>
               </div>
            )}

            {/* FULL BLEED LAYOUT */}
            {isFull && (
              <div className="relative h-full">
                 <div className="h-[60%] w-full relative bg-gray-100">
                    {page.generatedImageUrl ? (
                       <img src={page.generatedImageUrl} className="w-full h-full object-cover" alt="Visual" />
                    ) : <div className="w-full h-full bg-gray-100" />}
                 </div>
                 <div className="h-[40%] p-12 bg-white flex flex-col">
                    <h2 className="font-serif text-4xl font-bold text-gray-900 mb-4">{page.title}</h2>
                    <div className="columns-2 gap-8 prose prose-sm font-serif text-gray-600 leading-relaxed h-full overflow-hidden">
                       {page.content}
                    </div>
                 </div>
              </div>
            )}

            {/* INSET/TEXT LAYOUT */}
            {(page.layout === 'inset' || isText) && (
               <div className="p-16 h-full flex flex-col bg-white">
                  <h2 className="font-serif text-5xl font-bold text-gray-900 mb-8 border-b-4 border-gray-900 pb-4">{page.title}</h2>
                  
                  <div className="flex-1 flex gap-8">
                     <div className="flex-1 text-lg font-serif leading-relaxed text-gray-700 whitespace-pre-line">
                       {/* Drop cap logic */}
                       <span className="float-left text-7xl font-bold font-serif leading-[0.8] mr-3 mt-[-4px] text-gray-900">
                         {page.content.charAt(0)}
                       </span>
                       {page.content.substring(1)}
                       
                       {page.pullQuote && (
                         <blockquote className="my-8 border-l-4 border-emerald-500 pl-6 italic text-2xl text-gray-800 font-serif leading-tight">
                           "{page.pullQuote}"
                         </blockquote>
                       )}
                     </div>
                     
                     {page.layout === 'inset' && (
                       <div className="w-1/3 pt-4">
                          <div className="aspect-[3/4] bg-gray-100 w-full mb-4">
                            {page.generatedImageUrl && (
                              <img src={page.generatedImageUrl} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all" alt="Detail" />
                            )}
                          </div>
                          <p className="text-[10px] uppercase tracking-widest text-gray-400 border-t pt-2">
                             Fig 1.1 — {page.imagePrompt.substring(0, 30)}...
                          </p>
                       </div>
                     )}
                  </div>
               </div>
            )}

          </div>
        </div>
      </div>
    );
  };

  const renderStep4 = () => (
    <div className="max-w-6xl mx-auto animate-in zoom-in-95 duration-500">
        
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 sticky top-5 z-40 bg-white/90 backdrop-blur-md p-4 rounded-xl border border-gray-100 shadow-lg">
           <div className="mb-4 md:mb-0">
              <h2 className="font-bold text-gray-900 text-lg">{state.layout?.title}</h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest">{state.layout?.tagline}</p>
           </div>
           
           <div className="flex gap-3">
             <Button variant="outline" onClick={() => setStep(1)} className="text-xs h-10">
                New Issue
             </Button>
             <Button 
                onClick={handleExportPDF} 
                disabled={isExporting}
                isLoading={isExporting}
                className="bg-emerald-900 hover:bg-emerald-800 text-white h-10 text-xs shadow-md"
             >
                <Download className="w-4 h-4" />
                Export KDP (PDF)
             </Button>
           </div>
        </div>

        <div className="bg-gray-100 py-12 rounded-xl overflow-x-auto">
           {state.layout?.pages.map(page => renderPage(page))}
        </div>

        <div className="text-center py-12 text-gray-400 text-sm font-mono uppercase tracking-widest">
           — End of Issue —
        </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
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
