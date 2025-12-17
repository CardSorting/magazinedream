
import React, { useState } from 'react';
import { ComicGenerator } from './components/ComicGenerator';
import { MagazineGenerator } from './components/MagazineGenerator';
import { StorybookGenerator } from './components/StorybookGenerator';
import { CookbookGenerator } from './components/CookbookGenerator';
import { EducationGenerator } from './components/EducationGenerator';
import { CalendarGenerator } from './components/CalendarGenerator';
import { ColoringBookGenerator } from './components/ColoringBookGenerator';
import { TarotDeckGenerator } from './components/TarotDeckGenerator';
import { PokerCardGenerator } from './components/PokerCardGenerator';
import { StickerBookGenerator } from './components/StickerBookGenerator';
import { PlannerGenerator } from './components/PlannerGenerator';
import { ManhwaGenerator } from './components/ManhwaGenerator';
import { MangaGenerator } from './components/MangaGenerator';
import { InstructionalGenerator } from './components/InstructionalGenerator';
import { NovelGenerator } from './components/NovelGenerator';
import { AppMode } from './types';
import { 
  BookOpen, 
  Newspaper, 
  ArrowRight, 
  BookHeart, 
  ChefHat, 
  Library, 
  Sparkles,
  Layout,
  Calendar,
  Brush,
  Moon,
  Spade,
  Sticker,
  ClipboardList,
  Smartphone,
  PenTool,
  Coffee,
  Gamepad2,
  Wrench,
  Book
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
    colorTheme: 'yellow' | 'emerald' | 'indigo' | 'amber' | 'blue' | 'purple' | 'gray' | 'rose' | 'teal' | 'red' | 'pink' | 'slate' | 'cyan' | 'zinc' | 'stone'; 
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
      rose:    { border: 'hover:border-rose-500',    bg: 'bg-rose-100',    text: 'text-rose-700',    bar: 'bg-rose-500' },
      teal:    { border: 'hover:border-teal-500',    bg: 'bg-teal-100',    text: 'text-teal-700',    bar: 'bg-teal-500' },
      red:     { border: 'hover:border-red-500',     bg: 'bg-red-100',     text: 'text-red-700',     bar: 'bg-red-500' },
      pink:    { border: 'hover:border-pink-500',    bg: 'bg-pink-100',    text: 'text-pink-700',    bar: 'bg-pink-500' },
      slate:   { border: 'hover:border-slate-500',   bg: 'bg-slate-100',   text: 'text-slate-700',   bar: 'bg-slate-500' },
      cyan:    { border: 'hover:border-cyan-500',    bg: 'bg-cyan-100',    text: 'text-cyan-700',    bar: 'bg-cyan-500' },
      zinc:    { border: 'hover:border-zinc-500',    bg: 'bg-zinc-100',    text: 'text-zinc-700',    bar: 'bg-zinc-500' },
      stone:   { border: 'hover:border-stone-500',   bg: 'bg-stone-100',   text: 'text-stone-700',   bar: 'bg-stone-500' },
    };
    
    const theme = themes[colorTheme] || themes.gray;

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

      {/* Categories */}
      <div className="w-full max-w-7xl mb-16 relative z-10 space-y-20">
        
        {/* SECTION 1: NARRATIVE & COMICS */}
        <section>
          <div className="flex items-center gap-4 mb-8">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-indigo-600" />
              </div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500">Narrative & Comics</h2>
              <div className="h-px bg-gray-200 flex-1" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StudioCard 
                title="Comic Maker"
                description="Sequential art generator with auto-paneling, dynamic framing, and character consistency."
                icon={BookOpen}
                onClick={() => setMode(AppMode.COMIC_GENERATOR)}
                colorTheme="yellow"
              />
              <StudioCard 
                title="Manga Studio"
                description="Specialized black & white manga creation. Features Shonen, Shojo, and Seinen styles."
                icon={PenTool}
                onClick={() => setMode(AppMode.MANGA_GENERATOR)}
                colorTheme="zinc"
              />
              <StudioCard 
                title="Manhwa Studio"
                description="Create vertical-scroll webtoons. Features fantasy, romance, and martial arts styles."
                icon={Smartphone}
                onClick={() => setMode(AppMode.MANHWA_GENERATOR)}
                colorTheme="cyan"
              />
              <StudioCard 
                title="Novel Writer"
                description="Text-focused studio for generating traditional book chapters, outlines, and prose."
                icon={Book}
                onClick={() => setMode(AppMode.NOVEL_GENERATOR)}
                colorTheme="stone"
              />
          </div>
        </section>

        {/* SECTION 2: EDITORIAL & EDUCATION */}
        <section>
          <div className="flex items-center gap-4 mb-8">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <Newspaper className="w-5 h-5 text-emerald-600" />
              </div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500">Editorial & Academic</h2>
              <div className="h-px bg-gray-200 flex-1" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StudioCard 
                title="Magazine Studio"
                description="High-end editorial layouts featuring curated typography and photorealistic imagery."
                icon={Newspaper}
                onClick={() => setMode(AppMode.MAGAZINE_GENERATOR)}
                colorTheme="emerald"
              />
              <StudioCard 
                title="Academic Producer"
                description="Comprehensive curriculum designer for any subject with structured modules."
                icon={Library}
                onClick={() => setMode(AppMode.EDUCATION_GENERATOR)}
                colorTheme="blue"
              />
              <StudioCard 
                title="Instructional Stylebook"
                description="Create technical manuals, assembly guides, and step-by-step visual instructions."
                icon={Wrench}
                onClick={() => setMode(AppMode.INSTRUCTIONAL_GENERATOR)}
                colorTheme="gray"
              />
              <StudioCard 
                title="Storybook Creator"
                description="Heartwarming children's books with gentle visuals, themes, and textures."
                icon={BookHeart}
                onClick={() => setMode(AppMode.STORYBOOK_GENERATOR)}
                colorTheme="indigo"
              />
          </div>
        </section>

        {/* SECTION 3: LIFESTYLE & PLANNING */}
        <section>
          <div className="flex items-center gap-4 mb-8">
              <div className="p-2 bg-rose-100 rounded-lg">
                <Coffee className="w-5 h-5 text-rose-600" />
              </div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500">Lifestyle & Productivity</h2>
              <div className="h-px bg-gray-200 flex-1" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StudioCard 
                title="Calendar Creator"
                description="Bespoke 12-month calendar generator with seasonal themes."
                icon={Calendar}
                onClick={() => setMode(AppMode.CALENDAR_GENERATOR)}
                colorTheme="rose"
              />
              <StudioCard 
                title="Planner Creator"
                description="Design productivity tools, trackers, and journals."
                icon={ClipboardList}
                onClick={() => setMode(AppMode.PLANNER_GENERATOR)}
                colorTheme="slate"
              />
              <StudioCard 
                title="Cookbook Pro"
                description="Culinary collections with structured recipes and food photography."
                icon={ChefHat}
                onClick={() => setMode(AppMode.COOKBOOK_GENERATOR)}
                colorTheme="amber"
              />
              <StudioCard 
                title="Sticker Studio"
                description="Create die-cut sticker sheets with cohesive themes."
                icon={Sticker}
                onClick={() => setMode(AppMode.STICKER_GENERATOR)}
                colorTheme="pink"
              />
          </div>
        </section>

        {/* SECTION 4: ART & GAMES */}
        <section>
          <div className="flex items-center gap-4 mb-8">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Gamepad2 className="w-5 h-5 text-purple-600" />
              </div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500">Art & Games</h2>
              <div className="h-px bg-gray-200 flex-1" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <StudioCard 
                title="Coloring Book"
                description="Therapeutic or educational coloring pages with clean line art."
                icon={Brush}
                onClick={() => setMode(AppMode.COLORING_BOOK_GENERATOR)}
                colorTheme="teal"
              />
              <StudioCard 
                title="Tarot Deck Maker"
                description="Create mystical oracle decks with custom symbolism."
                icon={Moon}
                onClick={() => setMode(AppMode.TAROT_GENERATOR)}
                colorTheme="purple"
              />
              <StudioCard 
                title="Poker Card Generator"
                description="Design custom playing card decks with unique themes."
                icon={Spade}
                onClick={() => setMode(AppMode.POKER_GENERATOR)}
                colorTheme="red"
              />
          </div>
        </section>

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
                  { id: AppMode.MANGA_GENERATOR, label: 'Manga', icon: PenTool },
                  { id: AppMode.MANHWA_GENERATOR, label: 'Manhwa', icon: Smartphone },
                  { id: AppMode.NOVEL_GENERATOR, label: 'Novel', icon: Book },
                  { id: AppMode.MAGAZINE_GENERATOR, label: 'Magazine', icon: Newspaper },
                  { id: AppMode.INSTRUCTIONAL_GENERATOR, label: 'Manuals', icon: Wrench },
                  { id: AppMode.STORYBOOK_GENERATOR, label: 'Kids', icon: BookHeart },
                  { id: AppMode.COOKBOOK_GENERATOR, label: 'Cook', icon: ChefHat },
                  { id: AppMode.EDUCATION_GENERATOR, label: 'Academic', icon: Library },
                  { id: AppMode.CALENDAR_GENERATOR, label: 'Calendar', icon: Calendar },
                  { id: AppMode.PLANNER_GENERATOR, label: 'Planner', icon: ClipboardList },
                  { id: AppMode.STICKER_GENERATOR, label: 'Sticker', icon: Sticker },
                  { id: AppMode.COLORING_BOOK_GENERATOR, label: 'Coloring', icon: Brush },
                  { id: AppMode.TAROT_GENERATOR, label: 'Tarot', icon: Moon },
                  { id: AppMode.POKER_GENERATOR, label: 'Poker', icon: Spade },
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
            
            {/* Spacer for right side balance if needed, or keeping it empty for clean look */}
            <div className="w-8 hidden md:block"></div>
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
          {mode === AppMode.EDUCATION_GENERATOR && <EducationGenerator />}
          {mode === AppMode.CALENDAR_GENERATOR && <CalendarGenerator />}
          {mode === AppMode.COLORING_BOOK_GENERATOR && <ColoringBookGenerator />}
          {mode === AppMode.TAROT_GENERATOR && <TarotDeckGenerator />}
          {mode === AppMode.POKER_GENERATOR && <PokerCardGenerator />}
          {mode === AppMode.STICKER_GENERATOR && <StickerBookGenerator />}
          {mode === AppMode.PLANNER_GENERATOR && <PlannerGenerator />}
          {mode === AppMode.MANHWA_GENERATOR && <ManhwaGenerator />}
          {mode === AppMode.MANGA_GENERATOR && <MangaGenerator />}
          {mode === AppMode.INSTRUCTIONAL_GENERATOR && <InstructionalGenerator />}
          {mode === AppMode.NOVEL_GENERATOR && <NovelGenerator />}
        </div>
      </main>

    </div>
  );
}
