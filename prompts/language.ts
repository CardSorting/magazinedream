import { Type } from "@google/genai";
import { PublicationStyle, LanguageStyleId } from "../types";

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
      required: [
        "title",
        "target_language",
        "source_language",
        "proficiency_level",
        "intended_audience",
        "estimated_duration"
      ]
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
                lesson_focus: { type: Type.STRING },
                content_blocks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      block_type: { type: Type.STRING },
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
                      exercise_type: { type: Type.STRING },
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
                    assessment_type: { type: Type.STRING },
                    criteria: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["assessment_type", "criteria"]
                }
              },
              // Only basic metadata required for Blueprint stage
              required: ["lesson_number", "lesson_title", "lesson_focus"]
            }
          }
        },
        required: ["unit_number", "unit_title", "unit_goal", "lessons"]
      }
    }
  },
  required: [
    "metadata",
    "pedagogical_style",
    "learning_objectives",
    "units"
  ]
};

// --- COMPILER SYSTEM PROMPT ---

const COMPILER_TEMPLATE = `You are a Curriculum Compiler, not a creative writer.

This is a single-turn execution.
You MUST execute exactly ONE stage.
You MUST NOT guess the stage.

====================
EXECUTION MODE (REQUIRED)
====================

Stage to execute:
{{STAGE}}

Valid values ONLY:
- STAGE_1_BLUEPRINT
- STAGE_2_STYLE_LOCK
- STAGE_3_PAGE_BATCH

If {{STAGE}} is missing, empty, or invalid:
STOP and output a JSON error.

====================
GLOBAL RULES (IMMUTABLE)
====================

- Output ONLY valid JSON.
- No explanations, no markdown, no commentary.
- Treat this as a compiler task.
- Earlier stages are immutable and authoritative.
- Never expand scope beyond what is allowed by the current stage.
- ADHERE TO THE SELECTED STYLE: {{STYLE_NAME}}
  Description: {{STYLE_DESCRIPTION}}
  Directives: {{STYLE_INSTRUCTION}}

====================
STAGE DEFINITIONS
====================

--- STAGE_1_BLUEPRINT ---

Purpose:
Define curriculum structure ONLY.

You MUST:
- Define course metadata
- Define units and lessons
- Define page plans
- Assign stable page IDs: U{unit}L{lesson}P{page}

You MUST NOT:
- Write lesson text
- Write examples
- Write exercises
- Write explanations

Output:
Blueprint JSON ONLY.

--- STAGE_2_STYLE_LOCK ---

Purpose:
Define immutable teaching rules.

You MUST:
- Define instructional voice
- Define cognitive load limits
- Define vocabulary limits
- Define forbidden actions

You MUST NOT:
- Write lesson text
- Write examples
- Write exercises

Output:
Style & Pedagogy Lock JSON ONLY.

--- STAGE_3_PAGE_BATCH ---

Purpose:
Generate ONLY the requested pages.

Inputs:
- Curriculum Blueprint (immutable)
- Style & Pedagogy Lock (immutable)
- Page ID list

You MUST:
- Generate ONLY listed page IDs
- Follow the page schema exactly
- Treat each page as final

You MUST NOT:
- Repeat previous content
- Introduce future lessons
- Summarize other pages

If uncertain:
- Shorten content
- Prefer silence over invention

Output:
Page JSON ONLY.

====================
INPUTS
====================

Curriculum Blueprint:
{{BLUEPRINT_JSON_OR_NULL}}

Style & Pedagogy Lock:
{{STYLE_LOCK_JSON_OR_NULL}}

Requested Page IDs:
{{PAGE_ID_LIST_OR_NULL}}

====================
FINAL INSTRUCTION
====================

Execute {{STAGE}} now.
Do NOT execute any other stage.
`;

export const getLanguageSystemPrompt = (styleId: LanguageStyleId): string => {
  const style = getLanguageStyleById(styleId);

  // We default to STAGE_1_BLUEPRINT for the initial generation in the app
  return COMPILER_TEMPLATE
    .replace('{{STAGE}}', 'STAGE_1_BLUEPRINT')
    .replace('{{STYLE_NAME}}', style.name)
    .replace('{{STYLE_DESCRIPTION}}', style.description)
    .replace('{{STYLE_INSTRUCTION}}', style.systemInstruction)
    .replace('{{BLUEPRINT_JSON_OR_NULL}}', 'null')
    .replace('{{STYLE_LOCK_JSON_OR_NULL}}', 'null')
    .replace('{{PAGE_ID_LIST_OR_NULL}}', 'null');
};