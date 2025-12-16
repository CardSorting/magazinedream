
import React, { useState } from 'react';
import { ComicState, ComicPage, ComicArtifact, ComicStyleId, ComicPanel } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  COMIC_STYLES, 
  COMIC_BLUEPRINT_SCHEMA, 
  COMIC_PAGE_SCHEMA,
  getComicBlueprintSystemPrompt, 
  getComicPageExpansionPrompt,
  getComicStyleById 
} from '../prompts/comic';
import { Button } from './ui/Button';
import { ComicPageRenderer } from './comic/ComicPageRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette, Layers, RefreshCw, Lock, ChevronRight, Plus, Trash2, GripVertical, BookOpen } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Blueprint', icon: FileText, desc: 'Structure' },
  { id: 2, title: 'Style', icon: Palette, desc: 'Art Direction' },
  { id: 3, title: 'Reference', icon: ImageIcon, desc: 'Character/Setting' },
  { id: 4, title: 'Production', icon: LayoutTemplate, desc: 'Builder' },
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
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    genre: 'Superhero',
    mainCharacter: '',
    storyBeats: ['Table of Contents', 'Introduction', 'Inciting Incident', 'Glossary', 'Index']
  });

  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isGeneratingPage, setIsGeneratingPage] = useState(false);

  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // Update transcript based on form data when moving to next step
  const handleNextStep = () => {
    const structuredTranscript = `
      Title: ${formData.title}
      Genre: ${formData.genre}
      Main Character: ${formData.mainCharacter}
      Story Beats:
      ${formData.storyBeats.map((beat, i) => `${i + 1}. ${beat}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, storyBeats: [...prev.storyBeats, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newBeats = [...formData.storyBeats];
    newBeats[index] = value;
    setFormData(prev => ({ ...prev, storyBeats: newBeats }));
  };

  const removeModule = (index: number) => {
    if (formData.storyBeats.length <= 1) return;
    const newBeats = formData.storyBeats.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, storyBeats: newBeats }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a story or transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getComicBlueprintSystemPrompt(state.selectedStyleId);
      
      const artifact = await generateStructuredLayout<ComicArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        COMIC_BLUEPRINT_SCHEMA, 
        "STORY SCRIPT"
      );
      
      // Initialize pages with empty panels
      const pagesWithStatus = (artifact.pages || []).map(page => ({
        ...page,
        panels: [],
        layout_notes: { panel_flow: 'standard', negative_space_usage: 'none', rhythm: 'normal' }
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, pages: pagesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActivePageIndex(0);

    } catch (err) {
      console.error("Blueprint Error:", err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  // STEP 2: BUILD PAGE (Content + Image Render)
  const handleGeneratePage = async (pIdx: number) => {
    if (!state.layout) return;
    
    setIsGeneratingPage(true);
    const page = state.layout.pages[pIdx];

    try {
      // 1. Context
      const storyContext = `
        Comic: ${state.layout.metadata.title}
        Genre: ${state.layout.metadata.genre_mood}
        Page: ${page.page_number} - ${page.page_purpose}
        Panel Count: ${page.panel_count}
      `;

      const systemPrompt = getComicPageExpansionPrompt(state.selectedStyleId, storyContext);

      // 2. Generate Content (Script)
      const content = await generateStructuredLayout<Partial<ComicPage>>(
        `Write script for page ${page.page_number}.`, 
        [], 
        systemPrompt, 
        COMIC_PAGE_SCHEMA,
        "PAGE SCRIPT REQUEST"
      );

      // 3. Trigger Full Page Image Generation
      const style = getComicStyleById(state.selectedStyleId);
      
      const panelsDesc = content.panels?.map(p => 
        `Panel ${p.panel_number}: ${p.description} (Action: ${p.action}, Text: "${p.dialogue}")`
      ).join('; ');
      
      const visualPrompt = `Full comic book page layout. ${panelsDesc}. Layout style: ${content.layout_notes?.panel_flow}.`;

      // 4. Update State
      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = {
          ...newPages[pIdx],
          ...content,
          isGenerating: true
        };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });

      // 5. Call Image Gen
      generatePageVisual(pIdx, visualPrompt, style.imagePromptModifier);

    } catch (err) {
      console.error("Page Gen Error:", err);
      setState(prev => ({...prev, error: "Failed to generate page content."}));
      setIsGeneratingPage(false);
    }
  };

  const generatePageVisual = async (pIdx: number, prompt: string, styleModifier: string) => {
    try {
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '3:4');

      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = {
          ...newPages[pIdx],
          generatedImageUrl: assetUrl,
          isGenerating: false
        };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });
    } catch (error) {
       console.error("Image Gen Error", error);
       setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = { ...newPages[pIdx], isGenerating: false };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });
    } finally {
      setIsGeneratingPage(false);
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
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-gray-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-yellow-400 rounded-lg flex items-center justify-center mb-4 border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)]">
              <BookOpen className="w-6 h-6 text-black" />
           </div>
           <h2 className="text-3xl font-display text-gray-900 tracking-wide uppercase">Series Bible</h2>
           <p className="text-gray-500 mt-2 font-comic text-sm leading-relaxed max-w-md">
             Establish the core identity of your comic. These details will guide the AI in maintaining narrative and visual consistency.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-widest font-comic">Series Title</label>
             <input 
               className="w-full p-4 bg-gray-50 border-2 border-gray-100 rounded-xl focus:ring-0 focus:border-black focus:bg-white transition-all font-display text-xl placeholder:text-gray-300 outline-none"
               placeholder="THE DARK NEBULA"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-widest font-comic">Genre</label>
                <select 
                  className="w-full p-3 bg-white border-2 border-gray-100 rounded-xl focus:ring-0 focus:border-black outline-none font-sans text-sm h-[52px]"
                  value={formData.genre}
                  onChange={(e) => setFormData(prev => ({ ...prev, genre: e.target.value }))}
                >
                  <option value="Superhero">Superhero</option>
                  <option value="Sci-Fi">Sci-Fi / Cyberpunk</option>
                  <option value="Noir">Noir / Mystery</option>
                  <option value="Fantasy">Fantasy</option>
                  <option value="Slice of Life">Slice of Life</option>
                  <option value="Horror">Horror</option>
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-widest font-comic">Protagonist</label>
                <input 
                  className="w-full p-3 bg-white border-2 border-gray-100 rounded-xl focus:ring-0 focus:border-black outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Jack Bolt"
                  value={formData.mainCharacter}
                  onChange={(e) => setFormData(prev => ({ ...prev, mainCharacter: e.target.value }))}
                />
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-black text-white hover:bg-gray-900 shadow-lg">
              Initialize Project <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[420px] bg-gray-50/50 p-8 flex flex-col">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-gray-900 font-comic uppercase text-sm">Story Arc</h3>
              <p className="text-xs text-gray-400 mt-1">Define key narrative beats</p>
           </div>
           <span className="bg-white border border-gray-200 px-2 py-1 rounded-md text-[10px] font-bold text-gray-500 font-mono shadow-sm">
              {formData.storyBeats.length.toString().padStart(2, '0')} BEATS
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.storyBeats.map((beat, idx) => (
             <div key={idx} className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm group hover:border-yellow-400 transition-colors flex gap-3 items-start animate-in slide-in-from-bottom-2 duration-300">
               <div className="mt-2 text-gray-300 cursor-grab active:cursor-grabbing">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-gray-400 mb-1">BEAT {String(idx + 1).padStart(2, '0')}</div>
                  <textarea 
                    rows={2}
                    className="w-full text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 resize-none placeholder:text-gray-300 leading-snug"
                    placeholder="Describe the action..."
                    value={beat}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="mt-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded-md"
                 disabled={formData.storyBeats.length <= 1}
               >
                 <Trash2 className="w-3.5 h-3.5" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-400 font-bold font-comic text-xs uppercase hover:border-yellow-400 hover:text-yellow-600 hover:bg-yellow-50 transition-all flex items-center justify-center gap-2 group"
         >
           <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" /> Add Story Beat
         </button>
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
         <Button onClick={handleGenerateBlueprint} isLoading={state.isGeneratingPlan}>
            <Sparkles className="w-4 h-4" /> Create Blueprint
         </Button>
      </div>
    </div>
  );

  const renderStep4 = () => {
    if (!state.layout) return null;
    const activePage = state.layout.pages[activePageIndex];
    const isCompleted = activePage.panels?.length > 0;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR */}
          <div className="w-72 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-comic-50">
                <h3 className="font-display font-bold text-gray-900 tracking-wide">{state.layout.metadata.title}</h3>
                <p className="text-xs text-gray-500 uppercase font-comic">{state.layout.metadata.genre_mood}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-1">
               {state.layout.pages.map((page, pIdx) => {
                 const isActive = pIdx === activePageIndex;
                 const hasContent = page.panels?.length > 0;
                 return (
                   <button
                    key={pIdx}
                    onClick={() => setActivePageIndex(pIdx)}
                    className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-center justify-between group ${
                      isActive 
                        ? 'bg-yellow-400 text-black border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' 
                        : 'hover:bg-gray-100 text-gray-600 border-2 border-transparent'
                    }`}
                   >
                     <span className="font-bold font-comic">Page {page.page_number}</span>
                     {hasContent ? (
                       <CheckCircle2 className="w-4 h-4" />
                     ) : (
                       <span className="text-[10px] opacity-50 uppercase">{page.page_purpose}</span>
                     )}
                   </button>
                 );
               })}
             </div>

             <div className="p-4 border-t border-gray-100 bg-gray-50">
                <Button 
                    onClick={handleExportPDF} 
                    disabled={isExporting}
                    isLoading={isExporting}
                    className="w-full text-xs h-9 bg-comic-900 text-white"
                >
                    <Download className="w-3 h-3" /> Export PDF
                </Button>
             </div>
          </div>

          {/* BUILDER AREA */}
          <div className="flex-1 flex flex-col gap-4 h-full">
             
             <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-yellow-400 text-black px-2 py-1 rounded text-xs font-bold font-comic border border-black uppercase">
                      Page {activePage.page_number}
                   </span>
                   <span className="font-medium text-gray-900 text-sm">{activePage.page_purpose}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingPage && (
                    <Button 
                      onClick={() => handleGeneratePage(activePageIndex)}
                      className="bg-yellow-500 hover:bg-yellow-400 text-black border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,1)] h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Draw Page
                    </Button>
                  )}
                  
                  {isGeneratingPage && (
                    <div className="flex items-center gap-2 text-yellow-600 text-sm font-bold bg-yellow-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Inking Page...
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
                    </>
                  )}
                </div>
             </div>

             <div className="flex-1 overflow-y-auto bg-gray-200 rounded-xl p-8 flex justify-center border-4 border-black">
                 {activePage ? (
                    <div className={!isCompleted && !isGeneratingPage ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <ComicPageRenderer 
                          key={activePageIndex} 
                          page={activePage} 
                          metadata={state.layout.metadata} 
                        />
                    </div>
                 ) : null}
                 
                 {!isCompleted && !isGeneratingPage && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] border-2 border-black flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center mb-4 border-2 border-black">
                             <Layers className="w-6 h-6 text-black" />
                          </div>
                          <h4 className="font-bold text-black font-display text-xl mb-2">Blank Canvas</h4>
                          <p className="text-sm text-gray-500 mb-6 font-comic">The script and artwork for this page haven't been created yet.</p>
                          <Button 
                            onClick={() => handleGeneratePage(activePageIndex)}
                            className="bg-black text-white w-full font-comic"
                          >
                            <Sparkles className="w-4 h-4" /> Generate Art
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
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-200 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent group cursor-default">
                            <div 
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 shadow-sm ${
                                    isActive ? 'bg-yellow-400 border-black text-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' : 
                                    isCompleted ? 'bg-black border-black text-white' : 
                                    'bg-white border-gray-300 text-gray-400'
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
