
import { Type } from "@google/genai";
import { PublicationStyle, CalendarStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const CALENDAR_STYLES: Record<CalendarStyleId, PublicationStyle> = {
  minimalist_clean: {
    id: 'minimalist_clean',
    name: 'Minimalist Clean',
    description: 'Elegant typography, lots of whitespace, soft muted tones. Ideal for home offices.',
    visualPreviewColor: 'bg-stone-50',
    systemInstruction: `VISUAL STYLE: Ultra-clean, swiss design, ample whitespace, muted pastels, geometric shapes.\nTONE: Organized, calm.`,
    imagePromptModifier: "Style: Minimalist graphic design, soft pastel colors, geometric composition, clean lines, ample whitespace, architectural or abstract subject, matte finish."
  },
  nature_photography: {
    id: 'nature_photography',
    name: 'Nature Photography',
    description: 'Stunning high-res landscapes, wildlife, or macro florals. National Geographic style.',
    visualPreviewColor: 'bg-green-600',
    systemInstruction: `VISUAL STYLE: High-resolution photography, golden hour lighting, nature focus, vibrant colors.\nTONE: Inspiring, majestic.`,
    imagePromptModifier: "Style: National Geographic photography, wide angle landscape or macro nature detail, golden hour lighting, high resolution, photorealistic, vibrant, cinematic."
  },
  art_illustration: {
    id: 'art_illustration',
    name: 'Art & Illustration',
    description: 'Hand-drawn, painted, or digital art themes. Whimsical and creative.',
    visualPreviewColor: 'bg-pink-400',
    systemInstruction: `VISUAL STYLE: Artistic illustration, visible brushstrokes or ink lines, expressive colors.\nTONE: Creative, whimsical.`,
    imagePromptModifier: "Style: Digital art illustration, expressive brushstrokes, vibrant color palette, whimsical composition, storybook quality, detailed textures."
  },
  corporate_planner: {
    id: 'corporate_planner',
    name: 'Corporate Planner',
    description: 'Professional, structured, cityscapes or architectural themes. Blue and grey tones.',
    visualPreviewColor: 'bg-slate-700',
    systemInstruction: `VISUAL STYLE: Architectural photography, glass and steel, cityscapes, professional blue/grey tones.\nTONE: Professional, ambitious.`,
    imagePromptModifier: "Style: Architectural photography, modern skyscraper, glass facade, city skyline, professional blue and grey color grading, sleek, corporate aesthetic."
  }
};

export const getCalendarStyleById = (id: CalendarStyleId): PublicationStyle => {
  return CALENDAR_STYLES[id] || CALENDAR_STYLES.nature_photography;
};

// --- SCHEMAS ---

export const CALENDAR_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        year: { type: Type.INTEGER },
        theme: { type: Type.STRING }
      },
      required: ["title", "year", "theme"]
    },
    months: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          month_number: { type: Type.INTEGER },
          month_name: { type: Type.STRING },
          theme_title: { type: Type.STRING, description: "A short title for the month's visual theme" }
        },
        required: ["month_number", "month_name", "theme_title"]
      }
    }
  },
  required: ["metadata", "months"]
};

export const SINGLE_MONTH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    theme_description: { type: Type.STRING, description: "Detailed description of the visual for this month based on the overall calendar theme." },
    quote: { type: Type.STRING, description: "An inspiring quote relevant to the month or theme." },
    featured_events: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.INTEGER },
          title: { type: Type.STRING },
          type: { type: Type.STRING, enum: ['holiday', 'fun', 'reminder'] }
        },
        required: ["date", "title", "type"]
      }
    },
    visual_prompt: { type: Type.STRING, description: "The specific prompt to generate the image for this month." }
  },
  required: ["theme_description", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getCalendarBlueprintSystemPrompt = (styleId: CalendarStyleId): string => {
  const style = getCalendarStyleById(styleId);
  return buildSystemPrompt(
    "Calendar Curator",
    [
      "Analyze the requested theme and year.",
      "Outline the calendar structure (Blueprint) for all 12 months.",
      "Assign a sub-theme title to each month that fits the main theme.",
      "DO NOT generate the full visual prompts yet."
    ],
    style,
    "Ensure the themes flow seasonally (e.g., winter themes for Dec/Jan in Northern Hemisphere)."
  );
};

export const getMonthExpansionPrompt = (styleId: CalendarStyleId, context: string): string => {
  const style = getCalendarStyleById(styleId);
  return buildSystemPrompt(
    "Visual Director & Copywriter",
    [
      "Create the content for ONE specific month.",
      "Write a detailed visual description ('visual_prompt') for the image generator.",
      "Select a relevant quote.",
      "Suggest 2-3 fun or relevant events for that month (holidays, seasonal observations)."
    ],
    style,
    `CALENDAR CONTEXT:\n${context}\n\nMake the visual prompt highly descriptive and suitable for the selected style.`
  );
};
