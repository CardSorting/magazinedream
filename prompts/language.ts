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
    imagePromptModifier: "Style: Educational textbook illustration, clean vector art, infographic style, white background, clear visual communication, instructional."
  },
  immersive_story: {
    id: 'immersive_story',
    name: 'Immersive Story',
    description: 'Learn through narrative context and dialogue.',
    visualPreviewColor: 'bg-green-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Friendly guide, narrative-driven.\nLEARNING MODE: Immersion light, context-first.\nPRACTICE EMPHASIS: Recognition and comprehension.\nVISUAL STYLE: Storybook scenes, contextual illustrations.`,
    imagePromptModifier: "Style: Digital painting, warm lighting, narrative scene, engaging characters, contextual background, soft colors, inviting."
  },
  travel_guide: {
    id: 'travel_guide',
    name: 'Travel Survival',
    description: 'Practical phrases, cultural notes, situational learning.',
    visualPreviewColor: 'bg-orange-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Helpful coach, practical.\nLEARNING MODE: Example first, situational.\nPRACTICE EMPHASIS: Production (Speaking).\nVISUAL STYLE: Travel photography style, cultural landmarks.`,
    imagePromptModifier: "Style: Travel photography, bright natural light, cultural landmark background, street scene, vibrant colors, photorealistic."
  },
  gamified: {
    id: 'gamified',
    name: 'Gamified Pop',
    description: 'Short bursts, quizzes, high energy, visual rewards.',
    visualPreviewColor: 'bg-purple-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Playful coach, energetic.\nLEARNING MODE: Guided discovery.\nPRACTICE EMPHASIS: Recognition (Quick drills).\nVISUAL STYLE: 3D cute mascots, bright pop colors, game UI elements.`,
    imagePromptModifier: "Style: 3D render, cute mascot character, bright pop colors, rounded shapes, gamified UI elements, cheerful, app icon aesthetic."
  }
};

export const getLanguageStyleById = (id: LanguageStyleId): PublicationStyle => {
  return LANGUAGE_STYLES[id] || LANGUAGE_STYLES.textbook;
};

// --- SCHEMA ---

export const LANGUAGE_SCHEMA = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "AILanguageLearningArtifact",
  "description": "A finished educational artifact for teaching and learning a language.",
  "type": "object",
  "required": [
    "metadata",
    "pedagogical_style",
    "learning_objectives",
    "units"
  ],
  "additionalProperties": false,

  "properties": {
    "metadata": {
      "type": "object",
      "required": [
        "title",
        "target_language",
        "source_language",
        "proficiency_level",
        "intended_audience",
        "estimated_duration"
      ],
      "properties": {
        "title": { "type": "string" },
        "target_language": { "type": "string" },
        "source_language": { "type": "string" },
        "proficiency_level": { "type": "string" },
        "intended_audience": { "type": "string" },
        "estimated_duration": { "type": "string" }
      }
    },

    "pedagogical_style": {
      "type": "object",
      "required": ["instructional_voice", "learning_mode", "cognitive_load", "practice_emphasis", "style_locked"],
      "properties": {
        "instructional_voice": { "type": "string" },
        "learning_mode": { "type": "string" },
        "cognitive_load": { "type": "string" },
        "practice_emphasis": { "type": "string" },
        "style_locked": { "type": "boolean" }
      }
    },

    "learning_objectives": {
      "type": "array",
      "items": { "type": "string" }
    },

    "units": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["unit_number", "unit_title", "unit_goal", "lessons"],
        "properties": {
          "unit_number": { "type": "integer" },
          "unit_title": { "type": "string" },
          "unit_goal": { "type": "string" },
          "lessons": {
            "type": "array",
            "items": {
              "type": "object",
              "required": ["lesson_number", "lesson_title", "lesson_focus", "content_blocks", "practice", "assessment"],
              "properties": {
                "lesson_number": { "type": "integer" },
                "lesson_title": { "type": "string" },
                "lesson_focus": { "type": "string" },
                "content_blocks": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "required": ["block_type", "content"],
                    "properties": {
                      "block_type": { "type": "string" },
                      "content": { "type": "string" }
                    }
                  }
                },
                "practice": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "required": ["exercise_type", "prompt"],
                    "properties": {
                      "exercise_type": { "type": "string" },
                      "prompt": { "type": "string" },
                      "expected_answer": { "type": "string" },
                      "feedback_hint": { "type": "string" }
                    }
                  }
                },
                "assessment": {
                  "type": "object",
                  "required": ["assessment_type", "criteria"],
                  "properties": {
                    "assessment_type": { "type": "string" },
                    "criteria": { "type": "array", "items": { "type": "string" } }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};

// --- SYSTEM PROMPT ---

export const getLanguageSystemPrompt = (styleId: LanguageStyleId): string => {
  const style = getLanguageStyleById(styleId);

  return buildSystemPrompt(
    "Expert Language Pedagogue, Curriculum Designer, and Linguistics Professor",
    [
      "Analyze the 'COURSE METADATA' and 'CURRICULUM MODULES' in the user transcript.",
      "Generate a curriculum where EACH module in the user list corresponds strictly to ONE 'Unit'.",
      "Ensure the content difficulty matches the 'PROFICIENCY LEVEL' exactly.",
      "Adapt the tone to the 'AUDIENCE'."
    ],
    style,
    `- **Strict Adherence**: The user's list of modules is the law. Do not change the order or add extra units not requested.
- **Proficiency Calibration**: 
    - Beginner: Focus on vocabulary, simple sentence structures, and essential phrases.
    - Intermediate: Introduce complex grammar, colloquialisms, and cultural nuance.
    - Advanced: Focus on abstract concepts, native-speed comprehension, and specialized vocabulary.
- **Procedural Logic**: Unit 1 = Module 1 in list. Unit 2 = Module 2, etc.`
  );
};