
import { Type } from "@google/genai";
import { PublicationStyle, StickerStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const STICKER_STYLES: Record<StickerStyleId, PublicationStyle> = {
  kawaii_pastel: {
    id: 'kawaii_pastel',
    name: 'Kawaii Pastel',
    description: 'Cute, chubby characters, thick lines, soft pastel colors, vector art.',
    visualPreviewColor: 'bg-pink-300',
    systemInstruction: `VISUAL STYLE: Kawaii aesthetic, thick rounded line art, pastel palette (pink, mint, lavender), simple faces, vector flat art.\nTONE: Adorable, sweet, cheerful.`,
    imagePromptModifier: "Style: Kawaii sticker sheet, flat vector art, thick white die-cut borders, pastel colors, cute characters, simple shading, organized grid arrangement, white background."
  },
  vintage_travel: {
    id: 'vintage_travel',
    name: 'Vintage Travel',
    description: 'Retro luggage labels, worn texture, muted colors, typography heavy.',
    visualPreviewColor: 'bg-amber-600',
    systemInstruction: `VISUAL STYLE: Retro luggage decals, worn paper texture, mid-century typography, muted earth tones.\nTONE: Nostalgic, adventurous.`,
    imagePromptModifier: "Style: Vintage travel sticker sheet, retro luggage labels, distressed texture, muted colors, classic typography, die-cut borders, white background, high detail."
  },
  holographic_vaporwave: {
    id: 'holographic_vaporwave',
    name: 'Holo Vaporwave',
    description: 'Neon gradients, glitch effects, iridescent textures, cyber aesthetic.',
    visualPreviewColor: 'bg-purple-500',
    systemInstruction: `VISUAL STYLE: Vaporwave aesthetic, neon gradients, iridescent holographic texture, glitch art, 80s computer graphics.\nTONE: Cool, futuristic, trippy.`,
    imagePromptModifier: "Style: Holographic sticker sheet, vaporwave aesthetic, iridescent foil texture, neon pink and cyan, glitch effects, die-cut borders, white background, shiny."
  },
  urban_vinyl: {
    id: 'urban_vinyl',
    name: 'Urban Vinyl',
    description: 'Street art style, graffiti tags, bold black outlines, high contrast.',
    visualPreviewColor: 'bg-zinc-800',
    systemInstruction: `VISUAL STYLE: Graffiti street art, bold black marker lines, high contrast, vibrant paint splatter, skate culture.\nTONE: Edgy, loud, energetic.`,
    imagePromptModifier: "Style: Urban vinyl sticker sheet, graffiti art style, bold thick black outlines, vibrant saturated colors, street art characters, die-cut borders, white background."
  }
};

export const getStickerStyleById = (id: StickerStyleId): PublicationStyle => {
  return STICKER_STYLES[id] || STICKER_STYLES.kawaii_pastel;
};

// --- SCHEMAS ---

export const STICKER_BOOK_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        target_audience: { type: Type.STRING },
        main_theme: { type: Type.STRING }
      },
      required: ["title", "target_audience", "main_theme"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          theme_title: { type: Type.STRING, description: "Theme for this specific sheet (e.g. 'Space Cats')" },
          description: { type: Type.STRING, description: "Brief concept" }
        },
        required: ["page_number", "theme_title", "description"]
      }
    }
  },
  required: ["metadata", "pages"]
};

export const SINGLE_STICKER_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    stickers_list: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          complexity: { type: Type.STRING }
        },
        required: ["description", "complexity"]
      }
    },
    visual_prompt: { 
      type: Type.STRING, 
      description: "A prompt describing a 'sticker sheet' containing multiple items arranged on a white background with die-cut borders." 
    }
  },
  required: ["stickers_list", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getStickerBlueprintSystemPrompt = (styleId: StickerStyleId): string => {
  const style = getStickerStyleById(styleId);
  return buildSystemPrompt(
    "Sticker Collection Curator",
    [
      "Analyze the main theme and audience.",
      "Plan the Sticker Book structure (Blueprint).",
      "Assign a sub-theme to each page (sheet).",
      "Ensure variety between pages."
    ],
    style,
    "Focus on cohesive themes for collections."
  );
};

export const getStickerPageExpansionPrompt = (styleId: StickerStyleId, bookContext: string): string => {
  const style = getStickerStyleById(styleId);
  return buildSystemPrompt(
    "Sticker Artist & Illustrator",
    [
      "Design ONE full sticker sheet.",
      "List the individual stickers on the sheet.",
      "Write a 'visual_prompt' that describes a SHEET containing these items arranged in a grid or knolling layout.",
      "CRITICAL: The visual prompt must specify 'sticker sheet', 'white background', and 'white die-cut borders'."
    ],
    style,
    `BOOK CONTEXT:\n${bookContext}\n\nThe goal is to generate a single image that looks like a printed sticker sheet.`
  );
};
