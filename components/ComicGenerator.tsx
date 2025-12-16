import React, { useState } from 'react';
import { ComicState, ComicPage, ComicPanel, ComicArtifact, ComicStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { COMIC_STYLES, COMIC_SCHEMA, getComicSystemPrompt, getComicStyleById } from '../prompts/comic';
import { Button } from './ui/Button';
import { ComicPageRenderer } from './comic/ComicPageRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Script', icon: FileText, desc: 'Story Input' },
  { id: 2, title: 'Style', icon: Palette, desc: 'Art Direction' },
  { id: 3, title: 'Reference', icon: ImageIcon, desc: 'Character/Setting' },
  { id: 4, title: 'Inking', icon: LayoutTemplate, desc: 'Production' },
];

export const ComicGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<ComicState>({
    transcript: '',
    images: [],
    selectedStyleId: 'western_hero',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  const [isExporting, setIsExporting] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // PHASE 1: Generate the Comic Script & Layout
  const handleGeneratePlan = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a story or transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getComicSystemPrompt(state.selectedStyleId);
      
      const artifact = await generateStructuredLayout<ComicArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        COMIC_SCHEMA, 
        "STORY SCRIPT"
      );
      
      // Mark all panels as pending generation
      const pagesWithStatus = artifact.pages.map(page => ({
        ...page,
        panels: page.panels.map(panel => ({ ...panel, isGenerating: true }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, pages: pagesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);

      // PHASE 2: Trigger Asset Generation for ALL panels
      generateAllPanels(pagesWithStatus);

    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  const generateAllPanels = async (pages: ComicPage[]) => {
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      for (let j = 0; j < page.panels.length; j++) {
        const panel = page.panels[j];
        await generateSinglePanel(i, j, panel);
      }
    }
  };

  const generateSinglePanel = async (pageIndex: number, panelIndex: number, panel: ComicPanel) => {
    try {
      const style = getComicStyleById(state.selectedStyleId);
      
      const assetUrl = await generateVisualAsset(
        panel.description,
        style.imagePromptModifier,
        '1:1'
      );

      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        const newPanels = [...newPages[pageIndex].panels];
        
        newPanels[panelIndex] = {
          ...newPanels[panelIndex],
          generatedImageUrl: assetUrl,
          isGenerating: false
        };
        
        newPages[pageIndex] = { ...newPages[pageIndex], panels: newPanels };
        
        return {
          ...prev,
          layout: { ...prev.layout, pages: newPages }
        };
      });
    } catch (error) {
      console.error(`Failed panel ${pageIndex}-${panelIndex}`, error);
       setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        const newPanels = [...newPages[pageIndex].panels];
        newPanels[panelIndex] = { ...newPanels[panelIndex], isGenerating: false };
        newPages[pageIndex] = { ...newPages[pageIndex], panels: newPanels };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.comic-page');
      await generateMagazinePDF({ 
        title: state.layout.metadata.title, 
        elements: pages 
      });
    } catch (error) {
      console.error('PDF Generation failed', error);
      alert('Failed to generate PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  // --- RENDERERS ---

  const renderStep1 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-comic-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-4">
        <div>
           <h2 className="text-2xl font-display text-gray-900 tracking-wide">The Story Script</h2>
           <p className="text-gray-500 mt-1 font-comic text-sm">Paste your plot summary, dialogue, or raw concept.</p>
        </div>
        <FileText className="w-8 h-8 text-comic-900" />
      </div>
      <textarea
        className="w-full h-80 p-6 border border-gray-200 rounded-lg focus:ring-2 focus:ring-comic-900 focus:border-transparent outline-none resize-none font-sans text-sm leading-relaxed"
        placeholder="e.g. A cyberpunk detective enters a rainy noodle shop..."
        value={state.transcript}
        onChange={(e) => setState(prev => ({ ...prev, transcript: e.target.value }))}
      />
      <div className="flex justify-end mt-6">
         <Button onClick={() => setStep(2)} disabled={!state.transcript.trim()}>
            Next: Style <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-comic-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-display text-gray-900 tracking-wide">Art Direction</h2>
           <p className="text-gray-500 mt-1 font-comic text-sm">Choose the visual language of your comic.</p>
        </div>
        <Palette className="w-8 h-8 text-comic-900" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(COMIC_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as ComicStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-gray-900 bg-comic-50 shadow-md' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className={`w-full h-24 mb-4 rounded-md ${style.visualPreviewColor} opacity-20`} />
            <h3 className="font-display text-xl text-gray-900 mb-2 tracking-wide">{style.name}</h3>
            <p className="text-sm text-gray-600 leading-relaxed font-sans">{style.description}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-8">
         <Button variant="secondary" onClick={() => setStep(1)}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={() => setStep(3)}>
            Next: Reference <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-comic-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-display text-gray-900 tracking-wide">Visual References</h2>
           <p className="text-gray-500 mt-1 font-comic text-sm">Upload character sheets or setting references (Optional).</p>
        </div>
        <Button variant="outline" onClick={triggerUpload}>
            <Upload className="w-4 h-4" /> Upload
        </Button>
      </div>
      
      <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleFileChange} />

      {state.images.length === 0 ? (
        <div 
          onClick={triggerUpload}
          className="border-2 border-dashed border-gray-300 rounded-lg h-64 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors"
        >
          <Sparkles className="w-12 h-12 mb-3 text-yellow-500" />
          <span className="font-medium text-gray-900">AI Generation Only</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate all characters and backgrounds from scratch based on your script.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-2">
          {state.images.map((img, idx) => (
            <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden shadow-sm">
              <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover" />
              <button
                onClick={() => removeMedia(idx)}
                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between mt-8">
         <Button variant="secondary" onClick={() => setStep(2)}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={handleGeneratePlan} isLoading={state.isGeneratingPlan}>
            <Sparkles className="w-4 h-4" /> Create Comic
         </Button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="max-w-6xl mx-auto animate-in zoom-in-95 duration-500">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 sticky top-5 z-40 bg-white/90 backdrop-blur-md p-4 rounded-xl border border-gray-100 shadow-lg">
           <div className="mb-4 md:mb-0">
              <h2 className="font-display font-bold text-gray-900 text-2xl tracking-wider">{state.layout?.metadata.title}</h2>
              <p className="text-xs text-gray-500 font-comic uppercase">{state.layout?.metadata.genre_mood}</p>
           </div>
           
           <div className="flex gap-3">
             <Button variant="outline" onClick={() => setStep(1)} className="text-xs h-10">
                New Comic
             </Button>
             <Button 
                onClick={handleExportPDF} 
                disabled={isExporting}
                isLoading={isExporting}
                className="bg-comic-900 text-white h-10 text-xs shadow-md"
             >
                <Download className="w-4 h-4" />
                Export PDF
             </Button>
           </div>
        </div>

        <div className="bg-gray-200 py-12 rounded-xl overflow-x-auto">
           {state.layout?.pages.map(page => (
             <ComicPageRenderer 
                key={page.page_number} 
                page={page} 
                metadata={state.layout!.metadata} 
             />
           ))}
        </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
      {step < 4 && (
        <div className="mb-12">
            <div className="flex justify-between items-center relative">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-200 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent">
                            <div 
                                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                                    isActive ? 'bg-gray-900 border-gray-900 text-white scale-110' : 
                                    isCompleted ? 'bg-yellow-500 border-yellow-500 text-white' : 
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

      <div className="min-h-[500px]">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </div>
    </div>
  );
};