import React, { useState, useEffect } from 'react';
import { LanguageState, LanguageArtifact, LanguageStyleId, LanguageLesson } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { LANGUAGE_STYLES, LANGUAGE_SCHEMA, getLanguageSystemPrompt, getLanguageStyleById } from '../prompts/language';
import { Button } from './ui/Button';
import { LessonRenderer } from './language/LessonRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette, Languages, Plus, Trash2, GripVertical } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Scope', icon: FileText, desc: 'Structure' },
  { id: 2, title: 'Method', icon: Palette, desc: 'Teaching Style' },
  { id: 3, title: 'Context', icon: ImageIcon, desc: 'Visuals' },
  { id: 4, title: 'Curriculum', icon: LayoutTemplate, desc: 'Lessons' },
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
  
  // Local state for the Curriculum Builder (Step 1)
  const [targetLang, setTargetLang] = useState('');
  const [lessonPrompts, setLessonPrompts] = useState<string[]>(['']);

  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // Sync local builder state to the main transcript string used by the AI
  useEffect(() => {
    const formattedTranscript = `TARGET LANGUAGE: ${targetLang}\n\nREQUESTED CURRICULUM STRUCTURE:\n${lessonPrompts.map((p, i) => `Unit ${i + 1}: ${p}`).join('\n')}`;
    setState(prev => ({ ...prev, transcript: formattedTranscript }));
  }, [targetLang, lessonPrompts]);

  const handleAddTopic = () => {
    setLessonPrompts([...lessonPrompts, '']);
  };

  const handleRemoveTopic = (index: number) => {
    const newPrompts = lessonPrompts.filter((_, i) => i !== index);
    setLessonPrompts(newPrompts.length ? newPrompts : ['']);
  };

  const handleTopicChange = (index: number, value: string) => {
    const newPrompts = [...lessonPrompts];
    newPrompts[index] = value;
    setLessonPrompts(newPrompts);
  };

  const handleGenerate = async () => {
    if (!targetLang.trim() || lessonPrompts.every(p => !p.trim())) {
      setState(prev => ({ ...prev, error: "Please define a language and at least one lesson topic." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getLanguageSystemPrompt(state.selectedStyleId);

      // Use Generic Layout Generator
      const artifact = await generateStructuredLayout<LanguageArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        LANGUAGE_SCHEMA,
        "LANGUAGE CURRICULUM REQUEST"
      );
      
      // Initialize state for the first lesson of the first unit
      const unitsWithStatus = artifact.units.map(unit => ({
        ...unit,
        lessons: unit.lessons.map(lesson => ({
            ...lesson,
            isGeneratingImage: true // Mark as needing generation
        }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, units: unitsWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);

      // Trigger asset generation for the first lesson
      if (unitsWithStatus[0]?.lessons[0]) {
         generateLessonAsset(0, 0, unitsWithStatus[0].lessons[0]);
      }

    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  const generateLessonAsset = async (unitIndex: number, lessonIndex: number, lesson: LanguageLesson) => {
    try {
      const style = getLanguageStyleById(state.selectedStyleId);
      const prompt = `Educational illustration for a lesson on: ${lesson.lesson_title}. Context: ${lesson.lesson_focus}`;
      
      const assetUrl = await generateVisualAsset(prompt, style.imagePromptModifier, '16:9');

      setState(prev => {
        if (!prev.layout) return prev;
        const newUnits = [...prev.layout.units];
        const newLessons = [...newUnits[unitIndex].lessons];
        
        newLessons[lessonIndex] = {
          ...newLessons[lessonIndex],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        
        newUnits[unitIndex] = { ...newUnits[unitIndex], lessons: newLessons };
        
        return {
          ...prev,
          layout: { ...prev.layout, units: newUnits }
        };
      });

    } catch (error) {
      console.error(`Failed to generate asset for lesson ${lesson.lesson_title}`, error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newUnits = [...prev.layout.units];
        const newLessons = [...newUnits[unitIndex].lessons];
        newLessons[lessonIndex] = { ...newLessons[lessonIndex], isGeneratingImage: false };
        newUnits[unitIndex] = { ...newUnits[unitIndex], lessons: newLessons };
        return { ...prev, layout: { ...prev.layout, units: newUnits } };
      });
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
    <div className="bg-white p-8 rounded-xl shadow-sm border border-indigo-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Course Structure</h2>
           <p className="text-gray-500 mt-1">Define the language and build your curriculum unit by unit.</p>
        </div>
        <Languages className="w-8 h-8 text-indigo-500" />
      </div>

      <div className="space-y-6">
        {/* Target Language Input */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Target Language</label>
          <input
            type="text"
            className="w-full p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none font-sans text-sm font-medium"
            placeholder="e.g. Japanese, French for Travelers, Business English..."
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
          />
        </div>

        {/* Dynamic Topic List */}
        <div>
           <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
             Procedural Lesson Queue
           </label>
           
           <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
             {lessonPrompts.map((prompt, idx) => (
               <div key={idx} className="flex gap-2 items-center group">
                 <div className="w-8 h-8 flex items-center justify-center bg-gray-50 text-gray-400 rounded shrink-0 font-mono text-xs">
                   {idx + 1}
                 </div>
                 <input
                    type="text"
                    className="flex-1 p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm"
                    placeholder={`Topic or Goal for Unit ${idx + 1}...`}
                    value={prompt}
                    onChange={(e) => handleTopicChange(idx, e.target.value)}
                 />
                 <button 
                   onClick={() => handleRemoveTopic(idx)}
                   className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                   disabled={lessonPrompts.length === 1}
                 >
                   <Trash2 className="w-4 h-4" />
                 </button>
               </div>
             ))}
           </div>

           <button 
             onClick={handleAddTopic}
             className="mt-4 flex items-center gap-2 text-indigo-600 text-sm font-bold hover:bg-indigo-50 px-4 py-2 rounded-lg transition-colors"
           >
             <Plus className="w-4 h-4" /> Add Next Unit
           </button>
        </div>
      </div>

      <div className="flex justify-end mt-8 pt-6 border-t border-gray-100">
         <Button onClick={() => setStep(2)} disabled={!targetLang.trim() || !lessonPrompts[0].trim()}>
            Next: Method <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-indigo-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Pedagogical Method</h2>
           <p className="text-gray-500 mt-1">Choose a teaching style and visual approach.</p>
        </div>
        <Palette className="w-8 h-8 text-indigo-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(LANGUAGE_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as LanguageStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-indigo-500 bg-indigo-50' 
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
            Next: Context <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-indigo-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Contextual Visuals</h2>
           <p className="text-gray-500 mt-1">Optional: Upload reference images for specific scenarios.</p>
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
          <Sparkles className="w-12 h-12 mb-3 text-indigo-500" />
          <span className="font-medium text-gray-900">Auto-Visuals Enabled</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate contextual illustrations for every lesson automatically.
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
         <Button onClick={handleGenerate} isLoading={state.isGeneratingPlan}>
            <Sparkles className="w-4 h-4" /> Generate Curriculum
         </Button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="max-w-6xl mx-auto animate-in zoom-in-95 duration-500">
        
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 sticky top-5 z-40 bg-white/90 backdrop-blur-md p-4 rounded-xl border border-gray-100 shadow-lg">
           <div className="mb-4 md:mb-0">
              <h2 className="font-bold text-gray-900 text-lg font-serif">{state.layout?.metadata.title}</h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest">
                  {state.layout?.metadata.target_language} • {state.layout?.metadata.proficiency_level}
              </p>
           </div>
           
           <div className="flex gap-3">
             <Button variant="outline" onClick={() => setStep(1)} className="text-xs h-10">
                New Course
             </Button>
             <Button 
                onClick={handleExportPDF} 
                disabled={isExporting}
                isLoading={isExporting}
                className="bg-indigo-700 hover:bg-indigo-800 text-white h-10 text-xs shadow-md"
             >
                <Download className="w-4 h-4" />
                Export PDF
             </Button>
           </div>
        </div>

        <div className="bg-gray-200 py-12 rounded-xl overflow-x-auto">
           {/* Render all lessons from all units sequentially */}
           {state.layout?.units.flatMap((unit, uIdx) => 
               unit.lessons.map((lesson, lIdx) => (
                   <LessonRenderer 
                      key={`${uIdx}-${lIdx}`} 
                      lesson={lesson} 
                      unitTitle={unit.unit_title}
                   />
               ))
           )}
        </div>
        
        <div className="text-center py-12 text-gray-400 text-sm font-serif italic">
           End of Course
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
                                    isActive ? 'bg-indigo-600 border-indigo-600 text-white scale-110' : 
                                    isCompleted ? 'bg-green-500 border-green-500 text-white' : 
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