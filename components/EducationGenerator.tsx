
import React, { useState, useEffect } from 'react';
import { EducationState, EducationArtifact, EducationSection, EducationStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  EDUCATION_STYLES, 
  EDUCATION_BLUEPRINT_SCHEMA, 
  SINGLE_SECTION_SCHEMA, 
  getEducationBlueprintSystemPrompt, 
  getSectionExpansionPrompt, 
  getEducationStyleById 
} from '../prompts/education';
import { Button } from './ui/Button';
import { LessonRenderer } from './education/LessonRenderer';
import { 
  FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette, Library, 
  Lock, RefreshCw, ChevronRight, GraduationCap, Layers, Plus, Trash2, GripVertical, Beaker
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Curriculum', icon: FileText, desc: 'Scope' },
  { id: 2, title: 'Pedagogy', icon: Palette, desc: 'Method' },
  { id: 3, title: 'Materials', icon: ImageIcon, desc: 'Assets' },
  { id: 4, title: 'Publisher', icon: LayoutTemplate, desc: 'Build' },
];

export const EducationGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<EducationState>({
    transcript: '',
    images: [],
    selectedStyleId: 'textbook',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    subject: 'History',
    audience: 'University Undergrad',
    difficulty: 'Intermediate',
    sourceMaterial: '',
    modules: ['Table of Contents', 'Foundations & Theory', 'Practical Applications', 'Glossary', 'Index']
  });

  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [isGeneratingSection, setIsGeneratingSection] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  const handleNextStep = () => {
    const structuredTranscript = `
      Course Title: ${formData.title}
      Subject Domain: ${formData.subject}
      Target Audience: ${formData.audience}
      Difficulty Level: ${formData.difficulty}
      
      === START SOURCE MATERIAL ===
      ${formData.sourceMaterial || "No specific source text provided. Generate content based on the module titles."}
      === END SOURCE MATERIAL ===

      Proposed Modules:
      ${formData.modules.map((mod, i) => `${i + 1}. ${mod}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, modules: [...prev.modules, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newModules = [...formData.modules];
    newModules[index] = value;
    setFormData(prev => ({ ...prev, modules: newModules }));
  };

  const removeModule = (index: number) => {
    if (formData.modules.length <= 1) return;
    const newModules = formData.modules.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, modules: newModules }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please describe your course goals." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getEducationBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<EducationArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        EDUCATION_BLUEPRINT_SCHEMA,
        "ACADEMIC BLUEPRINT"
      );
      
      // Initialize sections with empty content
      const modulesWithStatus = (artifact.modules || []).map(mod => ({
        ...mod,
        sections: (mod.sections || []).map(section => ({
          ...section,
          content_blocks: [],
          activities: [],
          isGeneratingImage: false
        }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, modules: modulesWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActiveModuleIndex(0);
      setActiveSectionIndex(0);

    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "Failed to generate course blueprint" 
      }));
    }
  };

  // STEP 2: BUILD SECTION
  const handleGenerateSection = async (mIdx: number, sIdx: number) => {
    if (!state.layout) return;
    setIsGeneratingSection(true);
    const module = state.layout.modules[mIdx];
    const section = module.sections[sIdx];

    try {
      const courseContext = `
        Course: ${state.layout.metadata.title}
        Subject: ${state.layout.metadata.subject}
        Audience: ${state.layout.metadata.target_audience}
        Module: ${module.title} - ${module.description}
        Section: ${section.title}
        Goal: ${section.learning_goal}

        ${state.transcript}
      `;

      const systemPrompt = getSectionExpansionPrompt(state.selectedStyleId, courseContext);

      // 1. Generate Content
      // Cast to 'any' to handle the mapping between schema field 'visual_prompt' and type field 'layout_description'
      const content = await generateStructuredLayout<any>(
        `Create content for section: ${section.title}`,
        [],
        systemPrompt,
        SINGLE_SECTION_SCHEMA,
        "SECTION CONTENT"
      );

      // 2. Generate Diagram
      const style = getEducationStyleById(state.selectedStyleId);
      
      // Prompt optimized for isolated diagram/chart
      const visualPrompt = `Academic diagram: ${content.visual_prompt}. 
      Caption: ${content.figure_caption}.
      Style: Clean, professional, textbook illustration, white background. High resolution.
      Subject: ${state.layout.metadata.subject}.`;

      // Update state with content first
      setState(prev => {
        if (!prev.layout) return prev;
        const newModules = [...prev.layout.modules];
        const newSections = [...newModules[mIdx].sections];
        
        newSections[sIdx] = {
          ...newSections[sIdx],
          ...content,
          layout_description: content.visual_prompt, // Map for storage
          figure_caption: content.figure_caption, // Map new field
          isGeneratingImage: true 
        };
        
        newModules[mIdx] = { ...newModules[mIdx], sections: newSections };
        return { ...prev, layout: { ...prev.layout, modules: newModules } };
      });

      generateSectionVisual(mIdx, sIdx, visualPrompt, style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setState(prev => ({...prev, error: "Section generation failed"}));
       setIsGeneratingSection(false);
    }
  };

  const generateSectionVisual = async (mIdx: number, sIdx: number, prompt: string, styleModifier: string) => {
    try {
      // Use 4:3 for academic diagrams (landscape-ish or rectangular)
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '4:3');
      
      setState(prev => {
        if (!prev.layout) return prev;
        const newModules = [...prev.layout.modules];
        const newSections = [...newModules[mIdx].sections];
        
        newSections[sIdx] = {
          ...newSections[sIdx],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        
        newModules[mIdx] = { ...newModules[mIdx], sections: newSections };
        return { ...prev, layout: { ...prev.layout, modules: newModules } };
      });
    } catch (error) {
      console.error(error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newModules = [...prev.layout.modules];
        const newSections = [...newModules[mIdx].sections];
        newSections[sIdx] = { ...newSections[sIdx], isGeneratingImage: false };
        newModules[mIdx] = { ...newModules[mIdx], sections: newSections };
        return { ...prev, layout: { ...prev.layout, modules: newModules } };
      });
    } finally {
      setIsGeneratingSection(false);
    }
  };

  const handleApproveAndNext = () => {
    if (!state.layout) return;
    const currentModule = state.layout.modules[activeModuleIndex];
    
    if (activeSectionIndex < currentModule.sections.length - 1) {
      setActiveSectionIndex(prev => prev + 1);
    } else if (activeModuleIndex < state.layout.modules.length - 1) {
      setActiveModuleIndex(prev => prev + 1);
      setActiveSectionIndex(0);
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.education-page');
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
    <div className="bg-white rounded-xl shadow-lg border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-blue-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-4 shadow-md">
              <Library className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Academic Producer</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Design a comprehensive curriculum. Input your source material to preserve key definitions and text.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-blue-400 mb-1.5 uppercase tracking-widest font-serif">Course Title</label>
             <input 
               className="w-full p-4 bg-blue-50/50 border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 focus:bg-white transition-all font-serif text-xl placeholder:text-blue-200 outline-none text-gray-900"
               placeholder="Introduction to Astrophysics"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-blue-400 mb-1.5 uppercase tracking-widest font-serif">Subject Domain</label>
                <input 
                  className="w-full p-3 bg-white border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Physics, History, Code"
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-blue-400 mb-1.5 uppercase tracking-widest font-serif">Level</label>
                <select 
                  className="w-full p-3 bg-white border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-sans text-sm h-[52px]"
                  value={formData.difficulty}
                  onChange={(e) => setFormData(prev => ({ ...prev, difficulty: e.target.value }))}
                >
                  <option value="Beginner">Beginner (101)</option>
                  <option value="Intermediate">Intermediate (Undergrad)</option>
                  <option value="Advanced">Advanced (Masters/PhD)</option>
                  <option value="Professional">Professional Development</option>
                  <option value="K-12">K-12 Education</option>
                </select>
             </div>
           </div>
           
           <div className="group">
             <label className="block text-xs font-bold text-blue-400 mb-1.5 uppercase tracking-widest font-serif">Source Material / Notes</label>
             <textarea 
               className="w-full p-3 bg-white border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-mono text-sm h-32 resize-none placeholder:text-gray-300"
               placeholder="Paste your lecture notes, syllabus text, or raw content here to preserve it in the generated lessons..."
               value={formData.sourceMaterial}
               onChange={(e) => setFormData(prev => ({ ...prev, sourceMaterial: e.target.value }))}
             />
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-blue-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-lg">
              Generate Syllabus <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[420px] bg-slate-50 p-8 flex flex-col border-l border-blue-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-blue-900 font-serif uppercase tracking-wider text-sm">Course Modules</h3>
              <p className="text-xs text-gray-400 mt-1">Topic Breakdown</p>
           </div>
           <span className="bg-white border border-blue-200 px-3 py-1 rounded-full text-[10px] font-bold text-blue-600 font-mono">
              {formData.modules.length} MODS
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.modules.map((mod, idx) => (
             <div key={idx} className="bg-white p-4 border border-blue-100 shadow-sm rounded-lg group hover:border-blue-400 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-slate-300 cursor-grab active:cursor-grabbing hover:text-slate-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-blue-300 mb-1 uppercase">Module {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-slate-300"
                    placeholder="Topic Name..."
                    value={mod}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded"
                 disabled={formData.modules.length <= 1}
               >
                 <Trash2 className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-blue-300 rounded-lg text-blue-500 font-bold text-xs uppercase hover:bg-blue-50 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Topic
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Pedagogical Method</h2>
           <p className="text-gray-500 mt-1">Select the teaching style best suited for this subject.</p>
        </div>
        <Palette className="w-8 h-8 text-blue-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(EDUCATION_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as EducationStyleId }))}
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
            Next: Materials <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Contextual Assets</h2>
           <p className="text-gray-500 mt-1">Optional: Upload diagrams, primary sources, or reference photos.</p>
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
            The AI will generate academic diagrams, historical recreations, or scientific illustrations based on the syllabus.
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
    
    const activeModule = state.layout.modules[activeModuleIndex];
    const activeSection = activeModule?.sections[activeSectionIndex];
    const isCompleted = activeSection?.content_blocks?.length > 0;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR NAVIGATION */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-blue-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-blue-700 mt-1 uppercase tracking-wider">{state.layout.metadata.difficulty_level}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-4">
               {state.layout.modules.map((mod, mIdx) => (
                 <div key={mIdx}>
                    <div className="px-3 py-2 text-xs font-bold text-blue-600 uppercase tracking-widest sticky top-0 bg-white z-10 flex items-center justify-between">
                       <span>Module {mod.module_number}</span>
                       <GraduationCap className="w-3 h-3 opacity-50" />
                    </div>
                    <div className="space-y-1">
                      {mod.sections.map((section, sIdx) => {
                        const isActive = mIdx === activeModuleIndex && sIdx === activeSectionIndex;
                        const hasContent = section.content_blocks?.length > 0;
                        
                        return (
                          <button
                            key={sIdx}
                            onClick={() => { setActiveModuleIndex(mIdx); setActiveSectionIndex(sIdx); }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center justify-between group ${
                              isActive 
                                ? 'bg-blue-600 text-white shadow-md' 
                                : 'hover:bg-gray-100 text-gray-600'
                            }`}
                          >
                            <span className="truncate font-serif">{section.title}</span>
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
                      Module {activeModule.module_number}
                   </span>
                   <span className="text-gray-400 text-sm">/</span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activeSection.title}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingSection && (
                    <Button 
                      onClick={() => handleGenerateSection(activeModuleIndex, activeSectionIndex)}
                      className="bg-blue-600 hover:bg-blue-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Create Content
                    </Button>
                  )}
                  
                  {isGeneratingSection && (
                    <div className="flex items-center gap-2 text-blue-600 text-sm font-bold bg-blue-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Researching...
                    </div>
                  )}

                  {isCompleted && !isGeneratingSection && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGenerateSection(activeModuleIndex, activeSectionIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Update
                      </Button>
                      <Button 
                        onClick={handleApproveAndNext}
                        className="bg-green-600 hover:bg-green-700 h-9 text-xs"
                      >
                        Approve & Next <ChevronRight className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
             </div>

             {/* Viewport */}
             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 border border-gray-200 flex justify-center">
                 {activeSection ? (
                    <div className="transition-all">
                        <LessonRenderer 
                          key={`${activeModuleIndex}-${activeSectionIndex}`} 
                          section={activeSection} 
                          moduleTitle={activeModule.title}
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a section</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!isCompleted && !isGeneratingSection && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-blue-100 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                             <Beaker className="w-6 h-6 text-blue-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Section Outline Ready</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the full academic text, diagrams, and activities.</p>
                          <Button 
                            onClick={() => handleGenerateSection(activeModuleIndex, activeSectionIndex)}
                            className="bg-blue-600 hover:bg-blue-700 w-full"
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
