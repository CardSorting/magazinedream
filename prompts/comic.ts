import { Type } from "@google/genai";
import { PublicationStyle, ComicStyleId } from "../types";

// --- STYLES ---

export const COMIC_STYLES: Record<ComicStyleId, PublicationStyle> = {
  manga: {
    id: 'manga',
    name: 'Shonen Manga',
    description: 'Black and white, high energy, dynamic speed lines, expressive faces.',
    visualPreviewColor: 'bg-neutral-900',
    systemInstruction: `
      ROLE: Manga Editor.
      VISUAL STYLE: Black and white ink, screentones, dynamic angles, emotional intensity.
      LAYOUT: Read right-to-left flow simulated in panel ordering, vertical emphasis.
    `,
    imagePromptModifier: "Style: Manga, black and white ink illustration, screentones, sharp lineart, high contrast, dramatic camera angles, anime aesthetic."
  },
  western_hero: {
    id: 'western_hero',
    name: 'Modern Hero',
    description: 'Full color, muscular anatomy, cinematic lighting, bold outlines.',
    visualPreviewColor: 'bg-blue-600',
    systemInstruction: `
      ROLE: Superhero Comic Editor.
      VISUAL STYLE: Vibrant colors, dynamic action, muscular figures, cinematic "widescreen" panels.
      LAYOUT: Standard western grid, clean gutters.
    `,
    imagePromptModifier: "Style: Modern American superhero comic, vibrant digital coloring, cel shading, dynamic action pose, detailed backgrounds, bold ink lines."
  },
  noir: {
    id: 'noir',
    name: 'Neo Noir',
    description: 'High contrast, shadows, muted palette, gritty atmosphere.',
    visualPreviewColor: 'bg-stone-700',
    systemInstruction: `
      ROLE: Noir Graphic Novel Editor.
      VISUAL STYLE: Chiaroscuro lighting, heavy shadows, muted/sepia tones, gritty texture.
      LAYOUT: Cinematic, sparse, focus on atmosphere.
    `,
    imagePromptModifier: "Style: Noir graphic novel, high contrast chiaroscuro lighting, Frank Miller aesthetic, heavy shadows, gritty texture, muted color palette, cinematic."
  },
  sunday_strip: {
    id: 'sunday_strip',
    name: 'Sunday Strip',
    description: 'Playful, flat colors, simple shapes, clear readability.',
    visualPreviewColor: 'bg-yellow-400',
    systemInstruction: `
      ROLE: Newspaper Comic Strip Editor.
      VISUAL STYLE: Flat colors, clear outlines, simple character designs, bright lighting.
      LAYOUT: Horizontal strips, steady rhythm.
    `,
    imagePromptModifier: "Style: Classic Sunday newspaper comic strip, flat colors, clear black outlines, simple charming character design, bright and cheerful."
  }
};

export const getComicStyleById = (id: ComicStyleId): PublicationStyle => {
  return COMIC_STYLES[id] || COMIC_STYLES.western_hero;
};

// --- SCHEMA ---

export const COMIC_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        genre_mood: { type: Type.STRING },
        estimated_page_count: { type: Type.INTEGER },
        narrative_type: { 
          type: Type.STRING, 
          enum: ["short_story", "vignette", "slice_of_life", "conceptual", "experimental", "serialized_chapter"] 
        }
      },
      required: ["title", "genre_mood", "estimated_page_count", "narrative_type"]
    },
    visual_style: {
      type: Type.OBJECT,
      properties: {
        art_style: { type: Type.STRING },
        line_quality: { type: Type.STRING, enum: ["clean", "sketchy", "heavy", "delicate", "expressive"] },
        color_logic: { type: Type.STRING, enum: ["monochrome", "limited_palette", "full_color", "symbolic_color"] },
        panel_density: { type: Type.STRING, enum: ["sparse", "cinematic", "dense", "chaotic"] },
        emotional_register: { type: Type.STRING, enum: ["playful", "dramatic", "melancholic", "absurd", "quiet", "intense"] },
        style_locked: { type: Type.BOOLEAN }
      },
      required: ["art_style", "line_quality", "color_logic", "panel_density", "emotional_register", "style_locked"]
    },
    narrative: {
      type: Type.OBJECT,
      properties: {
        premise: { type: Type.STRING },
        beginning: { type: Type.STRING },
        progression: { type: Type.STRING },
        ending: { type: Type.STRING }
      },
      required: ["premise", "beginning", "progression", "ending"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          page_purpose: { type: Type.STRING },
          panel_count: { type: Type.INTEGER },
          panels: {
            type: Type.ARRAY,
            items: {
               type: Type.OBJECT,
               properties: {
                 panel_number: { type: Type.INTEGER },
                 description: { type: Type.STRING },
                 framing: { type: Type.STRING, enum: ["close_up", "medium", "wide", "overhead", "abstract"] },
                 characters: { type: Type.ARRAY, items: { type: Type.STRING } },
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
              panel_flow: { type: Type.STRING, enum: ["left_to_right", "vertical_emphasis", "irregular", "experimental"] },
              negative_space_usage: { type: Type.STRING, enum: ["minimal", "moderate", "heavy"] },
              rhythm: { type: Type.STRING, enum: ["fast", "slow", "suspended"] }
            },
            required: ["panel_flow", "negative_space_usage", "rhythm"]
          },
          transition_logic: { type: Type.STRING }
        },
        required: ["page_number", "page_purpose", "panel_count", "panels", "layout_notes", "transition_logic"]
      }
    }
  },
  required: ["metadata", "visual_style", "narrative", "pages"]
};

// --- SYSTEM PROMPT FACTORY ---

const BASE_INSTRUCTIONS = `
ROLE
You are an AI Comic Book Editor & Layout Artist.

TASK
1. Analyze the provided transcript/story.
2. Adapt it into a sequential art script (Comic Artifact).
3. Break the story down into pages, and pages into panels.
4. Return a raw JSON object matching the AIComicArtifact schema.

REQUIREMENTS
- **Visual Continuity**: Define a cohesive visual style in the metadata.
- **Pacing**: Use panel count to control rhythm (fewer panels = slow/big moments, more panels = fast action/dialogue).
- **Descriptions**: Write highly detailed visual prompts for 'description' fields, focusing on visual elements, not abstract themes.
`;

export const getComicSystemPrompt = (styleId: ComicStyleId): string => {
  const style = getComicStyleById(styleId);

  return `
    ${BASE_INSTRUCTIONS}

    SELECTED STYLE: "${style.name}"
    ${style.systemInstruction}

    IMPORTANT:
    When writing 'description' for panels, you MUST keep the descriptions physical and visual.
    Append this style token to descriptions internally to guide your panel breakdown logic: "${style.description}"

    OUTPUT
    Return ONLY valid JSON matching the schema.
  `;
};
