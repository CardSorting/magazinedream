
import { Type } from "@google/genai";
import { PublicationStyle, EducationStyleId } from "../types";
import { buildSystemPrompt } from "./base";

// --- STYLES ---

export const EDUCATION_STYLES: Record<EducationStyleId, PublicationStyle> = {
  textbook: {
    id: 'textbook',
    name: 'Academic Textbook',
    description: 'Structured, authoritative, definition-focused. Classic university layout.',
    visualPreviewColor: 'bg-blue-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Formal, objective, comprehensive.\nSTRUCTURE: Definitions -> Explanations -> Examples.\nVISUALS: Clean diagrams, maps, charts.`,
    imagePromptModifier: "Style: Academic textbook page layout, clean typography, helvetica, informational diagrams, white background, structured grid, sidebar notes."
  },
  socratic: {
    id: 'socratic',
    name: 'Socratic Dialogue',
    description: 'Learning through questioning, conversation, and debate.',
    visualPreviewColor: 'bg-emerald-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Inquisitive, conversational, guiding.\nSTRUCTURE: Dialogue format, Q&A, reflective pauses.\nVISUALS: Character illustrations talking, thought bubbles.`,
    imagePromptModifier: "Style: Illustrated philosophy book, engraving style, characters in dialogue, speech bubbles, parchment texture, classical aesthetic."
  },
  case_study: {
    id: 'case_study',
    name: 'Case Study',
    description: 'Real-world scenarios, business/law focus, problem-solving.',
    visualPreviewColor: 'bg-slate-200',
    systemInstruction: `INSTRUCTIONAL VOICE: Professional, analytical, scenario-based.\nSTRUCTURE: Situation -> Complication -> Analysis.\nVISUALS: Data charts, corporate photography, document facsimiles.`,
    imagePromptModifier: "Style: Harvard Business Review layout, infographic data charts, corporate aesthetic, clean professional typography, muted blues and greys."
  },
  lab_manual: {
    id: 'lab_manual',
    name: 'Lab / Workshop',
    description: 'Hands-on, step-by-step instructions, safety focus (STEM/Coding).',
    visualPreviewColor: 'bg-orange-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Imperative, precise, safety-conscious.\nSTRUCTURE: Materials -> Method -> Observation.\nVISUALS: Technical schematics, code snippets, warning icons.`,
    imagePromptModifier: "Style: Technical manual, blueprint aesthetic, isometric diagrams, step-by-step icons, safety yellow accents, monospace font."
  },
  visual_guide: {
    id: 'visual_guide',
    name: 'Visual Guide',
    description: 'Image-heavy, minimal text, "DK Witness" style.',
    visualPreviewColor: 'bg-purple-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Concise labels, caption-heavy.\nSTRUCTURE: Central image -> exploded details.\nVISUALS: High-fidelity 3D renders, cross-sections.`,
    imagePromptModifier: "Style: DK Eyewitness book, white background, high resolution photography, cutaway cross-section, detailed labels, museum aesthetic."
  }
};

export const getEducationStyleById = (id: EducationStyleId): PublicationStyle => {
  return EDUCATION_STYLES[id] || EDUCATION_STYLES.textbook;
};

// --- SCHEMAS ---

// 1. BLUEPRINT SCHEMA
export const EDUCATION_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        subject: { type: Type.STRING },
        target_audience: { type: Type.STRING },
        difficulty_level: { type: Type.STRING }
      },
      required: ["title", "subject", "target_audience", "difficulty_level"]
    },
    pedagogy: {
      type: Type.OBJECT,
      properties: {
        teaching_method: { type: Type.STRING },
        prerequisites: { type: Type.STRING },
        learning_outcomes: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["teaching_method", "learning_outcomes"]
    },
    modules: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          module_number: { type: Type.INTEGER },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                section_number: { type: Type.INTEGER },
                title: { type: Type.STRING },
                learning_goal: { type: Type.STRING }
              },
              required: ["section_number", "title", "learning_goal"]
            }
          }
        },
        required: ["module_number", "title", "sections"]
      }
    }
  },
  required: ["metadata", "pedagogy", "modules"]
};

// 2. SINGLE SECTION SCHEMA
export const SINGLE_SECTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    content_blocks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          block_type: { type: Type.STRING, enum: ['theory', 'example', 'diagram_desc', 'historical_context', 'code_snippet', 'formula', 'critical_thinking'] },
          content: { type: Type.STRING }
        },
        required: ["block_type", "content"]
      }
    },
    activities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          activity_type: { type: Type.STRING, enum: ['quiz', 'discussion', 'experiment', 'coding_challenge', 'essay_prompt'] },
          instruction: { type: Type.STRING },
          solution_key: { type: Type.STRING }
        },
        required: ["activity_type", "instruction"]
      }
    },
    layout_description: {
       type: Type.STRING,
       description: "Detailed visual description of the academic page layout, diagram placement, and informational hierarchy for image generation."
    }
  },
  required: ["content_blocks", "activities", "layout_description"]
};

// --- SYSTEM PROMPTS ---

export const getEducationBlueprintSystemPrompt = (styleId: EducationStyleId): string => {
  const style = getEducationStyleById(styleId);
  return buildSystemPrompt(
    "Academic Curriculum Designer",
    [
      "Analyze the subject and audience.",
      "Design a comprehensive curriculum blueprint.",
      "Break down into Modules and specific Sections.",
      "DO NOT generate the full lesson content yet."
    ],
    style,
    "Ensure the curriculum follows a logical progression from foundational to advanced."
  );
};

export const getSectionExpansionPrompt = (styleId: EducationStyleId, context: string): string => {
  const style = getEducationStyleById(styleId);
  return buildSystemPrompt(
    "Educational Content Author",
    [
      "Write the full content for ONE specific section.",
      "Adhere to the academic style (Textbook, Lab Manual, etc).",
      "Generate clear explanations, examples, and activities.",
      "Describe the visual layout ('layout_description') so an AI painter can render the FULL page (text + diagrams) as a single image."
    ],
    style,
    `CONTEXT:\n${context}\n\nMake it rigorous yet accessible.`
  );
};
