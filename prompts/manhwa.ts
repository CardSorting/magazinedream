
import { Type } from "@google/genai";
import { PublicationStyle, ManhwaStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const MANHWA_STYLES: Record<ManhwaStyleId, PublicationStyle> = {
  fantasy_leveling: {
    id: 'fantasy_leveling',
    name: 'Solo Fantasy',
    description: 'High contrast, glowing blue/purple effects, dynamic action, game UI elements.',
    visualPreviewColor: 'bg-indigo-900',
    systemInstruction: `VISUAL STYLE: Modern fantasy webtoon, high contrast, digital painting, glowing particle effects, dynamic motion lines, sharp character designs, cinematic lighting.\nLAYOUT: Vertical scroll, ample gutters, floating panels.`,
    imagePromptModifier: "Style: High-end Korean webtoon, fantasy action, glowing magical effects, sharp digital art, cinematic lighting, vertical composition, intense atmosphere, dynamic pose."
  },
  modern_romance: {
    id: 'modern_romance',
    name: 'K-Drama Romance',
    description: 'Soft lighting, detailed fashion, "shalala" flower effects, expressive eyes.',
    visualPreviewColor: 'bg-pink-200',
    systemInstruction: `VISUAL STYLE: Soft pastel colors, detailed modern fashion, handsome/beautiful characters, sparkling backgrounds ("shalala"), emotional close-ups.\nLAYOUT: Airy, focus on facial expressions.`,
    imagePromptModifier: "Style: Modern romance webtoon, soft lighting, detailed clothing, sparkling background, attractive character design, pastel color palette, emotional atmosphere."
  },
  murim_martial: {
    id: 'murim_martial',
    name: 'Murim Martial Arts',
    description: 'Historical robes, ink brush effects, kinetic speed lines, earth tones.',
    visualPreviewColor: 'bg-amber-700',
    systemInstruction: `VISUAL STYLE: Historical martial arts, ink brush textures mixed with digital art, flowing robes, impact frames, dynamic combat.\nLAYOUT: Wide vertical panels to show movement.`,
    imagePromptModifier: "Style: Murim martial arts webtoon, historical setting, ink brush aesthetic, dynamic combat, traditional robes, powerful impact effects, earth tones."
  },
  isekai_royal: {
    id: 'isekai_royal',
    name: 'Royal Isekai',
    description: 'Victorian-esque dresses, intricate jewelry, tea parties, bright jewel tones.',
    visualPreviewColor: 'bg-purple-500',
    systemInstruction: `VISUAL STYLE: Rococo/Victorian fantasy, extremely detailed dresses and jewelry, bright jewel tones, ornate backgrounds, shiny textures.\nLAYOUT: Elegant, framed panels.`,
    imagePromptModifier: "Style: Royal fantasy webtoon, intricate Victorian ballgowns, ornate jewelry, bright jewel tones, european palace setting, sparkling detailed art."
  }
};

export const getManhwaStyleById = (id: ManhwaStyleId): PublicationStyle => {
  return MANHWA_STYLES[id] || MANHWA_STYLES.fantasy_leveling;
};

// --- SCHEMAS ---

export const MANHWA_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        genre: { type: Type.STRING },
        protagonist: { type: Type.STRING },
        setting: { type: Type.STRING }
      },
      required: ["title", "genre", "protagonist", "setting"]
    },
    strips: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          strip_number: { type: Type.INTEGER },
          title: { type: Type.STRING },
          narrative_beat: { type: Type.STRING, description: "What happens in this vertical scroll section" }
        },
        required: ["strip_number", "title", "narrative_beat"]
      }
    }
  },
  required: ["metadata", "strips"]
};

export const SINGLE_MANHWA_STRIP_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    panels: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          panel_number: { type: Type.INTEGER },
          type: { type: Type.STRING, enum: ['establishing', 'action', 'reaction', 'dialogue', 'cliffhanger'] },
          description: { type: Type.STRING },
          dialogue: { type: Type.STRING },
          sfx: { type: Type.STRING }
        },
        required: ["panel_number", "type", "description"]
      }
    },
    visual_prompt: { 
      type: Type.STRING, 
      description: "A description of a long vertical image containing these panels arranged in a webtoon style." 
    }
  },
  required: ["panels", "visual_prompt"]
};

// --- SYSTEM PROMPTS ---

export const getManhwaBlueprintSystemPrompt = (styleId: ManhwaStyleId): string => {
  const style = getManhwaStyleById(styleId);
  return buildSystemPrompt(
    "Webtoon Producer",
    [
      "Analyze the series concept.",
      "Break the story into vertical 'Strips' (Episodes or Scenes).",
      "Assign a narrative beat to each strip.",
      "Focus on the 'scroll' experience (cliffhangers, pacing)."
    ],
    style,
    "Ensure the pacing fits a serialized mobile reading format."
  );
};

export const getManhwaStripExpansionPrompt = (styleId: ManhwaStyleId, context: string): string => {
  const style = getManhwaStyleById(styleId);
  return buildSystemPrompt(
    "Webtoon Artist & Director",
    [
      "Design the vertical layout for ONE strip (scroll section).",
      "Define the panels, dialogue bubbles, and Sound Effects (SFX).",
      "Write a 'visual_prompt' that describes a TALL VERTICAL image (9:16 aspect ratio) containing these panels flowing downwards.",
      "CRITICAL: The visual prompt must specify 'vertical webtoon layout', 'white gutters between panels', and 'speech bubbles'."
    ],
    style,
    `SERIES CONTEXT:\n${context}\n\nThe output must look like a screenshot of a webtoon app.`
  );
};
