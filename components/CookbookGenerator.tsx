
import React, { useState, useEffect } from 'react';
import { CookbookState, CookbookArtifact, CookbookRecipe, CookbookStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  COOKBOOK_STYLES, 
  COOKBOOK_BLUEPRINT_SCHEMA, 
  SINGLE_RECIPE_SCHEMA,
  getCookbookBlueprintSystemPrompt, 
  getRecipeExpansionPrompt,
  getCookbookStyleById 
} from '../prompts/cookbook';
import { Button } from './ui/Button';
import { RecipeRenderer } from './cookbook/RecipeRenderer';
import { 
  FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette, ChefHat, 
  Lock, RefreshCw, ChevronRight, UtensilsCrossed, Layers, Plus, Trash2, GripVertical
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Concept', icon: FileText, desc: 'Planning' },
  { id: 2, title: 'Aesthetic', icon: Palette, desc: 'Visual Style' },
  { id: 3, title: 'Reference', icon: ImageIcon, desc: 'Photos' },
  { id: 4, title: 'Production', icon: LayoutTemplate, desc: 'Recipes' },
];

export const CookbookGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<CookbookState>({
    transcript: '',
    images: [],
    selectedStyleId: 'rustic_homey',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    cuisine: 'Modern American',
    dietary: 'None',
    chapters: ['Table of Contents', 'Starters & Snacks', 'Mains', 'Sweet Endings', 'Glossary', 'Index']
  });

  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [activeRecipeIndex, setActiveRecipeIndex] = useState(0);
  const [isGeneratingRecipe, setIsGeneratingRecipe] = useState(false);

  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  // Update transcript based on form data when moving to next step
  const handleNextStep = () => {
    const structuredTranscript = `
      Cookbook Title: ${formData.title}
      Cuisine Focus: ${formData.cuisine}
      Dietary Restrictions: ${formData.dietary}
      Chapters (Modules):
      ${formData.chapters.map((chap, i) => `${i + 1}. ${chap}`).join('\n')}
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

  // STEP 1: GENERATE BLUEPRINT (Structure Only)
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a cuisine concept." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getCookbookBlueprintSystemPrompt(state.selectedStyleId);

      // Generate only the structure
      const artifact = await generateStructuredLayout<CookbookArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        COOKBOOK_BLUEPRINT_SCHEMA,
        "COOKBOOK BLUEPRINT REQUEST"
      );
      
      // Initialize chapters/recipes with empty content arrays for manual generation later
      const chaptersWithStatus = (artifact.chapters || []).map(chapter => ({
        ...chapter,
        recipes: (chapter.recipes || []).map(recipe => ({
            ...recipe,
            ingredients: [],
            steps: [],
            time: { prep_minutes: 0, cook_minutes: 0, total_minutes: 0 },
            yield: { quantity: 0, unit: 'servings' },
            isGeneratingImage: false 
        }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, chapters: chaptersWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActiveChapterIndex(0);
      setActiveRecipeIndex(0);

    } catch (err) {
      console.error("Blueprint Error:", err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  // STEP 2: GENERATE SINGLE RECIPE CONTENT
  const handleGenerateRecipe = async (cIdx: number, rIdx: number) => {
    if (!state.layout) return;
    
    setIsGeneratingRecipe(true);
    const chapter = state.layout.chapters[cIdx];
    const recipe = chapter.recipes[rIdx];

    try {
      // 1. Context for the AI
      const bookContext = `
        Cookbook Title: ${state.layout.metadata.title}
        Cuisine Focus: ${state.layout.metadata.cuisine_focus}
        Chapter: ${chapter.title} - ${chapter.chapter_purpose}
        Recipe Title: ${recipe.title}
        Recipe Hook: ${recipe.one_line_hook}
        Difficulty: ${recipe.difficulty}
      `;

      const systemPrompt = getRecipeExpansionPrompt(state.selectedStyleId, bookContext);

      // 2. Generate Content
      const content = await generateStructuredLayout<Partial<CookbookRecipe>>(
        `Generate detailed recipe content for: ${recipe.title}`, 
        [], 
        systemPrompt, 
        SINGLE_RECIPE_SCHEMA,
        "RECIPE CONTENT REQUEST"
      );

      // 3. Update State
      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        const newRecipes = [...newChapters[cIdx].recipes];
        
        newRecipes[rIdx] = {
          ...newRecipes[rIdx],
          ...content,
          isGeneratingImage: true 
        };
        
        newChapters[cIdx] = { ...newChapters[cIdx], recipes: newRecipes };
        return { ...prev, layout: { ...prev.layout, chapters: newChapters } };
      });

      // 4. Trigger Full Page Image Generation
      const style = getCookbookStyleById(state.selectedStyleId);
      
      // Construct a rich visual prompt that includes the ingredients and layout
      const ingList = content.ingredients?.slice(0, 5).map(i => i.item).join(', ') + '...';
      const visualPrompt = `Full page cookbook layout. Recipe: ${recipe.title}. 
      Visual Layout: ${content.layout_description}. 
      Show title text "${recipe.title}". 
      Include visible text for ingredients: ${ingList}.
      Food styling: ${content.image_plan?.[0]?.caption}`;

      generateRecipeAsset(cIdx, rIdx, visualPrompt, style.imagePromptModifier);

    } catch (err) {
      console.error("Recipe Gen Error:", err);
      setState(prev => ({...prev, error: "Failed to generate recipe content."}));
      setIsGeneratingRecipe(false);
    }
  };

  const generateRecipeAsset = async (cIdx: number, rIdx: number, prompt: string, styleModifier: string) => {
    try {
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '3:4');

      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        const newRecipes = [...newChapters[cIdx].recipes];
        
        newRecipes[rIdx] = {
          ...newRecipes[rIdx],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        
        newChapters[cIdx] = { ...newChapters[cIdx], recipes: newRecipes };
        return { ...prev, layout: { ...prev.layout, chapters: newChapters } };
      });

    } catch (error) {
      console.error(`Failed to generate asset`, error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        const newRecipes = [...newChapters[cIdx].recipes];
        newRecipes[rIdx] = { ...newRecipes[rIdx], isGeneratingImage: false };
        newChapters[cIdx] = { ...newChapters[cIdx], recipes: newRecipes };
        return { ...prev, layout: { ...prev.layout, chapters: newChapters } };
      });
    } finally {
        setIsGeneratingRecipe(false);
    }
  };

  const handleApproveAndNext = () => {
    if (!state.layout) return;
    const currentChapter = state.layout.chapters[activeChapterIndex];
    
    // Check if we can move to next recipe in same chapter
    if (activeRecipeIndex < currentChapter.recipes.length - 1) {
      setActiveRecipeIndex(prev => prev + 1);
    } 
    // Or move to next chapter
    else if (activeChapterIndex < state.layout.chapters.length - 1) {
      setActiveChapterIndex(prev => prev + 1);
      setActiveRecipeIndex(0);
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.cookbook-page');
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
    <div className="bg-white rounded-xl shadow-lg border border-amber-100 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-amber-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center mb-4 shadow-amber-200 shadow-md">
              <ChefHat className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Culinary Concept</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Define the heart of your cookbook. What flavors, traditions, or dietary philosophies will guide the AI chef?
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-amber-700 mb-1.5 uppercase tracking-widest font-serif">Title</label>
             <input 
               className="w-full p-4 bg-amber-50/50 border border-amber-200 rounded-lg focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all font-serif text-xl placeholder:text-amber-200 outline-none text-gray-900"
               placeholder="The Rustic Kitchen"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-amber-700 mb-1.5 uppercase tracking-widest font-serif">Cuisine</label>
                <input 
                  className="w-full p-3 bg-white border border-amber-200 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Tuscan"
                  value={formData.cuisine}
                  onChange={(e) => setFormData(prev => ({ ...prev, cuisine: e.target.value }))}
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-amber-700 mb-1.5 uppercase tracking-widest font-serif">Dietary</label>
                <select 
                  className="w-full p-3 bg-white border border-amber-200 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none font-sans text-sm h-[52px]"
                  value={formData.dietary}
                  onChange={(e) => setFormData(prev => ({ ...prev, dietary: e.target.value }))}
                >
                  <option value="None">Standard</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                  <option value="Gluten-Free">Gluten-Free</option>
                  <option value="Keto/Paleo">Keto / Paleo</option>
                </select>
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-amber-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-lg">
              Draft Recipes <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[420px] bg-stone-50 p-8 flex flex-col border-l border-amber-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-amber-900 font-serif uppercase tracking-wider text-sm">Table of Contents</h3>
              <p className="text-xs text-gray-400 mt-1">Book Structure</p>
           </div>
           <span className="bg-white border border-amber-200 px-3 py-1 rounded-full text-[10px] font-bold text-amber-700 font-mono">
              {formData.chapters.length} CHAPTERS
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.chapters.map((chap, idx) => (
             <div key={idx} className="bg-white p-4 border border-stone-200 shadow-sm rounded-lg group hover:border-amber-400 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-stone-300 cursor-grab active:cursor-grabbing hover:text-stone-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-amber-700/50 mb-1 uppercase">Chapter {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-serif font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-stone-300"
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
                 <Trash2 className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-amber-300 rounded-lg text-amber-600 font-serif text-xs uppercase hover:bg-amber-50 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Chapter
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-amber-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Visual Aesthetic</h2>
           <p className="text-gray-500 mt-1">Choose the mood for food photography and layout.</p>
        </div>
        <Palette className="w-8 h-8 text-amber-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(COOKBOOK_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as CookbookStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-amber-500 bg-amber-50' 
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
            Next: Reference <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-amber-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Inspiration Photos</h2>
           <p className="text-gray-500 mt-1">Optional: Upload food photos to guide the visual style.</p>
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
          <Sparkles className="w-12 h-12 mb-3 text-amber-500" />
          <span className="font-medium text-gray-900">AI Food Stylist Enabled</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate professional food photography for your recipes automatically.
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
    
    const activeChapter = state.layout.chapters[activeChapterIndex];
    const activeRecipe = activeChapter?.recipes[activeRecipeIndex];
    const isCompleted = activeRecipe?.ingredients?.length > 0;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR NAVIGATION */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-amber-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-amber-700 mt-1 uppercase tracking-wider">{state.layout.metadata.cuisine_focus}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-4">
               {state.layout.chapters.map((chapter, cIdx) => (
                 <div key={cIdx}>
                    <div className="px-3 py-2 text-xs font-bold text-amber-600 uppercase tracking-widest sticky top-0 bg-white z-10 flex items-center justify-between">
                       <span>Chapter {chapter.chapter_number}</span>
                       <UtensilsCrossed className="w-3 h-3 opacity-50" />
                    </div>
                    <div className="space-y-1">
                      {chapter.recipes.map((recipe, rIdx) => {
                        const isActive = cIdx === activeChapterIndex && rIdx === activeRecipeIndex;
                        const hasContent = recipe.ingredients?.length > 0;
                        
                        return (
                          <button
                            key={rIdx}
                            onClick={() => { setActiveChapterIndex(cIdx); setActiveRecipeIndex(rIdx); }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center justify-between group ${
                              isActive 
                                ? 'bg-amber-600 text-white shadow-md' 
                                : 'hover:bg-gray-100 text-gray-600'
                            }`}
                          >
                            <span className="truncate font-serif">{recipe.title}</span>
                            {hasContent ? (
                              <CheckCircle2 className={`w-3 h-3 ${isActive ? 'text-amber-200' : 'text-green-500'}`} />
                            ) : (
                              <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-amber-400' : 'bg-gray-200'}`} />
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
             
             {/* Toolbar / Actions */}
             <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      Ch. {activeChapter.chapter_number}
                   </span>
                   <span className="text-gray-400 text-sm">/</span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activeRecipe.title}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingRecipe && (
                    <Button 
                      onClick={() => handleGenerateRecipe(activeChapterIndex, activeRecipeIndex)}
                      className="bg-amber-600 hover:bg-amber-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Cook Up Recipe
                    </Button>
                  )}
                  
                  {isGeneratingRecipe && (
                    <div className="flex items-center gap-2 text-amber-600 text-sm font-bold bg-amber-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Developing Recipe...
                    </div>
                  )}

                  {isCompleted && !isGeneratingRecipe && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGenerateRecipe(activeChapterIndex, activeRecipeIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Regenerate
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

             {/* Recipe Viewport */}
             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 border border-gray-200 flex justify-center">
                 {activeRecipe ? (
                    <div className={!isCompleted && !isGeneratingRecipe ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <RecipeRenderer 
                          key={`${activeChapterIndex}-${activeRecipeIndex}`} 
                          recipe={activeRecipe} 
                          isGenerating={isGeneratingRecipe}
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a recipe</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!isCompleted && !isGeneratingRecipe && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-amber-100 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mb-4">
                             <Layers className="w-6 h-6 text-amber-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Recipe Concept Locked</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the full page layout including ingredients and instructions.</p>
                          <Button 
                            onClick={() => handleGenerateRecipe(activeChapterIndex, activeRecipeIndex)}
                            className="bg-amber-600 hover:bg-amber-700 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Start Cooking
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
                                    isActive ? 'bg-amber-600 border-amber-600 text-white scale-110 shadow-amber-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-amber-900' : 'text-gray-400'}`}>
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
