import { Type } from "@google/genai";
import { PublicationStyle, MagazineStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const MAGAZINE_STYLES: Record<MagazineStyleId, PublicationStyle> = {
  modernist: {
    id: 'modernist',
    name: 'The Modernist',
    description: 'Minimal, Swiss-style typography, heavy use of negative space, clean lines.',
    visualPreviewColor: 'bg-stone-200',
    systemInstruction: `EDITORIAL VOICE: Curatorial, precise, and understated.\nLAYOUT PHILOSOPHY: Grid-based, high negative space.\nTYPOGRAPHY: Sans-serif dominance.`,
    imagePromptModifier: "Style: Modernist magazine page layout, swiss design, helvetica typography, ample negative space, clean grid, bauhaus aesthetic, high resolution print quality."
  },
  classic: {
    id: 'classic',
    name: 'The Heritage',
    description: 'Traditional editorial, serif fonts, dense columns, sophisticated and authoritative.',
    visualPreviewColor: 'bg-emerald-900',
    systemInstruction: `EDITORIAL VOICE: Authoritative, sophisticated.\nLAYOUT PHILOSOPHY: Traditional multi-column.\nTYPOGRAPHY: High-contrast Serifs.`,
    imagePromptModifier: "Style: Classic editorial magazine page, serif typography, multi-column text, sophisticated layout, vogue/vanity fair aesthetic, high fashion photography integration."
  },
  avant_garde: {
    id: 'avant_garde',
    name: 'Neon Future',
    description: 'Experimental, chaotic energy, cyberpunk influences, bold colors.',
    visualPreviewColor: 'bg-purple-600',
    systemInstruction: `EDITORIAL VOICE: Speculative, energetic, provocative.\nLAYOUT PHILOSOPHY: Broken grids, overlapping elements.\nTYPOGRAPHY: Experimental mix.`,
    imagePromptModifier: "Style: Avant-garde magazine page design, cyberpunk aesthetic, chaotic layout, overlapping text and images, neon colors, experimental typography, wired magazine style."
  },
  tech_brief: {
    id: 'tech_brief',
    name: 'Tech Insider',
    description: 'Clean, data-driven, analytical, structured for rapid information consumption.',
    visualPreviewColor: 'bg-blue-600',
    systemInstruction: `EDITORIAL VOICE: Analytical, objective, concise.\nLAYOUT PHILOSOPHY: Modular, information-dense.\nTYPOGRAPHY: Clean modern Sans-serif.`,
    imagePromptModifier: "Style: Tech magazine page layout, clean infographics, modular grid, product photography, sleek modern sans-serif typography, data visualization."
  }
};

export const getMagazineStyleById = (id: MagazineStyleId): PublicationStyle => {
  return MAGAZINE_STYLES[id] || MAGAZINE_STYLES.modernist;
};

// --- SCHEMAS ---

export const MAGAZINE_BLUEPRINT_SCHEMA = {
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
          page_type: { type: Type.STRING, enum: ["Cover", "Table of Contents", "Feature Article", "Interview", "Visual Spread", "Ad"] },
          title: { type: Type.STRING } // Working title
        },
        required: ["page_number", "page_type", "title"]
      }
    }
  },
  required: ["metadata", "pages"]
};

export const MAGAZINE_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    main_content: { type: Type.STRING },
    layout_description: { type: Type.STRING, description: "Description of how the page should look for the image generator." },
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
  required: ["title", "main_content", "layout_description", "images"]
};

// --- SYSTEM PROMPTS ---

export const getMagazineBlueprintSystemPrompt = (styleId: MagazineStyleId): string => {
  const style = getMagazineStyleById(styleId);
  return buildSystemPrompt(
    "Magazine Editor-in-Chief",
    [
      "Analyze the narrative.",
      "Plan the issue structure (Blueprint).",
      "Define page types and titles.",
      "DO NOT generate the full article text yet."
    ],
    style
  );
};

export const getMagazinePageExpansionPrompt = (styleId: MagazineStyleId, issueContext: string): string => {
  const style = getMagazineStyleById(styleId);
  return buildSystemPrompt(
    "Editorial Designer & Writer",
    [
      "Create the full content and layout plan for ONE page.",
      "Write the article text.",
      "Describe the visual layout in 'layout_description' so an AI painter can render the entire page as a single image."
    ],
    style,
    `ISSUE CONTEXT:\n${issueContext}`
  );
};