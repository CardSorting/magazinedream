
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
    imagePromptModifier: "Style: Educational diagram, clean vector lines, white background, textbook illustration, schematic, clear labels."
  },
  socratic: {
    id: 'socratic',
    name: 'Socratic Dialogue',
    description: 'Learning through questioning, conversation, and debate.',
    visualPreviewColor: 'bg-emerald-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Inquisitive, conversational, guiding.\nSTRUCTURE: Dialogue format, Q&A, reflective pauses.\nVISUALS: Character illustrations talking, thought bubbles.`,
    imagePromptModifier: "Style: Classical engraving style illustration, philosophical scene, etching, black and white, highly detailed, white background."
  },
  case_study: {
    id: 'case_study',
    name: 'Case Study',
    description: 'Real-world scenarios, business/law focus, problem-solving.',
    visualPreviewColor: 'bg-slate-200',
    systemInstruction: `INSTRUCTIONAL VOICE: Professional, analytical, scenario-based.\nSTRUCTURE: Situation -> Complication -> Analysis.\nVISUALS: Data charts, corporate photography, document facsimiles.`,
    imagePromptModifier: "Style: Business infographic, data chart, clean professional visualization, corporate colors, white background, presentation quality."
  },
  lab_manual: {
    id: 'lab_manual',
    name: 'Lab / Workshop',
    description: 'Hands-on, step-by-step instructions, safety focus (STEM/Coding).',
    visualPreviewColor: 'bg-orange-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Imperative, precise, safety-conscious.\nSTRUCTURE: Materials -> Method -> Observation.\nVISUALS: Technical schematics, code snippets, warning icons.`,
    imagePromptModifier: "Style: Technical schematic, blueprint diagram, white background, precise line art, engineering drawing, clear instructional visual."
  },
  visual_guide: {
    id: 'visual_guide',
    name: 'Visual Guide',
    description: 'Image-heavy, minimal text, "DK Witness" style.',
    visualPreviewColor: 'bg-purple-100',
    systemInstruction: `INSTRUCTIONAL VOICE: Concise labels, caption-heavy.\nSTRUCTURE: Central image -> exploded details.\nVISUALS: High-fidelity 3D renders, cross-sections.`,
    imagePromptModifier: "Style: Photorealistic cutaway illustration, 3D render, white background, detailed object isolation, scientific visualization."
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
          content: { 
            type: Type.STRING,
            description: "The actual text content. If source material was provided, this must remain verbatim or very close to original."
          }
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
    visual_prompt: {
       type: Type.STRING,
       description: "A detailed description of a specific scientific diagram, chart, or historical illustration that clarifies the text. Do NOT describe a full page of text."
    },
    figure_caption: {
      type: Type.STRING,
      description: "A caption for the generated figure (e.g., 'Figure 1: Diagram showing...')."
    }
  },
  required: ["content_blocks", "activities", "visual_prompt", "figure_caption"]
};

// --- SYSTEM PROMPTS ---

export const getEducationBlueprintSystemPrompt = (styleId: EducationStyleId): string => {
  const style = getEducationStyleById(styleId);
  return buildSystemPrompt(
    "Academic Curriculum Designer",
    [
      "Analyze the subject, audience, and provided source material.",
      "Design a comprehensive curriculum blueprint.",
      "Break down into Modules and specific Sections.",
      "If source material is provided, structure the blueprint to cover that material efficiently."
    ],
    style,
    "Ensure the curriculum follows a logical progression from foundational to advanced."
  );
};

export const getSectionExpansionPrompt = (styleId: EducationStyleId, context: string): string => {
  const style = getEducationStyleById(styleId);
  return buildSystemPrompt(
    "Academic Editor & Illustrator",
    [
      "You are processing a section of an academic text.",
      "CONTENT PRESERVATION RULE: You MUST output the 'content_blocks' using the text provided in the source material. Do NOT rewrite, summarize, or change the voice. Use the text exactly as provided, splitting it into logical blocks (theory, example, etc.).",
      "If the source text is just a topic, then generate content. BUT if there is actual source text inside '=== BEGIN SOURCE MATERIAL ===', PRESERVE IT.",
      "VISUALIZATION RULE: Create a 'visual_prompt' describing a diagram or illustration that represents the concepts in the text.",
      "ACTIVITIES: Generate 1-2 assessment questions based on the text."
    ],
    style,
    `CONTEXT:\n${context}\n\nREMEMBER: The user wants their original text displayed verbatim, but with a new AI-generated diagram.`
  );
};
