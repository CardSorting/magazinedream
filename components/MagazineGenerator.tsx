
import React, { useState } from 'react';
import { MagazineState, MagazinePage, MagazineArtifact, MagazineStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  MAGAZINE_STYLES, 
  MAGAZINE_BLUEPRINT_SCHEMA, 
  MAGAZINE_PAGE_SCHEMA,
  getMagazineBlueprintSystemPrompt, 
  getMagazinePageExpansionPrompt,
  getMagazineStyleById 
} from '../prompts/magazine';
import { Button } from './ui/Button';
import { PageRenderer } from './magazine/PageRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette, Lock, RefreshCw, Layers, Plus, Trash2, GripVertical, PenTool } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Blueprint', icon: FileText, desc: 'Planning' },
  { id: 2, title: 'Style', icon: Palette, desc: 'Editorial Voice' },
  { id: 3, title: 'Visuals', icon: ImageIcon, desc: 'Imagery' },
  { id: 4, title: 'Production', icon: LayoutTemplate, desc: 'Layout Builder' },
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
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    tagline: '',
    audience: 'General Interest',
    articles: ['Table of Contents', 'Editor\'s Letter', 'Cover Story', 'Feature Article', 'Glossary', 'Index']
  });

  const [isExporting, setIsExporting] = useState(false);

  // Interactive State
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isGeneratingPage, setIsGeneratingPage] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // Update transcript based on form data when moving to next step
  const handleNextStep = () => {
    const structuredTranscript = `
      Magazine Title: ${formData.title}
      Tagline: ${formData.tagline}
      Target Audience: ${formData.audience}
      Issue Plan (Modules):
      ${formData.articles.map((art, i) => `${i + 1}. ${art}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, articles: [...prev.articles, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newArticles = [...formData.articles];
    newArticles[index] = value;
    setFormData(prev => ({ ...prev, articles: newArticles }));
  };

  const removeModule = (index: number) => {
    if (formData.articles.length <= 1) return;
    const newArticles = formData.articles.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, articles: newArticles }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getMagazineBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<MagazineArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        MAGAZINE_BLUEPRINT_SCHEMA,
        "CONTENT SOURCE"
      );
      
      // Initialize pages with empty content
      const pagesWithStatus = (artifact.pages || []).map(page => ({
        ...page,
        main_content: '',
        images: [],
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
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  // STEP 2: BUILD PAGE
  const handleGeneratePage = async (pIdx: number) => {
    if (!state.layout) return;
    setIsGeneratingPage(true);
    const page = state.layout.pages[pIdx];

    try {
      const issueContext = `
        Magazine: ${state.layout.metadata.title}
        Tagline: ${state.layout.metadata.tagline}
        Page: ${page.page_number} - ${page.page_type}
        Title: ${page.title}
      `;

      const systemPrompt = getMagazinePageExpansionPrompt(state.selectedStyleId, issueContext);

      // 1. Generate Content
      const content = await generateStructuredLayout<Partial<MagazinePage>>(
        `Create content and layout description for page ${page.page_number}`,
        [],
        systemPrompt,
        MAGAZINE_PAGE_SCHEMA,
        "PAGE REQUEST"
      );

      // 2. Generate Full Page Image
      // Construct a prompt that asks for the final rendered look
      const style = getMagazineStyleById(state.selectedStyleId);
      const visualPrompt = `Full page magazine layout for '${content.title}'. Type: ${page.page_type}. ${content.layout_description || ''}. Title text: "${content.title}".`;
      
      setState(prev => {
        if (!prev.layout) return prev;
        const newPages = [...prev.layout.pages];
        newPages[pIdx] = {
          ...newPages[pIdx],
          ...content,
          generatedImageUrl: undefined, // Clear old image to prevent ghosting/overlap
          isGeneratingImage: true 
        };
        return { ...prev, layout: { ...prev.layout, pages: newPages } };
      });

      generatePageVisual(pIdx, visualPrompt, style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setState(prev => ({...prev, error: "Page generation failed"}));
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

  // --- RENDERERS ---

  const renderStep1 = () => (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-gray-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-emerald-900 rounded-lg flex items-center justify-center mb-4 shadow-md">
              <PenTool className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Editorial Blueprint</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Define the publication's identity. This sets the tone for photography style, typography, and article structure.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-widest font-serif">Publication Title</label>
             <input 
               className="w-full p-4 bg-gray-50 border border-gray-200 rounded-sm focus:ring-0 focus:border-gray-900 focus:bg-white transition-all font-serif text-2xl placeholder:text-gray-300 outline-none"
               placeholder="VOGUE"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-widest font-serif">Tagline</label>
                <input 
                  className="w-full p-3 bg-white border border-gray-200 rounded-sm focus:ring-0 focus:border-gray-900 outline-none font-sans text-sm h-[50px]"
                  placeholder="Future of Fashion"
                  value={formData.tagline}
                  onChange={(e) => setFormData(prev => ({ ...prev, tagline: e.target.value }))}
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-widest font-serif">Demographic</label>
                <select 
                  className="w-full p-3 bg-white border border-gray-200 rounded-sm focus:ring-0 focus:border-gray-900 outline-none font-sans text-sm h-[50px]"
                  value={formData.audience}
                  onChange={(e) => setFormData(prev => ({ ...prev, audience: e.target.value }))}
                >
                  <option value="General Interest">General Interest</option>
                  <option value="Professionals">Professionals</option>
                  <option value="Young Adult">Young Adult</option>
                  <option value="Luxury">Luxury</option>
                  <option value="Niche">Niche Hobbyist</option>
                </select>
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-emerald-900 hover:bg-emerald-800 text-white rounded-sm">
              Create Issue Plan <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[420px] bg-gray-50 p-8 flex flex-col border-l border-gray-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-gray-900 font-serif uppercase tracking-wider text-sm">Table of Contents</h3>
              <p className="text-xs text-gray-400 mt-1">Flatplan Structure</p>
           </div>
           <span className="bg-white border border-gray-200 px-3 py-1 rounded-full text-[10px] font-bold text-gray-500 font-mono">
              {formData.articles.length} FEATURES
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.articles.map((article, idx) => (
             <div key={idx} className="bg-white p-4 border border-gray-200 shadow-sm group hover:border-emerald-500 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-gray-300 cursor-grab active:cursor-grabbing hover:text-gray-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[9px] font-mono text-gray-400 tracking-widest mb-1 uppercase">Page {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-serif text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-gray-300"
                    placeholder="Article Headline..."
                    value={article}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded"
                 disabled={formData.articles.length <= 1}
               >
                 <Trash2 className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-gray-300 text-gray-400 font-serif text-xs uppercase tracking-widest hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50/50 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Feature
         </button>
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
         <Button variant="secondary" onClick={() => setStep(1)}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={() => setStep(3)}>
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
    const isCompleted = !!activePage.main_content;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR */}
          <div className="w-72 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-gray-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-gray-500 mt-1 uppercase tracking-wider">{state.layout.metadata.tagline}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-1">
               {state.layout.pages.map((page, pIdx) => {
                 const isActive = pIdx === activePageIndex;
                 return (
                   <button
                    key={pIdx}
                    onClick={() => setActivePageIndex(pIdx)}
                    className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-center justify-between group ${
                      isActive 
                        ? 'bg-emerald-900 text-white shadow-md' 
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                   >
                     <span className="font-bold font-serif">Page {page.page_number}</span>
                     {page.main_content ? (
                       <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                     ) : (
                       <span className="text-[10px] opacity-70 uppercase tracking-widest">{page.page_type}</span>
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
                    className="w-full text-xs h-9 bg-gray-900"
                >
                    <Download className="w-3 h-3" /> Export Issue
                </Button>
             </div>
          </div>

          {/* BUILDER */}
          <div className="flex-1 flex flex-col gap-4 h-full">
             
             <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-widest">
                      {activePage.page_type}
                   </span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activePage.title || `Page ${activePage.page_number}`}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingPage && (
                    <Button 
                      onClick={() => handleGeneratePage(activePageIndex)}
                      className="bg-emerald-900 hover:bg-emerald-800 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Design Page
                    </Button>
                  )}
                  
                  {isGeneratingPage && (
                    <div className="flex items-center gap-2 text-emerald-800 text-sm font-bold bg-emerald-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Typesetting...
                    </div>
                  )}

                  {isCompleted && !isGeneratingPage && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGeneratePage(activePageIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Redesign
                      </Button>
                    </>
                  )}
                </div>
             </div>

             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 flex justify-center border border-gray-200">
                 {activePage ? (
                    <div className={!isCompleted && !isGeneratingPage ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <PageRenderer 
                          key={activePageIndex} 
                          page={activePage} 
                          metadata={state.layout.metadata} 
                        />
                    </div>
                 ) : null}
                 
                 {!isCompleted && !isGeneratingPage && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-200 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                             <Layers className="w-6 h-6 text-gray-500" />
                          </div>
                          <h4 className="font-bold text-gray-900 font-serif text-xl mb-2">Page Layout</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the full spread, including typography and photography, as a single cohesive image.</p>
                          <Button 
                            onClick={() => handleGeneratePage(activePageIndex)}
                            className="bg-gray-900 text-white w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Create Spread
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
                                    isActive ? 'bg-gray-900 border-gray-900 text-white scale-110 shadow-gray-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-300 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>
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
