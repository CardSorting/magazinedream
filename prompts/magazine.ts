import { Type } from "@google/genai";
import { PublicationStyle, MagazineStyleId } from "../types";

// --- STYLES ---

export const MAGAZINE_STYLES: Record<MagazineStyleId, PublicationStyle> = {
  modernist: {
    id: 'modernist',
    name: 'The Modernist',
    description: 'Minimal, Swiss-style typography, heavy use of negative space, clean lines.',
    visualPreviewColor: 'bg-stone-200',
    systemInstruction: `
      EDITORIAL VOICE: Curatorial, precise, and understated. Use shorter sentences.
      LAYOUT PHILOSOPHY: Grid-based, high negative space, "Airy" design.
      TYPOGRAPHY: Sans-serif dominance (Helvetica-ish), large bold headers.
    `,
    imagePromptModifier: "Style: Bauhaus minimalism, soft natural lighting, geometric compositions, muted color palette with one accent color, 35mm film grain."
  },
  classic: {
    id: 'classic',
    name: 'The Heritage',
    description: 'Traditional editorial, serif fonts, dense columns, sophisticated and authoritative.',
    visualPreviewColor: 'bg-emerald-900',
    systemInstruction: `
      EDITORIAL VOICE: Authoritative, sophisticated, long-form journalism.
      LAYOUT PHILOSOPHY: Traditional multi-column, balanced text and image.
      TYPOGRAPHY: High-contrast Serifs (Didot/Bodoni), italicized captions.
    `,
    imagePromptModifier: "Style: Editorial fashion photography, dramatic chiaroscuro lighting, rich textures, golden hour warmth, highly detailed, photorealistic."
  },
  avant_garde: {
    id: 'avant_garde',
    name: 'Neon Future',
    description: 'Experimental, chaotic energy, cyberpunk influences, bold colors.',
    visualPreviewColor: 'bg-purple-600',
    systemInstruction: `
      EDITORIAL VOICE: Speculative, energetic, provocative, maybe slightly fragmented.
      LAYOUT PHILOSOPHY: Broken grids, overlapping elements, "Dense" and chaotic.
      TYPOGRAPHY: Experimental mix, kinetic type treatments.
    `,
    imagePromptModifier: "Style: Cyberpunk aesthetic, neon lighting, chromatic aberration, futuristic textures, glossy, high contrast, cinematic wide angle."
  },
  tech_brief: {
    id: 'tech_brief',
    name: 'Tech Insider',
    description: 'Clean, data-driven, analytical, structured for rapid information consumption.',
    visualPreviewColor: 'bg-blue-600',
    systemInstruction: `
      EDITORIAL VOICE: Analytical, objective, concise, bullet-point friendly.
      LAYOUT PHILOSOPHY: Modular, information-dense, sidebar-heavy.
      TYPOGRAPHY: Clean modern Sans-serif, monospaced accents.
    `,
    imagePromptModifier: "Style: Macro product photography, clean studio lighting, white backgrounds, schematic overlays, isometric perspectives."
  }
};

export const getMagazineStyleById = (id: MagazineStyleId): PublicationStyle => {
  return MAGAZINE_STYLES[id] || MAGAZINE_STYLES.modernist;
};

// --- SCHEMA ---

export const MAGAZINE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        tagline: { type: Type.STRING },
      },
      required: ["title", "tagline"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          page_type: { type: Type.STRING },
          title: { type: Type.STRING },
          main_content: { type: Type.STRING },
          images: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                placement: { type: Type.STRING },
                image_reference: { type: Type.STRING },
                editorial_rationale: { type: Type.STRING }
              },
              required: ["placement", "image_reference", "editorial_rationale"]
            }
          },
          captions: { type: Type.ARRAY, items: { type: Type.STRING } },
          pull_quotes: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["page_number", "page_type", "title", "main_content", "images"]
      }
    }
  },
  required: ["metadata", "pages"]
};

// --- SYSTEM PROMPT FACTORY ---

const MAGAZINE_BASE_INSTRUCTIONS = `
ROLE
You are an Editor-in-Chief and Art Director for a high-end magazine.

TASK
1. Analyze the input text (interview, article, or notes).
2. Structure it into a multi-page magazine layout plan.
3. Define the visual requirements for each page (imagery).
4. Return a valid JSON object matching the MagazineArtifact schema.
`;

export const getMagazineSystemPrompt = (styleId: MagazineStyleId): string => {
  const style = getMagazineStyleById(styleId);

  return `
    ${MAGAZINE_BASE_INSTRUCTIONS}

    EDITORIAL PERSONA: "${style.name}"
    ${style.systemInstruction}

    OUTPUT
    Return ONLY valid JSON.
  `;
};