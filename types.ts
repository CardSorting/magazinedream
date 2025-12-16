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

export interface MagazinePage {
  pageNumber: number;
  type: 'cover' | 'article' | 'visual' | 'spread';
  title: string;
  subtitle?: string;
  content: string;
  pullQuote?: string;
  imagePrompt: string; // The prompt for the AI image generator
  layout: 'full-bleed' | 'split-half' | 'inset' | 'text-only';
  generatedImageUrl?: string; // populated after generation
  isGeneratingImage?: boolean;
}

export interface MagazineLayout {
  title: string;
  tagline: string;
  tone: string;
  pages: MagazinePage[];
}

export interface MagazineState {
  transcript: string;
  images: ImageAttachment[];
  isGeneratingPlan: boolean;
  layout: MagazineLayout | null;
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
