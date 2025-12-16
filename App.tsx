import React, { useState } from 'react';
import { ComicGenerator } from './components/ComicGenerator';
import { MagazineGenerator } from './components/MagazineGenerator';
import { StorybookGenerator } from './components/StorybookGenerator';
import { CookbookGenerator } from './components/CookbookGenerator';
import { LanguageGenerator } from './components/LanguageGenerator';
import { ImageEditor } from './components/ImageEditor';
import { ImageAnalyzer } from './components/ImageAnalyzer';
import { ImageGenerator } from './components/ImageGenerator';
import { AppMode } from './types';
import { BookOpen, Newspaper, Wand2, ScanEye, Paintbrush, ArrowRight, BookHeart, ChefHat, Languages } from 'lucide-react';

export default function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.HOME);

  const renderHome = () => (
    <div className="flex flex-col items-center justify-center min-h-[80vh] animate-in fade-in duration-700">
      <div className="text-center mb-16 space-y-4">
        <h1 className="font-display text-7xl text-gray-900 tracking-tight">
          Visual Storytelling <span className="text-gray-400">AI</span>
        </h1>
        <p className="text-xl text-gray-600 font-light max-w-2xl mx-auto">
          The all-in-one studio for generative media. Create professional comic books, high-end magazines, or bespoke assets in seconds.
        </p>
      </div>

      <div className="grid md:grid-cols-5 gap-4 w-full max-w-7xl px-4">
        {/* Comic Card */}
        <div 
          onClick={() => setMode(AppMode.COMIC_GENERATOR)}
          className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer border border-gray-100 hover:border-yellow-400"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />
          <div className="p-5">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5 text-yellow-700" />
            </div>
            <h3 className="font-display text-lg mb-1 text-gray-900">Comic Maker</h3>
            <p className="text-gray-500 mb-4 text-[10px] leading-relaxed">
              Sequential art generator. Auto-paneling, dynamic framing.
            </p>
            <div className="flex items-center text-yellow-600 font-bold tracking-wide uppercase text-[9px]">
              Start Comic <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Magazine Card */}
        <div 
          onClick={() => setMode(AppMode.MAGAZINE_GENERATOR)}
          className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer border border-gray-100 hover:border-emerald-500"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500" />
          <div className="p-5">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Newspaper className="w-5 h-5 text-emerald-700" />
            </div>
            <h3 className="font-serif text-lg mb-1 text-gray-900 font-bold">Magazine</h3>
            <p className="text-gray-500 mb-4 text-[10px] leading-relaxed">
              High-end editorial layouts. Curated typography.
            </p>
            <div className="flex items-center text-emerald-700 font-bold tracking-wide uppercase text-[9px]">
              Start Issue <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Storybook Card */}
        <div 
          onClick={() => setMode(AppMode.STORYBOOK_GENERATOR)}
          className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer border border-gray-100 hover:border-indigo-500"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-indigo-500" />
          <div className="p-5">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <BookHeart className="w-5 h-5 text-indigo-700" />
            </div>
            <h3 className="font-serif text-lg mb-1 text-gray-900 font-bold">Kids Book</h3>
            <p className="text-gray-500 mb-4 text-[10px] leading-relaxed">
              Heartwarming stories. Gentle visuals, age-appropriate.
            </p>
            <div className="flex items-center text-indigo-700 font-bold tracking-wide uppercase text-[9px]">
              Start Story <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Cookbook Card */}
        <div 
          onClick={() => setMode(AppMode.COOKBOOK_GENERATOR)}
          className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer border border-gray-100 hover:border-amber-500"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500" />
          <div className="p-5">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <ChefHat className="w-5 h-5 text-amber-700" />
            </div>
            <h3 className="font-serif text-lg mb-1 text-gray-900 font-bold">Cookbook</h3>
            <p className="text-gray-500 mb-4 text-[10px] leading-relaxed">
               Culinary collections. Recipes, photography plans.
            </p>
            <div className="flex items-center text-amber-700 font-bold tracking-wide uppercase text-[9px]">
              Start Recipe <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Language Card */}
        <div 
          onClick={() => setMode(AppMode.LANGUAGE_GENERATOR)}
          className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer border border-gray-100 hover:border-blue-500"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-500" />
          <div className="p-5">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Languages className="w-5 h-5 text-blue-700" />
            </div>
            <h3 className="font-serif text-lg mb-1 text-gray-900 font-bold">Language</h3>
            <p className="text-gray-500 mb-4 text-[10px] leading-relaxed">
               Educational content. Lessons, practice, and assessments.
            </p>
            <div className="flex items-center text-blue-700 font-bold tracking-wide uppercase text-[9px]">
              Start Class <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-16 flex gap-6 text-sm font-medium text-gray-500">
        <button onClick={() => setMode(AppMode.EDITOR)} className="hover:text-purple-600 flex items-center gap-2">
          <Wand2 className="w-4 h-4" /> Visual Editor
        </button>
        <span className="text-gray-300">|</span>
        <button onClick={() => setMode(AppMode.ASSET_STUDIO)} className="hover:text-emerald-600 flex items-center gap-2">
          <Paintbrush className="w-4 h-4" /> Asset Gen
        </button>
        <span className="text-gray-300">|</span>
        <button onClick={() => setMode(AppMode.ANALYZER)} className="hover:text-blue-600 flex items-center gap-2">
          <ScanEye className="w-4 h-4" /> Analyzer
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen font-sans text-gray-900 pb-20 bg-gray-50/50">
      
      {/* Header */}
      {mode !== AppMode.HOME && (
        <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div 
              onClick={() => setMode(AppMode.HOME)}
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 bg-gray-900 text-white rounded flex items-center justify-center font-bold font-display">
                VS
              </div>
              <span className="font-bold tracking-tight text-lg">Visual Storytelling AI</span>
            </div>
            
            <nav className="flex gap-1 overflow-x-auto no-scrollbar">
              {[
                { id: AppMode.COMIC_GENERATOR, label: 'Comic', icon: BookOpen },
                { id: AppMode.MAGAZINE_GENERATOR, label: 'Magazine', icon: Newspaper },
                { id: AppMode.STORYBOOK_GENERATOR, label: 'Kids', icon: BookHeart },
                { id: AppMode.COOKBOOK_GENERATOR, label: 'Food', icon: ChefHat },
                { id: AppMode.LANGUAGE_GENERATOR, label: 'Learn', icon: Languages },
                { id: AppMode.EDITOR, label: 'Editor', icon: Wand2 },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setMode(item.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide transition-all flex items-center gap-2 whitespace-nowrap ${
                    mode === item.id 
                      ? 'bg-gray-900 text-white shadow-sm' 
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={`max-w-7xl mx-auto px-6 ${mode === AppMode.HOME ? 'py-12' : 'py-8'}`}>
        {mode === AppMode.HOME && renderHome()}
        {mode === AppMode.COMIC_GENERATOR && <ComicGenerator />}
        {mode === AppMode.MAGAZINE_GENERATOR && <MagazineGenerator />}
        {mode === AppMode.STORYBOOK_GENERATOR && <StorybookGenerator />}
        {mode === AppMode.COOKBOOK_GENERATOR && <CookbookGenerator />}
        {mode === AppMode.LANGUAGE_GENERATOR && <LanguageGenerator />}
        {mode === AppMode.EDITOR && <ImageEditor />}
        {mode === AppMode.ASSET_STUDIO && <ImageGenerator />}
        {mode === AppMode.ANALYZER && <ImageAnalyzer />}
      </main>

    </div>
  );
}