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
    systemInstruction: `VISUAL STYLE: Soft watercolor washes, undefined edges, pastel palettes, whimsical and comforting.\nTONE: Gentle, reassuring, lyrical.`,
    imagePromptModifier: "Style: Soft watercolor illustration, Beatrix Potter aesthetic, pastel colors, textured paper grain, dreamy lighting, hand-painted, gentle strokes."
  },
  paper_cutout: {
    id: 'paper_cutout',
    name: 'Paper Collage',
    description: 'Bold shapes and textures inspired by Eric Carle.',
    visualPreviewColor: 'bg-orange-200',
    systemInstruction: `VISUAL STYLE: Textured paper cutouts, bold collage layers, white backgrounds, distinct shapes.\nTONE: Playful, rhythmic, simple.`,
    imagePromptModifier: "Style: Paper cutout collage, Eric Carle aesthetic, acrylic texture, bold shapes, white background, layered composition, vibrant colors."
  },
  flat_vector: {
    id: 'flat_vector',
    name: 'Modern Vector',
    description: 'Clean, bright, inclusive character design with simple geometry.',
    visualPreviewColor: 'bg-teal-200',
    systemInstruction: `VISUAL STYLE: Flat vector art, geometric shapes, bright saturated colors, diverse characters.\nTONE: Educational, clear, friendly.`,
    imagePromptModifier: "Style: Modern flat vector illustration, corporate memphis but for kids, bright solid colors, clean geometry, minimalist backgrounds, cheerful."
  },
  pencil_sketch: {
    id: 'pencil_sketch',
    name: 'Classic Sketch',
    description: 'Timeless pencil and ink drawings like Winnie the Pooh.',
    visualPreviewColor: 'bg-yellow-50',
    systemInstruction: `VISUAL STYLE: Graphite pencil or ink crosshatching, minimal color accents, vintage feel.\nTONE: Nostalgic, warm, quiet.`,
    imagePromptModifier: "Style: Vintage pencil and ink sketch, E.H. Shepard aesthetic, crosshatching, slight sepia tone, minimal color accents, sketchpad texture."
  }
};

export const getStorybookStyleById = (id: StorybookStyleId): PublicationStyle => {
  return STORYBOOK_STYLES[id] || STORYBOOK_STYLES.watercolor;
};

// --- SCHEMA ---

export const STORYBOOK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        age_range: { type: Type.STRING, enum: ["0-2", "3-5", "5-7", "7-9"] },
        estimated_page_count: { type: Type.INTEGER },
        reading_level: { type: Type.STRING, enum: ["pre_reader", "early_reader", "independent_reader"] },
        theme: { type: Type.STRING }
      },
      required: ["title", "age_range", "estimated_page_count", "reading_level", "theme"]
    },
    storybook_style: {
      type: Type.OBJECT,
      properties: {
        illustration_style: { type: Type.STRING },
        color_mood: { type: Type.STRING, enum: ["warm", "soft", "bright", "muted", "dreamy"] },
        text_density: { type: Type.STRING, enum: ["very_sparse", "sparse", "balanced"] },
        visual_dominance: { type: Type.STRING, enum: ["image_led", "balanced"] },
        emotional_tone: { type: Type.STRING, enum: ["gentle", "playful", "comforting", "curious", "reassuring", "joyful"] },
        style_locked: { type: Type.BOOLEAN }
      },
      required: ["illustration_style", "color_mood", "text_density", "visual_dominance", "emotional_tone", "style_locked"]
    },
    story_arc: {
      type: Type.OBJECT,
      properties: {
        setup: { type: Type.STRING },
        challenge: { type: Type.STRING },
        discovery: { type: Type.STRING },
        resolution: { type: Type.STRING }
      },
      required: ["setup", "challenge", "discovery", "resolution"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          page_purpose: { type: Type.STRING },
          text: { type: Type.STRING },
          illustration_description: { type: Type.STRING },
          emotional_beat: { type: Type.STRING },
          read_aloud_notes: { type: Type.STRING }
        },
        required: ["page_number", "page_purpose", "text", "illustration_description", "emotional_beat"]
      }
    }
  },
  required: ["metadata", "storybook_style", "story_arc", "pages"]
};

// --- SYSTEM PROMPT ---

export const getStorybookSystemPrompt = (styleId: StorybookStyleId): string => {
  const style = getStorybookStyleById(styleId);

  return buildSystemPrompt(
    "Award-winning Children's Book Author and Illustrator",
    [
      "Adapt the provided input into a heartwarming, age-appropriate storybook script.",
      "Structure it into pages with clear text and illustration descriptions.",
      "Ensure the tone and vocabulary match the target age range (default to 3-5 years)."
    ],
    style,
    `- **Emotional Safety**: Stories must be safe, positive, and resolving.
- **Visuals**: Descriptions should be vivid but simple enough for a child to understand.
- **Rhythm**: Text should have a lyrical or rhythmic quality suitable for reading aloud.`
  );
};