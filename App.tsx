import React, { useState } from 'react';
import { MagazineGenerator } from './components/MagazineGenerator';
import { ImageEditor } from './components/ImageEditor';
import { ImageAnalyzer } from './components/ImageAnalyzer';
import { ImageGenerator } from './components/ImageGenerator';
import { AppMode } from './types';
import { BookOpen, Wand2, ScanEye, Paintbrush } from 'lucide-react';

export default function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.GENERATOR);

  return (
    <div className="min-h-screen font-sans text-gray-900 pb-20">
      
      {/* Header */}
      <header className="bg-white border-b border-magazine-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-900 text-white rounded-lg flex items-center justify-center">
              <span className="font-serif font-bold text-xl">M</span>
            </div>
            <div>
              <h1 className="font-serif font-bold text-xl tracking-tight leading-none">Magazine</h1>
              <span className="text-xs uppercase tracking-widest text-gray-500 font-medium">Maker AI</span>
            </div>
          </div>
          
          <nav className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setMode(AppMode.GENERATOR)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                mode === AppMode.GENERATOR 
                  ? 'bg-white text-gray-900 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Editorial
              </span>
            </button>
            <button
              onClick={() => setMode(AppMode.EDITOR)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                mode === AppMode.EDITOR 
                  ? 'bg-white text-purple-900 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <Wand2 className="w-4 h-4" />
                Editor
              </span>
            </button>
            <button
              onClick={() => setMode(AppMode.CREATOR)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                mode === AppMode.CREATOR 
                  ? 'bg-white text-emerald-900 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <Paintbrush className="w-4 h-4" />
                Create
              </span>
            </button>
            <button
              onClick={() => setMode(AppMode.ANALYZER)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                mode === AppMode.ANALYZER 
                  ? 'bg-white text-blue-900 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <ScanEye className="w-4 h-4" />
                Analyze
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-12">
        {mode === AppMode.GENERATOR && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10 text-center max-w-2xl mx-auto">
              <h2 className="font-serif text-4xl font-bold mb-4 text-gray-900">Curate your story.</h2>
              <p className="text-gray-600 text-lg">
                Upload your visual assets and transcript. The AI will act as your Editor-in-Chief, designing a cohesive magazine layout structure.
              </p>
            </div>
            <MagazineGenerator />
          </div>
        )}
        
        {mode === AppMode.EDITOR && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="mb-10 text-center max-w-2xl mx-auto">
              <h2 className="font-serif text-4xl font-bold mb-4 text-purple-900">Remix reality.</h2>
              <p className="text-gray-600 text-lg">
                Use the Nano Banana engine (Gemini Flash Image) to restyle, edit, or reimagine your photography with simple text prompts.
              </p>
            </div>
            <ImageEditor />
          </div>
        )}

        {mode === AppMode.CREATOR && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="mb-10 text-center max-w-2xl mx-auto">
              <h2 className="font-serif text-4xl font-bold mb-4 text-emerald-900">Make it from scratch.</h2>
              <p className="text-gray-600 text-lg">
                Generate custom assets, illustrations, or filler visuals for your publication using purely textual descriptions.
              </p>
            </div>
            <ImageGenerator />
          </div>
        )}

        {mode === AppMode.ANALYZER && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10 text-center max-w-2xl mx-auto">
              <h2 className="font-serif text-4xl font-bold mb-4 text-blue-900">See deeper.</h2>
              <p className="text-gray-600 text-lg">
                Uncover the semantic layers of your imagery. Understand composition, mood, and narrative potential.
              </p>
            </div>
            <ImageAnalyzer />
          </div>
        )}
      </main>

    </div>
  );
}
