
import { Type } from "@google/genai";
import { PublicationStyle, MangaStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const MANGA_STYLES: Record<MangaStyleId, PublicationStyle> = {
  shonen_jump: {
    id: 'shonen_jump',
    name: 'Shonen Battle',
    description: 'Dynamic action, speed lines, high contrast black & white, energetic.',
    visualPreviewColor: 'bg-orange-600',
    systemInstruction: `VISUAL STYLE: Shonen manga, heavy ink weights, screentones for shading, speed lines, dynamic angles, high energy.\nLAYOUT: Action-oriented paneling, bleed frames.`,
    imagePromptModifier: "Style: Shonen manga page, black and white ink illustration, screentones, dynamic action pose, speed lines, impact frames, high contrast, clean lines."
  },
  shojo_sparkle: {
    id: 'shojo_sparkle',
    name: 'Shojo Romance',
    description: 'Soft, ethereal, floral backgrounds, large expressive eyes, delicate lines.',
    visualPreviewColor: 'bg-pink-300',
    systemInstruction: `VISUAL STYLE: Shojo manga, delicate fine lines, flowery backgrounds, bubbles and sparkles, emotional focus.\nLAYOUT: Open panels, character close-ups, airy composition.`,
    imagePromptModifier: "Style: Shojo manga page, delicate ink lines, floral background patterns, sparkles, emotional character close-up, soft screentones, ethereal atmosphere, black and white."
  },
  seinen_gritty: {
    id: 'seinen_gritty',
    name: 'Seinen Noir',
    description: 'Detailed hatching, realistic proportions, dark atmosphere, psychological.',
    visualPreviewColor: 'bg-zinc-800',
    systemInstruction: `VISUAL STYLE: Seinen manga, detailed cross-hatching, realistic anatomy, dark shadows, gritty texture.\nLAYOUT: Cinematic pacing, detailed backgrounds.`,
    imagePromptModifier: "Style: Seinen manga page, detailed cross-hatching, realistic proportions, heavy shadows, gritty atmosphere, psychological horror aesthetic, high detail black and white."
  },
  yonkoma_gag: {
    id: 'yonkoma_gag',
    name: '4-Koma Comedy',
    description: 'Vertical 4-panel strip, simple cute style, punchline focus.',
    visualPreviewColor: 'bg-yellow-400',
    systemInstruction: `VISUAL STYLE: 4-koma strip, simple character designs, clean lines, comedic timing.\nLAYOUT: Strictly 4 vertical panels.`,
    imagePromptModifier: "Style: 4-koma manga strip, simple cute art style, 4 vertical panels, comedic expression, clean lines, black and white."
  }
};

export const getMangaStyleById = (id: MangaStyleId): PublicationStyle => {
  return MANGA_STYLES[id] || MANGA_STYLES.shonen_jump;
};

// --- SCHEMAS ---

export const MANGA_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        demographic: { type: Type.STRING, enum: ['Shonen', 'Shojo', 'Seinen', 'Josei'] },
        theme: { type: Type.STRING }
      },
      required: ["title", "demographic", "theme"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          type: { type: Type.STRING, enum: ['story', 'splash', 'yonkoma'] },
          page_purpose: { type: Type.STRING, description: "Plot point covered on this page" }
        },
        required: ["page_number", "type", "page_purpose"]
      }
    }
  },
  required: ["metadata", "pages"]
};

export const SINGLE_MANGA_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    panels: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          panel_number: { type: Type.INTEGER },
          description: { type: Type.STRING },
          framing: { type: Type.STRING },
          action: { type: Type.STRING },
          dialogue: { type: Type.STRING },
          sfx: { type: Type.STRING, description: "Japanese sound effect text (e.g. DO-DON)" }
        },
        required: ["panel_number", "description", "action"]
      }
    },
    visual_prompt: { 
      type: Type.STRING, 
      description: "A detailed description of the full manga page layout, emphasizing black and white ink style and screentones." 
    }
  },
  required: ["panels", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getMangaBlueprintSystemPrompt = (styleId: MangaStyleId): string => {
  const style = getMangaStyleById(styleId);
  return buildSystemPrompt(
    "Manga Editor (Mangaka)",
    [
      "Analyze the concept and demographic.",
      "Break the story into a page-by-page 'Name' (Storyboard blueprint).",
      "Assign a specific purpose to each page (e.g. 'Hero Introduction', 'Plot Twist')."
    ],
    style,
    "Standard manga length is 18-20 pages for a chapter, but you can plan shorter sequences."
  );
};

export const getMangaPageExpansionPrompt = (styleId: MangaStyleId, context: string): string => {
  const style = getMangaStyleById(styleId);
  return buildSystemPrompt(
    "Lead Manga Artist",
    [
      "Design the layout for ONE specific manga page.",
      "Define panels including SFX (Sound Effects).",
      "Write a 'visual_prompt' that describes the FULL page as a high-quality B&W ink illustration.",
      "CRITICAL: Emphasize 'black and white', 'ink', 'screentones', and 'manga style'."
    ],
    style,
    `MANGA CONTEXT:\n${context}`
  );
};
