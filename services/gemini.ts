import { GoogleGenAI, Part, Type } from "@google/genai";
import { MAGAZINE_JSON_PROMPT, MODEL_NAMES } from "../constants";
import { ImageAttachment, MagazineArtifact } from "../types";

// Helper to remove data URL prefix for base64
const cleanBase64 = (base64: string) => {
  return base64.replace(/^data:image\/\w+;base64,/, "");
};

export const generateMagazinePlan = async (
  transcript: string,
  images: ImageAttachment[]
): Promise<MagazineArtifact> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // We prioritize the transcript for the structure, but pass images if present
  const imageParts: Part[] = images.map((img) => ({
    inlineData: {
      data: cleanBase64(img.base64),
      mimeType: img.mimeType,
    },
  }));

  const textPart: Part = {
    text: `TRANSCRIPT:\n${transcript}\n\nPlease generate the JSON magazine layout plan.`,
  };

  const response = await ai.models.generateContent({
    model: MODEL_NAMES.COMPLEX_TASK,
    contents: {
      role: 'user',
      parts: [...imageParts, textPart],
    },
    config: {
      systemInstruction: MAGAZINE_JSON_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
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
      }
    },
  });

  if (response.text) {
    return JSON.parse(response.text) as MagazineArtifact;
  }
  
  throw new Error("Failed to generate magazine plan");
};

export const generateProAsset = async (
  prompt: string,
  aspectRatio: '3:4' | '4:3' | '16:9' = '3:4'
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const response = await ai.models.generateContent({
    model: MODEL_NAMES.IMAGE_GENERATION_PRO,
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        imageSize: "1K", 
        aspectRatio: aspectRatio, 
      },
    },
  });

  for (const candidate of response.candidates || []) {
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }

  throw new Error("No image generated.");
};

export const editImageWithPrompt = async (
  sourceImage: ImageAttachment,
  prompt: string
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const response = await ai.models.generateContent({
    model: MODEL_NAMES.IMAGE_EDITING,
    contents: {
      parts: [
        {
          inlineData: {
            data: cleanBase64(sourceImage.base64),
            mimeType: sourceImage.mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
  });

  for (const candidate of response.candidates || []) {
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }
  
  throw new Error("No image generated.");
};

export const generateImageFromPrompt = async (
  prompt: string
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const response = await ai.models.generateContent({
    model: MODEL_NAMES.IMAGE_GENERATION,
    contents: {
      parts: [
        {
          text: prompt,
        },
      ],
    },
  });

  for (const candidate of response.candidates || []) {
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }

  throw new Error("No image generated.");
};

export const analyzeImageContent = async (
  image: ImageAttachment
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const response = await ai.models.generateContent({
    model: MODEL_NAMES.IMAGE_ANALYSIS,
    contents: {
      parts: [
        {
          inlineData: {
            data: cleanBase64(image.base64),
            mimeType: image.mimeType,
          },
        },
        {
          text: "Analyze this image in detail. Describe the visual style, key elements, lighting, composition, and potential editorial themes it could support.",
        },
      ],
    },
  });

  return response.text || "No analysis available.";
};