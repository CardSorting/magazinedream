
import React, { useState, useEffect } from 'react';
import { TarotState, TarotDeckArtifact, TarotCard, TarotStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  TAROT_STYLES, 
  TAROT_BLUEPRINT_SCHEMA, 
  SINGLE_CARD_SCHEMA, 
  getTarotBlueprintSystemPrompt, 
  getTarotCardExpansionPrompt, 
  getTarotStyleById 
} from '../prompts/tarot';
import { Button } from './ui/Button';
import { CardRenderer } from './tarot/CardRenderer';
import { 
  Eye, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette,
  RefreshCw, ChevronRight, Layers, Trash2, GripVertical, Moon, Plus
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Intention', icon: Eye, desc: 'Concept' },
  { id: 2, title: 'Aesthetic', icon: Palette, desc: 'Style' },
  { id: 3, title: 'Visions', icon: ImageIcon, desc: 'Imagery' },
  { id: 4, title: 'Manifest', icon: LayoutTemplate, desc: 'Cards' },
];

export const TarotDeckGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<TarotState>({
    transcript: '',
    images: [],
    selectedStyleId: 'classic_rider',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    theme: 'Cyberpunk',
    cards: ['0 - The Fool', 'I - The Magician', 'II - The High Priestess', 'III - The Empress', 'IV - The Emperor']
  });

  const [isExporting, setIsExporting] = useState(false);
  
  // Interactive Generation State
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  
  const { media, fileInputRef, handleFileChange, removeMedia, triggerUpload } = useMedia(true);

  useEffect(() => {
    setState(prev => ({ ...prev, images: media }));
  }, [media]);

  const handleNextStep = () => {
    const structuredTranscript = `
      Deck Title: ${formData.title}
      Theme: ${formData.theme}
      Proposed Cards:
      ${formData.cards.map((c, i) => `${i + 1}. ${c}`).join('\n')}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, cards: [...prev.cards, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newCards = [...formData.cards];
    newCards[index] = value;
    setFormData(prev => ({ ...prev, cards: newCards }));
  };

  const removeModule = (index: number) => {
    if (formData.cards.length <= 1) return;
    const newCards = formData.cards.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, cards: newCards }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please configure your deck." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getTarotBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<TarotDeckArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        TAROT_BLUEPRINT_SCHEMA,
        "TAROT BLUEPRINT"
      );
      
      // Initialize cards with empty content
      const cardsWithStatus = (artifact.cards || []).map(card => ({
        ...card,
        meaning_upright: '',
        meaning_reversed: '',
        symbols: [],
        visual_prompt: '',
        isGeneratingImage: false
      }));

      setState(prev => ({ 
        ...prev, 
        layout: { ...artifact, cards: cardsWithStatus }, 
        isGeneratingPlan: false 
      }));
      
      setStep(4);
      setActiveCardIndex(0);

    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isGeneratingPlan: false, 
        error: err instanceof Error ? err.message : "Failed to generate blueprint" 
      }));
    }
  };

  // STEP 2: BUILD CARD
  const handleGenerateCard = async (cIdx: number) => {
    if (!state.layout) return;
    setIsGeneratingCard(true);
    const card = state.layout.cards[cIdx];

    try {
      const deckContext = `
        Deck Title: ${state.layout.metadata.title}
        Theme: ${state.layout.metadata.theme}
        Card: ${card.number} - ${card.name}
        Visual Concept: ${card.visual_description}
      `;

      const systemPrompt = getTarotCardExpansionPrompt(state.selectedStyleId, deckContext);

      // 1. Generate Content (Meanings & Visual Prompt)
      const content = await generateStructuredLayout<Partial<TarotCard>>(
        `Divinate details for card: ${card.name}`,
        [],
        systemPrompt,
        SINGLE_CARD_SCHEMA,
        "CARD DIVINATION"
      );

      // 2. Generate Visual
      const style = getTarotStyleById(state.selectedStyleId);
      
      // Update state with content first
      setState(prev => {
        if (!prev.layout) return prev;
        const newCards = [...prev.layout.cards];
        newCards[cIdx] = {
          ...newCards[cIdx],
          ...content,
          isGeneratingImage: true 
        };
        return { ...prev, layout: { ...prev.layout, cards: newCards } };
      });

      generateCardVisual(cIdx, content.visual_prompt || "", style.imagePromptModifier);

    } catch (err) {
       console.error(err);
       setState(prev => ({...prev, error: "Card generation failed"}));
       setIsGeneratingCard(false);
    }
  };

  const generateCardVisual = async (cIdx: number, prompt: string, styleModifier: string) => {
    try {
      // Use 9:16 or similar vertical ratio for Tarot
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '9:16');
      
      setState(prev => {
        if (!prev.layout) return prev;
        const newCards = [...prev.layout.cards];
        newCards[cIdx] = {
          ...newCards[cIdx],
          generatedImageUrl: assetUrl,
          isGeneratingImage: false
        };
        return { ...prev, layout: { ...prev.layout, cards: newCards } };
      });
    } catch (error) {
      console.error(error);
      setState(prev => {
        if (!prev.layout) return prev;
        const newCards = [...prev.layout.cards];
        newCards[cIdx] = { ...newCards[cIdx], isGeneratingImage: false };
        return { ...prev, layout: { ...prev.layout, cards: newCards } };
      });
    } finally {
      setIsGeneratingCard(false);
    }
  };

  const handleApproveAndNext = () => {
    if (!state.layout) return;
    if (activeCardIndex < state.layout.cards.length - 1) {
      setActiveCardIndex(prev => prev + 1);
    }
  };

  const handleExportPDF = async () => {
    if (!state.layout) return;
    setIsExporting(true);
    try {
      const pages = document.querySelectorAll('.tarot-card');
      await generateMagazinePDF({ 
        title: state.layout.metadata.title, 
        elements: pages 
      });
    } catch (error) {
      console.error('PDF Generation failed', error);
      alert('Failed to generate PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  // --- RENDERERS ---

  const renderStep1 = () => (
    <div className="bg-white rounded-xl shadow-lg border border-purple-100 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[500px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-purple-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center mb-4 shadow-md shadow-purple-200">
              <Moon className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Oracle Architect</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Design a custom deck for divination or storytelling. Reinterpret the classic arcana or invent your own.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-purple-500 mb-1.5 uppercase tracking-widest font-serif">Deck Title</label>
             <input 
               className="w-full p-4 bg-purple-50 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-400 focus:bg-white transition-all font-serif text-xl placeholder:text-purple-300 outline-none text-gray-900"
               placeholder="The Neon Void Tarot"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-purple-500 mb-1.5 uppercase tracking-widest font-serif">Theme</label>
                <input 
                  className="w-full p-3 bg-white border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Cyberpunk, Forest"
                  value={formData.theme}
                  onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-purple-500 mb-1.5 uppercase tracking-widest font-serif">Presets</label>
                <select 
                  className="w-full p-3 bg-white border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none font-sans text-sm h-[52px]"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'major') setFormData(prev => ({ ...prev, cards: ['0 - The Fool', 'I - The Magician', 'II - The High Priestess', 'III - The Empress', 'IV - The Emperor', 'V - The Hierophant', 'VI - The Lovers', 'VII - The Chariot', 'VIII - Strength', 'IX - The Hermit', 'X - Wheel of Fortune', 'XI - Justice', 'XII - The Hanged Man', 'XIII - Death', 'XIV - Temperance', 'XV - The Devil', 'XVI - The Tower', 'XVII - The Star', 'XVIII - The Moon', 'XIX - The Sun', 'XX - Judgement', 'XXI - The World']}));
                    if (val === 'spread') setFormData(prev => ({ ...prev, cards: ['Past', 'Present', 'Future']}));
                  }}
                >
                  <option value="custom">Custom List</option>
                  <option value="spread">3-Card Spread</option>
                  <option value="major">Major Arcana (Full)</option>
                </select>
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-purple-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-purple-700 hover:bg-purple-800 text-white rounded-lg shadow-lg">
              Initialize Deck <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[320px] bg-stone-50 p-8 flex flex-col border-l border-purple-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-purple-900 font-serif uppercase tracking-wider text-sm">Card List</h3>
              <p className="text-xs text-gray-400 mt-1">Structure</p>
           </div>
           <span className="bg-white border border-purple-200 px-3 py-1 rounded-full text-[10px] font-bold text-purple-600 font-mono">
              {formData.cards.length} CARDS
           </span>
         </div>
         
         <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
           {formData.cards.map((card, idx) => (
             <div key={idx} className="bg-white p-3 border border-stone-200 shadow-sm rounded-lg group hover:border-purple-400 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
               <div className="text-stone-300 cursor-grab active:cursor-grabbing hover:text-stone-500">
                  <GripVertical className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="text-[10px] font-mono text-purple-400 mb-1 uppercase">Card {String(idx + 1).padStart(2, '0')}</div>
                  <input 
                    className="w-full text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 placeholder:text-stone-300"
                    placeholder="Card Name..."
                    value={card}
                    onChange={(e) => updateModule(idx, e.target.value)}
                  />
               </div>
               <button 
                 onClick={() => removeModule(idx)}
                 className="text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 hover:bg-red-50 rounded"
                 disabled={formData.cards.length <= 1}
               >
                 <X className="w-4 h-4" />
               </button>
             </div>
           ))}
         </div>
         
         <button 
           onClick={addModule}
           className="mt-4 w-full py-3 border border-dashed border-purple-300 rounded-lg text-purple-600 font-bold text-xs uppercase hover:bg-purple-50 transition-all flex items-center justify-center gap-2"
         >
           <Plus className="w-4 h-4" /> Add Card
         </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-purple-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Mystic Aesthetic</h2>
           <p className="text-gray-500 mt-1">Choose the visual language for your deck.</p>
        </div>
        <Palette className="w-8 h-8 text-purple-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(TAROT_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as TarotStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-purple-500 bg-purple-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className={`w-full h-24 mb-4 rounded-md ${style.visualPreviewColor} opacity-20`} />
            <h3 className="font-serif font-bold text-lg text-gray-900 mb-2">{style.name}</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{style.description}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-8">
         <Button variant="secondary" onClick={() => setStep(1)}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={() => setStep(3)}>
            Next: Visions <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-purple-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Inspiration Images</h2>
           <p className="text-gray-500 mt-1">Optional: Upload mood boards or symbols.</p>
        </div>
        <div className="text-right">
          <Button variant="outline" onClick={triggerUpload}>
            <Upload className="w-4 h-4" /> Upload
          </Button>
        </div>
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
          onClick={triggerUpload}
          className="border-2 border-dashed border-gray-300 rounded-lg h-64 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors"
        >
          <Sparkles className="w-12 h-12 mb-3 text-purple-500" />
          <span className="font-medium text-gray-900">AI Oracle Ready</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will channel the deck's theme to create cohesive, symbolic imagery for each card.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-2">
          {state.images.map((img, idx) => (
            <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden shadow-sm">
              <img src={img.previewUrl} alt="upload" className="w-full h-full object-cover" />
              <button
                onClick={() => removeMedia(idx)}
                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between mt-8">
         <Button variant="secondary" onClick={() => setStep(2)}>
            <ArrowLeft className="w-4 h-4" /> Back
         </Button>
         <Button onClick={handleGenerateBlueprint} isLoading={state.isGeneratingPlan}>
            <Sparkles className="w-4 h-4" /> Generate Blueprint
         </Button>
      </div>
    </div>
  );

  const renderStep4 = () => {
    if (!state.layout) return null;
    
    const activeCard = state.layout.cards[activeCardIndex];
    const isCompleted = !!activeCard.generatedImageUrl;

    return (
      <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          
          {/* SIDEBAR NAVIGATION */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-purple-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-purple-700 mt-1 uppercase tracking-wider">{state.layout.metadata.intended_use}</p>
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-2">
               {state.layout.cards.map((c, idx) => {
                 const isActive = idx === activeCardIndex;
                 const hasContent = !!c.generatedImageUrl;
                 
                 return (
                   <button
                     key={idx}
                     onClick={() => setActiveCardIndex(idx)}
                     className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-center justify-between group ${
                       isActive 
                         ? 'bg-purple-600 text-white shadow-md' 
                         : 'hover:bg-gray-100 text-gray-600'
                     }`}
                   >
                     <div className="flex items-center gap-3 overflow-hidden">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isActive ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'}`}>
                            {c.number}
                        </span>
                        <span className="font-serif truncate">{c.name}</span>
                     </div>
                     {hasContent ? (
                       <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-white' : 'text-green-500'}`} />
                     ) : (
                       <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-white/50' : 'bg-gray-200'}`} />
                     )}
                   </button>
                 );
               })}
             </div>

             <div className="p-4 border-t border-gray-100 bg-gray-50 flex flex-col gap-2">
                <Button 
                    onClick={handleExportPDF} 
                    disabled={isExporting}
                    isLoading={isExporting}
                    className="w-full text-xs h-9 bg-gray-900"
                >
                    <Download className="w-3 h-3" /> Export PDF
                </Button>
                <Button 
                    variant="outline"
                    onClick={() => setStep(1)} 
                    className="w-full text-xs h-9"
                >
                    Back to Blueprint
                </Button>
             </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex-1 flex flex-col gap-4 h-full">
             
             {/* Toolbar */}
             <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                   <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      Card {activeCard.number}
                   </span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activeCard.name}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingCard && (
                    <Button 
                      onClick={() => handleGenerateCard(activeCardIndex)}
                      className="bg-purple-600 hover:bg-purple-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Manifest Card
                    </Button>
                  )}
                  
                  {isGeneratingCard && (
                    <div className="flex items-center gap-2 text-purple-600 text-sm font-bold bg-purple-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Divinating...
                    </div>
                  )}

                  {isCompleted && !isGeneratingCard && (
                    <>
                      <Button 
                        variant="secondary"
                        onClick={() => handleGenerateCard(activeCardIndex)}
                        className="h-9 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Redraw
                      </Button>
                      <Button 
                        onClick={handleApproveAndNext}
                        className="bg-green-600 hover:bg-green-700 h-9 text-xs"
                      >
                        Next Card <ChevronRight className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
             </div>

             {/* Viewport */}
             <div className="flex-1 overflow-y-auto bg-gray-100 rounded-xl p-8 border border-gray-200 flex justify-center">
                 {activeCard ? (
                    <div className={!isCompleted && !isGeneratingCard ? "opacity-50 grayscale blur-[1px] transition-all" : "transition-all"}>
                        <CardRenderer 
                          key={activeCardIndex} 
                          card={activeCard}
                        />
                    </div>
                 ) : (
                    <div className="flex items-center justify-center text-gray-400">Select a card</div>
                 )}
                 
                 {/* Empty State Overlay */}
                 {!isCompleted && !isGeneratingCard && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-purple-100 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                             <Eye className="w-6 h-6 text-purple-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Card Concept Locked</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the mystical imagery and spiritual meaning for "{activeCard.name}".</p>
                          <Button 
                            onClick={() => handleGenerateCard(activeCardIndex)}
                            className="bg-purple-600 hover:bg-purple-700 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Manifest
                          </Button>
                       </div>
                    </div>
                 )}
             </div>

          </div>
      </div>
    );
  };

  return (
    <div className="max-w-full mx-auto px-6 h-full">
      {step < 4 && (
        <div className="max-w-6xl mx-auto mb-12">
            <div className="flex justify-between items-center relative max-w-3xl mx-auto">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-100 -z-10" />
                {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isCompleted = step > s.id;
                    return (
                        <div key={s.id} className="flex flex-col items-center bg-transparent group cursor-default">
                            <div 
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 shadow-sm ${
                                    isActive ? 'bg-purple-600 border-purple-600 text-white scale-110 shadow-purple-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-purple-900' : 'text-gray-400'}`}>
                                {s.title}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
      )}

      <div className={step === 4 ? "h-full" : "min-h-[600px] mb-20 max-w-6xl mx-auto"}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </div>
    </div>
  );
};
