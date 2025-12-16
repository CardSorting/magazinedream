export enum AppMode {
  GENERATOR = 'GENERATOR',
  EDITOR = 'EDITOR',
  ANALYZER = 'ANALYZER',
  CREATOR = 'CREATOR',
}

export type PublicationStyleId = 'modernist' | 'classic' | 'avant_garde' | 'tech_brief';

export interface PublicationStyle {
  id: PublicationStyleId;
  name: string;
  description: string;
  visualPreviewColor: string;
  systemInstruction: string;
  imagePromptModifier: string; // Appended to image prompts to enforce visual consistency
}

export interface ImageAttachment {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface PageImage {
  image_reference: string;
  placement: 'full-bleed' | 'half' | 'inset' | 'collage';
  editorial_rationale: string;
}

export interface DesignDirection {
  typography_tone: string;
  white_space_strategy: 'airy' | 'balanced' | 'dense';
  visual_energy: 'calm' | 'moderate' | 'energetic' | 'contemplative';
}

export interface MagazinePage {
  page_number: number;
  page_type: 'Cover' | 'Opening Spread' | 'Feature' | 'Visual Breather' | 'Deep Dive' | 'Closing';
  title: string;
  subtitle?: string;
  editorial_purpose: string;
  main_content: string;
  pull_quotes?: string[];
  images: PageImage[];
  captions?: string[];
  design_direction: DesignDirection;
  narrative_transition: string;
  
  // UI State Properties
  generatedImageUrl?: string;
  isGeneratingImage?: boolean;
}

export interface MagazineMetadata {
  title: string;
  tagline: string;
  estimated_page_count: number;
  editorial_tone: string;
  layout_philosophy: string;
}

export interface EditorialStyle {
  domain: string;
  voice_authority: 'confident' | 'intimate' | 'analytical' | 'curatorial' | 'speculative';
  layout_density: 'minimal' | 'balanced' | 'dense';
  image_dominance: 'image-led' | 'text-led' | 'hybrid';
  caption_philosophy: 'descriptive' | 'interpretive' | 'poetic' | 'minimal';
  style_locked: boolean;
}

export interface MagazineArtifact {
  metadata: MagazineMetadata;
  editorial_style: EditorialStyle;
  pages: MagazinePage[];
}

export interface MagazineState {
  transcript: string;
  images: ImageAttachment[];
  selectedStyleId: PublicationStyleId;
  isGeneratingPlan: boolean;
  layout: MagazineArtifact | null;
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