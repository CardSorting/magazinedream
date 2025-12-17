
import React from 'react';
import { CookbookRecipe } from '../../types';
import { Clock, Users, Flame, Utensils } from 'lucide-react';

interface RecipeRendererProps {
  recipe: CookbookRecipe;
  isGenerating: boolean;
}

export const RecipeRenderer: React.FC<RecipeRendererProps> = ({ recipe, isGenerating }) => {
  // Use either the recipe prop's flag or the parent's passed flag
  const isGen = isGenerating || recipe.isGeneratingImage;
  const imageUrl = recipe.generatedImageUrl;
  const PREVIEW_WIDTH = 600;
  const PREVIEW_HEIGHT = 900;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="cookbook-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden" 
        style={{ width: `${PREVIEW_WIDTH}px`, height: `${PREVIEW_HEIGHT}px` }} 
      >
        {/* Full Page Render */}
        <div className="w-full h-full relative bg-gray-50 group">
             {imageUrl ? (
                <img src={imageUrl} className="w-full h-full object-cover" alt="Recipe Page" />
             ) : isGen ? (
                <div className="w-full h-full flex flex-col p-12 bg-white animate-pulse">
                   <div className="h-12 bg-gray-200 rounded w-3/4 mb-4"></div>
                   <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
                   
                   <div className="w-full h-64 bg-gray-100 rounded-lg mb-8 flex items-center justify-center">
                      <Utensils className="w-12 h-12 text-gray-300" />
                   </div>

                   <div className="grid grid-cols-3 gap-8 flex-1">
                      <div className="col-span-1 space-y-3">
                         <div className="h-4 bg-gray-200 rounded w-full"></div>
                         <div className="h-4 bg-gray-200 rounded w-full"></div>
                         <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                         <div className="h-4 bg-gray-200 rounded w-full"></div>
                      </div>
                      <div className="col-span-2 space-y-3">
                         <div className="h-4 bg-gray-200 rounded w-full"></div>
                         <div className="h-4 bg-gray-200 rounded w-full"></div>
                         <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                         <div className="h-4 bg-gray-200 rounded w-full"></div>
                         <div className="h-4 bg-gray-200 rounded w-4/5"></div>
                      </div>
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gray-50">
                   <div className="text-sm font-serif text-gray-400 italic">
                      Waiting for Layout...
                   </div>
                </div>
             )}
             
             {/* Fallback Text View (if no image yet but content exists and not generating) */}
             {!imageUrl && !isGen && recipe.ingredients && recipe.ingredients.length > 0 && (
                <div className="absolute inset-0 p-12 overflow-y-auto bg-white">
                    <h1 className="text-3xl font-serif font-bold text-gray-900 mb-2">{recipe.title}</h1>
                    <p className="font-serif italic text-gray-500 mb-8">{recipe.one_line_hook}</p>
                    
                    <div className="flex gap-4 text-xs font-bold uppercase tracking-widest text-gray-400 mb-8 border-y border-gray-100 py-3">
                       <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {recipe.time.total_minutes}m</span>
                       <span className="flex items-center gap-1"><Users className="w-3 h-3"/> {recipe.yield.quantity}</span>
                       <span className="flex items-center gap-1"><Flame className="w-3 h-3"/> {recipe.difficulty}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-8">
                        <div className="col-span-1 border-r border-gray-100 pr-4">
                            <h3 className="font-bold text-xs uppercase mb-4 text-amber-600">Ingredients</h3>
                            <ul className="text-sm space-y-2 font-serif text-gray-700">
                                {recipe.ingredients.map((ing, i) => (
                                    <li key={i}>{ing.quantity} {ing.unit} {ing.item}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="col-span-2">
                            <h3 className="font-bold text-xs uppercase mb-4 text-amber-600">Method</h3>
                            <div className="space-y-4 text-sm font-serif text-gray-800 leading-relaxed">
                                {recipe.steps.map((step) => (
                                    <div key={step.step_number} className="flex gap-2">
                                        <span className="font-bold text-gray-300">{step.step_number}</span>
                                        <p>{step.instruction}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
             )}
        </div>
      </div>
    </div>
  );
};
