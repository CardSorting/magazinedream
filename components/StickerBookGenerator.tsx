
import React, { useState, useEffect } from 'react';
import { StickerState, StickerBookArtifact, StickerPage, StickerStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  STICKER_STYLES, 
  STICKER_BOOK_BLUEPRINT_SCHEMA, 
  SINGLE_STICKER_PAGE_SCHEMA, 
  getStickerBlueprintSystemPrompt, 
  getStickerPageExpansionPrompt, 
  getStickerStyleById 
} from '../prompts/sticker';
import { Button } from './ui/Button';
import { StickerPageRenderer } from './sticker/StickerPageRenderer';
import { 
  Sticker, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette,
  RefreshCw, ChevronRight, Layers, Trash2, GripVertical, Rocket, Plus
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Concept', icon: Rocket, desc: 'Idea' },
  { id: 2, title: 'Style', icon: Palette, desc: 'Aesthetic' },
  { id: 3, title: 'Inspo', icon: ImageIcon, desc: 'Reference' },
  { id: 4, title: 'Print', icon: Sticker, desc: 'Sheets' },
];

export const StickerBookGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<StickerState>({
    transcript: '',
    images: [],
    selectedStyleId: 'kawaii_pastel',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    audience: 'Journal Planners',
    theme: 'Cozy Coffee Shop',
    pages: ['Coffee Drinks', 'Pastries & Sweets', 'Cozy Vibes', 'Barista Tools']
  });

  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isGeneratingPage, setIsGeneratingPage] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  const handleNextStep = () => {
    const structuredTranscript = `
      Sticker Book Title: ${formData.title}
      Target Audience: ${formData.audience}
      Main Theme: ${formData.theme}
      Proposed Sheets:
      ${formData.pages.map((p, i) => `${i + 1}. ${p}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, pages: [...prev.pages, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newPages = [...formData.pages];
    newPages[index] = value;
    setFormData(prev => ({ ...prev, pages: newPages }));
  };

  const removeModule = (index: number) => {
    if (formData.pages.length <= 1) return;
    const newPages = formData.pages.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, pages: newPages }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please configure your sticker book." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getStickerBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<StickerBookArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        STICKER_BOOK_BLUEPRINT_SCHEMA,
        "STICKER BOOK BLUEPRINT"
      );
      
      // Initialize pages with empty content
      const pagesWithStatus = (artifact.pages || []).map(page => ({
        ...page,
        stickers_list: [],
        visual_prompt: '',
        isGeneratingImage: false
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, pages: pagesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActivePageIndex(0);

    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "Failed to generate blueprint" 
      }));
    }
  };

  // STEP 2: BUILD PAGE
  const handleGeneratePage = async (pIdx: number) => {
    if (!state.layout) return;
    setIsGeneratingPage(true);
    const page = state.layout.pages[pIdx];

    try {
      const bookContext = `
        Title: ${state.layout.metadata.title}
        Main Theme: ${state.layout.metadata.main_theme}
        Audience: ${state.layout.metadata.target_audience}
        Sheet Theme: ${page.theme_title}
        Concept: ${page.description}
      `;

      const systemPrompt = getStickerPageExpansionPrompt(state.selectedStyleId, bookContext);

      // 1. Generate Content (Prompt Engineering)
      const content = await generateStructuredLayout<Partial<StickerPage>>(
        `Design sticker sheet: ${page.theme_title}`,
        [],
        systemPrompt,
        SINGLE_STICKER_PAGE_SCHEMA,
        "SHEET DESIGN"
      );

      // 2. Generate Sheet Visual
      const style = getStickerStyleById(state.selectedStyleId);
      
      // Update state with content first
      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = {
          ...newPages[pIdx],
          ...content,
          isGeneratingImage: true 
        };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });

      generateSheetVisual(pIdx, content.visual_prompt || "", style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setState(prev => ({...prev, error: "Sheet generation failed"}));
       setIsGeneratingPage(false);
    }
  };

  const generateSheetVisual = async (pIdx: number, prompt: string, styleModifier: string) => {
    try {
      // Use 3:4 ratio for standard A4/Letter sheet look
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '3:4');
      
      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = {
          ...newPages[pIdx],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });
    } catch (error) {
      console.error(error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = { ...newPages[pIdx], isGeneratingImage: false };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });
    } finally {
      setIsGeneratingPage(false);
    }
  };

  const handleApproveAndNext = () => {
    if (!state.layout) return;
    if (activePageIndex < state.layout.pages.length - 1) {
      setActivePageIndex(prev => prev + 1);
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.sticker-page');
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
    <div className="bg-white rounded-xl shadow-lg border border-pink-100 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[500px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-pink-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-pink-500 rounded-lg flex items-center justify-center mb-4 shadow-md shadow-pink-200">
              <Sticker className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Sticker Studio</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Create collection-worthy sticker sheets. Perfect for planners, laptops, or digital journals.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-pink-600 mb-1.5 uppercase tracking-widest font-serif">Collection Title</label>
             <input 
               className="w-full p-4 bg-pink-50 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:bg-white transition-all font-serif text-xl placeholder:text-pink-300 outline-none text-gray-900"
               placeholder="Cozy Vibes Collection"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-pink-600 mb-1.5 uppercase tracking-widest font-serif">Target Audience</label>
                <select 
                  className="w-full p-3 bg-white border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 outline-none font-sans text-sm h-[52px]"
                  value={formData.audience}
                  onChange={(e) => setFormData(prev => ({ ...prev, audience: e.target.value }))}
                >
                  <option value="Kids">Kids</option>
                  <option value="Journal Planners">Journal Planners</option>
                  <option value="Developers">Developers</option>
                  <option value="Street Culture">Street Culture</option>
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-pink-600 mb-1.5 uppercase tracking-widest font-serif">Theme</label>
                <input 
                  className="w-full p-3 bg-white border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Space, Cats, Food"
                  value={formData.theme}
                  onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}
                />
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-pink-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-pink-600 hover:bg-pink-700 text-white rounded-lg shadow-lg">
              Plan Sheets <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[320px] bg-stone-50 p-8 flex flex-col border-l border-pink-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-pink-900 font-serif uppercase tracking-wider text-sm">Sheet List</h3>
              <p className="text-xs text-gray-400 mt-1">Sticker Pages</p>
           </div>
           <span className="bg-white border border-pink-200 px-3 py-1 rounded-full text-[10px] font-bold text-pink-700 font-mono">
              {formData.pages.length} SHEETS
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.pages.map((page, idx) => (
             <div key={idx} className="bg-white p-3 border border-stone-200 shadow-sm rounded-lg group hover:border-pink-400 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-stone-300 cursor-grab active:cursor-grabbing hover:text-stone-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-pink-600 mb-1 uppercase">Sheet {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-stone-300"
                    placeholder="Sheet Theme..."
                    value={page}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded"
                 disabled={formData.pages.length <= 1}
               >
                 <X className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-pink-300 rounded-lg text-pink-600 font-bold text-xs uppercase hover:bg-pink-50 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Sheet
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-pink-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Sticker Style</h2>
           <p className="text-gray-500 mt-1">Choose the art direction for your stickers.</p>
        </div>
        <Palette className="w-8 h-8 text-pink-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(STICKER_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as StickerStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-pink-500 bg-pink-50' 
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
         <Button variant="secondary" onClick={() => setStep(1)}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={() => setStep(3)}>
            Next: Inspo <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-pink-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Reference Art</h2>
           <p className="text-gray-500 mt-1">Optional: Upload mood boards or sketches.</p>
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
          <Sparkles className="w-12 h-12 mb-3 text-pink-500" />
          <span className="font-medium text-gray-900">AI Illustrator Ready</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate die-cut sticker sheets with clean white borders tailored to your theme.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-2">
          {state.images.map((img, idx) => (
            <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden shadow-sm">
              <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover" />
              <button
                onClick={() => removeMedia(idx)}
                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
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
         <Button onClick={handleGenerateBlueprint} isLoading={state.isGeneratingPlan}>
            <Sparkles className="w-4 h-4" /> Generate Blueprint
         </Button>
      </div>
    </div>
  );

  const renderStep4 = () => {
    if (!state.layout) return null;
    
    const activePage = state.layout.pages[activePageIndex];
    const isCompleted = !!activePage.generatedImageUrl;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR NAVIGATION */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-pink-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-pink-700 mt-1 uppercase tracking-wider">{state.layout.metadata.target_audience}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-2">
               {state.layout.pages.map((p, idx) => {
                 const isActive = idx === activePageIndex;
                 const hasContent = !!p.generatedImageUrl;
                 
                 return (
                   <button
                     key={idx}
                     onClick={() => setActivePageIndex(idx)}
                     className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-center justify-between group ${
                       isActive 
                         ? 'bg-pink-600 text-white shadow-md' 
                         : 'hover:bg-gray-100 text-gray-600'
                     }`}
                   >
                     <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isActive ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'}`}>
                            {p.page_number}
                        </span>
                        <span className="font-serif truncate w-40">{p.theme_title}</span>
                     </div>
                     {hasContent ? (
                       <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-white' : 'text-green-500'}`} />
                     ) : (
                       <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-white/50' : 'bg-gray-200'}`} />
                     )}
                   </button>
                 );
               })}
             </div>

             <div className="p-4 border-t border-gray-100 bg-gray-50 flex flex-col gap-2">
                <Button 
                    onClick={handleExportPDF} 
                    disabled={isExporting}
                    isLoading={isExporting}
                    className="w-full text-xs h-9 bg-gray-900"
                >
                    <Download className="w-3 h-3" /> Export PDF
                </Button>
                <Button 
                    variant="outline"
                    onClick={() => setStep(1)} 
                    className="w-full text-xs h-9"
                >
                    Back to Blueprint
                </Button>
             </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex-1 flex flex-col gap-4 h-full">
             
             {/* Toolbar */}
             <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-pink-100 text-pink-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      Sheet {activePage.page_number}
                   </span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activePage.theme_title}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingPage && (
                    <Button 
                      onClick={() => handleGeneratePage(activePageIndex)}
                      className="bg-pink-600 hover:bg-pink-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Create Sheet
                    </Button>
                  )}
                  
                  {isGeneratingPage && (
                    <div className="flex items-center gap-2 text-pink-600 text-sm font-bold bg-pink-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Printing...
                    </div>
                  )}

                  {isCompleted && !isGeneratingPage && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGeneratePage(activePageIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Redraw
                      </Button>
                      <Button 
                        onClick={handleApproveAndNext}
                        className="bg-green-600 hover:bg-green-700 h-9 text-xs"
                      >
                        Next Sheet <ChevronRight className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
             </div>

             {/* Viewport */}
             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 border border-gray-200 flex justify-center">
                 {activePage ? (
                    <div className={!isCompleted && !isGeneratingPage ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <StickerPageRenderer 
                          key={activePageIndex} 
                          page={activePage} 
                          metadata={state.layout.metadata} 
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a sheet</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!isCompleted && !isGeneratingPage && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-pink-100 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center mb-4">
                             <Layers className="w-6 h-6 text-pink-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Sheet Ready</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the sticker sheet layout for "{activePage.theme_title}".</p>
                          <Button 
                            onClick={() => handleGeneratePage(activePageIndex)}
                            className="bg-pink-600 hover:bg-pink-700 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Start Print
                          </Button>
                       </div>
                    </div>
                 )}
             </div>

          </div>
      </div>
    );
  };

  return (
    <div className="max-w-full mx-auto px-6 h-full">
      {step < 4 && (
        <div className="max-w-6xl mx-auto mb-12">
            <div className="flex justify-between items-center relative max-w-3xl mx-auto">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-100 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent group cursor-default">
                            <div 
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 shadow-sm ${
                                    isActive ? 'bg-pink-600 border-pink-600 text-white scale-110 shadow-pink-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-pink-900' : 'text-gray-400'}`}>
                                {s.title}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
      )}

      <div className={step === 4 ? "h-full" : "min-h-[600px] mb-20 max-w-6xl mx-auto"}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </div>
    </div>
  );
};
