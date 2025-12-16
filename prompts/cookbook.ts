import { Type } from "@google/genai";
import { PublicationStyle, CookbookStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const COOKBOOK_STYLES: Record<CookbookStyleId, PublicationStyle> = {
  rustic_homey: {
    id: 'rustic_homey',
    name: 'Rustic & Homey',
    description: 'Warm, textured, inviting. Think "Kinfolk" or farm-to-table.',
    visualPreviewColor: 'bg-amber-100',
    systemInstruction: `EDITORIAL VOICE: Warm storyteller, rustic homey.\nVISUAL STYLE: Natural light, wood textures, linen napkins, slightly messy plating, warm earth tones.\nLAYOUT: Classic serif fonts, generous margins, handwritten notes.`,
    imagePromptModifier: "Style: Rustic cookbook page, natural window lighting, wooden table surface, linen textures, warm earth tones, serif typography, recipe text integrated."
  },
  minimalist_refined: {
    id: 'minimalist_refined',
    name: 'Minimalist Refined',
    description: 'Clean, gallery-like, focus on ingredients. Think high-end Nordic cuisine.',
    visualPreviewColor: 'bg-gray-100',
    systemInstruction: `EDITORIAL VOICE: Precise technical, minimalist refined.\nVISUAL STYLE: Cool tones, stone surfaces, sharp focus, negative space, structured plating.\nLAYOUT: Grid-based, sans-serif, lots of whitespace, clean lines.`,
    imagePromptModifier: "Style: Minimalist cookbook page, studio lighting, stone background, sharp focus, high contrast, negative space, structured plating, sans-serif typography, clean layout."
  },
  editorial_studio: {
    id: 'editorial_studio',
    name: 'Editorial Studio',
    description: 'Bold, glossy, high-contrast. Think "Bon Appétit" flash photography.',
    visualPreviewColor: 'bg-pink-100',
    systemInstruction: `EDITORIAL VOICE: Playful modern, authoritative.\nVISUAL STYLE: Hard flash, vivid colors, pop art influence, high contrast shadows.\nLAYOUT: Bold typography, magazine style, large headers.`,
    imagePromptModifier: "Style: Editorial cookbook page, flash photography, hard shadows, vibrant saturated colors, pop art aesthetic, high contrast, glossy magazine layout, bold typography."
  },
  playful_modern: {
    id: 'playful_modern',
    name: 'Playful Modern',
    description: 'Colorful, approachable, everyday cooking. Think popular cooking blogs.',
    visualPreviewColor: 'bg-yellow-100',
    systemInstruction: `EDITORIAL VOICE: Playful modern, enthusiastic.\nVISUAL STYLE: Bright, airy, colorful props, action shots (pouring, sprinkling).\nLAYOUT: Friendly, rounded fonts, color blocks.`,
    imagePromptModifier: "Style: Bright and airy cookbook page, colorful props, cheerful lighting, flat lay, appetizing, playful fonts, modern blog aesthetic."
  }
};

export const getCookbookStyleById = (id: CookbookStyleId): PublicationStyle => {
  return COOKBOOK_STYLES[id] || COOKBOOK_STYLES.rustic_homey;
};

// --- SCHEMAS ---

// 1. BLUEPRINT SCHEMA: Structure, Metadata, Front Matter, Recipe Titles (No detailed steps)
export const COOKBOOK_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        tagline: { type: Type.STRING },
        cuisine_focus: { type: Type.STRING },
        difficulty_profile: { type: Type.STRING, enum: ["beginner", "home_cook", "enthusiast", "mixed"] },
        estimated_recipe_count: { type: Type.INTEGER },
        dietary_scope: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["title", "tagline", "cuisine_focus", "difficulty_profile", "estimated_recipe_count", "dietary_scope"]
    },
    cookbook_style: {
      type: Type.OBJECT,
      properties: {
        editorial_voice: { type: Type.STRING },
        layout_density: { type: Type.STRING },
        photo_style: { type: Type.STRING },
        color_mood: { type: Type.STRING },
        measurement_system: { type: Type.STRING },
        style_locked: { type: Type.BOOLEAN }
      },
      required: ["editorial_voice", "layout_density", "photo_style", "color_mood", "measurement_system", "style_locked"]
    },
    front_matter: {
      type: Type.OBJECT,
      properties: {
        introduction: { type: Type.STRING },
        how_to_use_this_book: { type: Type.STRING },
        pantry_guide: { 
          type: Type.ARRAY, 
          items: { 
            type: Type.OBJECT, 
            properties: { name: { type: Type.STRING }, why_it_matters: { type: Type.STRING } } 
          } 
        },
        safety_and_food_handling_note: { type: Type.STRING }
      },
      required: ["introduction", "how_to_use_this_book", "pantry_guide", "safety_and_food_handling_note"]
    },
    chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          chapter_number: { type: Type.INTEGER },
          title: { type: Type.STRING },
          chapter_purpose: { type: Type.STRING },
          recipes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                recipe_id: { type: Type.STRING },
                title: { type: Type.STRING },
                one_line_hook: { type: Type.STRING },
                difficulty: { type: Type.STRING }
              },
              required: ["recipe_id", "title", "one_line_hook", "difficulty"]
            }
          }
        },
        required: ["chapter_number", "title", "chapter_purpose", "recipes"]
      }
    }
  },
  required: ["metadata", "cookbook_style", "front_matter", "chapters"]
};

// 2. SINGLE RECIPE SCHEMA: Detailed content for ONE recipe
export const SINGLE_RECIPE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headnote_story: { type: Type.STRING },
    layout_description: { type: Type.STRING, description: "Detailed visual description of how the recipe page looks, including placement of text and food images." },
    yield: { 
      type: Type.OBJECT, 
      properties: { quantity: { type: Type.NUMBER }, unit: { type: Type.STRING } },
      required: ["quantity", "unit"]
    },
    time: { 
      type: Type.OBJECT, 
      properties: { prep_minutes: { type: Type.INTEGER }, cook_minutes: { type: Type.INTEGER }, total_minutes: { type: Type.INTEGER } },
      required: ["prep_minutes", "cook_minutes", "total_minutes"]
    },
    ingredients: { 
      type: Type.ARRAY, 
      items: { 
        type: Type.OBJECT, 
        properties: { 
          item: { type: Type.STRING }, 
          quantity: { type: Type.NUMBER }, 
          unit: { type: Type.STRING }, 
          prep: { type: Type.STRING } 
        },
        required: ["item"] 
      } 
    },
    steps: { 
      type: Type.ARRAY, 
      items: { 
        type: Type.OBJECT, 
        properties: { 
          step_number: { type: Type.INTEGER }, 
          instruction: { type: Type.STRING }, 
          timer_minutes: { type: Type.INTEGER }, 
          warning: { type: Type.STRING } 
        },
        required: ["step_number", "instruction"] 
      } 
    },
    chef_notes: { 
      type: Type.OBJECT, 
      properties: { 
        success_tips: { type: Type.ARRAY, items: { type: Type.STRING } }, 
        common_mistakes: { type: Type.ARRAY, items: { type: Type.STRING } } 
      },
      required: ["success_tips"]
    },
    image_plan: { 
      type: Type.ARRAY, 
      items: { 
        type: Type.OBJECT, 
        properties: { caption: { type: Type.STRING } },
        required: ["caption"]
      } 
    }
  },
  required: ["headnote_story", "layout_description", "yield", "time", "ingredients", "steps", "chef_notes", "image_plan"]
};

// --- SYSTEM PROMPTS ---

export const getCookbookBlueprintSystemPrompt = (styleId: CookbookStyleId): string => {
  const style = getCookbookStyleById(styleId);
  return buildSystemPrompt(
    "Cookbook Architect",
    [
      "Analyze the request.",
      "Design a complete cookbook structure (Blueprint).",
      "Define chapters and recipe titles/hooks.",
      "Write the front matter (Intro, Pantry Guide).",
      "DO NOT generate detailed ingredients or steps yet."
    ],
    style,
    "Ensure the flow of recipes makes culinary sense (e.g., Apps -> Mains -> Desserts)."
  );
};

export const getRecipeExpansionPrompt = (styleId: CookbookStyleId, bookContext: string): string => {
  const style = getCookbookStyleById(styleId);
  return buildSystemPrompt(
    "James Beard Award-winning Recipe Developer & Layout Designer",
    [
      "You are writing ONE specific recipe for a larger cookbook.",
      "Adhere strictly to the book context provided below.",
      "Generate structurally sound recipes with accurate times and logical steps.",
      "Describe the visual layout ('layout_description') so an AI painter can render the FULL page (text + food) as a single image."
    ],
    style,
    `BOOK CONTEXT:\n${bookContext}\n\n- **Culinary Logic**: Recipes must be cookable.\n- **Visual Description**: Use the 'layout_description' to describe the finished page layout, including typography and food styling.`
  );
};