import React, { useRef, useState } from 'react';
import { ImageAttachment, EditorState } from '../types';
import { editImageWithPrompt } from '../services/gemini';
import { Button } from './ui/Button';
import { Upload, Wand2, ArrowRight } from 'lucide-react';

export const ImageEditor: React.FC = () => {
  const [state, setState] = useState<EditorState>({
    sourceImage: null,
    prompt: '',
    generatedImage: null,
    isGenerating: false,
    error: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setState(prev => ({
          ...prev,
          sourceImage: {
            file,
            previewUrl: reader.result as string,
            base64: reader.result as string,
            mimeType: file.type,
          },
          generatedImage: null,
          error: null
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!state.sourceImage || !state.prompt.trim()) return;

    setState(prev => ({ ...prev, isGenerating: true, error: null }));

    try {
      const generatedImage = await editImageWithPrompt(state.sourceImage, state.prompt);
      setState(prev => ({ ...prev, generatedImage, isGenerating: false }));
    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGenerating: false, 
        error: err instanceof Error ? err.message : "Failed to edit image" 
      }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg border border-magazine-200 overflow-hidden">
        <div className="p-8 border-b border-magazine-100">
          <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2 flex items-center gap-2">
            <Wand2 className="w-6 h-6 text-purple-600" />
            Nano Banana Studio
          </h2>
          <p className="text-gray-600">Transform images using natural language prompts.</p>
        </div>

        <div className="p-8 grid md:grid-cols-2 gap-8 items-start">
          
          {/* Input Section */}
          <div className="space-y-6">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors overflow-hidden relative ${
                state.sourceImage ? 'border-purple-200 bg-purple-50' : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange}
              />
              {state.sourceImage ? (
                <img 
                  src={state.sourceImage.previewUrl} 
                  alt="Source" 
                  className="w-full h-full object-contain" 
                />
              ) : (
                <div className="text-center p-6">
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500 font-medium">Upload Source Image</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Edit Instruction
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g., Make it look like a pencil sketch"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                  value={state.prompt}
                  onChange={(e) => setState(prev => ({ ...prev, prompt: e.target.value }))}
                />
              </div>
            </div>

            <Button 
              onClick={handleEdit} 
              disabled={!state.sourceImage || !state.prompt}
              isLoading={state.isGenerating}
              className="w-full bg-purple-900 hover:bg-purple-800"
            >
              Generate Variant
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
                  alt="Generated" 
                  className="w-full h-full object-contain" 
                />
              ) : (
                <div className="text-center text-gray-400">
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto mb-3 shadow-sm">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                  <p className="text-sm">Result will appear here</p>
                </div>
              )}
              
              {state.isGenerating && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                  <div className="animate-bounce text-purple-600 font-medium">Processing...</div>
                </div>
              )}
            </div>
            
            {state.generatedImage && (
              <a 
                href={state.generatedImage} 
                download="nano-banana-edit.png"
                className="block w-full text-center py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
              >
                Download Result
              </a>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};