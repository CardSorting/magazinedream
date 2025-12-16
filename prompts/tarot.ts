
import { Type } from "@google/genai";
import { PublicationStyle, TarotStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const TAROT_STYLES: Record<TarotStyleId, PublicationStyle> = {
  classic_rider: {
    id: 'classic_rider',
    name: 'Rider-Waite Smith',
    description: 'The classic standard. Bold outlines, flat colors, rich symbolism, theatrical staging.',
    visualPreviewColor: 'bg-yellow-200',
    systemInstruction: `VISUAL STYLE: Pamela Colman Smith style, thick ink lines, flat primary colors, theatrical staging.\nTONE: Traditional, symbolic, esoteric.`,
    imagePromptModifier: "Style: Rider-Waite Smith tarot card, thick black ink outlines, flat coloring, theatrical composition, symbolic imagery, yellow sky, vintage paper texture."
  },
  art_nouveau: {
    id: 'art_nouveau',
    name: 'Art Nouveau',
    description: 'Elegant, flowery, Alphonse Mucha style. Organic lines, pastel colors, gold accents.',
    visualPreviewColor: 'bg-emerald-200',
    systemInstruction: `VISUAL STYLE: Alphonse Mucha aesthetic, intricate floral borders, flowing hair, organic lines.\nTONE: Elegant, romantic, ethereal.`,
    imagePromptModifier: "Style: Art Nouveau tarot card, Alphonse Mucha style, intricate decorative border, stained glass elements, soft pastel colors, gold leaf accents, flowing organic lines."
  },
  surreal_collage: {
    id: 'surreal_collage',
    name: 'Surreal Collage',
    description: 'Dreamlike, juxtaposed vintage imagery, cosmic textures, mysterious and modern.',
    visualPreviewColor: 'bg-purple-300',
    systemInstruction: `VISUAL STYLE: Digital collage, vintage photography mixed with cosmic textures, unexpected juxtapositions.\nTONE: Dreamlike, subconscious, modern mystic.`,
    imagePromptModifier: "Style: Surrealist collage tarot card, vintage photography elements, galaxy textures, floating objects, mysterious composition, high contrast, dreamscape."
  },
  minimalist_symbol: {
    id: 'minimalist_symbol',
    name: 'Minimalist Mystic',
    description: 'Clean geometry, mono-weight lines, high contrast black and gold.',
    visualPreviewColor: 'bg-stone-800',
    systemInstruction: `VISUAL STYLE: Geometric abstraction, fine monoline vector art, negative space.\nTONE: Modern, sharp, direct.`,
    imagePromptModifier: "Style: Minimalist tarot card, gold foil on black background, fine white lines, geometric vector art, sacred geometry, esoteric symbols, clean modern design."
  }
};

export const getTarotStyleById = (id: TarotStyleId): PublicationStyle => {
  return TAROT_STYLES[id] || TAROT_STYLES.classic_rider;
};

// --- SCHEMAS ---

export const TAROT_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        theme: { type: Type.STRING },
        intended_use: { type: Type.STRING, enum: ['divination', 'storytelling', 'art_collection'] }
      },
      required: ["title", "theme", "intended_use"]
    },
    cards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          number: { type: Type.STRING, description: "Roman numeral or number" },
          name: { type: Type.STRING },
          visual_description: { type: Type.STRING, description: "Brief concept of the card visual" }
        },
        required: ["number", "name", "visual_description"]
      }
    }
  },
  required: ["metadata", "cards"]
};

export const SINGLE_CARD_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    meaning_upright: { type: Type.STRING },
    meaning_reversed: { type: Type.STRING },
    symbols: { type: Type.ARRAY, items: { type: Type.STRING } },
    visual_prompt: { type: Type.STRING, description: "Detailed description for the image generator" }
  },
  required: ["meaning_upright", "meaning_reversed", "symbols", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getTarotBlueprintSystemPrompt = (styleId: TarotStyleId): string => {
  const style = getTarotStyleById(styleId);
  return buildSystemPrompt(
    "Tarot Deck Architect",
    [
      "Analyze the theme and intended use.",
      "Plan the list of cards to be generated.",
      "You can stick to the traditional Major Arcana or invent new cards if the theme requires it.",
      "Provide a brief visual concept for each card."
    ],
    style,
    "Focus on how the theme reinterprets traditional archetypes."
  );
};

export const getTarotCardExpansionPrompt = (styleId: TarotStyleId, deckContext: string): string => {
  const style = getTarotStyleById(styleId);
  return buildSystemPrompt(
    "Mystic Oracle & Artist",
    [
      "Define the spiritual meaning (upright and reversed) for ONE specific card.",
      "List key symbols included in the imagery.",
      "Write a detailed 'visual_prompt' for the AI image generator to create the card art."
    ],
    style,
    `DECK CONTEXT:\n${deckContext}\n\nEnsure the symbolism aligns with the deck's specific theme.`
  );
};
