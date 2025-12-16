import React, { useState } from 'react';
import { CookbookState, CookbookArtifact, CookbookRecipe, CookbookStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { COOKBOOK_STYLES, COOKBOOK_SCHEMA, getCookbookSystemPrompt, getCookbookStyleById } from '../prompts/cookbook';
import { Button } from './ui/Button';
import { RecipeRenderer } from './cookbook/RecipeRenderer';
import { FileText, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Download, X, Upload, Palette, ChefHat } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Concept', icon: FileText, desc: 'Cuisine Focus' },
  { id: 2, title: 'Aesthetic', icon: Palette, desc: 'Visual Style' },
  { id: 3, title: 'Reference', icon: ImageIcon, desc: 'Photos' },
  { id: 4, title: 'Publish', icon: LayoutTemplate, desc: 'Recipes' },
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
  const [isExporting, setIsExporting] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  React.useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  const handleGenerate = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a cuisine concept." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getCookbookSystemPrompt(state.selectedStyleId);

      // Use Generic Layout Generator
      const artifact = await generateStructuredLayout<CookbookArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        COOKBOOK_SCHEMA,
        "COOKBOOK CONCEPT"
      );
      
      // Initialize state for the first recipe of the first chapter for preview
      const chaptersWithStatus = artifact.chapters.map(chapter => ({
        ...chapter,
        recipes: chapter.recipes.map(recipe => ({
            ...recipe,
            isGeneratingImage: true // Mark as needing generation
        }))
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, chapters: chaptersWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);

      // Trigger asset generation for the very first recipe to start
      if (chaptersWithStatus[0]?.recipes[0]) {
         generateRecipeAsset(0, 0, chaptersWithStatus[0].recipes[0]);
      }

    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  const generateRecipeAsset = async (chapterIndex: number, recipeIndex: number, recipe: CookbookRecipe) => {
    try {
      const style = getCookbookStyleById(state.selectedStyleId);
      // Use the image plan caption if available, otherwise fallback to title
      const photoConcept = recipe.image_plan?.[0]?.caption || `Delicious ${recipe.title}`;
      const prompt = `${photoConcept}.`;
      
      const assetUrl = await generateVisualAsset(prompt, style.imagePromptModifier, '4:3');

      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        const newRecipes = [...newChapters[chapterIndex].recipes];
        
        newRecipes[recipeIndex] = {
          ...newRecipes[recipeIndex],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        
        newChapters[chapterIndex] = { ...newChapters[chapterIndex], recipes: newRecipes };
        
        return {
          ...prev,
          layout: { ...prev.layout, chapters: newChapters }
        };
      });

    } catch (error) {
      console.error(`Failed to generate asset for recipe ${recipe.title}`, error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newChapters = [...prev.layout.chapters];
        const newRecipes = [...newChapters[chapterIndex].recipes];
        newRecipes[recipeIndex] = { ...newRecipes[recipeIndex], isGeneratingImage: false };
        newChapters[chapterIndex] = { ...newChapters[chapterIndex], recipes: newRecipes };
        return { ...prev, layout: { ...prev.layout, chapters: newChapters } };
      });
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
    <div className="bg-white p-8 rounded-xl shadow-sm border border-amber-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-4">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Culinary Concept</h2>
           <p className="text-gray-500 mt-1">What type of cookbook are we making? (e.g. Italian Peasant, Vegan Sci-Fi)</p>
        </div>
        <ChefHat className="w-8 h-8 text-amber-500" />
      </div>
      <textarea
        className="w-full h-80 p-6 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none resize-none font-sans text-sm leading-relaxed"
        placeholder="e.g. A collection of cozy soups for rainy days, featuring rustic breads..."
        value={state.transcript}
        onChange={(e) => setState(prev => ({ ...prev, transcript: e.target.value }))}
      />
      <div className="flex justify-end mt-6">
         <Button onClick={() => setStep(2)} disabled={!state.transcript.trim()}>
            Next: Aesthetic <ArrowRight className="w-4 h-4" />
         </Button>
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
         <Button onClick={handleGenerate} isLoading={state.isGeneratingPlan}>
            <Sparkles className="w-4 h-4" /> Generate Cookbook
         </Button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="max-w-6xl mx-auto animate-in zoom-in-95 duration-500">
        
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 sticky top-5 z-40 bg-white/90 backdrop-blur-md p-4 rounded-xl border border-gray-100 shadow-lg">
           <div className="mb-4 md:mb-0">
              <h2 className="font-bold text-gray-900 text-lg font-serif">{state.layout?.metadata.title}</h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest">{state.layout?.metadata.cuisine_focus}</p>
           </div>
           
           <div className="flex gap-3">
             <Button variant="outline" onClick={() => setStep(1)} className="text-xs h-10">
                New Book
             </Button>
             <Button 
                onClick={handleExportPDF} 
                disabled={isExporting}
                isLoading={isExporting}
                className="bg-amber-700 hover:bg-amber-800 text-white h-10 text-xs shadow-md"
             >
                <Download className="w-4 h-4" />
                Export PDF
             </Button>
           </div>
        </div>

        <div className="bg-gray-200 py-12 rounded-xl overflow-x-auto">
           {/* Render all recipes from all chapters sequentially */}
           {state.layout?.chapters.flatMap((chapter, cIdx) => 
               chapter.recipes.map((recipe, rIdx) => (
                   <RecipeRenderer 
                      key={`${cIdx}-${rIdx}`} 
                      recipe={recipe} 
                      isGenerating={!!recipe.isGeneratingImage}
                   />
               ))
           )}
        </div>
        
        <div className="text-center py-12 text-gray-400 text-sm font-serif italic">
           Bon Appétit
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
                                    isActive ? 'bg-amber-600 border-amber-600 text-white scale-110' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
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