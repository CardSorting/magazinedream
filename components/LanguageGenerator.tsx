import React, { useState, useEffect } from 'react';
import { LanguageState, LanguageArtifact, LanguageStyleId, LanguageLesson } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { LANGUAGE_STYLES, LANGUAGE_SCHEMA, getLanguageSystemPrompt, getLanguageStyleById } from '../prompts/language';
import { Button } from './ui/Button';
import { LessonRenderer } from './language/LessonRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette, Languages, Plus, Trash2, GripVertical, Book, Users, GraduationCap, AlertCircle } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Blueprint', icon: FileText, desc: 'Curriculum Scope' },
  { id: 2, title: 'Pedagogy', icon: Palette, desc: 'Teaching Style' },
  { id: 3, title: 'Immersion', icon: ImageIcon, desc: 'Visual Context' },
  { id: 4, title: 'Courseware', icon: LayoutTemplate, desc: 'Generated Book' },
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
  
  // --- Local State for Builder ---
  const [courseTitle, setCourseTitle] = useState('');
  const [targetLang, setTargetLang] = useState('');
  const [audience, setAudience] = useState('Adult Learners');
  const [level, setLevel] = useState('Beginner (A1)');
  const [lessonPrompts, setLessonPrompts] = useState<string[]>(['Introduction & Greetings', '']);

  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // Sync builder state to transcript for AI context
  useEffect(() => {
    const formattedTranscript = `
COURSE METADATA:
- TITLE: ${courseTitle}
- TARGET LANGUAGE: ${targetLang}
- AUDIENCE: ${audience}
- PROFICIENCY LEVEL: ${level}

CURRICULUM MODULES (Strictly follow this order):
${lessonPrompts.map((p, i) => `Module ${i + 1}: ${p}`).join('\n')}`;
    setState(prev => ({ ...prev, transcript: formattedTranscript }));
  }, [courseTitle, targetLang, audience, level, lessonPrompts]);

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
      setState(prev => ({ ...prev, error: "Please define a language and at least one module." }));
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
        "COURSE BLUEPRINT"
      );

      if (!artifact || !artifact.units) {
        throw new Error("Failed to generate valid curriculum structure. The AI response was incomplete.");
      }
      
      // Initialize state and sanitize data
      // Blueprint stage might return empty content_blocks, we ensure they are initialized
      const unitsWithStatus = (artifact.units || []).map(unit => ({
        ...unit,
        lessons: (unit.lessons || []).map(lesson => ({
            ...lesson,
            content_blocks: lesson.content_blocks || [], 
            practice: lesson.practice || [],
            assessment: lesson.assessment || { assessment_type: 'self_check', criteria: [] },
            isGeneratingImage: true 
        }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, units: unitsWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);

      // Trigger asset generation for the first lesson immediately
      if (unitsWithStatus[0]?.lessons[0]) {
         generateLessonAsset(0, 0, unitsWithStatus[0].lessons[0]);
      }

    } catch (err) {
      console.error("Generation Error:", err);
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
    <div className="bg-white p-8 rounded-xl shadow-lg border border-indigo-50 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100">
        <div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Curriculum Blueprint</h2>
           <p className="text-gray-500 mt-2 text-sm">Define the scope, audience, and modular structure of your course.</p>
        </div>
        <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center">
            <Book className="w-6 h-6 text-indigo-600" />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 mb-8">
         <div className="space-y-6">
             {/* Left Column: Metadata */}
             <div>
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                    <Languages className="w-4 h-4" /> Target Language
                </label>
                <input
                    type="text"
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 font-bold"
                    placeholder="e.g. Japanese"
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value)}
                />
            </div>

            <div>
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                    <Book className="w-4 h-4" /> Course Title
                </label>
                <input
                    type="text"
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900"
                    placeholder="e.g. Tokyo Survival Guide"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                        <Users className="w-4 h-4" /> Audience
                    </label>
                    <select
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                        value={audience}
                        onChange={(e) => setAudience(e.target.value)}
                    >
                        <option>Adult Learners</option>
                        <option>Young Adults</option>
                        <option>Children (5-8)</option>
                        <option>Business Professionals</option>
                        <option>Travelers</option>
                    </select>
                </div>
                <div>
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                        <GraduationCap className="w-4 h-4" /> Proficiency
                    </label>
                    <select
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                    >
                        <option>Absolute Beginner (A0)</option>
                        <option>Beginner (A1)</option>
                        <option>Elementary (A2)</option>
                        <option>Intermediate (B1)</option>
                        <option>Upper Intermediate (B2)</option>
                        <option>Advanced (C1)</option>
                    </select>
                </div>
            </div>
         </div>

         <div className="space-y-4">
            {/* Right Column: Modules */}
             <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                    <LayoutTemplate className="w-4 h-4" /> Syllabus Modules
                </label>
                <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full font-bold">
                    {lessonPrompts.length} Units
                </span>
             </div>
             
             <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar bg-gray-50 p-4 rounded-xl border border-gray-100">
                 {lessonPrompts.map((prompt, idx) => (
                   <div key={idx} className="flex gap-3 items-center group bg-white p-2 rounded-lg shadow-sm border border-gray-100 hover:border-indigo-300 transition-colors">
                     <div className="w-6 h-6 flex items-center justify-center bg-indigo-100 text-indigo-700 rounded text-xs font-bold shrink-0">
                       {idx + 1}
                     </div>
                     <input
                        type="text"
                        className="flex-1 p-2 bg-transparent border-none outline-none text-sm font-medium text-gray-700 placeholder-gray-400 focus:text-gray-900"
                        placeholder={`e.g. Ordering food at a restaurant...`}
                        value={prompt}
                        onChange={(e) => handleTopicChange(idx, e.target.value)}
                     />
                     <button 
                       onClick={() => handleRemoveTopic(idx)}
                       className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                       disabled={lessonPrompts.length === 1}
                     >
                       <Trash2 className="w-4 h-4" />
                     </button>
                   </div>
                 ))}
                 
                 <button 
                    onClick={handleAddTopic}
                    className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-white transition-all text-sm font-medium flex items-center justify-center gap-2"
                >
                    <Plus className="w-4 h-4" /> Add Module
                </button>
             </div>
         </div>
      </div>

      <div className="flex justify-end pt-6 border-t border-gray-100">
         <Button onClick={() => setStep(2)} disabled={!targetLang.trim() || !lessonPrompts[0].trim()}>
            Next: Pedagogy <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-lg border border-indigo-50 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100">
        <div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Pedagogical Method</h2>
           <p className="text-gray-500 mt-2 text-sm">Select the instructional design and visual aesthetic for the course.</p>
        </div>
        <Palette className="w-12 h-12 text-indigo-500 bg-indigo-50 rounded-xl p-3" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {Object.values(LANGUAGE_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as LanguageStyleId }))}
            className={`p-6 rounded-xl border-2 cursor-pointer transition-all hover:scale-[1.01] hover:shadow-md ${
              state.selectedStyleId === style.id 
                ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600' 
                : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}
          >
            <div className={`w-full h-32 mb-6 rounded-lg ${style.visualPreviewColor} opacity-30`} />
            <div className="flex items-center justify-between mb-2">
                <h3 className="font-serif font-bold text-xl text-gray-900">{style.name}</h3>
                {state.selectedStyleId === style.id && <CheckCircle2 className="w-5 h-5 text-indigo-600" />}
            </div>
            <p className="text-sm text-gray-600 leading-relaxed mb-4">{style.description}</p>
            <div className="flex flex-wrap gap-2">
                 <span className="text-[10px] uppercase font-bold bg-white border border-gray-200 px-2 py-1 rounded text-gray-500">Visuals</span>
                 <span className="text-[10px] uppercase font-bold bg-white border border-gray-200 px-2 py-1 rounded text-gray-500">Structure</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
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
    <div className="bg-white p-8 rounded-xl shadow-lg border border-indigo-50 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100">
        <div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Visual Context</h2>
           <p className="text-gray-500 mt-2 text-sm">Enhance learning with specific reference imagery (Optional).</p>
        </div>
        <div className="flex gap-3">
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
          className="border-2 border-dashed border-gray-300 rounded-xl h-72 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 hover:border-indigo-300 transition-all group"
        >
          <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
             <Sparkles className="w-8 h-8 text-indigo-500" />
          </div>
          <span className="font-bold text-gray-900 text-lg">AI-Powered Visuals Active</span>
          <p className="text-sm mt-2 text-gray-500 max-w-sm text-center leading-relaxed">
            The AI is configured to generate culturally accurate and pedagogically relevant illustrations for each lesson automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-h-[400px] overflow-y-auto pr-2">
          {state.images.map((img, idx) => (
            <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden shadow-md border border-gray-200">
              <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
              <button
                onClick={() => removeMedia(idx)}
                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div 
            onClick={triggerUpload}
            className="aspect-square rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 hover:border-indigo-300 transition-all"
          >
             <Plus className="w-8 h-8 mb-2" />
             <span className="text-xs font-bold uppercase tracking-wide">Add Reference</span>
          </div>
        </div>
      )}

      <div className="flex flex-col mt-8 pt-6 border-t border-gray-100">
         {state.error && (
            <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 border border-red-100">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="text-sm font-medium">{state.error}</span>
            </div>
         )}
         <div className="flex justify-between w-full">
            <Button variant="secondary" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            <Button 
                onClick={handleGenerate} 
                isLoading={state.isGeneratingPlan}
                className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200"
            >
                <Sparkles className="w-4 h-4" /> Generate Courseware
            </Button>
         </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="max-w-5xl mx-auto animate-in zoom-in-95 duration-500">
        
        {/* Floating Toolbar */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 sticky top-5 z-40 bg-white/95 backdrop-blur-xl p-4 rounded-xl border border-gray-200 shadow-xl">
           <div className="mb-4 md:mb-0">
              <div className="flex items-center gap-2 mb-1">
                 <h2 className="font-bold text-gray-900 text-xl font-serif">{state.layout?.metadata.title || "Untitled Course"}</h2>
                 <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-bold uppercase tracking-wide rounded-full">
                    {state.layout?.metadata.proficiency_level}
                 </span>
              </div>
              <p className="text-xs text-gray-500 uppercase tracking-widest font-medium">
                  {state.layout?.metadata.target_language} • {state.layout?.metadata.estimated_duration}
              </p>
           </div>
           
           <div className="flex gap-3">
             <Button variant="outline" onClick={() => setStep(1)} className="text-xs h-10 border-gray-300">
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

        <div className="bg-gray-100/50 py-12 px-4 rounded-2xl min-h-screen">
           {/* Loop through Units */}
           {state.layout?.units.map((unit, uIdx) => (
               <div key={uIdx} className="mb-16">
                   {/* Unit Header */}
                   <div className="max-w-3xl mx-auto mb-8 text-center">
                       <span className="text-xs font-bold text-indigo-600 uppercase tracking-[0.2em] mb-2 block">
                           Module {unit.unit_number}
                       </span>
                       <h3 className="text-4xl font-serif font-bold text-gray-900 mb-4">{unit.unit_title}</h3>
                       <p className="text-gray-600 italic max-w-xl mx-auto">{unit.unit_goal}</p>
                       <div className="h-1 w-20 bg-indigo-200 mx-auto mt-6 rounded-full" />
                   </div>

                   {/* Horizontal Scroller for Lessons in this Unit */}
                   <div className="flex overflow-x-auto gap-8 pb-8 px-4 justify-start lg:justify-center">
                       {unit.lessons.map((lesson, lIdx) => (
                           <LessonRenderer 
                              key={`${uIdx}-${lIdx}`} 
                              lesson={lesson} 
                              unitTitle={`Module ${unit.unit_number}: ${unit.unit_title}`}
                           />
                       ))}
                   </div>
               </div>
           ))}
        </div>
        
        <div className="text-center py-12 text-gray-400 text-sm font-serif italic border-t border-gray-200 mt-12">
           — End of Course Material —
        </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
      {step < 4 && (
        <div className="mb-12">
            <div className="flex justify-between items-center relative max-w-3xl mx-auto">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-100 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent group cursor-default">
                            <div 
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 shadow-sm ${
                                    isActive ? 'bg-indigo-600 border-indigo-600 text-white scale-110 shadow-indigo-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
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

      <div className="min-h-[600px] mb-20">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </div>
    </div>
  );
};