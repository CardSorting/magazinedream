
import React, { useState, useEffect } from 'react';
import { MangaState, MangaArtifact, MangaPage, MangaStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  MANGA_STYLES, 
  MANGA_BLUEPRINT_SCHEMA, 
  SINGLE_MANGA_PAGE_SCHEMA, 
  getMangaBlueprintSystemPrompt, 
  getMangaPageExpansionPrompt, 
  getMangaStyleById 
} from '../prompts/manga';
import { Button } from './ui/Button';
import { MangaPageRenderer } from './manga/MangaPageRenderer';
import { 
  PenTool, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette,
  RefreshCw, ChevronRight, Layers, Trash2, GripVertical, FileEdit, Plus
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Plot', icon: FileEdit, desc: 'Name' },
  { id: 2, title: 'Ink', icon: Palette, desc: 'Style' },
  { id: 3, title: 'Ref', icon: ImageIcon, desc: 'Sheets' },
  { id: 4, title: 'Draft', icon: PenTool, desc: 'Manuscript' },
];

export const MangaGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<MangaState>({
    transcript: '',
    images: [],
    selectedStyleId: 'shonen_jump',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    demographic: 'Shonen',
    theme: 'Battle Tournament',
    pages: ['Hero Introduction', 'Rival Appears', 'First Clash', 'Special Move', 'Cliffhanger']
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
      Manga Title: ${formData.title}
      Demographic: ${formData.demographic}
      Theme: ${formData.theme}
      Plot Outline:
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
      setState(prev => ({ ...prev, error: "Please plot your manga." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getMangaBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<MangaArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        MANGA_BLUEPRINT_SCHEMA,
        "MANGA NAME (BLUEPRINT)"
      );
      
      // Initialize pages with empty content
      const pagesWithStatus = (artifact.pages || []).map(page => ({
        ...page,
        panels: [],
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
      const mangaContext = `
        Title: ${state.layout.metadata.title}
        Theme: ${state.layout.metadata.theme}
        Demographic: ${state.layout.metadata.demographic}
        Page: ${page.page_number} - ${page.page_purpose}
        Type: ${page.type}
      `;

      const systemPrompt = getMangaPageExpansionPrompt(state.selectedStyleId, mangaContext);

      // 1. Generate Content (Panels & SFX)
      const content = await generateStructuredLayout<Partial<MangaPage>>(
        `Draft manuscript for page: ${page.page_number}`,
        [],
        systemPrompt,
        SINGLE_MANGA_PAGE_SCHEMA,
        "PAGE DRAFT"
      );

      // 2. Generate Page Visual
      const style = getMangaStyleById(state.selectedStyleId);
      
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

      generatePageVisual(pIdx, content.visual_prompt || "", style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setState(prev => ({...prev, error: "Page generation failed"}));
       setIsGeneratingPage(false);
    }
  };

  const generatePageVisual = async (pIdx: number, prompt: string, styleModifier: string) => {
    try {
      // Use 3:4 ratio for standard B5/A5 manga page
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
      const pages = document.querySelectorAll('.manga-page');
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
    <div className="bg-white rounded-xl shadow-lg border border-zinc-200 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[500px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-zinc-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-black rounded-lg flex items-center justify-center mb-4 shadow-md">
              <PenTool className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Manga Studio</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Create authentic black & white manga pages. Structure your story into a "Name" (rough storyboard) and then ink it.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-zinc-500 mb-1.5 uppercase tracking-widest font-serif">Manga Title</label>
             <input 
               className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:bg-white transition-all font-serif text-xl placeholder:text-zinc-300 outline-none text-gray-900"
               placeholder="Demon Hunter Academy"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1.5 uppercase tracking-widest font-serif">Demographic</label>
                <select 
                  className="w-full p-3 bg-white border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none font-sans text-sm h-[52px]"
                  value={formData.demographic}
                  onChange={(e) => setFormData(prev => ({ ...prev, demographic: e.target.value }))}
                >
                  <option value="Shonen">Shonen (Boys)</option>
                  <option value="Shojo">Shojo (Girls)</option>
                  <option value="Seinen">Seinen (Adult Men)</option>
                  <option value="Josei">Josei (Adult Women)</option>
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1.5 uppercase tracking-widest font-serif">Theme</label>
                <input 
                  className="w-full p-3 bg-white border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Sports, Magic"
                  value={formData.theme}
                  onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}
                />
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-zinc-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-black hover:bg-zinc-800 text-white rounded-lg shadow-lg">
              Create Name <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[320px] bg-zinc-50 p-8 flex flex-col border-l border-zinc-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-zinc-900 font-serif uppercase tracking-wider text-sm">Plot Points</h3>
              <p className="text-xs text-gray-400 mt-1">Story Breakdown</p>
           </div>
           <span className="bg-white border border-zinc-200 px-3 py-1 rounded-full text-[10px] font-bold text-zinc-600 font-mono">
              {formData.pages.length} PAGES
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.pages.map((page, idx) => (
             <div key={idx} className="bg-white p-3 border border-zinc-200 shadow-sm rounded-lg group hover:border-black transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-zinc-300 cursor-grab active:cursor-grabbing hover:text-zinc-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-zinc-500 mb-1 uppercase">Page {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-zinc-300"
                    placeholder="Scene event..."
                    value={page}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-zinc-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded"
                 disabled={formData.pages.length <= 1}
               >
                 <X className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-zinc-300 rounded-lg text-zinc-600 font-bold text-xs uppercase hover:bg-zinc-100 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Page
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-zinc-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Ink Style</h2>
           <p className="text-gray-500 mt-1">Choose the visual aesthetic for your manga.</p>
        </div>
        <Palette className="w-8 h-8 text-black" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(MANGA_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as MangaStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-black bg-zinc-50' 
                : 'border-zinc-200 hover:border-zinc-300'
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
            Next: Ref <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-zinc-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Character Sheets</h2>
           <p className="text-gray-500 mt-1">Optional: Upload sketches or character designs.</p>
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
          className="border-2 border-dashed border-zinc-300 rounded-lg h-64 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-zinc-50 transition-colors"
        >
          <Sparkles className="w-12 h-12 mb-3 text-zinc-500" />
          <span className="font-medium text-gray-900">AI Assistant Ready</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate professional B&W manga pages with screentones based on your plot.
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
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-zinc-200 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-zinc-200 bg-zinc-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-zinc-500 mt-1 uppercase tracking-wider">{state.layout.metadata.demographic}</p>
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
                         ? 'bg-black text-white shadow-md' 
                         : 'hover:bg-zinc-100 text-gray-600'
                     }`}
                   >
                     <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isActive ? 'bg-white/20 text-white' : 'bg-zinc-200 text-zinc-500'}`}>
                            {p.page_number}
                        </span>
                        <span className="font-serif truncate w-40">{p.page_purpose}</span>
                     </div>
                     {hasContent ? (
                       <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-white' : 'text-green-500'}`} />
                     ) : (
                       <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-white/50' : 'bg-zinc-200'}`} />
                     )}
                   </button>
                 );
               })}
             </div>

             <div className="p-4 border-t border-zinc-200 bg-zinc-50 flex flex-col gap-2">
                <Button 
                    onClick={handleExportPDF} 
                    disabled={isExporting}
                    isLoading={isExporting}
                    className="w-full text-xs h-9 bg-zinc-900"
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
             <div className="bg-white p-4 rounded-xl shadow-sm border border-zinc-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-zinc-100 text-zinc-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      Page {activePage.page_number}
                   </span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activePage.page_purpose}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingPage && (
                    <Button 
                      onClick={() => handleGeneratePage(activePageIndex)}
                      className="bg-black hover:bg-zinc-800 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Ink Page
                    </Button>
                  )}
                  
                  {isGeneratingPage && (
                    <div className="flex items-center gap-2 text-zinc-600 text-sm font-bold bg-zinc-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Inking...
                    </div>
                  )}

                  {isCompleted && !isGeneratingPage && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGeneratePage(activePageIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Re-ink
                      </Button>
                      <Button 
                        onClick={handleApproveAndNext}
                        className="bg-green-600 hover:bg-green-700 h-9 text-xs"
                      >
                        Next Page <ChevronRight className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
             </div>

             {/* Viewport */}
             <div className="flex-1 overflow-y-auto bg-zinc-100 rounded-xl p-8 border border-zinc-200 flex justify-center">
                 {activePage ? (
                    <div className={!isCompleted && !isGeneratingPage ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <MangaPageRenderer 
                          key={activePageIndex} 
                          page={activePage} 
                          metadata={state.layout.metadata} 
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a page</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!isCompleted && !isGeneratingPage && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-zinc-200 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center mb-4">
                             <LayoutTemplate className="w-6 h-6 text-zinc-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Manuscript Ready</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the full manga page layout for "{activePage.page_purpose}".</p>
                          <Button 
                            onClick={() => handleGeneratePage(activePageIndex)}
                            className="bg-black hover:bg-zinc-800 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Start Inking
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
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-zinc-100 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent group cursor-default">
                            <div 
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 shadow-sm ${
                                    isActive ? 'bg-black border-black text-white scale-110 shadow-zinc-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-zinc-300 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-black' : 'text-gray-400'}`}>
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
