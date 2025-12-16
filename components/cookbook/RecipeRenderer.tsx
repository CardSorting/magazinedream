import React from 'react';
import { CookbookRecipe } from '../../types';
import { Clock, Users, ChefHat, Flame, AlertCircle } from 'lucide-react';

interface RecipeRendererProps {
  recipe: CookbookRecipe;
  isGenerating: boolean;
}

export const RecipeRenderer: React.FC<RecipeRendererProps> = ({ recipe, isGenerating }) => {
  const imageUrl = recipe.generatedImageUrl;
  const imagePrompt = recipe.image_plan?.[0]?.caption || recipe.title;

  return (
    <div className="w-full flex justify-center mb-16">
      <div 
        className="cookbook-page bg-white shadow-xl relative shrink-0 flex flex-col overflow-hidden" 
        style={{ width: `600px`, minHeight: `900px` }} 
      >
        {/* Hero Image - Height adjusted to 450px to match 4:3 aspect ratio with 600px width */}
        <div className="h-[450px] w-full relative bg-gray-100 group">
           {imageUrl ? (
              <img src={imageUrl} className="w-full h-full object-cover" alt="Recipe" />
           ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50 flex-col gap-2">
                 {isGenerating ? (
                    <div className="animate-pulse flex flex-col items-center">
                       <ChefHat className="w-8 h-8 mb-2 opacity-50" />
                       <span className="text-xs uppercase tracking-widest">Plating Dish...</span>
                    </div>
                 ) : (
                    <div className="p-8 text-center max-w-sm">
                       <span className="text-xs uppercase tracking-widest mb-2 block">Photography Plan</span>
                       <p className="font-serif italic text-gray-500">{imagePrompt}</p>
                    </div>
                 )}
              </div>
           )}
           
           <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-6 pt-20">
              <h1 className="text-3xl font-serif font-bold text-white mb-1">{recipe.title}</h1>
              <p className="text-white/90 text-sm font-medium">{recipe.one_line_hook}</p>
           </div>
        </div>

        {/* Meta Data Bar */}
        <div className="flex border-b border-gray-100 py-4 px-8 gap-8 text-xs font-bold uppercase tracking-widest text-gray-500 bg-gray-50">
           <div className="flex items-center gap-2">
              <Clock className="w-3 h-3" />
              <span>{recipe.time.total_minutes} Mins</span>
           </div>
           <div className="flex items-center gap-2">
              <Users className="w-3 h-3" />
              <span>Serves {recipe.yield.quantity}</span>
           </div>
           <div className="flex items-center gap-2">
              <Flame className="w-3 h-3" />
              <span>{recipe.difficulty}</span>
           </div>
        </div>

        {/* Content Grid */}
        <div className="flex-1 p-8 grid grid-cols-12 gap-8">
            
            {/* Ingredients Column */}
            <div className="col-span-4 border-r border-gray-100 pr-6">
               <h3 className="font-sans font-bold text-xs uppercase tracking-widest text-gray-900 mb-4 border-b-2 border-emerald-500 pb-2 inline-block">Ingredients</h3>
               <ul className="space-y-3">
                  {recipe.ingredients.map((ing, i) => (
                    <li key={i} className="text-sm font-serif text-gray-700 leading-snug">
                       <span className="font-bold text-gray-900">
                         {ing.quantity && ing.quantity > 0 ? ing.quantity : ''} {ing.unit}
                       </span>{' '}
                       {ing.item}
                       {ing.prep && <span className="italic text-gray-500">, {ing.prep}</span>}
                    </li>
                  ))}
               </ul>

               {recipe.chef_notes && (
                 <div className="mt-8 bg-amber-50 p-4 rounded-lg">
                    <h4 className="font-bold text-[10px] uppercase tracking-widest text-amber-800 mb-2">Chef's Note</h4>
                    <p className="text-xs text-amber-900 leading-relaxed font-serif italic">
                       {recipe.chef_notes.success_tips[0]}
                    </p>
                 </div>
               )}
            </div>

            {/* Steps Column */}
            <div className="col-span-8">
                {recipe.headnote_story && (
                  <p className="font-serif text-gray-600 italic mb-8 leading-relaxed text-sm border-l-2 border-gray-200 pl-4">
                     {recipe.headnote_story}
                  </p>
                )}

                <h3 className="font-sans font-bold text-xs uppercase tracking-widest text-gray-900 mb-4 border-b-2 border-emerald-500 pb-2 inline-block">Method</h3>
                <div className="space-y-6">
                   {recipe.steps.map((step) => (
                     <div key={step.step_number} className="group">
                        <div className="flex gap-3">
                           <span className="font-sans font-bold text-emerald-600 text-lg leading-none mt-[-2px]">
                             {step.step_number}
                           </span>
                           <div className="flex-1">
                             <p className="font-serif text-gray-800 text-sm leading-relaxed">
                               {step.instruction}
                             </p>
                             {step.timer_minutes && (
                               <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 bg-gray-100 rounded text-[10px] font-bold text-gray-600 uppercase tracking-wide">
                                  <Clock className="w-3 h-3" />
                                  <span>Timer: {step.timer_minutes}m</span>
                               </div>
                             )}
                             {step.warning && (
                               <div className="mt-2 flex items-start gap-1.5 text-red-600 text-xs">
                                  <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                                  <span className="font-medium">{step.warning}</span>
                               </div>
                             )}
                           </div>
                        </div>
                     </div>
                   ))}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};