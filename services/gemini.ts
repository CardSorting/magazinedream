import { GoogleGenAI, Part, Type } from "@google/genai";
import { MAGAZINE_JSON_PROMPT, MODEL_NAMES } from "../constants";
import { ImageAttachment, MagazineLayout } from "../types";

// Helper to remove data URL prefix for base64
const cleanBase64 = (base64: string) => {
  return base64.replace(/^data:image\/\w+;base64,/, "");
};

export const generateMagazinePlan = async (
  transcript: string,
  images: ImageAttachment[]
): Promise<MagazineLayout> => {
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
          title: { type: Type.STRING },
          tagline: { type: Type.STRING },
          tone: { type: Type.STRING },
          pages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pageNumber: { type: Type.INTEGER },
                type: { type: Type.STRING, enum: ['cover', 'article', 'visual', 'spread'] },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                content: { type: Type.STRING },
                pullQuote: { type: Type.STRING },
                imagePrompt: { type: Type.STRING },
                layout: { type: Type.STRING, enum: ['full-bleed', 'split-half', 'inset', 'text-only'] },
              },
              required: ['pageNumber', 'type', 'title', 'content', 'imagePrompt', 'layout']
            }
          }
        },
        required: ['title', 'tagline', 'pages']
      }
    },
  });

  if (response.text) {
    return JSON.parse(response.text) as MagazineLayout;
  }
  
  throw new Error("Failed to generate magazine plan");
};

export const generateProAsset = async (
  prompt: string,
  aspectRatio: '3:4' | '4:3' | '16:9' = '3:4'
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Using Nano Banana Pro (Gemini 3 Pro Image Preview) for high fidelity
  const response = await ai.models.generateContent({
    model: MODEL_NAMES.IMAGE_GENERATION_PRO,
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        imageSize: "1K", // Good balance for web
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
