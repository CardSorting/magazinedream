import { Type } from "@google/genai";
import { PublicationStyle, StorybookStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const STORYBOOK_STYLES: Record<StorybookStyleId, PublicationStyle> = {
  watercolor: {
    id: 'watercolor',
    name: 'Soft Watercolor',
    description: 'Gentle, dreamy, hand-painted texture suitable for bedtime stories.',
    visualPreviewColor: 'bg-indigo-100',
    systemInstruction: `VISUAL STYLE: Soft watercolor washes, undefined edges, pastel palettes.\nTONE: Gentle, reassuring.`,
    imagePromptModifier: "Style: Full page children's book illustration, soft watercolor painting, pastel colors, textured paper grain, dreamy lighting, text integrated into composition."
  },
  paper_cutout: {
    id: 'paper_cutout',
    name: 'Paper Collage',
    description: 'Bold shapes and textures inspired by Eric Carle.',
    visualPreviewColor: 'bg-orange-200',
    systemInstruction: `VISUAL STYLE: Textured paper cutouts, bold collage layers.\nTONE: Playful, rhythmic.`,
    imagePromptModifier: "Style: Full page children's book illustration, paper cutout collage, acrylic texture, bold shapes, white background, layered composition, vibrant colors."
  },
  flat_vector: {
    id: 'flat_vector',
    name: 'Modern Vector',
    description: 'Clean, bright, inclusive character design with simple geometry.',
    visualPreviewColor: 'bg-teal-200',
    systemInstruction: `VISUAL STYLE: Flat vector art, geometric shapes, bright saturated colors.\nTONE: Educational, clear.`,
    imagePromptModifier: "Style: Full page children's book illustration, modern flat vector art, bright solid colors, clean geometry, cheerful, text integrated."
  },
  pencil_sketch: {
    id: 'pencil_sketch',
    name: 'Classic Sketch',
    description: 'Timeless pencil and ink drawings like Winnie the Pooh.',
    visualPreviewColor: 'bg-yellow-50',
    systemInstruction: `VISUAL STYLE: Graphite pencil or ink crosshatching, minimal color accents.\nTONE: Nostalgic, warm.`,
    imagePromptModifier: "Style: Full page children's book illustration, vintage pencil and ink sketch, crosshatching, slight sepia tone, minimal color accents."
  }
};

export const getStorybookStyleById = (id: StorybookStyleId): PublicationStyle => {
  return STORYBOOK_STYLES[id] || STORYBOOK_STYLES.watercolor;
};

// --- SCHEMAS ---

export const STORYBOOK_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        age_range: { type: Type.STRING },
        theme: { type: Type.STRING }
      },
      required: ["title", "age_range", "theme"]
    },
    storybook_style: {
      type: Type.OBJECT,
      properties: {
        illustration_style: { type: Type.STRING },
        style_locked: { type: Type.BOOLEAN }
      },
      required: ["illustration_style", "style_locked"]
    },
    story_arc: {
      type: Type.OBJECT,
      properties: {
        setup: { type: Type.STRING },
        resolution: { type: Type.STRING }
      },
      required: ["setup", "resolution"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          page_purpose: { type: Type.STRING }
        },
        required: ["page_number", "page_purpose"]
      }
    }
  },
  required: ["metadata", "storybook_style", "story_arc", "pages"]
};

export const STORYBOOK_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING },
    illustration_description: { type: Type.STRING },
    emotional_beat: { type: Type.STRING },
    read_aloud_notes: { type: Type.STRING }
  },
  required: ["text", "illustration_description", "emotional_beat"]
};

// --- SYSTEM PROMPTS ---

export const getStorybookBlueprintSystemPrompt = (styleId: StorybookStyleId): string => {
  const style = getStorybookStyleById(styleId);
  return buildSystemPrompt(
    "Children's Book Architect",
    [
      "Analyze the concept.",
      "Outline the book structure (Blueprint).",
      "Define page count and flow.",
      "DO NOT write the full story text yet."
    ],
    style
  );
};

export const getStorybookPageExpansionPrompt = (styleId: StorybookStyleId, bookContext: string): string => {
  const style = getStorybookStyleById(styleId);
  return buildSystemPrompt(
    "Children's Book Illustrator & Author",
    [
      "Write the script for ONE page.",
      "Describe the illustration in detail for a generative AI model.",
      "The final output will be a single image containing both text and art."
    ],
    style,
    `BOOK CONTEXT:\n${bookContext}`
  );
};