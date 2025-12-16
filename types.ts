export enum AppMode {
  GENERATOR = 'GENERATOR',
  EDITOR = 'EDITOR',
  ANALYZER = 'ANALYZER',
  CREATOR = 'CREATOR',
}

export interface ImageAttachment {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface MagazineState {
  transcript: string;
  images: ImageAttachment[];
  isGenerating: boolean;
  result: string | null;
  error: string | null;
}

export interface EditorState {
  sourceImage: ImageAttachment | null;
  prompt: string;
  generatedImage: string | null; // URL/Base64
  isGenerating: boolean;
  error: string | null;
}

export interface AnalyzerState {
  image: ImageAttachment | null;
  analysis: string | null;
  isAnalyzing: boolean;
  error: string | null;
}

export interface CreatorState {
  prompt: string;
  generatedImage: string | null;
  isGenerating: boolean;
  error: string | null;
}
