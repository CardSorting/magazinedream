import { GoogleGenAI, Part } from "@google/genai";
import { MODEL_NAMES } from "../constants";
import { ImageAttachment, MagazineArtifact, PublicationStyleId } from "../types";
import { cleanBase64 } from "../lib/file-utils";
import { getMagazineSystemPrompt, MAGAZINE_SCHEMA, ANALYSIS_PROMPT } from "../prompts";

export const generateMagazinePlan = async (
  transcript: string,
  images: ImageAttachment[],
  styleId: PublicationStyleId
): Promise<MagazineArtifact> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const imageParts: Part[] = images.map((img) => ({
    inlineData: {
      data: cleanBase64(img.base64),
      mimeType: img.mimeType,
    },
  }));

  const textPart: Part = {
    text: `TRANSCRIPT:\n${transcript}\n\nPlease generate the JSON magazine layout plan using the requested publication style.`,
  };

  const response = await ai.models.generateContent({
    model: MODEL_NAMES.COMPLEX_TASK,
    contents: {
      role: 'user',
      parts: [...imageParts, textPart],
    },
    config: {
      // Dynamically generate the system prompt based on the selected style
      systemInstruction: getMagazineSystemPrompt(styleId),
      responseMimeType: "application/json",
      responseSchema: MAGAZINE_SCHEMA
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
          text: ANALYSIS_PROMPT,
        },
      ],
    },
  });

  return response.text || "No analysis available.";
};