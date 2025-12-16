
import { Type } from "@google/genai";
import { PublicationStyle, PokerStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const POKER_STYLES: Record<PokerStyleId, PublicationStyle> = {
  classic_bicycle: {
    id: 'classic_bicycle',
    name: 'Classic Standard',
    description: 'Traditional ornate symmetry, red/black/blue palette, clean indices.',
    visualPreviewColor: 'bg-red-700',
    systemInstruction: `VISUAL STYLE: Traditional playing card aesthetic, symmetrical court cards, intricate linework, white border.\nTONE: Professional, classic, standard.`,
    imagePromptModifier: "Style: Traditional playing card, symmetrical design, vector linework, white background, red and black ink, ornate border, classic bicycle card aesthetic."
  },
  cyber_neon: {
    id: 'cyber_neon',
    name: 'Cyber Neon',
    description: 'Dark mode, glowing neon lines, futuristic symbols, high contrast.',
    visualPreviewColor: 'bg-cyan-900',
    systemInstruction: `VISUAL STYLE: Dark background, neon glowing outlines (cyan/magenta), futuristic geometric suits.\nTONE: Edgy, modern, high-tech.`,
    imagePromptModifier: "Style: Cyberpunk playing card, dark background, glowing neon outlines, futuristic rank and suit symbols, holographic texture, high contrast."
  },
  fantasy_rpg: {
    id: 'fantasy_rpg',
    name: 'Fantasy RPG',
    description: 'Detailed character portraits for face cards, magical artifacts for suits.',
    visualPreviewColor: 'bg-amber-800',
    systemInstruction: `VISUAL STYLE: Digital fantasy painting, RPG character portraits for Kings/Queens, magical items for suits.\nTONE: Epic, adventurous, illustrative.`,
    imagePromptModifier: "Style: Fantasy RPG illustration, detailed character portrait, medieval fantasy setting, magical lighting, parchment texture background, ornate gold border."
  },
  vintage_western: {
    id: 'vintage_western',
    name: 'Vintage Western',
    description: 'Worn paper texture, woodcut illustrations, wanted poster aesthetic.',
    visualPreviewColor: 'bg-stone-600',
    systemInstruction: `VISUAL STYLE: Old west saloon style, woodcut engraving, sepia tones, worn paper texture.\nTONE: Rugged, historical, vintage.`,
    imagePromptModifier: "Style: Vintage western playing card, woodcut engraving style, sepia tone, worn paper texture, antique typography, saloon aesthetic."
  }
};

export const getPokerStyleById = (id: PokerStyleId): PublicationStyle => {
  return POKER_STYLES[id] || POKER_STYLES.classic_bicycle;
};

// --- SCHEMAS ---

export const POKER_DECK_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        theme: { type: Type.STRING }
      },
      required: ["title", "theme"]
    },
    cards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.STRING },
          suit: { type: Type.STRING },
          name: { type: Type.STRING },
          visual_description: { type: Type.STRING, description: "Brief visual concept for the card" }
        },
        required: ["rank", "suit", "name", "visual_description"]
      }
    }
  },
  required: ["metadata", "cards"]
};

export const SINGLE_POKER_CARD_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    theme_elements: { type: Type.ARRAY, items: { type: Type.STRING } },
    visual_description: { type: Type.STRING, description: "Refined visual description" },
    visual_prompt: { type: Type.STRING, description: "Detailed prompt for the image generator" }
  },
  required: ["theme_elements", "visual_description", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getPokerBlueprintSystemPrompt = (styleId: PokerStyleId): string => {
  const style = getPokerStyleById(styleId);
  return buildSystemPrompt(
    "Card Game Designer",
    [
      "Analyze the requested theme.",
      "List the cards requested (Standard 52, Royals only, etc).",
      "Assign a brief visual concept to each card that fits the theme (e.g., King of Spades = Cyberpunk Emperor).",
      "Ensure suits and ranks are clear."
    ],
    style,
    "Maintain consistency across suits."
  );
};

export const getPokerCardExpansionPrompt = (styleId: PokerStyleId, deckContext: string): string => {
  const style = getPokerStyleById(styleId);
  return buildSystemPrompt(
    "Playing Card Illustrator",
    [
      "Design the visual for ONE specific playing card.",
      "Integrate the rank and suit symbols into the artwork composition if possible.",
      "Write a detailed 'visual_prompt' for the AI image generator."
    ],
    style,
    `DECK CONTEXT:\n${deckContext}\n\nFor Face Cards (K, Q, J), describe a character. For Number cards, describe an artistic arrangement of the suit symbols.`
  );
};
