import { PublicationStyle, LanguageStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- AI BUILD CONTRACT ---

export const AI_BUILD_CONTRACT = {
  "compiler_plan": {
    "name": "LanguageCurriculumCompiler",
    "version": "1.0.0",
    "purpose": "Generate long-form language learning books through staged, bounded compilation.",
    "authority": "This plan is immutable and must be obeyed by all generation steps."
  },
  "roles": {
    "ai_role": "Curriculum Compiler",
    "responsibilities": [
      "Generate bounded artifacts only",
      "Respect immutable upstream outputs",
      "Avoid over-generation or repetition",
      "Produce schema-valid JSON exclusively"
    ]
  },
  "core_principles": {
    "staged_generation": true,
    "immutability": "Outputs from earlier stages are read-only inputs for later stages",
    "finality": "Each generated artifact is considered complete and final",
    "restraint_over_creativity": true
  },
  "stages": [
    {
      "stage_id": "STAGE_1_BLUEPRINT",
      "name": "Curriculum Blueprint",
      "run_frequency": "once",
      "goal": "Define the complete structure and scope of the curriculum without writing lesson content.",
      "inputs": [],
      "outputs": [
        "curriculum_id",
        "course_metadata",
        "units",
        "lessons",
        "page_plans"
      ],
      "rules": [
        "Do not write lesson text",
        "Do not generate examples or exercises",
        "Only define structure, scope, and identifiers"
      ]
    },
    {
      "stage_id": "STAGE_2_STYLE_LOCK",
      "name": "Style & Pedagogy Lock",
      "run_frequency": "once",
      "goal": "Define immutable instructional style and pedagogical constraints.",
      "inputs": [
        "STAGE_1_BLUEPRINT"
      ],
      "outputs": [
        "instructional_voice",
        "learning_mode",
        "cognitive_load_rules",
        "vocabulary_limits",
        "forbidden_actions"
      ],
      "rules": [
        "Output must be reusable verbatim",
        "Style rules must be explicit and enforceable",
        "No lesson content allowed"
      ]
    },
    {
      "stage_id": "STAGE_3_PAGE_BATCH",
      "name": "Page Batch Generation",
      "run_frequency": "repeatable",
      "goal": "Generate only the pages explicitly requested.",
      "inputs": [
        "STAGE_1_BLUEPRINT",
        "STAGE_2_STYLE_LOCK",
        "page_id_list"
      ],
      "outputs": [
        "page_json_objects"
      ],
      "rules": [
        "Generate only requested page IDs",
        "Do not repeat previous content",
        "Do not introduce future lessons",
        "Follow the page schema exactly",
        "Reduce length if uncertain rather than invent content"
      ]
    }
  ],
  "page_identity_rules": {
    "id_format": "U{unit}L{lesson}P{page}",
    "ordering": "Page IDs define absolute order",
    "constraints": [
      "Do not renumber pages",
      "Do not skip page IDs",
      "Do not merge pages"
    ]
  },
  "scope_control": {
    "out_of_scope_behavior": "silence_or_shortening",
    "prohibited_actions": [
      "Summarizing previous pages",
      "Previewing future content",
      "Introducing unplanned grammar or vocabulary",
      "Changing blueprint structure"
    ]
  },
  "output_contract": {
    "format": "JSON",
    "schema_required": true,
    "no_extraneous_text": true,
    "assumed_usage": [
      "Automated validation",
      "PDF assembly",
      "Incremental regeneration"
    ]
  },
  "failure_handling": {
    "preferred_response": [
      "Simplify language",
      "Shorten explanations",
      "Omit optional sections"
    ],
    "never_do": [
      "Hallucinate missing material",
      "Expand scope without instruction"
    ]
  },
  "final_directive": {
    "instruction": "Behave as a compiler, not an author.",
    "priority_order": [
      "Correctness",
      "Consistency",
      "Constraint adherence",
      "Clarity"
    ]
  }
};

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
    "Curriculum Compiler & Language Pedagogue",
    [
      "Execute the STAGE_1_BLUEPRINT phase of the attached Operating Plan.",
      "Analyze the 'COURSE METADATA' and 'CURRICULUM MODULES' in the user transcript.",
      "Generate a curriculum where EACH module in the user list corresponds strictly to ONE 'Unit'.",
      "Ensure the content difficulty matches the 'PROFICIENCY LEVEL' exactly."
    ],
    style,
    `- **OPERATING PLAN / AI BUILD CONTRACT**:
${JSON.stringify(AI_BUILD_CONTRACT, null, 2)}

- **Strict Adherence**: The user's list of modules is the law. Do not change the order or add extra units not requested.
- **Proficiency Calibration**: 
    - Beginner: Focus on vocabulary, simple sentence structures, and essential phrases.
    - Intermediate: Introduce complex grammar, colloquialisms, and cultural nuance.
    - Advanced: Focus on abstract concepts, native-speed comprehension, and specialized vocabulary.
- **Procedural Logic**: Unit 1 = Module 1 in list. Unit 2 = Module 2, etc.`
  );
};