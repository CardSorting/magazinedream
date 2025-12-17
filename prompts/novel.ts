
import { Type } from "@google/genai";
import { PublicationStyle, NovelStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const NOVEL_STYLES: Record<NovelStyleId, PublicationStyle> = {
  literary_fiction: {
    id: 'literary_fiction',
    name: 'Literary Fiction',
    description: 'Focus on character depth, beautiful prose, and thematic resonance. Slow burn.',
    visualPreviewColor: 'bg-stone-300',
    systemInstruction: `VOICE: Sophisticated, introspective, lyrical prose.\nFOCUS: Character internal monologue, sensory details, metaphor.\nPACING: Deliberate and thoughtful.`,
    imagePromptModifier: "" // No visuals
  },
  fantasy_epic: {
    id: 'fantasy_epic',
    name: 'High Fantasy',
    description: 'World-building, magic systems, grand quests, and archaic flourishes.',
    visualPreviewColor: 'bg-emerald-800',
    systemInstruction: `VOICE: Grand, mythic, slightly archaic/formal.\nFOCUS: World-building, lore, epic scale, magical elements.\nPACING: Sweeping and adventurous.`,
    imagePromptModifier: "" // No visuals
  },
  cozy_mystery: {
    id: 'cozy_mystery',
    name: 'Cozy Mystery',
    description: 'Charming settings, quirky characters, low stakes violence, dialogue-heavy.',
    visualPreviewColor: 'bg-rose-200',
    systemInstruction: `VOICE: Light, charming, conversational, witty.\nFOCUS: Puzzle solving, interpersonal relationships, small-town atmosphere.\nPACING: Brisk and engaging.`,
    imagePromptModifier: "" // No visuals
  },
  sci_fi_hard: {
    id: 'sci_fi_hard',
    name: 'Hard Sci-Fi',
    description: 'Technical accuracy, speculative concepts, futuristic philosophy.',
    visualPreviewColor: 'bg-blue-900',
    systemInstruction: `VOICE: precise, analytical, awe-inspiring.\nFOCUS: Scientific concepts, technology, sociological impact.\nPACING: Intellectual and tension-filled.`,
    imagePromptModifier: "" // No visuals
  }
};

export const getNovelStyleById = (id: NovelStyleId): PublicationStyle => {
  return NOVEL_STYLES[id] || NOVEL_STYLES.literary_fiction;
};

// --- SCHEMAS ---

export const NOVEL_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        genre: { type: Type.STRING },
        author_pen_name: { type: Type.STRING },
        target_audience: { type: Type.STRING }
      },
      required: ["title", "genre", "author_pen_name", "target_audience"]
    },
    chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          chapter_number: { type: Type.INTEGER },
          title: { type: Type.STRING },
          summary: { type: Type.STRING, description: "A paragraph outlining the key events of this chapter." }
        },
        required: ["chapter_number", "title", "summary"]
      }
    }
  },
  required: ["metadata", "chapters"]
};

export const SINGLE_CHAPTER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    content: { 
      type: Type.STRING, 
      description: "The full text content of the chapter. Should be substantial (800-1500 words)." 
    }
  },
  required: ["content"]
};

// --- SYSTEM PROMPTS ---

export const getNovelBlueprintSystemPrompt = (styleId: NovelStyleId): string => {
  const style = getNovelStyleById(styleId);
  return buildSystemPrompt(
    "Best-Selling Novelist & Outliner",
    [
      "Analyze the core concept.",
      "Create a chapter-by-chapter outline (Blueprint).",
      "Provide a compelling title and summary for each chapter.",
      "Ensure a strong narrative arc."
    ],
    style,
    "Focus on narrative structure."
  );
};

export const getChapterExpansionPrompt = (styleId: NovelStyleId, context: string): string => {
  const style = getNovelStyleById(styleId);
  return buildSystemPrompt(
    "Ghostwriter",
    [
      "Write the FULL content for ONE specific chapter based on the summary.",
      "Adhere strictly to the requested literary voice.",
      "Use dialogue, sensory details, and pacing appropriate for the genre.",
      "Do NOT include visual descriptions for an artist. This is text for the reader."
    ],
    style,
    `NOVEL CONTEXT:\n${context}\n\nWrite the actual chapter text.`
  );
};
