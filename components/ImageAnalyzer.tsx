import React, { useRef, useState } from 'react';
import { ImageAttachment, AnalyzerState } from '../types';
import { analyzeImageContent } from '../services/gemini';
import { Button } from './ui/Button';
import ReactMarkdown from 'react-markdown';
import { Upload, ScanEye } from 'lucide-react';

export const ImageAnalyzer: React.FC = () => {
  const [state, setState] = useState<AnalyzerState>({
    image: null,
    analysis: null,
    isAnalyzing: false,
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
          image: {
            file,
            previewUrl: reader.result as string,
            base64: reader.result as string,
            mimeType: file.type,
          },
          analysis: null,
          error: null
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!state.image) return;

    setState(prev => ({ ...prev, isAnalyzing: true, error: null }));

    try {
      const analysis = await analyzeImageContent(state.image);
      setState(prev => ({ ...prev, analysis, isAnalyzing: false }));
    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isAnalyzing: false, 
        error: err instanceof Error ? err.message : "Analysis failed" 
      }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg border border-magazine-200 overflow-hidden">
        <div className="p-8 border-b border-magazine-100">
          <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2 flex items-center gap-2">
            <ScanEye className="w-6 h-6 text-blue-600" />
            Visual Intelligence
          </h2>
          <p className="text-gray-600">Deep semantic analysis of imagery for editorial context.</p>
        </div>

        <div className="p-8 grid md:grid-cols-2 gap-8">
          
          <div className="space-y-6">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg overflow-hidden border border-gray-200 bg-gray-50 cursor-pointer hover:opacity-95 transition-opacity relative group"
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange}
              />
              {state.image ? (
                <img 
                  src={state.image.previewUrl} 
                  alt="Analysis Subject" 
                  className="w-full h-auto block" 
                />
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-gray-400">
                   <Upload className="w-12 h-12 mb-3" />
                   <span className="font-medium">Upload Image to Analyze</span>
                </div>
              )}
              {state.image && (
                 <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white font-medium border border-white px-4 py-2 rounded-full">Change Image</span>
                 </div>
              )}
            </div>

            <Button 
              onClick={handleAnalyze} 
              disabled={!state.image}
              isLoading={state.isAnalyzing}
              className="w-full bg-blue-900 hover:bg-blue-800"
            >
              Run Analysis
            </Button>

            {state.error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded">{state.error}</p>
            )}
          </div>

          <div className="bg-gray-50 rounded-lg p-6 border border-gray-100 min-h-[300px]">
             {state.analysis ? (
               <div className="prose prose-sm prose-blue max-w-none">
                 <ReactMarkdown>{state.analysis}</ReactMarkdown>
               </div>
             ) : (
               <div className="h-full flex flex-col items-center justify-center text-gray-400">
                 {state.isAnalyzing ? (
                   <span className="animate-pulse">Analyzing composition...</span>
                 ) : (
                   <span>Analysis results will appear here</span>
                 )}
               </div>
             )}
          </div>

        </div>
      </div>
    </div>
  );
};