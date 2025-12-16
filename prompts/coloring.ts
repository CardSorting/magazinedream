
import { Type } from "@google/genai";
import { PublicationStyle, ColoringBookStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const COLORING_BOOK_STYLES: Record<ColoringBookStyleId, PublicationStyle> = {
  mandala: {
    id: 'mandala',
    name: 'Zen Mandala',
    description: 'Symmetrical, circular patterns designed for relaxation and mindfulness.',
    visualPreviewColor: 'bg-teal-500',
    systemInstruction: `VISUAL STYLE: Symmetrical, circular, intricate geometric patterns.\nTONE: Relaxing, balanced.\nCONSTRAINT: Black and white line art only.`,
    imagePromptModifier: "Style: Coloring book page, intricate mandala, black and white line art, symmetrical circular pattern, white background, no shading, clean lines, high resolution."
  },
  cute_character: {
    id: 'cute_character',
    name: 'Cute Characters',
    description: 'Thick lines, simple shapes, kawaii aesthetic. Great for kids.',
    visualPreviewColor: 'bg-pink-400',
    systemInstruction: `VISUAL STYLE: Kawaii, thick outlines, simple geometry, cheerful.\nTONE: Playful, sweet.\nCONSTRAINT: Black and white line art only.`,
    imagePromptModifier: "Style: Coloring book page, cute kawaii character, thick bold black outlines, simple shapes, white background, no shading, vector style line art, adorable."
  },
  geometric_pattern: {
    id: 'geometric_pattern',
    name: 'Geometric Patterns',
    description: 'Repeating tessellations, modern abstractions, and optical illusions.',
    visualPreviewColor: 'bg-indigo-500',
    systemInstruction: `VISUAL STYLE: Tessellations, repeating shapes, abstract modernism.\nTONE: Structured, rhythmic.\nCONSTRAINT: Black and white line art only.`,
    imagePromptModifier: "Style: Coloring book page, geometric pattern, seamless tessellation, abstract shapes, black and white line art, white background, no shading, architectural."
  },
  fantasy_scene: {
    id: 'fantasy_scene',
    name: 'Fantasy Worlds',
    description: 'Detailed castles, dragons, and forests with fine linework.',
    visualPreviewColor: 'bg-violet-600',
    systemInstruction: `VISUAL STYLE: Detailed illustration, fine linework, magical themes.\nTONE: Epic, adventurous.\nCONSTRAINT: Black and white line art only.`,
    imagePromptModifier: "Style: Coloring book page, detailed fantasy illustration, fine black ink lines, rpg art style, magical scenery, white background, no shading, clear outlines."
  }
};

export const getColoringBookStyleById = (id: ColoringBookStyleId): PublicationStyle => {
  return COLORING_BOOK_STYLES[id] || COLORING_BOOK_STYLES.mandala;
};

// --- SCHEMAS ---

export const COLORING_BOOK_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        target_audience: { type: Type.STRING },
        theme: { type: Type.STRING }
      },
      required: ["title", "target_audience", "theme"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          title: { type: Type.STRING, description: "Short title for the image" },
          description: { type: Type.STRING, description: "Concept description" },
          complexity: { type: Type.STRING, enum: ['simple', 'moderate', 'intricate'] }
        },
        required: ["page_number", "title", "description", "complexity"]
      }
    }
  },
  required: ["metadata", "pages"]
};

export const SINGLE_COLORING_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    visual_prompt: { type: Type.STRING, description: "Highly detailed prompt to generate the black and white line art." },
    complexity: { type: Type.STRING, enum: ['simple', 'moderate', 'intricate'] }
  },
  required: ["visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getColoringBookBlueprintSystemPrompt = (styleId: ColoringBookStyleId): string => {
  const style = getColoringBookStyleById(styleId);
  return buildSystemPrompt(
    "Coloring Book Editor",
    [
      "Analyze the theme and audience.",
      "Plan the book structure (Blueprint).",
      "Describe the concept for each page.",
      "Ensure variety in subject matter while maintaining the theme."
    ],
    style,
    "Focus on concepts that translate well to line art (avoid nebulous or overly dark subjects)."
  );
};

export const getColoringPageExpansionPrompt = (styleId: ColoringBookStyleId, bookContext: string): string => {
  const style = getColoringBookStyleById(styleId);
  return buildSystemPrompt(
    "Line Art Illustrator",
    [
      "Create a detailed visual prompt for ONE specific coloring page.",
      "The prompt MUST emphasize 'black and white line art', 'no shading', 'clean lines', and 'white background'.",
      "Tailor the complexity to the requested level."
    ],
    style,
    `BOOK CONTEXT:\n${bookContext}\n\nEnsure the visual prompt is optimized for generating coloring pages.`
  );
};
