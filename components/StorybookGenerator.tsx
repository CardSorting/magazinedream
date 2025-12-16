
import React, { useState } from 'react';
import { StorybookState, StorybookPage, StorybookArtifact, StorybookStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  STORYBOOK_STYLES, 
  STORYBOOK_BLUEPRINT_SCHEMA, 
  STORYBOOK_PAGE_SCHEMA,
  getStorybookBlueprintSystemPrompt, 
  getStorybookPageExpansionPrompt,
  getStorybookStyleById 
} from '../prompts/storybook';
import { Button } from './ui/Button';
import { StorybookPageRenderer } from './storybook/StorybookPageRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette, RefreshCw, Layers, Plus, Trash2, GripVertical, BookHeart } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Concept', icon: FileText, desc: 'Planning' },
  { id: 2, title: 'Art Style', icon: Palette, desc: 'Visual theme' },
  { id: 3, title: 'Reference', icon: ImageIcon, desc: 'Characters' },
  { id: 4, title: 'Publish', icon: LayoutTemplate, desc: 'Book Builder' },
];

export const StorybookGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<StorybookState>({
    transcript: '',
    images: [],
    selectedStyleId: 'watercolor',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    ageRange: '3-5 years',
    theme: '',
    storyPages: ['Table of Contents', 'Introduction', 'The Adventure Begins', 'Happy Ending', 'Glossary', 'Index']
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
      Book Title: ${formData.title}
      Target Age Range: ${formData.ageRange}
      Theme/Moral: ${formData.theme}
      Story Outline (Modules):
      ${formData.storyPages.map((page, i) => `${i + 1}. ${page}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, storyPages: [...prev.storyPages, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newPages = [...formData.storyPages];
    newPages[index] = value;
    setFormData(prev => ({ ...prev, storyPages: newPages }));
  };

  const removeModule = (index: number) => {
    if (formData.storyPages.length <= 1) return;
    const newPages = formData.storyPages.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, storyPages: newPages }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a story concept." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getStorybookBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<StorybookArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        STORYBOOK_BLUEPRINT_SCHEMA,
        "STORY CONCEPT"
      );
      
      const pagesWithStatus = (artifact.pages || []).map(page => ({
        ...page,
        text: '',
        illustration_description: '',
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
      const bookContext = `
        Title: ${state.layout.metadata.title}
        Age: ${state.layout.metadata.age_range}
        Theme: ${state.layout.metadata.theme}
        Page: ${page.page_number} - ${page.page_purpose}
      `;

      const systemPrompt = getStorybookPageExpansionPrompt(state.selectedStyleId, bookContext);

      // 1. Content
      const content = await generateStructuredLayout<Partial<StorybookPage>>(
        `Write content for page ${page.page_number}`,
        [],
        systemPrompt,
        STORYBOOK_PAGE_SCHEMA,
        "PAGE REQUEST"
      );

      // 2. Image Prompt (Full Page)
      const style = getStorybookStyleById(state.selectedStyleId);
      const visualPrompt = `Full page children's book illustration. ${content.illustration_description}. Text on page: "${content.text}". Mood: ${content.emotional_beat}.`;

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

      generatePageVisual(pIdx, visualPrompt, style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setIsGeneratingPage(false);
    }
  };

  const generatePageVisual = async (pIdx: number, prompt: string, styleModifier: string) => {
    try {
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '1:1');
      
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
      const pages = document.querySelectorAll('.storybook-page');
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
    <div className="bg-white rounded-2xl shadow-xl border border-indigo-50 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-indigo-50 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
              <BookHeart className="w-6 h-6 text-indigo-600" />
           </div>
           <h2 className="text-3xl font-bold text-gray-900 tracking-tight text-indigo-900">Storybook Maker</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Craft a magical tale. Set the age range and theme to ensure the content connects with your young readers.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-indigo-300 mb-1.5 uppercase tracking-widest">Book Title</label>
             <input 
               className="w-full p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all font-serif text-xl placeholder:text-indigo-200 outline-none text-indigo-900"
               placeholder="The Lonely Cloud"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-indigo-300 mb-1.5 uppercase tracking-widest">Age Group</label>
                <select 
                  className="w-full p-3 bg-white border border-indigo-100 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-sans text-sm h-[52px] text-indigo-900"
                  value={formData.ageRange}
                  onChange={(e) => setFormData(prev => ({ ...prev, ageRange: e.target.value }))}
                >
                  <option value="0-2 years">Toddler (0-2)</option>
                  <option value="3-5 years">Preschool (3-5)</option>
                  <option value="6-8 years">Early Reader (6-8)</option>
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-indigo-300 mb-1.5 uppercase tracking-widest">Core Theme</label>
                <input 
                  className="w-full p-3 bg-white border border-indigo-100 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-sans text-sm h-[52px] text-indigo-900"
                  placeholder="e.g. Kindness"
                  value={formData.theme}
                  onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}
                />
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-indigo-50">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-indigo-200 shadow-lg">
              Start Writing <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[420px] bg-indigo-50/30 p-8 flex flex-col">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-indigo-900 uppercase tracking-wide text-sm">Storyboard</h3>
              <p className="text-xs text-indigo-400 mt-1">Scene-by-scene breakdown</p>
           </div>
           <span className="bg-white border border-indigo-100 px-3 py-1 rounded-full text-[10px] font-bold text-indigo-400">
              {formData.storyPages.length} SCENES
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.storyPages.map((page, idx) => (
             <div key={idx} className="bg-white p-3 rounded-2xl border border-indigo-100 shadow-sm group hover:border-indigo-300 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="ml-1 text-indigo-200 cursor-grab active:cursor-grabbing hover:text-indigo-400">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[9px] font-bold text-indigo-300 tracking-wider mb-1 uppercase">Scene {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-medium text-indigo-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-indigo-200"
                    placeholder="Scene Description..."
                    value={page}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-indigo-200 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all p-1.5 hover:bg-red-50 rounded-full"
                 disabled={formData.storyPages.length <= 1}
               >
                 <Trash2 className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border-2 border-dashed border-indigo-200 rounded-xl text-indigo-400 font-bold text-xs uppercase hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add New Scene
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-indigo-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Visual Theme</h2>
           <p className="text-gray-500 mt-1">Choose an illustration style for your book.</p>
        </div>
        <Palette className="w-8 h-8 text-indigo-400" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(STORYBOOK_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as StorybookStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-indigo-600 bg-indigo-50' 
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
            Next: Characters <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-indigo-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Character References</h2>
           <p className="text-gray-500 mt-1">Optional: Upload sketches of your characters.</p>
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
          <Sparkles className="w-12 h-12 mb-3 text-indigo-400" />
          <span className="font-medium text-gray-900">Auto-Design Enabled</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will design consistent characters based on your story description.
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
    const isCompleted = !!activePage.text;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR */}
          <div className="w-72 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-indigo-50">
                <h3 className="font-bold text-gray-900 text-lg">{state.layout.metadata.title}</h3>
                <p className="text-xs text-indigo-600 uppercase tracking-widest">{state.layout.metadata.theme}</p>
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
                        ? 'bg-indigo-600 text-white shadow-md' 
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                   >
                     <span className="font-bold font-serif">Page {page.page_number}</span>
                     {page.text ? (
                       <CheckCircle2 className="w-4 h-4 text-indigo-300" />
                     ) : (
                       <span className="text-[10px] opacity-70 uppercase tracking-widest">{page.page_purpose}</span>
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
                    className="w-full text-xs h-9 bg-indigo-600 hover:bg-indigo-700"
                >
                    <Download className="w-3 h-3" /> Export PDF
                </Button>
             </div>
          </div>

          {/* BUILDER */}
          <div className="flex-1 flex flex-col gap-4 h-full">
             
             <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-widest">
                      Page {activePage.page_number}
                   </span>
                   <span className="font-bold text-gray-900 text-sm">{activePage.page_purpose}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingPage && (
                    <Button 
                      onClick={() => handleGeneratePage(activePageIndex)}
                      className="bg-indigo-600 hover:bg-indigo-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Paint Page
                    </Button>
                  )}
                  
                  {isGeneratingPage && (
                    <div className="flex items-center gap-2 text-indigo-800 text-sm font-bold bg-indigo-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Painting...
                    </div>
                  )}

                  {isCompleted && !isGeneratingPage && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGeneratePage(activePageIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Repaint
                      </Button>
                    </>
                  )}
                </div>
             </div>

             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 flex justify-center border border-gray-200">
                 {activePage ? (
                    <div className={!isCompleted && !isGeneratingPage ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <StorybookPageRenderer 
                          key={activePageIndex} 
                          page={activePage} 
                          metadata={state.layout.metadata} 
                        />
                    </div>
                 ) : null}
                 
                 {!isCompleted && !isGeneratingPage && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-200 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mb-4">
                             <Layers className="w-6 h-6 text-indigo-400" />
                          </div>
                          <h4 className="font-bold text-gray-900 font-serif text-xl mb-2">Blank Page</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the illustration and story text as a unified artwork.</p>
                          <Button 
                            onClick={() => handleGeneratePage(activePageIndex)}
                            className="bg-indigo-600 text-white w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Create Art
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
                                    isActive ? 'bg-indigo-600 border-indigo-600 text-white scale-110 shadow-indigo-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-300 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-indigo-900' : 'text-gray-400'}`}>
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
