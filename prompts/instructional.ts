
import { Type } from "@google/genai";
import { PublicationStyle, InstructionalStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const INSTRUCTIONAL_STYLES: Record<InstructionalStyleId, PublicationStyle> = {
  assembly_minimalist: {
    id: 'assembly_minimalist',
    name: 'Assembly Line',
    description: 'Clean line art, Ikea-style instructions, no distractions, clear steps.',
    visualPreviewColor: 'bg-zinc-100',
    systemInstruction: `VISUAL STYLE: Minimalist vector line art, black and white, isometric perspective, floating parts, no shading.\nTONE: Direct, wordless efficiency.`,
    imagePromptModifier: "Style: Minimalist assembly instruction manual, black and white vector line art, isometric perspective, clean lines, white background, technical illustration, exploded view."
  },
  tech_blueprint: {
    id: 'tech_blueprint',
    name: 'Tech Blueprint',
    description: 'Engineering aesthetic, white lines on blue, precise measurements.',
    visualPreviewColor: 'bg-blue-900',
    systemInstruction: `VISUAL STYLE: Blueprint aesthetic, white lines on dark blue grid, technical annotations, schematics.\nTONE: Engineering precision.`,
    imagePromptModifier: "Style: Technical blueprint, white lines on blue grid paper background, schematic diagram, engineering aesthetic, precise measurements, architectural drawing."
  },
  field_survival: {
    id: 'field_survival',
    name: 'Field Survival',
    description: 'Hand-sketched look, gritty, practical, "Boy Scout" manual style.',
    visualPreviewColor: 'bg-amber-700',
    systemInstruction: `VISUAL STYLE: Pencil or charcoal sketch, textured paper, rugged look, practical diagrams.\nTONE: Survivalist, practical, urgent.`,
    imagePromptModifier: "Style: Vintage field manual illustration, pencil sketch on textured paper, rugged survival guide, hand-drawn diagram, instructional, detailed, earthy tones."
  },
  modern_guide: {
    id: 'modern_guide',
    name: 'Modern User Guide',
    description: 'Friendly, flat vector art, soft colors, SaaS/Tech startup feel.',
    visualPreviewColor: 'bg-indigo-500',
    systemInstruction: `VISUAL STYLE: Flat vector art, corporate memphis style, soft colors, simple shapes, friendly characters.\nTONE: Helpful, accessible, modern.`,
    imagePromptModifier: "Style: Modern user guide illustration, flat vector art, clean shapes, soft pastel colors, corporate art style, friendly and accessible, minimalist UI elements."
  }
};

export const getInstructionalStyleById = (id: InstructionalStyleId): PublicationStyle => {
  return INSTRUCTIONAL_STYLES[id] || INSTRUCTIONAL_STYLES.assembly_minimalist;
};

// --- SCHEMAS ---

export const INSTRUCTIONAL_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        subject_matter: { type: Type.STRING },
        target_audience: { type: Type.STRING }
      },
      required: ["title", "subject_matter", "target_audience"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          title: { type: Type.STRING, description: "Title of the process/section on this page" },
          description: { type: Type.STRING, description: "Brief summary of what is achieved on this page" }
        },
        required: ["page_number", "title", "description"]
      }
    }
  },
  required: ["metadata", "pages"]
};

export const SINGLE_INSTRUCTIONAL_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          step_number: { type: Type.INTEGER },
          instruction: { type: Type.STRING },
          warning: { type: Type.STRING }
        },
        required: ["step_number", "instruction"]
      }
    },
    tools_needed: { type: Type.ARRAY, items: { type: Type.STRING } },
    visual_prompt: { 
      type: Type.STRING, 
      description: "A detailed description of the diagram or illustration for this page. It should visualize the steps or the final result of this page's instructions." 
    }
  },
  required: ["steps", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getInstructionalBlueprintSystemPrompt = (styleId: InstructionalStyleId): string => {
  const style = getInstructionalStyleById(styleId);
  return buildSystemPrompt(
    "Technical Writer & Information Architect",
    [
      "Analyze the subject matter.",
      "Break down the process into logical pages/sections (Blueprint).",
      "Ensure the flow is sequential and logical."
    ],
    style,
    "Focus on clarity and logical progression."
  );
};

export const getInstructionalPageExpansionPrompt = (styleId: InstructionalStyleId, context: string): string => {
  const style = getInstructionalStyleById(styleId);
  return buildSystemPrompt(
    "Technical Illustrator & Author",
    [
      "Write the step-by-step instructions for ONE specific page.",
      "List any tools required for this part of the process.",
      "Write a 'visual_prompt' that describes a clear, instructional diagram or illustration for this page.",
      "The visual should clarify the text."
    ],
    style,
    `MANUAL CONTEXT:\n${context}\n\nMake the instructions precise and the visual prompt highly descriptive for an AI generator.`
  );
};
