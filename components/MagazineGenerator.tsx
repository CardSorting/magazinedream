import React, { useRef, useState } from 'react';
import { ImageAttachment, MagazineState, MagazinePage } from '../types';
import { generateMagazinePlan, generateProAsset } from '../services/gemini';
import { Button } from './ui/Button';
import { Upload, FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X } from 'lucide-react';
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
      // 1. Generate the Magazine Artifact (JSON Plan)
      const artifact = await generateMagazinePlan(state.transcript, state.images);
      
      // Initialize with no images generated yet
      const pagesWithStatus = artifact.pages.map(p => ({
        ...p,
        isGeneratingImage: true 
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, pages: pagesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4); // Move to result view immediately

      // 2. Trigger Asset Generation for each page
      // We process them one by one to avoid rate limits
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
      // Use the prompt from the first image in the array
      // Fallback to page title if no image instruction exists (though schema requires it)
      const prompt = page.images[0]?.image_reference || `Artistic editorial image for ${page.title}`;
      
      // FORCE 3:4 Aspect Ratio for all images to align with user requirement and tall page geometry
      const ratio: '3:4' = '3:4'; 

      // Generate using Nano Banana Pro
      const assetUrl = await generateProAsset(prompt, ratio);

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
      // KDP Spec: 1200x1920px (Portrait)
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [1200, 1920] 
      });

      const pages = document.querySelectorAll('.magazine-page');
      
      for (let i = 0; i < pages.length; i++) {
        const pageElement = pages[i] as HTMLElement;
        
        // Render scale: The DOM element is 600px wide (preview).
        // We need 1200px wide output. Scale = 2.
        const canvas = await html2canvas(pageElement, {
          scale: 2, 
          useCORS: true, 
          logging: false,
          width: 600, 
          height: 960
        });

        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        
        if (i > 0) doc.addPage();
        
        // Add image to PDF filling the 1200x1920 page exactly
        doc.addImage(imgData, 'JPEG', 0, 0, 1200, 1920);
      }

      doc.save(`${state.layout?.metadata.title.replace(/\s+/g, '-').toLowerCase() || 'magazine'}-issue.pdf`);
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
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
           <LayoutTemplate className="w-10 h-10 text-gray-900" />
        </div>
        
        <h2 className="text-3xl font-serif font-bold text-gray-900 mb-4">Ready to Publish?</h2>
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          We have your narrative and {state.images.length} visual assets. The AI Editor will now structure your magazine, write headlines, and generate missing visuals.
        </p>

        {state.error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-8 text-sm max-w-md mx-auto">
              {state.error}
            </div>
        )}

        <div className="flex justify-center gap-4">
           <Button variant="secondary" onClick={goBack}>
              <ArrowLeft className="w-4 h-4" /> Review
           </Button>
           <Button 
             onClick={handleGenerate} 
             isLoading={state.isGeneratingPlan}
             className="px-8"
           >
              <Sparkles className="w-4 h-4" /> Generate Magazine
           </Button>
        </div>
      </div>
    </div>
  );

  const renderPage = (page: MagazinePage) => {
    // Map new schema types to layout logic
    const isCover = page.page_type === 'Cover';
    
    // Determine layout based on the primary image's requested placement
    const primaryPlacement = page.images[0]?.placement || 'inset';
    
    // Logic for layout selection
    const isSplit = primaryPlacement === 'half';
    const isFull = primaryPlacement === 'full-bleed';
    const isInset = primaryPlacement === 'inset' || primaryPlacement === 'collage'; // Treat collage as inset for now
    
    // KDP Page Dimensions
    const PREVIEW_WIDTH = 600;
    const PREVIEW_HEIGHT = 960;

    // Helper to get image URL safely
    const imageUrl = page.generatedImageUrl;
    const imageStatus = page.isGeneratingImage ? 'Generating AI Asset...' : 'Missing Visual';

    // Extract captions/quotes
    const caption = page.captions?.[0] || page.images[0]?.editorial_rationale || 'Fig. 1';
    const quote = page.pull_quotes?.[0];

    return (
      <div key={page.page_number} className="w-full flex justify-center mb-16">
        <div 
          className="magazine-page bg-white shadow-xl overflow-hidden relative shrink-0" 
          style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
        >
          
          {/* Folio */}
          <div className={`absolute top-6 right-8 z-30 text-[10px] font-mono tracking-widest ${isCover ? 'text-white/80' : 'text-gray-400'}`}>
            {state.layout?.metadata.title} | P. {page.page_number.toString().padStart(2, '0')}
          </div>

          {/* PAGE CONTENT RENDERING */}
          <div className="w-full h-full">
            
            {/* COVER LAYOUT */}
            {isCover && (
              <>
                <div className="absolute inset-0 z-0">
                  {imageUrl ? (
                    <img src={imageUrl} className="w-full h-full object-cover" alt="Cover" />
                  ) : <div className="w-full h-full bg-gray-100 animate-pulse" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
                </div>
                <div className="relative z-10 text-white p-10 h-full flex flex-col justify-end pb-24">
                  <h1 className="font-serif text-7xl font-bold uppercase tracking-tight mb-4 leading-none break-words">{state.layout?.metadata.title}</h1>
                  <div className="h-1 w-24 bg-emerald-500 mb-6"></div>
                  <h2 className="font-sans text-lg tracking-[0.3em] font-light uppercase mb-8 opacity-90">{state.layout?.metadata.tagline}</h2>
                  <div className="max-w-md">
                     <p className="font-serif text-2xl leading-tight italic">{page.title}</p>
                  </div>
                </div>
              </>
            )}

            {/* SPLIT LAYOUT (Top/Bottom for Tall Pages) */}
            {isSplit && !isCover && (
               <div className="flex flex-col h-full">
                  {/* Top: Image (55%) */}
                  <div className="h-[55%] bg-gray-50 relative group">
                      {imageUrl ? (
                          <img src={imageUrl} className="w-full h-full object-cover" alt="Visual" />
                      ) : <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">{imageStatus}</div>}
                      
                      {/* Floating Caption */}
                      <div className="absolute bottom-4 left-4 right-4 text-white/80 text-[10px] uppercase tracking-widest bg-black/30 p-2 backdrop-blur-sm rounded truncate">
                          {caption}
                      </div>
                  </div>

                  {/* Bottom: Text (45%) */}
                  <div className="h-[45%] p-10 flex flex-col justify-center bg-white">
                     <span className="text-emerald-700 font-bold text-xs uppercase tracking-widest mb-3">{page.page_type}</span>
                     <h2 className="font-serif text-3xl font-bold text-gray-900 mb-6 leading-tight">{page.title}</h2>
                     <div className="prose prose-sm font-serif text-gray-600 leading-relaxed text-justify line-clamp-[10]">
                       {page.main_content}
                     </div>
                  </div>
               </div>
            )}

            {/* FULL BLEED LAYOUT */}
            {isFull && !isCover && (
              <div className="relative h-full">
                 <div className="absolute inset-0 z-0 bg-gray-100">
                    {imageUrl ? (
                       <img src={imageUrl} className="w-full h-full object-cover" alt="Visual" />
                    ) : <div className="w-full h-full bg-gray-100" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-white via-white/90 to-transparent top-[45%]" />
                 </div>
                 
                 <div className="relative z-10 h-full flex flex-col justify-end p-10 pb-16">
                    <div className="max-w-xl">
                        <span className="bg-black text-white px-2 py-1 text-[10px] uppercase tracking-widest mb-4 inline-block">{page.page_type}</span>
                        <h2 className="font-serif text-4xl font-bold text-gray-900 mb-6">{page.title}</h2>
                        <div className="prose prose-sm font-serif text-gray-800 leading-relaxed columns-2 gap-6">
                            {page.main_content}
                        </div>
                    </div>
                 </div>
              </div>
            )}

            {/* INSET/TEXT LAYOUT */}
            {isInset && !isCover && (
               <div className="p-10 pt-16 h-full flex flex-col bg-white">
                  <span className="text-emerald-700 font-bold text-xs uppercase tracking-widest mb-2">{page.page_type}</span>
                  <h2 className="font-serif text-4xl font-bold text-gray-900 mb-8 border-b-4 border-gray-900 pb-4">{page.title}</h2>
                  
                  <div className="flex-1 block">
                     {/* Float image right */}
                     <div className="float-right w-[50%] ml-6 mb-4">
                        <div className="aspect-[3/4] bg-gray-100 w-full mb-2 shadow-md border-4 border-white ring-1 ring-gray-100">
                          {imageUrl && (
                            <img src={imageUrl} className="w-full h-full object-cover" alt="Detail" />
                          )}
                        </div>
                        <p className="text-[9px] uppercase tracking-widest text-gray-400 text-right">
                           {caption}
                        </p>
                     </div>

                     <div className="text-base font-serif leading-relaxed text-gray-700 text-justify">
                       {/* Drop Cap */}
                       <span className="float-left text-6xl font-bold font-serif leading-[0.8] mr-3 mt-[-2px] text-gray-900">
                         {page.main_content.charAt(0)}
                       </span>
                       {page.main_content.substring(1)}
                       
                       {quote && (
                         <blockquote className="my-8 border-l-4 border-emerald-500 pl-4 italic text-xl text-gray-800 font-serif leading-tight clear-both">
                           "{quote}"
                         </blockquote>
                       )}
                     </div>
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
              <h2 className="font-bold text-gray-900 text-lg">{state.layout?.metadata.title}</h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest">{state.layout?.metadata.tagline}</p>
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