import React, { useState } from 'react';
import { CreatorState } from '../types';
import { generateImageFromPrompt } from '../services/gemini';
import { Button } from './ui/Button';
import { Paintbrush, Image as ImageIcon, Download } from 'lucide-react';

export const ImageGenerator: React.FC = () => {
  const [state, setState] = useState<CreatorState>({
    prompt: '',
    generatedImage: null,
    isGenerating: false,
    error: null,
  });

  const handleGenerate = async () => {
    if (!state.prompt.trim()) return;

    setState(prev => ({ ...prev, isGenerating: true, error: null }));

    try {
      const generatedImage = await generateImageFromPrompt(state.prompt);
      setState(prev => ({ ...prev, generatedImage, isGenerating: false }));
    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGenerating: false, 
        error: err instanceof Error ? err.message : "Failed to generate image" 
      }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg border border-magazine-200 overflow-hidden">
        <div className="p-8 border-b border-magazine-100">
          <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2 flex items-center gap-2">
            <Paintbrush className="w-6 h-6 text-emerald-600" />
            Asset Studio
          </h2>
          <p className="text-gray-600">Create bespoke visuals and illustrations from scratch.</p>
        </div>

        <div className="p-8 grid md:grid-cols-2 gap-8 items-start">
          
          {/* Input Section */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Visual Description
              </label>
              <textarea
                placeholder="Describe the image you want to create... e.g., 'A geometric bauhaus chair in a sunlit concrete room'"
                className="w-full h-32 p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-900 focus:border-transparent outline-none resize-none text-sm"
                value={state.prompt}
                onChange={(e) => setState(prev => ({ ...prev, prompt: e.target.value }))}
              />
            </div>

            <Button 
              onClick={handleGenerate} 
              disabled={!state.prompt.trim()}
              isLoading={state.isGenerating}
              className="w-full bg-emerald-900 hover:bg-emerald-800"
            >
              Generate Asset
            </Button>
            
            {state.error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded">{state.error}</p>
            )}
          </div>

          {/* Output Section */}
          <div className="space-y-6">
            <div className="aspect-square rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden relative">
              {state.generatedImage ? (
                <img 
                  src={state.generatedImage} 
                  alt="Generated Asset" 
                  className="w-full h-full object-contain" 
                />
              ) : (
                <div className="text-center text-gray-400">
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto mb-3 shadow-sm">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <p className="text-sm">Generated artwork will appear here</p>
                </div>
              )}
              
              {state.isGenerating && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                  <div className="animate-bounce text-emerald-600 font-medium">Creating...</div>
                </div>
              )}
            </div>
            
            {state.generatedImage && (
              <a 
                href={state.generatedImage} 
                download="magazine-asset.png"
                className="block w-full text-center py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Asset
              </a>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
