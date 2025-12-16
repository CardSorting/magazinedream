
import React, { useState, useEffect } from 'react';
import { PokerState, PokerDeckArtifact, PokerCard, PokerStyleId } from '../types';
import { generateStructuredLayout, generateVisualAsset } from '../services/gemini';
import { generateMagazinePDF } from '../lib/pdf-service';
import { useMedia } from '../hooks/use-media';
import { 
  POKER_STYLES, 
  POKER_DECK_BLUEPRINT_SCHEMA, 
  SINGLE_POKER_CARD_SCHEMA, 
  getPokerBlueprintSystemPrompt, 
  getPokerCardExpansionPrompt, 
  getPokerStyleById 
} from '../prompts/poker';
import { Button } from './ui/Button';
import { CardRenderer } from './poker/CardRenderer';
import { 
  Spade, Image as ImageIcon, LayoutTemplate, ArrowRight, ArrowLeft, 
  CheckCircle2, Sparkles, Download, X, Upload, Palette,
  RefreshCw, ChevronRight, Layers, Trash2, GripVertical, Settings, Plus
} from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Dealer', icon: Settings, desc: 'Setup' },
  { id: 2, title: 'Suit', icon: Palette, desc: 'Style' },
  { id: 3, title: 'Jokers', icon: ImageIcon, desc: 'Ref' },
  { id: 4, title: 'Table', icon: LayoutTemplate, desc: 'Cards' },
];

export const PokerCardGenerator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<PokerState>({
    transcript: '',
    images: [],
    selectedStyleId: 'classic_bicycle',
    isGeneratingPlan: false,
    layout: null,
    error: null,
  });
  
  // Step 1 Form State
  const [formData, setFormData] = useState({
    title: '',
    theme: 'Cyberpunk',
    preset: 'royals',
    customCards: ['Ace of Spades', 'King of Hearts', 'Queen of Diamonds', 'Jack of Clubs']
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
    let cardRequest = '';
    if (formData.preset === 'custom') {
        cardRequest = formData.customCards.map((c, i) => `${i + 1}. ${c}`).join('\n');
    } else if (formData.preset === 'royals') {
        cardRequest = "Generate the Royal Court (King, Queen, Jack) for all 4 suits, plus 4 Aces. Total 16 cards.";
    } else if (formData.preset === 'full') {
        cardRequest = "Generate a full standard 52-card deck: 4 suits (Spades, Hearts, Diamonds, Clubs), ranks 2-10, J, Q, K, A.";
    }

    const structuredTranscript = `
      Deck Title: ${formData.title}
      Theme: ${formData.theme}
      Requested Cards:
      ${cardRequest}
    `;
    setState(prev => ({ ...prev, transcript: structuredTranscript }));
    setStep(prev => prev + 1);
  };

  const addModule = () => {
    setFormData(prev => ({ ...prev, customCards: [...prev.customCards, ''] }));
  };

  const updateModule = (index: number, value: string) => {
    const newCards = [...formData.customCards];
    newCards[index] = value;
    setFormData(prev => ({ ...prev, customCards: newCards }));
  };

  const removeModule = (index: number) => {
    if (formData.customCards.length <= 1) return;
    const newCards = formData.customCards.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, customCards: newCards }));
  };

  // STEP 1: BLUEPRINT
  const handleGenerateBlueprint = async () => {
    if (!state.transcript.trim()) {
      setState(prev => ({ ...prev, error: "Please configure your deck." }));
      return;
    }
    
    setState(prev => ({ ...prev, isGeneratingPlan: true, error: null, layout: null }));

    try {
      const systemPrompt = getPokerBlueprintSystemPrompt(state.selectedStyleId);

      const artifact = await generateStructuredLayout<PokerDeckArtifact>(
        state.transcript, 
        state.images, 
        systemPrompt, 
        POKER_DECK_BLUEPRINT_SCHEMA,
        "POKER DECK BLUEPRINT"
      );
      
      // Initialize cards with empty content
      const cardsWithStatus = (artifact.cards || []).map(card => ({
        ...card,
        theme_elements: [],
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
        Card: ${card.name} (Rank: ${card.rank}, Suit: ${card.suit})
        Visual Concept: ${card.visual_description}
      `;

      const systemPrompt = getPokerCardExpansionPrompt(state.selectedStyleId, deckContext);

      // 1. Generate Content (Visual Prompt)
      const content = await generateStructuredLayout<Partial<PokerCard>>(
        `Design artwork for: ${card.name}`,
        [],
        systemPrompt,
        SINGLE_POKER_CARD_SCHEMA,
        "CARD ART DIRECTION"
      );

      // 2. Generate Visual
      const style = getPokerStyleById(state.selectedStyleId);
      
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
      // Use 3:4 ratio - close to standard poker 2.5:3.5
      const assetUrl = await generateVisualAsset(prompt, styleModifier, '3:4');
      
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
      const pages = document.querySelectorAll('.poker-card');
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
    <div className="bg-white rounded-xl shadow-lg border border-red-100 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[500px]">
      
      {/* LEFT PANE: Metadata */}
      <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-red-100 flex flex-col">
        <div className="mb-8">
           <div className="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center mb-4 shadow-md shadow-red-200">
              <Spade className="w-6 h-6 text-white" />
           </div>
           <h2 className="text-3xl font-serif font-bold text-gray-900">Deck Designer</h2>
           <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-md">
             Create custom playing cards. Re-imagine the suits, the royals, or create a collector's edition deck.
           </p>
        </div>
        
        <div className="space-y-6 flex-1">
           <div className="group">
             <label className="block text-xs font-bold text-red-500 mb-1.5 uppercase tracking-widest font-serif">Deck Name</label>
             <input 
               className="w-full p-4 bg-red-50 border border-red-200 rounded-lg focus:ring-2 focus:ring-red-400 focus:bg-white transition-all font-serif text-xl placeholder:text-red-300 outline-none text-gray-900"
               placeholder="Neon Nights"
               value={formData.title}
               onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
             />
           </div>
           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-red-500 mb-1.5 uppercase tracking-widest font-serif">Theme</label>
                <input 
                  className="w-full p-3 bg-white border border-red-200 rounded-lg focus:ring-2 focus:ring-red-400 outline-none font-sans text-sm h-[52px]"
                  placeholder="e.g. Cyberpunk"
                  value={formData.theme}
                  onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-red-500 mb-1.5 uppercase tracking-widest font-serif">Configuration</label>
                <select 
                  className="w-full p-3 bg-white border border-red-200 rounded-lg focus:ring-2 focus:ring-red-400 outline-none font-sans text-sm h-[52px]"
                  value={formData.preset}
                  onChange={(e) => setFormData(prev => ({ ...prev, preset: e.target.value }))}
                >
                  <option value="custom">Custom List</option>
                  <option value="royals">Royals + Aces (16)</option>
                  <option value="full">Standard 52</option>
                </select>
             </div>
           </div>
        </div>

        <div className="mt-8 pt-6 border-t border-red-100">
           <Button onClick={handleNextStep} disabled={!formData.title.trim()} className="w-full bg-red-700 hover:bg-red-800 text-white rounded-lg shadow-lg">
              Deal Cards <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>
      </div>

      {/* RIGHT PANE: Modules */}
      <div className="w-full md:w-[320px] bg-stone-50 p-8 flex flex-col border-l border-red-100">
         <div className="flex justify-between items-end mb-6">
           <div>
              <h3 className="font-bold text-red-900 font-serif uppercase tracking-wider text-sm">Card List</h3>
              <p className="text-xs text-gray-400 mt-1">
                {formData.preset === 'custom' ? 'Manual Selection' : formData.preset === 'royals' ? 'Royals & Aces' : 'Full Deck'}
              </p>
           </div>
         </div>
         
         {formData.preset === 'custom' ? (
             <>
                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 custom-scrollbar">
                {formData.customCards.map((card, idx) => (
                    <div key={idx} className="bg-white p-3 border border-stone-200 shadow-sm rounded-lg group hover:border-red-400 transition-all flex gap-3 items-center animate-in slide-in-from-bottom-2 duration-300">
                    <div className="text-stone-300 cursor-grab active:cursor-grabbing hover:text-stone-500">
                        <GripVertical className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                        <div className="text-[10px] font-mono text-red-400 mb-1 uppercase">Card {String(idx + 1).padStart(2, '0')}</div>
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
                        disabled={formData.customCards.length <= 1}
                    >
                        <X className="w-4 h-4" />
                    </button>
                    </div>
                ))}
                </div>
                
                <button 
                onClick={addModule}
                className="mt-4 w-full py-3 border border-dashed border-red-300 rounded-lg text-red-600 font-bold text-xs uppercase hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                >
                <Plus className="w-4 h-4" /> Add Card
                </button>
             </>
         ) : (
             <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-center p-8">
                 <Layers className="w-12 h-12 mb-4 opacity-20" />
                 <p className="text-sm">Card list will be auto-generated based on the <strong className="text-red-500">{formData.preset}</strong> preset.</p>
             </div>
         )}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-red-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Deck Style</h2>
           <p className="text-gray-500 mt-1">Choose the visual aesthetic for your suits and face cards.</p>
        </div>
        <Palette className="w-8 h-8 text-red-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.values(POKER_STYLES).map((style) => (
          <div 
            key={style.id}
            onClick={() => setState(prev => ({ ...prev, selectedStyleId: style.id as PokerStyleId }))}
            className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02] ${
              state.selectedStyleId === style.id 
                ? 'border-red-500 bg-red-50' 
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
            Next: Jokers <ArrowRight className="w-4 h-4" />
         </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-red-100 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-serif font-bold text-gray-900">Reference Art</h2>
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
          <Sparkles className="w-12 h-12 mb-3 text-red-500" />
          <span className="font-medium text-gray-900">AI Illustrator Ready</span>
          <span className="text-sm mt-2 text-gray-500 max-w-sm text-center">
            The AI will generate cohesive art for ranks and suits based on your selected theme.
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
            <Sparkles className="w-4 h-4" /> Generate Deck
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
             <div className="p-4 border-b border-gray-100 bg-red-50">
                <h3 className="font-serif font-bold text-gray-900">{state.layout.metadata.title}</h3>
                <p className="text-xs text-red-700 mt-1 uppercase tracking-wider">{state.layout.metadata.theme}</p>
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
                         ? 'bg-red-600 text-white shadow-md' 
                         : 'hover:bg-gray-100 text-gray-600'
                     }`}
                   >
                     <div className="flex items-center gap-3 overflow-hidden">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded w-8 text-center ${isActive ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'}`}>
                            {c.rank}
                        </span>
                        <span className="font-serif truncate">{c.suit}</span>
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
                   <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-bold uppercase">
                      {activeCard.rank}
                   </span>
                   <span className="font-bold text-gray-900 text-sm font-serif">{activeCard.name}</span>
                </div>

                <div className="flex gap-2">
                  {!isCompleted && !isGeneratingCard && (
                    <Button 
                      onClick={() => handleGenerateCard(activeCardIndex)}
                      className="bg-red-600 hover:bg-red-700 h-9 text-xs"
                    >
                      <Sparkles className="w-3 h-3" /> Create Art
                    </Button>
                  )}
                  
                  {isGeneratingCard && (
                    <div className="flex items-center gap-2 text-red-600 text-sm font-bold bg-red-50 px-4 py-2 rounded-lg animate-pulse">
                       <RefreshCw className="w-4 h-4 animate-spin" />
                       Painting...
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
                       <div className="bg-white p-6 rounded-2xl shadow-xl border border-red-100 flex flex-col items-center max-w-sm">
                          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                             <Spade className="w-6 h-6 text-red-600" />
                          </div>
                          <h4 className="font-bold text-gray-900 mb-2">Card Ready</h4>
                          <p className="text-sm text-gray-500 mb-6">Generate the custom artwork for "{activeCard.name}".</p>
                          <Button 
                            onClick={() => handleGenerateCard(activeCardIndex)}
                            className="bg-red-600 hover:bg-red-700 w-full"
                          >
                            <Sparkles className="w-4 h-4" /> Create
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
                                    isActive ? 'bg-red-600 border-red-600 text-white scale-110 shadow-red-200' : 
                                    isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                    'bg-white border-gray-200 text-gray-400'
                                }`}
                            >
                                {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <s.icon className="w-5 h-5" />}
                            </div>
                            <span className={`mt-3 text-xs font-bold uppercase tracking-wider transition-colors ${isActive ? 'text-red-900' : 'text-gray-400'}`}>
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
