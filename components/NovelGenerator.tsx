
import React, { useState, useEffect } from 'react';
import { NovelState, NovelArtifact, NovelChapter, NovelStyleId } from '../types';
import { generateStructuredLayout } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  NOVEL_STYLES, 
  NOVEL_BLUEPRINT_SCHEMA, 
  SINGLE_CHAPTER_SCHEMA, 
  getNovelBlueprintSystemPrompt, 
  getChapterExpansionPrompt
} from '../prompts/novel';
import { Button } from './ui/Button';
import { ChapterRenderer } from './novel/ChapterRenderer';
import { 
  Book, FileText, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Settings, Palette,
  RefreshCw, ChevronRight, Layers, Trash2, GripVertical, Plus, Feather
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Concept', icon: Settings, desc: 'Setup' },
  { id: 2, title: 'Voice', icon: Palette, desc: 'Style' },
  { id: 3, title: 'Details', icon: FileText, desc: 'Inputs' },
  { id: 4, title: 'Manuscript', icon: Book, desc: 'Write' },
];

export const NovelGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<NovelState>({
    transcript: '',
    images: [],
    selectedStyleId: 'literary_fiction',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    genre: 'Mystery',
    penName: 'A.I. Wolfe',
    audience: 'Adult',
    chapters: ['The Discovery', 'The Investigation', 'The Twist', 'The Resolution']
  });

  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [isGeneratingChapter, setIsGeneratingChapter] = useState(false);
  
  // Media hook exists for compatibility but won't be used for prompts in this text-only mode
  const { media, handleFileChange } = useMedia(true);

  useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  const handleNextStep = () => {
    const structuredTranscript = `
      Novel Title: ${formData.title}
      Genre: ${formData.genre}
      Author Name: ${formData.penName}
      Target Audience: ${formData.audience}
      Proposed Chapter Outline:
      ${formData.chapters.map((c, i) => `${i + 1}. ${c}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, chapters: [...prev.chapters, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newChapters = [...formData.chapters];
    newChapters[index] = value;
    setFormData(prev => ({ ...prev, chapters: newChapters }));
  };

  const removeModule = (index: number) => {
    if (formData.chapters.length <= 1) return;
    const newChapters = formData.chapters.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, chapters: newChapters }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a novel concept." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getNovelBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<NovelArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        NOVEL_BLUEPRINT_SCHEMA,
        "NOVEL BLUEPRINT"
      );
      
      // Initialize chapters with empty content
      const chaptersWithStatus = (artifact.chapters || []).map(chap => ({
        ...chap,
        content: '',
        isGenerating: false
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, chapters: chaptersWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActiveChapterIndex(0);

    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "Failed to generate blueprint" 
      }));
    }
  };

  // STEP 2: WRITE CHAPTER (TEXT ONLY)
  const handleGenerateChapter = async (cIdx: number) => {
    if (!state.layout) return;
    setIsGeneratingChapter(true);
    const chapter = state.layout.chapters[cIdx];

    try {
      // Set generating state for specific chapter
      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        newChapters[cIdx] = { ...newChapters[cIdx], isGenerating: true };
        return { ...prev, layout: { ...prev.layout, chapters: newChapters } };
      });

      const novelContext = `
        Title: ${state.layout.metadata.title}
        Genre: ${state.layout.metadata.genre}
        Author: ${state.layout.metadata.author_pen_name}
        Chapter: ${chapter.chapter_number} - ${chapter.title}
        Summary: ${chapter.summary}
      `;

      const systemPrompt = getChapterExpansionPrompt(state.selectedStyleId, novelContext);

      // 1. Generate Text Content
      const content = await generateStructuredLayout<Partial<NovelChapter>>(
        `Write chapter: ${chapter.title}`,
        [],
        systemPrompt,
        SINGLE_CHAPTER_SCHEMA,
        "CHAPTER WRITING"
      );

      // 2. Update State with Text (No Image Generation)
      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        newChapters[cIdx] = {
          ...newChapters[cIdx],
          ...content,
          isGenerating: false
        };
        return { ...prev, layout: { ...prev.layout, chapters: newChapters } };
      });

    } catch (err) {
       console.error(err);
       setState(prev => {
         if (!prev.layout) return prev;
         const newChapters = [...prev.layout.chapters];
         newChapters[cIdx] = { ...newChapters[cIdx], isGenerating: false };
         return { ...prev, layout: { ...prev.layout, chapters: newChapters }, error: "Chapter generation failed" };
       });
    } finally {
        setIsGeneratingChapter(false);
    }
  };

  const handleApproveAndNext = () => {
    if (!state.layout) return;
    if (activeChapterIndex < state.layout.chapters.length - 1) {
      setActiveChapterIndex(prev => prev + 1);
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.novel-page');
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
    <div className="bg-white rounded-xl shadow-lg border border-stone-200 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[500px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-stone-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-stone-800 rounded-lg flex items-center justify-center mb-4 shadow-md shadow-stone-300">
              <Book className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Traditional Novelist</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Focus purely on the prose. Generate a full text manuscript formatted for reading, chapter by chapter.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-stone-500 mb-1.5 uppercase tracking-widest font-serif">Novel Title</label>
             <input 
               className="w-full p-4 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-stone-400 focus:bg-white transition-all font-serif text-xl placeholder:text-stone-300 outline-none text-gray-900"
               placeholder="The Silent Echo"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-stone-500 mb-1.5 uppercase tracking-widest font-serif">Genre</label>
                <input 
                  className="w-full p-3 bg-white border border-stone-200 rounded-lg focus:ring-2 focus:ring-stone-400 outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Mystery"
                  value={formData.genre}
                  onChange={(e) => setFormData(prev => ({ ...prev, genre: e.target.value }))}
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-stone-500 mb-1.5 uppercase tracking-widest font-serif">Pen Name</label>
                <input 
                  className="w-full p-3 bg-white border border-stone-200 rounded-lg focus:ring-2 focus:ring-stone-400 outline-none font-sans text-sm h-[52px]"
                  value={formData.penName}
                  onChange={(e) => setFormData(prev => ({ ...prev, penName: e.target.value }))}
                />
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-stone-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-stone-800 hover:bg-stone-900 text-white rounded-lg shadow-lg">
              Draft Outline <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[320px] bg-gray-50 p-8 flex flex-col border-l border-stone-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-gray-900 font-serif uppercase tracking-wider text-sm">Chapter List</h3>
              <p className="text-xs text-gray-400 mt-1">Structure</p>
           </div>
           <span className="bg-white border border-stone-200 px-3 py-1 rounded-full text-[10px] font-bold text-gray-600 font-mono">
              {formData.chapters.length} CHAPS
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.chapters.map((chap, idx) => (
             <div key={idx} className="bg-white p-3 border border-stone-200 shadow-sm rounded-lg group hover:border-stone-400 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-stone-300 cursor-grab active:cursor-grabbing hover:text-stone-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-stone-400 mb-1 uppercase">Chapter {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-stone-300"
                    placeholder="Chapter Title..."
                    value={chap}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded"
                 disabled={formData.chapters.length <= 1}
               >
                 <X className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-stone-300 rounded-lg text-stone-600 font-bold text-xs uppercase hover:bg-stone-100 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Chapter
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-stone-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Literary Voice</h2>
           <p className="text-gray-500 mt-1">Choose the narrative style for your book.</p>
        </div>
        <Feather className="w-8 h-8 text-stone-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(NOVEL_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as NovelStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-stone-800 bg-stone-50' 
                : 'border-stone-200 hover:border-stone-300'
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
            Next: Details <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-stone-200 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Story Details</h2>
           <p className="text-gray-500 mt-1">No visuals required. Focus on text.</p>
        </div>
      </div>
      
      <div 
        className="border-2 border-dashed border-stone-300 rounded-lg h-64 flex flex-col items-center justify-center text-gray-400 bg-stone-50"
      >
        <Book className="w-12 h-12 mb-3 text-stone-300" />
        <span className="font-medium text-gray-900">Pure Text Mode</span>
        <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
          The AI will act as your ghostwriter, focusing exclusively on generating high-quality prose without visual distractions.
        </span>
      </div>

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
    
    const activeChapter = state.layout.chapters[activeChapterIndex];
    const hasContent = !!activeChapter.content;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR NAVIGATION */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-stone-200 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-stone-200 bg-stone-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-stone-500 mt-1 uppercase tracking-wider">{state.layout.metadata.genre}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-2">
               {state.layout.chapters.map((c, idx) => {
                 const isActive = idx === activeChapterIndex;
                 const isDone = !!c.content;
                 
                 return (
                   <button
                     key={idx}
                     onClick={() => setActiveChapterIndex(idx)}
                     className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-center justify-between group ${
                       isActive 
                         ? 'bg-stone-800 text-white shadow-md' 
                         : 'hover:bg-stone-100 text-gray-600'
                     }`}
                   >
                     <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isActive ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'}`}>
                            {c.chapter_number}
                        </span>
                        <span className="font-serif truncate w-40">{c.title}</span>
                     </div>
                     {isDone ? (
                       <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-white' : 'text-green-500'}`} />
                     ) : (
                       <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-white/50' : 'bg-gray-200'}`} />
                     )}
                   </button>
                 );
               })}
             </div>

             <div className="p-4 border-t border-stone-200 bg-stone-50 flex flex-col gap-2">
                <Button 
                    onClick={handleExportPDF} 
                    disabled={isExporting}
                    isLoading={isExporting}
                    className="w-full text-xs h-9 bg-stone-900"
                >
                    <Download className="w-3 h-3" /> Export PDF
                </Button>
                <Button 
                    variant="outline"
                    onClick={() => setStep(1)} 
                    className="w-full text-xs h-9"
                >
                    Back to Outline
                </Button>
             </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex-1 flex flex-col gap-4 h-full">
             
             {/* Toolbar */}
             <div className="bg-white p-4 rounded-xl shadow-sm border border-stone-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-stone-100 text-stone-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      Chapter {activeChapter.chapter_number}
                   </span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activeChapter.title}</span>
                </div>

                <div className="flex gap-2">
                  {!hasContent && !isGeneratingChapter && (
                    <Button 
                      onClick={() => handleGenerateChapter(activeChapterIndex)}
                      className="bg-stone-800 hover:bg-stone-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Write Chapter
                    </Button>
                  )}
                  
                  {isGeneratingChapter && (
                    <div className="flex items-center gap-2 text-stone-600 text-sm font-bold bg-stone-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Writing...
                    </div>
                  )}

                  {hasContent && !isGeneratingChapter && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGenerateChapter(activeChapterIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Rewrite
                      </Button>
                      <Button 
                        onClick={handleApproveAndNext}
                        className="bg-green-600 hover:bg-green-700 h-9 text-xs"
                      >
                        Next Chapter <ChevronRight className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
             </div>

             {/* Viewport */}
             <div className="flex-1 overflow-y-auto bg-stone-100 rounded-xl p-8 border border-stone-200 flex justify-center">
                 {activeChapter ? (
                    <div className={!hasContent && !isGeneratingChapter ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <ChapterRenderer 
                          key={activeChapterIndex} 
                          chapter={activeChapter} 
                          metadata={state.layout.metadata} 
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a chapter</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!hasContent && !isGeneratingChapter && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-stone-200 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mb-4">
                             <Feather className="w-6 h-6 text-stone-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Outline Ready</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the full text for "{activeChapter.title}".</p>
                          <Button 
                            onClick={() => handleGenerateChapter(activeChapterIndex)}
                            className="bg-stone-800 hover:bg-stone-700 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Start Writing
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
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-stone-100 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent group cursor-default">
                            <div 
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 shadow-sm ${
                                    isActive ? 'bg-stone-800 border-stone-800 text-white scale-110 shadow-stone-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-stone-900' : 'text-gray-400'}`}>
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
