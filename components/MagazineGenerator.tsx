import React, { useRef } from 'react';
import { ImageAttachment, MagazineState } from '../types';
import { generateMagazinePlan } from '../services/gemini';
import { Button } from './ui/Button';
import ReactMarkdown from 'react-markdown';
import { Upload, FileText, Image as ImageIcon, X } from 'lucide-react';

export const MagazineGenerator: React.FC = () => {
  const [state, setState] = React.useState<MagazineState>({
    transcript: '',
    images: [],
    isGenerating: false,
    result: null,
    error: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      // Explicitly type files as File[] to satisfy TypeScript
      const files: File[] = Array.from(fileList);
      const newImages: ImageAttachment[] = [];
      let processedCount = 0;

      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            newImages.push({
              file,
              previewUrl: reader.result,
              base64: reader.result,
              mimeType: file.type,
            });
          }
          
          processedCount++;
          
          // Only update state when all images are processed to ensure batch update
          if (processedCount === files.length) {
            setState((prev) => ({
              ...prev,
              images: [...prev.images, ...newImages],
            }));
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setState((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleGenerate = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please enter a transcript." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGenerating: true, error: null, result: null }));

    try {
      const result = await generateMagazinePlan(state.transcript, state.images);
      setState(prev => ({ ...prev, result, isGenerating: false }));
    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isGenerating: false, 
        error: err instanceof Error ? err.message : "An unexpected error occurred" 
      }));
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="space-y-6">
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-magazine-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-serif font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-500" />
                Transcript
              </h2>
            </div>
            <textarea
              className="w-full h-64 p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none resize-none font-mono text-sm"
              placeholder="Paste your interview transcript, essay, or raw notes here..."
              value={state.transcript}
              onChange={(e) => setState(prev => ({ ...prev, transcript: e.target.value }))}
            />
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-magazine-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-serif font-semibold text-gray-900 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-gray-500" />
                Visual Assets
              </h2>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                Add Images
              </button>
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
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg h-32 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <Upload className="w-8 h-8 mb-2" />
                <span>Click to upload narrative imagery</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-2">
                {state.images.map((img, idx) => (
                  <div key={idx} className="relative group aspect-square">
                    <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover rounded-md" />
                    <button
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button 
            onClick={handleGenerate} 
            isLoading={state.isGenerating}
            className="w-full text-lg shadow-lg hover:shadow-xl transform transition-transform active:scale-[0.98]"
          >
            Generate Editorial Plan
          </Button>
          
          {state.error && (
            <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm">
              {state.error}
            </div>
          )}
        </div>

        {/* Right Column: Output */}
        <div className="bg-white p-8 rounded-xl shadow-lg border border-magazine-200 min-h-[600px] overflow-hidden flex flex-col">
           {state.result ? (
            <div className="prose prose-stone prose-lg max-w-none overflow-y-auto pr-4 custom-scrollbar">
               <div className="font-serif border-b-2 border-black pb-4 mb-8">
                  <span className="text-xs font-bold tracking-widest uppercase text-gray-400 block mb-2">Generated Plan</span>
               </div>
               <ReactMarkdown 
                 components={{
                   h1: ({node, ...props}) => <h1 className="font-serif text-4xl font-bold mb-6 text-gray-900" {...props} />,
                   h2: ({node, ...props}) => <h2 className="font-serif text-2xl font-semibold mt-8 mb-4 text-gray-800" {...props} />,
                   h3: ({node, ...props}) => <h3 className="font-sans text-xs font-bold uppercase tracking-widest mt-12 mb-2 text-gray-500 border-t pt-4" {...props} />,
                   strong: ({node, ...props}) => <strong className="font-semibold text-gray-900" {...props} />,
                   ul: ({node, ...props}) => <ul className="list-none space-y-2 pl-0 my-4" {...props} />,
                   li: ({node, ...props}) => <li className="pl-4 border-l-2 border-gray-200" {...props} />,
                 }}
               >
                 {state.result}
               </ReactMarkdown>
            </div>
           ) : (
             <div className="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-4">
               {state.isGenerating ? (
                  <div className="text-center">
                    <p className="font-serif text-xl text-gray-800 animate-pulse">Thinking deeply...</p>
                    <p className="text-sm mt-2">Analyzing narrative arc & visual semantics</p>
                  </div>
               ) : (
                 <>
                  <div className="w-16 h-16 bg-magazine-100 rounded-full flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8 text-magazine-300" />
                  </div>
                  <p className="font-serif text-lg">Your editorial plan will appear here.</p>
                 </>
               )}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};