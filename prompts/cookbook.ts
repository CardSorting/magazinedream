import { PublicationStyle, CookbookStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const COOKBOOK_STYLES: Record<CookbookStyleId, PublicationStyle> = {
  rustic_homey: {
    id: 'rustic_homey',
    name: 'Rustic & Homey',
    description: 'Warm, textured, inviting. Think "Kinfolk" or farm-to-table.',
    visualPreviewColor: 'bg-amber-100',
    systemInstruction: `EDITORIAL VOICE: Warm storyteller, rustic homey.\nVISUAL STYLE: Natural light, wood textures, linen napkins, slightly messy plating, warm earth tones.\nLAYOUT: Classic serif fonts, generous margins.`,
    imagePromptModifier: "Style: Rustic food photography, natural window lighting, wooden table surface, linen textures, warm earth tones, shallow depth of field, appetizing."
  },
  minimalist_refined: {
    id: 'minimalist_refined',
    name: 'Minimalist Refined',
    description: 'Clean, gallery-like, focus on ingredients. Think high-end Nordic cuisine.',
    visualPreviewColor: 'bg-gray-100',
    systemInstruction: `EDITORIAL VOICE: Precise technical, minimalist refined.\nVISUAL STYLE: Cool tones, stone surfaces, sharp focus, negative space, structured plating.\nLAYOUT: Grid-based, sans-serif, lots of whitespace.`,
    imagePromptModifier: "Style: Minimalist food photography, studio lighting, stone background, sharp focus, high contrast, negative space, structured plating, cool neutral tones."
  },
  editorial_studio: {
    id: 'editorial_studio',
    name: 'Editorial Studio',
    description: 'Bold, glossy, high-contrast. Think "Bon Appétit" flash photography.',
    visualPreviewColor: 'bg-pink-100',
    systemInstruction: `EDITORIAL VOICE: Playful modern, authoritative.\nVISUAL STYLE: Hard flash, vivid colors, pop art influence, high contrast shadows.\nLAYOUT: Bold typography, magazine style.`,
    imagePromptModifier: "Style: Editorial flash photography, hard shadows, vibrant saturated colors, pop art aesthetic, high contrast, glossy magazine style."
  },
  playful_modern: {
    id: 'playful_modern',
    name: 'Playful Modern',
    description: 'Colorful, approachable, everyday cooking. Think popular cooking blogs.',
    visualPreviewColor: 'bg-yellow-100',
    systemInstruction: `EDITORIAL VOICE: Playful modern, enthusiastic.\nVISUAL STYLE: Bright, airy, colorful props, action shots (pouring, sprinkling).\nLAYOUT: Friendly, rounded fonts, color blocks.`,
    imagePromptModifier: "Style: Bright and airy food photography, colorful props, cheerful lighting, flat lay or 45 degree angle, appetizing and approachable."
  }
};

export const getCookbookStyleById = (id: CookbookStyleId): PublicationStyle => {
  return COOKBOOK_STYLES[id] || COOKBOOK_STYLES.rustic_homey;
};

// --- SCHEMA ---
// (Schema remains unchanged from previous implementation, omitting for brevity in this refactor view but it is assumed to be the same JSON schema)
export const COOKBOOK_SCHEMA = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "AICookbookArtifact",
  "description": "A finished cookbook artifact.",
  "type": "object",
  "required": ["metadata", "cookbook_style", "front_matter", "chapters"],
  "additionalProperties": false,
  "properties": {
    "metadata": {
      "type": "object",
      "required": ["title", "tagline", "cuisine_focus", "difficulty_profile", "estimated_recipe_count", "dietary_scope"],
      "properties": {
        "title": { "type": "string" },
        "tagline": { "type": "string" },
        "cuisine_focus": { "type": "string" },
        "difficulty_profile": { "type": "string", "enum": ["beginner", "home_cook", "enthusiast", "mixed"] },
        "estimated_recipe_count": { "type": "integer" },
        "dietary_scope": { "type": "array", "items": { "type": "string" } }
      }
    },
    "cookbook_style": {
      "type": "object",
      "required": ["editorial_voice", "layout_density", "photo_style", "color_mood", "measurement_system", "style_locked"],
      "properties": {
        "editorial_voice": { "type": "string" },
        "layout_density": { "type": "string" },
        "photo_style": { "type": "string" },
        "color_mood": { "type": "string" },
        "measurement_system": { "type": "string" },
        "style_locked": { "type": "boolean" }
      }
    },
    "front_matter": {
      "type": "object",
      "required": ["introduction", "how_to_use_this_book"],
      "properties": {
        "introduction": { "type": "string" },
        "how_to_use_this_book": { "type": "string" },
        "pantry_guide": { "type": "array", "items": { "type": "object", "properties": { "name": { "type": "string" }, "why_it_matters": { "type": "string" } } } },
        "equipment_guide": { "type": "array", "items": { "type": "object", "properties": { "name": { "type": "string" }, "use_case": { "type": "string" } } } },
        "safety_and_food_handling_note": { "type": "string" }
      }
    },
    "chapters": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["chapter_number", "title", "chapter_purpose", "recipes"],
        "properties": {
          "chapter_number": { "type": "integer" },
          "title": { "type": "string" },
          "chapter_purpose": { "type": "string" },
          "recipes": {
            "type": "array",
            "items": {
              "type": "object",
              "required": ["recipe_id", "title", "ingredients", "steps"],
              "properties": {
                "recipe_id": { "type": "string" },
                "title": { "type": "string" },
                "one_line_hook": { "type": "string" },
                "headnote_story": { "type": "string" },
                "yield": { "type": "object", "properties": { "quantity": { "type": "number" }, "unit": { "type": "string" } } },
                "time": { "type": "object", "properties": { "prep_minutes": { "type": "integer" }, "cook_minutes": { "type": "integer" }, "total_minutes": { "type": "integer" } } },
                "difficulty": { "type": "string" },
                "ingredients": { "type": "array", "items": { "type": "object", "properties": { "item": { "type": "string" }, "quantity": { "type": "number" }, "unit": { "type": "string" }, "prep": { "type": "string" } } } },
                "steps": { "type": "array", "items": { "type": "object", "properties": { "step_number": { "type": "integer" }, "instruction": { "type": "string" }, "timer_minutes": { "type": "integer" }, "warning": { "type": "string" } } } },
                "chef_notes": { "type": "object", "properties": { "success_tips": { "type": "array", "items": { "type": "string" } }, "common_mistakes": { "type": "array", "items": { "type": "string" } } } },
                "image_plan": { "type": "array", "items": { "type": "object", "properties": { "caption": { "type": "string" } } } }
              }
            }
          }
        }
      }
    }
  }
};

// --- SYSTEM PROMPT ---

export const getCookbookSystemPrompt = (styleId: CookbookStyleId): string => {
  const style = getCookbookStyleById(styleId);

  return buildSystemPrompt(
    "James Beard Award-winning Cookbook Author and Food Editor",
    [
      "Create a cohesive cookbook structure based on the user's cuisine or theme.",
      "Generate recipes that are structurally sound, with accurate times and logical steps.",
      "Ensure the 'editorial_voice' matches the selected style."
    ],
    style,
    `- **Culinary Logic**: Recipes must be cookable. Avoid impossible steps.
- **Visual Description**: Use the 'image_plan' to describe the finished dish for the photographer.
- **Headnotes**: Write engaging intro stories for recipes that hook the reader.`
  );
};