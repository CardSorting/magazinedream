import { Type } from "@google/genai";
import { PublicationStyle, ComicStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const COMIC_STYLES: Record<ComicStyleId, PublicationStyle> = {
  manga: {
    id: 'manga',
    name: 'Shonen Manga',
    description: 'Black and white, high energy, dynamic speed lines, expressive faces.',
    visualPreviewColor: 'bg-neutral-900',
    systemInstruction: `VISUAL STYLE: Black and white ink, screentones, dynamic angles, emotional intensity.\nLAYOUT: Read right-to-left flow simulated in panel ordering, vertical emphasis.`,
    imagePromptModifier: "Style: Manga page, black and white ink illustration, screentones, sharp lineart, high contrast, dramatic camera angles, anime aesthetic, speed lines, full page layout."
  },
  western_hero: {
    id: 'western_hero',
    name: 'Modern Hero',
    description: 'Full color, muscular anatomy, cinematic lighting, bold outlines.',
    visualPreviewColor: 'bg-blue-600',
    systemInstruction: `VISUAL STYLE: Vibrant colors, dynamic action, muscular figures, cinematic "widescreen" panels.\nLAYOUT: Standard western grid, clean gutters.`,
    imagePromptModifier: "Style: Modern American superhero comic page, vibrant digital coloring, cel shading, dynamic action pose, detailed backgrounds, bold ink lines, cinematic paneling."
  },
  noir: {
    id: 'noir',
    name: 'Neo Noir',
    description: 'High contrast, shadows, muted palette, gritty atmosphere.',
    visualPreviewColor: 'bg-stone-700',
    systemInstruction: `VISUAL STYLE: Chiaroscuro lighting, heavy shadows, muted/sepia tones, gritty texture.\nLAYOUT: Cinematic, sparse, focus on atmosphere.`,
    imagePromptModifier: "Style: Noir graphic novel page, high contrast chiaroscuro lighting, Frank Miller aesthetic, heavy shadows, gritty texture, muted color palette, cinematic composition."
  },
  sunday_strip: {
    id: 'sunday_strip',
    name: 'Sunday Strip',
    description: 'Playful, flat colors, simple shapes, clear readability.',
    visualPreviewColor: 'bg-yellow-400',
    systemInstruction: `VISUAL STYLE: Flat colors, clear outlines, simple character designs, bright lighting.\nLAYOUT: Horizontal strips, steady rhythm.`,
    imagePromptModifier: "Style: Classic Sunday newspaper comic strip page, flat colors, clear black outlines, simple charming character design, bright and cheerful, 3-4 panel layout."
  }
};

export const getComicStyleById = (id: ComicStyleId): PublicationStyle => {
  return COMIC_STYLES[id] || COMIC_STYLES.western_hero;
};

// --- SCHEMAS ---

export const COMIC_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        genre_mood: { type: Type.STRING },
        narrative_type: { 
          type: Type.STRING, 
          enum: ["short_story", "vignette", "slice_of_life", "conceptual", "experimental", "serialized_chapter"] 
        }
      },
      required: ["title", "genre_mood", "narrative_type"]
    },
    visual_style: {
      type: Type.OBJECT,
      properties: {
        art_style: { type: Type.STRING },
        style_locked: { type: Type.BOOLEAN }
      },
      required: ["art_style", "style_locked"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          page_purpose: { type: Type.STRING },
          panel_count: { type: Type.INTEGER }
        },
        required: ["page_number", "page_purpose", "panel_count"]
      }
    }
  },
  required: ["metadata", "visual_style", "pages"]
};

export const COMIC_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    panels: {
      type: Type.ARRAY,
      items: {
         type: Type.OBJECT,
         properties: {
           panel_number: { type: Type.INTEGER },
           description: { type: Type.STRING },
           framing: { type: Type.STRING, enum: ["close_up", "medium", "wide", "overhead", "abstract"] },
           action: { type: Type.STRING },
           dialogue: { type: Type.STRING },
           caption: { type: Type.STRING },
           emotional_beat: { type: Type.STRING }
         },
         required: ["panel_number", "description", "framing", "action", "emotional_beat"]
      }
    },
    layout_notes: {
      type: Type.OBJECT,
      properties: {
        panel_flow: { type: Type.STRING },
        negative_space_usage: { type: Type.STRING },
        rhythm: { type: Type.STRING }
      },
      required: ["panel_flow", "negative_space_usage", "rhythm"]
    }
  },
  required: ["panels", "layout_notes"]
};

// --- SYSTEM PROMPTS ---

export const getComicBlueprintSystemPrompt = (styleId: ComicStyleId): string => {
  const style = getComicStyleById(styleId);
  return buildSystemPrompt(
    "Comic Series Architect",
    [
      "Analyze the concept.",
      "Create a page-by-page blueprint (pacing and structure).",
      "Do NOT write the specific panel scripts yet."
    ],
    style,
    "Ensure the story fits the estimated page count."
  );
};

export const getComicPageExpansionPrompt = (styleId: ComicStyleId, storyContext: string): string => {
  const style = getComicStyleById(styleId);
  return buildSystemPrompt(
    "Comic Script Writer",
    [
      "Write the full script for ONE page based on the context.",
      "Define panels, dialogue, and detailed visual descriptions.",
      "The visual descriptions will be used to generate a single full-page image, so they must be cohesive."
    ],
    style,
    `STORY CONTEXT:\n${storyContext}\n\nMake it visually dynamic.`
  );
};