import { Type } from "@google/genai";
import { PublicationStyle, LanguageStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const LANGUAGE_STYLES: Record<LanguageStyleId, PublicationStyle> = {
  textbook: {
    id: 'textbook',
    name: 'Academic Textbook',
    description: 'Structured, clear, definition-focused. Classic classroom feel.',
    visualPreviewColor: 'bg-blue-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Clear instructor, structured academic.\nLEARNING MODE: Explicit instruction.\nPRACTICE EMPHASIS: Balanced.\nVISUAL STYLE: Clean diagrams, textbook illustrations.`,
    imagePromptModifier: "Style: Educational textbook page, clean vector art, infographic style, white background, clear visual communication, instructional typography, structured layout."
  },
  immersive_story: {
    id: 'immersive_story',
    name: 'Immersive Story',
    description: 'Learn through narrative context and dialogue.',
    visualPreviewColor: 'bg-green-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Friendly guide, narrative-driven.\nLEARNING MODE: Immersion light, context-first.\nPRACTICE EMPHASIS: Recognition and comprehension.\nVISUAL STYLE: Storybook scenes, contextual illustrations.`,
    imagePromptModifier: "Style: Digital painting, warm lighting, narrative scene, engaging characters, contextual background, soft colors, inviting, integrated story text."
  },
  travel_guide: {
    id: 'travel_guide',
    name: 'Travel Survival',
    description: 'Practical phrases, cultural notes, situational learning.',
    visualPreviewColor: 'bg-orange-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Helpful coach, practical.\nLEARNING MODE: Example first, situational.\nPRACTICE EMPHASIS: Production (Speaking).\nVISUAL STYLE: Travel photography style, cultural landmarks.`,
    imagePromptModifier: "Style: Travel photography guidebook page, bright natural light, cultural landmark background, street scene, vibrant colors, photorealistic, infographic overlays."
  },
  gamified: {
    id: 'gamified',
    name: 'Gamified Pop',
    description: 'Short bursts, quizzes, high energy, visual rewards.',
    visualPreviewColor: 'bg-purple-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Playful coach, energetic.\nLEARNING MODE: Guided discovery.\nPRACTICE EMPHASIS: Recognition (Quick drills).\nVISUAL STYLE: 3D cute mascots, bright pop colors, game UI elements.`,
    imagePromptModifier: "Style: 3D render, cute mascot character, bright pop colors, rounded shapes, gamified UI elements, cheerful, app interface aesthetic."
  }
};

export const getLanguageStyleById = (id: LanguageStyleId): PublicationStyle => {
  return LANGUAGE_STYLES[id] || LANGUAGE_STYLES.textbook;
};

// --- SCHEMAS ---

// 1. BLUEPRINT SCHEMA: Defines structure ONLY (No content)
export const BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        target_language: { type: Type.STRING },
        source_language: { type: Type.STRING },
        proficiency_level: { type: Type.STRING },
        intended_audience: { type: Type.STRING },
        estimated_duration: { type: Type.STRING }
      },
      required: ["title", "target_language", "source_language", "proficiency_level", "intended_audience", "estimated_duration"]
    },
    pedagogical_style: {
      type: Type.OBJECT,
      properties: {
        instructional_voice: { type: Type.STRING },
        learning_mode: { type: Type.STRING },
        cognitive_load: { type: Type.STRING },
        practice_emphasis: { type: Type.STRING },
        style_locked: { type: Type.BOOLEAN }
      },
      required: ["instructional_voice", "learning_mode", "cognitive_load", "practice_emphasis", "style_locked"]
    },
    learning_objectives: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    units: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          unit_number: { type: Type.INTEGER },
          unit_title: { type: Type.STRING },
          unit_goal: { type: Type.STRING },
          lessons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                lesson_number: { type: Type.INTEGER },
                lesson_title: { type: Type.STRING },
                lesson_focus: { type: Type.STRING }
              },
              required: ["lesson_number", "lesson_title", "lesson_focus"]
            }
          }
        },
        required: ["unit_number", "unit_title", "unit_goal", "lessons"]
      }
    }
  },
  required: ["metadata", "pedagogical_style", "learning_objectives", "units"]
};

// 2. SINGLE LESSON SCHEMA: Detailed content for ONE lesson
export const SINGLE_LESSON_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    content_blocks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          block_type: { type: Type.STRING, enum: ['explanation', 'example', 'dialogue', 'visual_hint', 'pronunciation_guide', 'cultural_note'] },
          content: { type: Type.STRING }
        },
        required: ["block_type", "content"]
      }
    },
    practice: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          exercise_type: { type: Type.STRING, enum: ['multiple_choice', 'fill_in_blank', 'translation', 'matching', 'speaking_prompt', 'writing_prompt'] },
          prompt: { type: Type.STRING },
          expected_answer: { type: Type.STRING },
          feedback_hint: { type: Type.STRING }
        },
        required: ["exercise_type", "prompt"]
      }
    },
    assessment: {
      type: Type.OBJECT,
      properties: {
        assessment_type: { type: Type.STRING, enum: ['self_check', 'quiz', 'performance_task', 'reflection'] },
        criteria: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["assessment_type", "criteria"]
    },
    layout_description: {
       type: Type.STRING,
       description: "Visual description of the textbook page layout including diagrams and text placement for image generation."
    }
  },
  required: ["content_blocks", "practice", "assessment", "layout_description"]
};

// --- SYSTEM PROMPTS ---

export const getBlueprintSystemPrompt = (styleId: LanguageStyleId): string => {
  const style = getLanguageStyleById(styleId);
  return buildSystemPrompt(
    "Curriculum Architect",
    [
      "Analyze the request.",
      "Design a complete course structure (Blueprint).",
      "Define units and lessons with clear titles and focus points.",
      "DO NOT generate actual lesson content yet."
    ],
    style,
    "Ensure the curriculum flow is logical and progressive."
  );
};

export const getLessonExpansionPrompt = (styleId: LanguageStyleId, courseContext: string): string => {
  const style = getLanguageStyleById(styleId);
  return buildSystemPrompt(
    "Language Lesson Author & Designer",
    [
      "You are writing ONE specific lesson for a larger course.",
      "Adhere strictly to the course context provided below.",
      "Generate rich, engaging content blocks, practice exercises, and assessments.",
      "Describe the visual layout ('layout_description') so an AI painter can render the FULL page (text + visuals) as a single image."
    ],
    style,
    `COURSE CONTEXT:\n${courseContext}\n\nCreate content that is pedagogically sound and matches the style.`
  );
};