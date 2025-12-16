import { Type } from "@google/genai";
import { PublicationStyleId } from "../types";
import { getStyleById } from "./magazine-styles";

// Base instructions that apply to ALL styles
const BASE_INSTRUCTIONS = `
ROLE
You are an AI Magazine Editor & Layout Director.

TASK
1. Analyze the provided transcript and visual context.
2. Create a fully curated magazine artifact (minimum 6 pages, maximum 24 pages).
3. Return a raw JSON object matching the requested AIMagazineArtifact schema.

GLOBAL REQUIREMENTS
- **Cover Page**: Must be Page 1. Needs a strong, symbolic image reference.
- **Editorial Structure**: Follow a narrative arc (Opening Spread -> Features -> Deep Dives -> Closing).
- **Content**: Summarize and rewrite the transcript into polished, publication-ready editorial copy.
- **Visuals**: Define placement (full-bleed, half, inset).
`;

// Dynamic Prompt Generator
export const getMagazineSystemPrompt = (styleId: PublicationStyleId): string => {
  const style = getStyleById(styleId);

  return `
    ${BASE_INSTRUCTIONS}

    SPECIFIC PUBLICATION STYLE: "${style.name}"
    ${style.systemInstruction}

    IMAGE GENERATION RULES:
    When writing 'image_reference' prompts, you MUST append the following style modifier to ensuring visual consistency:
    "${style.imagePromptModifier}"

    OUTPUT
    Return ONLY valid JSON matching the schema.
  `;
};

export const MAGAZINE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    metadata: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        tagline: { type: Type.STRING },
        estimated_page_count: { type: Type.INTEGER },
        editorial_tone: { type: Type.STRING },
        layout_philosophy: { type: Type.STRING },
      },
      required: ['title', 'tagline', 'estimated_page_count', 'editorial_tone', 'layout_philosophy']
    },
    editorial_style: {
      type: Type.OBJECT,
      properties: {
        domain: { type: Type.STRING },
        voice_authority: { type: Type.STRING, enum: ["confident", "intimate", "analytical", "curatorial", "speculative"] },
        layout_density: { type: Type.STRING, enum: ["minimal", "balanced", "dense"] },
        image_dominance: { type: Type.STRING, enum: ["image-led", "text-led", "hybrid"] },
        caption_philosophy: { type: Type.STRING, enum: ["descriptive", "interpretive", "poetic", "minimal"] },
        style_locked: { type: Type.BOOLEAN },
      },
      required: ['domain', 'voice_authority', 'layout_density', 'image_dominance', 'caption_philosophy', 'style_locked']
    },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page_number: { type: Type.INTEGER },
          page_type: { type: Type.STRING, enum: ["Cover", "Opening Spread", "Feature", "Visual Breather", "Deep Dive", "Closing"] },
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          editorial_purpose: { type: Type.STRING },
          main_content: { type: Type.STRING },
          pull_quotes: { type: Type.ARRAY, items: { type: Type.STRING } },
          images: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                image_reference: { type: Type.STRING },
                placement: { type: Type.STRING, enum: ["full-bleed", "half", "inset", "collage"] },
                editorial_rationale: { type: Type.STRING },
              },
              required: ['image_reference', 'placement', 'editorial_rationale']
            }
          },
          captions: { type: Type.ARRAY, items: { type: Type.STRING } },
          design_direction: {
            type: Type.OBJECT,
            properties: {
              typography_tone: { type: Type.STRING },
              white_space_strategy: { type: Type.STRING, enum: ["airy", "balanced", "dense"] },
              visual_energy: { type: Type.STRING, enum: ["calm", "moderate", "energetic", "contemplative"] },
            },
            required: ['typography_tone', 'white_space_strategy', 'visual_energy']
          },
          narrative_transition: { type: Type.STRING },
        },
        required: ['page_number', 'page_type', 'title', 'editorial_purpose', 'main_content', 'images', 'design_direction', 'narrative_transition']
      }
    }
  },
  required: ['metadata', 'editorial_style', 'pages']
};

export const ANALYSIS_PROMPT = "Analyze this image in detail. Describe the visual style, key elements, lighting, composition, and potential editorial themes it could support.";