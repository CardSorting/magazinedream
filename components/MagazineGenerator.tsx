import React, { useState } from 'react';
import { MagazineState, MagazinePage, MagazineArtifact, MagazineStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { MAGAZINE_STYLES, MAGAZINE_SCHEMA, getMagazineSystemPrompt, getMagazineStyleById } from '../prompts/magazine';
import { Button } from './ui/Button';
import { PageRenderer } from './magazine/PageRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'The Narrative', icon: FileText, desc: 'Input source text' },
  { id: 2, title: 'The Style', icon: Palette, desc: 'Editorial persona' },
  { id: 3, title: 'The Visuals', icon: ImageIcon, desc: 'Upload imagery' },
  { id: 4, title: 'Production', icon: LayoutTemplate, desc: 'Generate layout' },
];

export const MagazineGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<MagazineState>({
    transcript: '',
    images: [],
    selectedStyleId: 'modernist',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  const [isExporting, setIsExporting] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  const handleGenerate = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getMagazineSystemPrompt(state.selectedStyleId);

      // Use Generic Layout Generator with Magazine types
      const artifact = await generateStructuredLayout<MagazineArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        MAGAZINE_SCHEMA,
        "CONTENT SOURCE"
      );
      
      const pagesWithStatus = artifact.pages.map(p => ({
        ...p,
        isGeneratingImage: true 
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, pages: pagesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(5);

      // Trigger asset generation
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
      const style = getMagazineStyleById(state.selectedStyleId);
      const prompt = page.images[0]?.image_reference || `Artistic editorial image for ${page.title}`;
      
      // Use Generic Asset Generator
      const assetUrl = await generateVisualAsset(prompt, style.imagePromptModifier, '3:4');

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
          isGeneratingImage: false,
        };
        return {
          ...prev,
          layout: { ...prev.layout, pages: newPages }
        };
      });
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.magazine-page');
      await generateMagazinePDF({ 
        title: state.layout.metadata.title, 
        elements: pages 
      });
    } catch (error) {
      console.error('PDF Generation failed', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const goNext = () => {
    if (step === 1 && !state.transcript.trim()) return;
    setStep(prev => Math.min(prev + 1, 5));
  };

  const goBack = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  // --- RENDERERS ---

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
            Next: Style <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">The Persona</h2>
           <p className="text-gray-500 mt-1">Choose the editorial direction and visual language.</p>
        </div>
        <Palette className="w-8 h-8 text-magazine-300" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(MAGAZINE_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as MagazineStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-gray-900 bg-gray-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className={`w-full h-24 mb-4 rounded-md ${style.visualPreviewColor} opacity-20`} />
            <h3 className="font-serif font-bold text-lg text-gray-900 mb-2">{style.name}</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{style.description}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-8">
         <Button variant="secondary" onClick={goBack}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={goNext}>
            Next: Visuals <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">The Visuals</h2>
           <p className="text-gray-500 mt-1">Optional: Upload photography to influence the AI.</p>
        </div>
        <div className="text-right">
          <Button variant="outline" onClick={triggerUpload}>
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
          onClick={triggerUpload}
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
                onClick={() => removeMedia(idx)}
                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          <div 
            onClick={triggerUpload}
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

  const renderStep4 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-magazine-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
           <LayoutTemplate className="w-10 h-10 text-gray-900" />
        </div>
        
        <h2 className="text-3xl font-serif font-bold text-gray-900 mb-4">Ready to Publish?</h2>
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          We have your narrative and {state.images.length} visual assets. 
          The AI will now adopt the <strong>"{MAGAZINE_STYLES[state.selectedStyleId].name}"</strong> persona to structure your magazine.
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

  const renderFinalView = () => (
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
           {/* Delegate rendering to PageRenderer */}
           {state.layout?.pages.map(page => (
             <PageRenderer 
                key={page.page_number} 
                page={page} 
                metadata={state.layout!.metadata} 
             />
           ))}
        </div>

        <div className="text-center py-12 text-gray-400 text-sm font-mono uppercase tracking-widest">
           — End of Issue —
        </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
      {/* STEPPER HEADER */}
      {step < 5 && (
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
        {step === 5 && renderFinalView()}
      </div>
    </div>
  );
};