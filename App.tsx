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
import { 
  BookOpen, 
  Newspaper, 
  Wand2, 
  ScanEye, 
  Paintbrush, 
  ArrowRight, 
  BookHeart, 
  ChefHat, 
  Languages, 
  Sparkles,
  Layout,
  Cpu
} from 'lucide-react';

export default function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.HOME);

  // --- SUB-COMPONENTS FOR CONSISTENCY ---

  const StudioCard = ({ 
    title, 
    description, 
    icon: Icon, 
    onClick, 
    colorTheme 
  }: { 
    title: string; 
    description: string; 
    icon: any; 
    onClick: () => void; 
    colorTheme: 'yellow' | 'emerald' | 'indigo' | 'amber' | 'blue' | 'purple' | 'gray'; 
  }) => {
    // Map abstract theme to Tailwind classes
    const themes = {
      yellow:  { border: 'hover:border-yellow-400',  bg: 'bg-yellow-100',  text: 'text-yellow-700', bar: 'bg-yellow-400' },
      emerald: { border: 'hover:border-emerald-500', bg: 'bg-emerald-100', text: 'text-emerald-700', bar: 'bg-emerald-500' },
      indigo:  { border: 'hover:border-indigo-500',  bg: 'bg-indigo-100',  text: 'text-indigo-700',  bar: 'bg-indigo-500' },
      amber:   { border: 'hover:border-amber-500',   bg: 'bg-amber-100',   text: 'text-amber-700',   bar: 'bg-amber-500' },
      blue:    { border: 'hover:border-blue-500',    bg: 'bg-blue-100',    text: 'text-blue-700',    bar: 'bg-blue-500' },
      purple:  { border: 'hover:border-purple-500',  bg: 'bg-purple-100',  text: 'text-purple-700',  bar: 'bg-purple-500' },
      gray:    { border: 'hover:border-gray-500',    bg: 'bg-gray-100',    text: 'text-gray-700',    bar: 'bg-gray-500' },
    };
    
    const theme = themes[colorTheme];

    return (
      <div 
        onClick={onClick}
        className={`group relative overflow-hidden bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100 ${theme.border} flex flex-col h-full`}
      >
        <div className={`absolute top-0 left-0 w-full h-1.5 ${theme.bar} transition-transform origin-left group-hover:scale-x-110`} />
        <div className="p-8 flex-1 flex flex-col">
          <div className={`w-14 h-14 ${theme.bg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
            <Icon className={`w-7 h-7 ${theme.text}`} />
          </div>
          <h3 className="font-display text-2xl mb-3 text-gray-900 tracking-tight">{title}</h3>
          <p className="text-gray-500 mb-8 leading-relaxed text-sm flex-1 font-sans">
            {description}
          </p>
          <div className={`flex items-center ${theme.text} font-bold tracking-wide uppercase text-xs mt-auto group-hover:translate-x-2 transition-transform`}>
            Launch Studio <ArrowRight className="w-3.5 h-3.5 ml-2" />
          </div>
        </div>
      </div>
    );
  };

  const UtilityCard = ({
    title,
    description,
    icon: Icon,
    onClick,
    colorTheme
  }: {
    title: string;
    description: string;
    icon: any;
    onClick: () => void;
    colorTheme: 'purple' | 'teal' | 'cyan';
  }) => {
    const themes = {
      purple: { icon: 'text-purple-600', bg: 'bg-purple-50', hover: 'hover:border-purple-200' },
      teal:   { icon: 'text-teal-600',   bg: 'bg-teal-50',   hover: 'hover:border-teal-200' },
      cyan:   { icon: 'text-cyan-600',   bg: 'bg-cyan-50',   hover: 'hover:border-cyan-200' },
    };
    const theme = themes[colorTheme];

    return (
      <div 
        onClick={onClick}
        className={`group bg-white rounded-xl p-6 border border-gray-200 ${theme.hover} hover:shadow-md transition-all cursor-pointer flex items-start gap-4`}
      >
        <div className={`w-12 h-12 shrink-0 ${theme.bg} rounded-xl flex items-center justify-center`}>
          <Icon className={`w-6 h-6 ${theme.icon}`} />
        </div>
        <div>
          <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
          <p className="text-xs text-gray-500 leading-relaxed">{description}</p>
        </div>
      </div>
    );
  };

  const renderHome = () => (
    <div className="flex flex-col items-center min-h-screen py-20 px-4 animate-in fade-in duration-700">
      {/* Hero Section */}
      <div className="text-center mb-20 space-y-6 max-w-3xl relative z-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-gray-200 text-xs font-bold uppercase tracking-widest text-gray-500 shadow-sm">
           <Sparkles className="w-3 h-3 text-amber-500" />
           <span>Generative Suite v2.0</span>
        </div>
        <h1 className="font-display text-7xl md:text-8xl text-gray-900 tracking-tight leading-[0.9]">
          Visual Storytelling <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">AI</span>
        </h1>
        <p className="text-xl md:text-2xl text-gray-600 font-light max-w-2xl mx-auto leading-relaxed">
          Transform your ideas into professional publications. 
          Select a specialized studio below to begin.
        </p>
      </div>

      {/* Main Studios Grid */}
      <div className="w-full max-w-7xl mb-24 relative z-10">
        <div className="flex items-center gap-4 mb-8">
            <Layout className="w-4 h-4 text-gray-400" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Publishing Studios</h2>
            <div className="h-px bg-gray-200 flex-1" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <StudioCard 
              title="Comic Maker"
              description="Sequential art generator with auto-paneling, dynamic framing, and consistent character consistency tools."
              icon={BookOpen}
              onClick={() => setMode(AppMode.COMIC_GENERATOR)}
              colorTheme="yellow"
            />
            <StudioCard 
              title="Magazine Studio"
              description="High-end editorial layouts featuring curated typography, journalistic voice, and photorealistic imagery."
              icon={Newspaper}
              onClick={() => setMode(AppMode.MAGAZINE_GENERATOR)}
              colorTheme="emerald"
            />
            <StudioCard 
              title="Storybook Creator"
              description="Heartwarming children's books with gentle visuals, age-appropriate themes, and paper textures."
              icon={BookHeart}
              onClick={() => setMode(AppMode.STORYBOOK_GENERATOR)}
              colorTheme="indigo"
            />
            <StudioCard 
              title="Cookbook Pro"
              description="Culinary collections complete with structured recipes, chef notes, and professional food photography."
              icon={ChefHat}
              onClick={() => setMode(AppMode.COOKBOOK_GENERATOR)}
              colorTheme="amber"
            />
            <StudioCard 
              title="Language Course"
              description="Educational curriculum designer with structured lessons, practice exercises, and assessments."
              icon={Languages}
              onClick={() => setMode(AppMode.LANGUAGE_GENERATOR)}
              colorTheme="blue"
            />
        </div>
      </div>

      {/* Utilities Grid */}
      <div className="w-full max-w-7xl relative z-10">
        <div className="flex items-center gap-4 mb-8">
            <Cpu className="w-4 h-4 text-gray-400" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Creative Utilities</h2>
            <div className="h-px bg-gray-200 flex-1" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <UtilityCard 
              title="Visual Editor"
              description="Edit and transform existing images using natural language prompts."
              icon={Wand2}
              onClick={() => setMode(AppMode.EDITOR)}
              colorTheme="purple"
           />
           <UtilityCard 
              title="Asset Generator"
              description="Create bespoke visual assets and illustrations from scratch."
              icon={Paintbrush}
              onClick={() => setMode(AppMode.ASSET_STUDIO)}
              colorTheme="teal"
           />
           <UtilityCard 
              title="Visual Analyzer"
              description="Deep semantic analysis of imagery to understand style and context."
              icon={ScanEye}
              onClick={() => setMode(AppMode.ANALYZER)}
              colorTheme="cyan"
           />
        </div>
      </div>
      
      {/* Background Decor */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-purple-200/20 rounded-full blur-3xl" />
          <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] bg-amber-200/20 rounded-full blur-3xl" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen font-sans text-gray-900 bg-gray-50/50">
      
      {/* Sticky Header */}
      {mode !== AppMode.HOME && (
        <header className="bg-white/90 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-50 shadow-sm transition-all duration-300">
          <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
            
            {/* Left: Home Button */}
            <div 
              onClick={() => setMode(AppMode.HOME)}
              className="flex items-center gap-3 cursor-pointer group pr-6 border-r border-gray-100"
            >
              <div className="w-8 h-8 bg-gray-900 text-white rounded-lg flex items-center justify-center font-bold font-display group-hover:bg-gray-800 transition-colors">
                VS
              </div>
              <span className="font-bold tracking-tight text-sm hidden md:block text-gray-600 group-hover:text-gray-900">
                Home
              </span>
            </div>
            
            {/* Center: Navigation Pills */}
            <nav className="flex-1 flex justify-center overflow-x-auto no-scrollbar mx-4">
              <div className="flex gap-1 p-1 bg-gray-100/50 rounded-xl">
                {[
                  { id: AppMode.COMIC_GENERATOR, label: 'Comic', icon: BookOpen },
                  { id: AppMode.MAGAZINE_GENERATOR, label: 'Magazine', icon: Newspaper },
                  { id: AppMode.STORYBOOK_GENERATOR, label: 'Kids', icon: BookHeart },
                  { id: AppMode.COOKBOOK_GENERATOR, label: 'Cook', icon: ChefHat },
                  { id: AppMode.LANGUAGE_GENERATOR, label: 'Learn', icon: Languages },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setMode(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all flex items-center gap-2 whitespace-nowrap ${
                      mode === item.id 
                        ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5' 
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
                    }`}
                  >
                    <item.icon className={`w-3.5 h-3.5 ${mode === item.id ? 'text-indigo-600' : ''}`} />
                    <span className="hidden lg:inline">{item.label}</span>
                  </button>
                ))}
              </div>
            </nav>

            {/* Right: Tools Dropdown/Links */}
            <div className="flex gap-2 pl-6 border-l border-gray-100">
               <button 
                onClick={() => setMode(AppMode.EDITOR)}
                title="Visual Editor"
                className={`p-2 rounded-lg transition-colors ${mode === AppMode.EDITOR ? 'bg-purple-100 text-purple-700' : 'hover:bg-gray-100 text-gray-400'}`}
               >
                 <Wand2 className="w-4 h-4" />
               </button>
               <button 
                onClick={() => setMode(AppMode.ASSET_STUDIO)}
                title="Asset Generator"
                className={`p-2 rounded-lg transition-colors ${mode === AppMode.ASSET_STUDIO ? 'bg-teal-100 text-teal-700' : 'hover:bg-gray-100 text-gray-400'}`}
               >
                 <Paintbrush className="w-4 h-4" />
               </button>
               <button 
                onClick={() => setMode(AppMode.ANALYZER)}
                title="Image Analyzer"
                className={`p-2 rounded-lg transition-colors ${mode === AppMode.ANALYZER ? 'bg-cyan-100 text-cyan-700' : 'hover:bg-gray-100 text-gray-400'}`}
               >
                 <ScanEye className="w-4 h-4" />
               </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className={`max-w-7xl mx-auto px-6 ${mode === AppMode.HOME ? 'pb-20' : 'py-8'}`}>
        {mode === AppMode.HOME && renderHome()}
        
        <div className={mode === AppMode.HOME ? 'hidden' : 'block animate-in fade-in slide-in-from-bottom-4 duration-500'}>
          {mode === AppMode.COMIC_GENERATOR && <ComicGenerator />}
          {mode === AppMode.MAGAZINE_GENERATOR && <MagazineGenerator />}
          {mode === AppMode.STORYBOOK_GENERATOR && <StorybookGenerator />}
          {mode === AppMode.COOKBOOK_GENERATOR && <CookbookGenerator />}
          {mode === AppMode.LANGUAGE_GENERATOR && <LanguageGenerator />}
          {mode === AppMode.EDITOR && <ImageEditor />}
          {mode === AppMode.ASSET_STUDIO && <ImageGenerator />}
          {mode === AppMode.ANALYZER && <ImageAnalyzer />}
        </div>
      </main>

    </div>
  );
}