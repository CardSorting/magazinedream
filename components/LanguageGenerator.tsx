import React, { useState, useEffect } from 'react';
import { LanguageState, LanguageArtifact, LanguageLesson, LanguageStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  LANGUAGE_STYLES, 
  BLUEPRINT_SCHEMA, 
  SINGLE_LESSON_SCHEMA, 
  getBlueprintSystemPrompt, 
  getLessonExpansionPrompt, 
  getLanguageStyleById 
} from '../prompts/language';
import { Button } from './ui/Button';
import { LessonRenderer } from './language/LessonRenderer';
import { 
  FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette, Languages, 
  Lock, RefreshCw, ChevronRight, GraduationCap, Layers
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Scope', icon: FileText, desc: 'Curriculum' },
  { id: 2, title: 'Pedagogy', icon: Palette, desc: 'Teaching Style' },
  { id: 3, title: 'Immersion', icon: ImageIcon, desc: 'Visual Context' },
  { id: 4, title: 'Courseware', icon: LayoutTemplate, desc: 'Production' },
];

export const LanguageGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<LanguageState>({
    transcript: '',
    images: [],
    selectedStyleId: 'textbook',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activeUnitIndex, setActiveUnitIndex] = useState(0);
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [isGeneratingLesson, setIsGeneratingLesson] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please describe your course goals." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<LanguageArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        BLUEPRINT_SCHEMA,
        "COURSE GOALS"
      );
      
      // Initialize lessons with empty content
      const unitsWithStatus = (artifact.units || []).map(unit => ({
        ...unit,
        lessons: (unit.lessons || []).map(lesson => ({
          ...lesson,
          content_blocks: [],
          practice: [],
          isGeneratingImage: false
        }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, units: unitsWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActiveUnitIndex(0);
      setActiveLessonIndex(0);

    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "Failed to generate course blueprint" 
      }));
    }
  };

  // STEP 2: BUILD LESSON
  const handleGenerateLesson = async (uIdx: number, lIdx: number) => {
    if (!state.layout) return;
    setIsGeneratingLesson(true);
    const unit = state.layout.units[uIdx];
    const lesson = unit.lessons[lIdx];

    try {
      const courseContext = `
        Course: ${state.layout.metadata.title}
        Target Language: ${state.layout.metadata.target_language}
        Level: ${state.layout.metadata.proficiency_level}
        Unit: ${unit.unit_title} - ${unit.unit_goal}
        Lesson: ${lesson.lesson_title}
        Focus: ${lesson.lesson_focus}
      `;

      const systemPrompt = getLessonExpansionPrompt(state.selectedStyleId, courseContext);

      // 1. Generate Content
      const content = await generateStructuredLayout<Partial<LanguageLesson>>(
        `Create content for lesson: ${lesson.lesson_title}`,
        [],
        systemPrompt,
        SINGLE_LESSON_SCHEMA,
        "LESSON REQUEST"
      );

      // 2. Generate Full Page Image
      const style = getLanguageStyleById(state.selectedStyleId);
      
      // Construct prompt for the visual model
      const visualPrompt = `Full page language textbook layout. Lesson Title: ${lesson.lesson_title}. 
      Visual Layout: ${content.layout_description}. 
      Key text visible: "${content.content_blocks?.[0]?.content.substring(0, 50)}...".
      Target Language: ${state.layout.metadata.target_language}.`;

      // Update state with content first
      setState(prev => {
        if (!prev.layout) return prev;
        const newUnits = [...prev.layout.units];
        const newLessons = [...newUnits[uIdx].lessons];
        
        newLessons[lIdx] = {
          ...newLessons[lIdx],
          ...content,
          isGeneratingImage: true 
        };
        
        newUnits[uIdx] = { ...newUnits[uIdx], lessons: newLessons };
        return { ...prev, layout: { ...prev.layout, units: newUnits } };
      });

      generateLessonVisual(uIdx, lIdx, visualPrompt, style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setState(prev => ({...prev, error: "Lesson generation failed"}));
       setIsGeneratingLesson(false);
    }
  };

  const generateLessonVisual = async (uIdx: number, lIdx: number, prompt: string, styleModifier: string) => {
    try {
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '3:4');
      
      setState(prev => {
        if (!prev.layout) return prev;
        const newUnits = [...prev.layout.units];
        const newLessons = [...newUnits[uIdx].lessons];
        
        newLessons[lIdx] = {
          ...newLessons[lIdx],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        
        newUnits[uIdx] = { ...newUnits[uIdx], lessons: newLessons };
        return { ...prev, layout: { ...prev.layout, units: newUnits } };
      });
    } catch (error) {
      console.error(error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newUnits = [...prev.layout.units];
        const newLessons = [...newUnits[uIdx].lessons];
        newLessons[lIdx] = { ...newLessons[lIdx], isGeneratingImage: false };
        newUnits[uIdx] = { ...newUnits[uIdx], lessons: newLessons };
        return { ...prev, layout: { ...prev.layout, units: newUnits } };
      });
    } finally {
      setIsGeneratingLesson(false);
    }
  };

  const handleApproveAndNext = () => {
    if (!state.layout) return;
    const currentUnit = state.layout.units[activeUnitIndex];
    
    if (activeLessonIndex < currentUnit.lessons.length - 1) {
      setActiveLessonIndex(prev => prev + 1);
    } else if (activeUnitIndex < state.layout.units.length - 1) {
      setActiveUnitIndex(prev => prev + 1);
      setActiveLessonIndex(0);
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.language-page');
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
    <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-4">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Curriculum Scope</h2>
           <p className="text-gray-500 mt-1">Describe the language, level, and audience (e.g., "Business Japanese for Beginners").</p>
        </div>
        <Languages className="w-8 h-8 text-blue-500" />
      </div>
      <textarea
        className="w-full h-80 p-6 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none font-sans text-sm leading-relaxed"
        placeholder="e.g. A survival French course for tourists visiting Paris, focusing on ordering food and asking directions..."
        value={state.transcript}
        onChange={(e) => setState(prev => ({ ...prev, transcript: e.target.value }))}
      />
      <div className="flex justify-end mt-6">
         <Button onClick={() => setStep(2)} disabled={!state.transcript.trim()}>
            Next: Pedagogy <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Teaching Style</h2>
           <p className="text-gray-500 mt-1">Select the pedagogical approach.</p>
        </div>
        <Palette className="w-8 h-8 text-blue-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(LANGUAGE_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as LanguageStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-blue-500 bg-blue-50' 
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
            Next: Immersion <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Contextual Imagery</h2>
           <p className="text-gray-500 mt-1">Optional: Upload images for cultural context.</p>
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
          <Sparkles className="w-12 h-12 mb-3 text-blue-500" />
          <span className="font-medium text-gray-900">AI Context Generation</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate culturally accurate illustrations and diagrams for each lesson.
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
    
    const activeUnit = state.layout.units[activeUnitIndex];
    const activeLesson = activeUnit?.lessons[activeLessonIndex];
    const isCompleted = activeLesson?.content_blocks?.length > 0;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR NAVIGATION */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-blue-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-blue-700 mt-1 uppercase tracking-wider">{state.layout.metadata.proficiency_level}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-4">
               {state.layout.units.map((unit, uIdx) => (
                 <div key={uIdx}>
                    <div className="px-3 py-2 text-xs font-bold text-blue-600 uppercase tracking-widest sticky top-0 bg-white z-10 flex items-center justify-between">
                       <span>Unit {unit.unit_number}</span>
                       <GraduationCap className="w-3 h-3 opacity-50" />
                    </div>
                    <div className="space-y-1">
                      {unit.lessons.map((lesson, lIdx) => {
                        const isActive = uIdx === activeUnitIndex && lIdx === activeLessonIndex;
                        const hasContent = lesson.content_blocks?.length > 0;
                        
                        return (
                          <button
                            key={lIdx}
                            onClick={() => { setActiveUnitIndex(uIdx); setActiveLessonIndex(lIdx); }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center justify-between group ${
                              isActive 
                                ? 'bg-blue-600 text-white shadow-md' 
                                : 'hover:bg-gray-100 text-gray-600'
                            }`}
                          >
                            <span className="truncate font-serif">{lesson.lesson_title}</span>
                            {hasContent ? (
                              <CheckCircle2 className={`w-3 h-3 ${isActive ? 'text-blue-200' : 'text-green-500'}`} />
                            ) : (
                              <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-blue-400' : 'bg-gray-200'}`} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                 </div>
               ))}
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
                   <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      Unit {activeUnit.unit_number}
                   </span>
                   <span className="text-gray-400 text-sm">/</span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activeLesson.lesson_title}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingLesson && (
                    <Button 
                      onClick={() => handleGenerateLesson(activeUnitIndex, activeLessonIndex)}
                      className="bg-blue-600 hover:bg-blue-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Design Lesson
                    </Button>
                  )}
                  
                  {isGeneratingLesson && (
                    <div className="flex items-center gap-2 text-blue-600 text-sm font-bold bg-blue-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Creating Material...
                    </div>
                  )}

                  {isCompleted && !isGeneratingLesson && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGenerateLesson(activeUnitIndex, activeLessonIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Regenerate
                      </Button>
                      <Button 
                        onClick={handleApproveAndNext}
                        className="bg-green-600 hover:bg-green-700 h-9 text-xs"
                      >
                        Next Lesson <ChevronRight className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
             </div>

             {/* Viewport */}
             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 border border-gray-200 flex justify-center">
                 {activeLesson ? (
                    <div className={!isCompleted && !isGeneratingLesson ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <LessonRenderer 
                          key={`${activeUnitIndex}-${activeLessonIndex}`} 
                          lesson={activeLesson} 
                          unitTitle={activeUnit.unit_title}
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a lesson</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!isCompleted && !isGeneratingLesson && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-blue-100 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                             <Layers className="w-6 h-6 text-blue-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Lesson Plan Empty</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the full textbook layout, exercises, and assessments.</p>
                          <Button 
                            onClick={() => handleGenerateLesson(activeUnitIndex, activeLessonIndex)}
                            className="bg-blue-600 hover:bg-blue-700 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Start Lesson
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
                                    isActive ? 'bg-blue-600 border-blue-600 text-white scale-110 shadow-blue-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-blue-900' : 'text-gray-400'}`}>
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