
import { GoogleGenAI, Part } from "@google/genai";
import { MODEL_NAMES } from "../constants";
import { ImageAttachment, ComicArtifact, MagazineArtifact, PublicationStyle } from "../types";
import { cleanBase64 } from "../lib/file-utils";
import { ANALYSIS_PROMPT } from "../prompts";
import { AsyncQueue } from "../lib/queue";

// Initialize a queue for image generation tasks to ensure sequential processing
// and avoid hitting concurrency rate limits for image models.
const imageQueue = new AsyncQueue(1);

// Helper for exponential backoff retries to handle transient errors or timeouts
const withRetry = async <T>(fn: () => Promise<T>, retries = 2, delay = 2000): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    if (retries > 0) {
      console.warn(`Gemini API Request failed. Retrying in ${delay}ms...`, error.message);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

/**
 * GENERIC LAYOUT GENERATOR
 * Handles both Comic and Magazine plan generation by accepting dynamic schemas and prompts.
 */
export const generateStructuredLayout = async <T>(
  transcript: string,
  images: ImageAttachment[],
  systemInstruction: string,
  schema: any,
  contextLabel: string = "CONTENT"
): Promise<T> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const imageParts: Part[] = images.map((img) => ({
      inlineData: {
        data: cleanBase64(img.base64),
        mimeType: img.mimeType,
      },
    }));

    const textPart: Part = {
      text: `${contextLabel}:\n${transcript}\n\nPlease generate the JSON layout plan.`,
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAMES.COMPLEX_TASK,
      contents: {
        role: 'user',
        parts: [...imageParts, textPart],
      },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: schema
      },
    });

    if (response.text) {
      // Sanitize: Remove markdown code blocks if present
      const jsonString = response.text.replace(/```json\n?|```/g, '').trim();
      try {
        return JSON.parse(jsonString) as T;
      } catch (e) {
        console.error("JSON Parse Error", e);
        throw new Error("Received malformed JSON from AI");
      }
    }
    
    throw new Error("Failed to generate layout plan");
  });
};

/**
 * GENERIC VISUAL ASSET GENERATOR
 * Handles both Comic Panels and Magazine Imagery.
 */
export const generateVisualAsset = async (
  prompt: string,
  styleModifier: string = "",
  aspectRatio: '1:1' | '3:4' | '4:3' | '16:9' | '9:16' = '1:1'
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  // Queue image generation to prevent overwhelming the model/browser
  return imageQueue.add(() => withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Combine specific prompt with style modifier
    const fullPrompt = styleModifier ? `${prompt}. ${styleModifier}` : prompt;

    const response = await ai.models.generateContent({
      model: MODEL_NAMES.IMAGE_GENERATION_PRO,
      contents: {
        parts: [{ text: fullPrompt }],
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
  }));
};

export const editImageWithPrompt = async (
  sourceImage: ImageAttachment,
  prompt: string
): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  return imageQueue.add(() => withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: MODEL_NAMES.IMAGE_EDITING,
      contents: {
        parts: [
          { inlineData: { data: cleanBase64(sourceImage.base64), mimeType: sourceImage.mimeType } },
          { text: prompt },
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
  }));
};

export const generateImageFromPrompt = async (prompt: string): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");

  return imageQueue.add(() => withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: MODEL_NAMES.IMAGE_GENERATION,
      contents: { parts: [{ text: prompt }] },
    });
    for (const candidate of response.candidates || []) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No image generated.");
  }));
};

export const analyzeImageContent = async (image: ImageAttachment): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing");
  
  // Analysis is less intensive, standard retry is sufficient
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: MODEL_NAMES.IMAGE_ANALYSIS,
      contents: {
        parts: [
          { inlineData: { data: cleanBase64(image.base64), mimeType: image.mimeType } },
          { text: ANALYSIS_PROMPT },
        ],
      },
    });
    return response.text || "No analysis available.";
  });
};
