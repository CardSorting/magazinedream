
import { Type } from "@google/genai";
import { PublicationStyle, PlannerStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const PLANNER_STYLES: Record<PlannerStyleId, PublicationStyle> = {
  minimalist_grid: {
    id: 'minimalist_grid',
    name: 'Minimalist Grid',
    description: 'Clean lines, Helvetica font, maximum writing space, black and white.',
    visualPreviewColor: 'bg-stone-100',
    systemInstruction: `VISUAL STYLE: Swiss minimalism, thin black lines, sans-serif typography, grid-based layout, ample white space.\nFUNCTION: Maximized writing area, no distractions.`,
    imagePromptModifier: "Style: Minimalist planner page, clean black grid lines, sans-serif typography, white background, high contrast, organized layout, functional design, no decorations."
  },
  floral_botanical: {
    id: 'floral_botanical',
    name: 'Floral Botanical',
    description: 'Soft watercolor flowers in corners, script headers, elegant feel.',
    visualPreviewColor: 'bg-rose-100',
    systemInstruction: `VISUAL STYLE: Watercolor botanical illustrations in margins, elegant serif and script fonts, soft pastel accents.\nFUNCTION: Beautiful organization, inspiring.`,
    imagePromptModifier: "Style: Botanical planner page, watercolor flower illustrations in corners, elegant script typography, soft pastel colors, textured paper background, feminine aesthetic."
  },
  corporate_structure: {
    id: 'corporate_structure',
    name: 'Corporate Pro',
    description: 'Dark blue headers, time-blocking columns, professional layout.',
    visualPreviewColor: 'bg-blue-800',
    systemInstruction: `VISUAL STYLE: Professional business layout, navy blue headers, sharp borders, time-blocking columns, structured.\nFUNCTION: Efficiency, scheduling, executive feel.`,
    imagePromptModifier: "Style: Professional planner page, corporate aesthetic, navy blue headers, clean table structure, time-blocking layout, sharp lines, business professional."
  },
  bullet_journal_doodle: {
    id: 'bullet_journal_doodle',
    name: 'BuJo Doodles',
    description: 'Hand-drawn feel, dot grid background, cute doodles, casual font.',
    visualPreviewColor: 'bg-yellow-50',
    systemInstruction: `VISUAL STYLE: Hand-drawn aesthetic, dot grid background, casual handwritten fonts, doodle icons, marker textures.\nFUNCTION: Creative freedom, personal tracking.`,
    imagePromptModifier: "Style: Bullet journal planner page, dot grid background, hand-drawn layout, doodle icons, marker pen texture, casual handwritten font, creative and artistic."
  }
};

export const getPlannerStyleById = (id: PlannerStyleId): PublicationStyle => {
  return PLANNER_STYLES[id] || PLANNER_STYLES.minimalist_grid;
};

// --- SCHEMAS ---

export const PLANNER_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        year: { type: Type.STRING },
        focus: { type: Type.STRING }
      },
      required: ["title", "year", "focus"]
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          type: { type: Type.STRING, enum: ['daily', 'weekly', 'monthly', 'tracker', 'goal_setting'] },
          title: { type: Type.STRING, description: "Title of the page (e.g. 'January Overview', 'Daily Focus')" }
        },
        required: ["page_number", "type", "title"]
      }
    }
  },
  required: ["metadata", "pages"]
};

export const SINGLE_PLANNER_PAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          type: { type: Type.STRING, enum: ['list', 'grid', 'blank', 'tracker', 'schedule'] },
          description: { type: Type.STRING, description: "Description of this section's layout." }
        },
        required: ["title", "type", "description"]
      }
    },
    visual_prompt: { 
      type: Type.STRING, 
      description: "Detailed description of the page layout for the image generator. MUST specify 'planner page', 'empty fields for writing', and the specific style." 
    }
  },
  required: ["sections", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getPlannerBlueprintSystemPrompt = (styleId: PlannerStyleId): string => {
  const style = getPlannerStyleById(styleId);
  return buildSystemPrompt(
    "Productivity Planner Architect",
    [
      "Analyze the user's focus (Productivity, Wellness, etc.).",
      "Plan the structure of the planner pages.",
      "Include a mix of high-level overviews and detailed daily/weekly pages.",
      "Define the purpose of each page."
    ],
    style,
    "Focus on functional layouts that help the user achieve their goals."
  );
};

export const getPlannerPageExpansionPrompt = (styleId: PlannerStyleId, plannerContext: string): string => {
  const style = getPlannerStyleById(styleId);
  return buildSystemPrompt(
    "Layout Designer",
    [
      "Design the layout for ONE specific planner page.",
      "Define the specific sections (e.g. 'To-Do List', 'Water Tracker', 'Schedule 8am-6pm').",
      "Write a 'visual_prompt' that describes the empty form/layout so an AI can generate a printable page.",
      "CRITICAL: The visual prompt must emphasize 'empty writing lines', 'checkboxes', or 'grids' for the user to fill in."
    ],
    style,
    `PLANNER CONTEXT:\n${plannerContext}\n\nThe output must be a functional tool.`
  );
};
