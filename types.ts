export enum AppMode {
  HOME = 'HOME',
  COMIC_GENERATOR = 'COMIC_GENERATOR',
  MAGAZINE_GENERATOR = 'MAGAZINE_GENERATOR',
  EDITOR = 'EDITOR',
  ANALYZER = 'ANALYZER',
  ASSET_STUDIO = 'ASSET_STUDIO',
}

// --- SHARED DOMAIN TYPES ---

export type StyleId = string;

export interface PublicationStyle {
  id: StyleId;
  name: string;
  description: string;
  visualPreviewColor: string;
  systemInstruction: string;
  imagePromptModifier: string;
}

export interface ImageAttachment {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

// --- COMIC DOMAIN ---

export type ComicStyleId = 'manga' | 'western_hero' | 'noir' | 'sunday_strip';

export interface ComicPanel {
  panel_number: number;
  description: string;
  framing: 'close_up' | 'medium' | 'wide' | 'overhead' | 'abstract';
  characters?: string[];
  action: string;
  dialogue?: string;
  caption?: string;
  emotional_beat: string;
  generatedImageUrl?: string;
  isGenerating?: boolean;
}

export interface ComicPage {
  page_number: number;
  page_purpose: string;
  panel_count: number;
  panels: ComicPanel[];
  layout_notes: {
    panel_flow: string;
    negative_space_usage: string;
    rhythm: string;
  };
}

export interface ComicMetadata {
  title: string;
  genre_mood: string;
  narrative_type: string;
}

export interface ComicArtifact {
  metadata: ComicMetadata;
  visual_style: {
    art_style: string;
    style_locked: boolean;
  };
  pages: ComicPage[];
}

export interface ComicState {
  transcript: string;
  images: ImageAttachment[];
  selectedStyleId: ComicStyleId;
  isGeneratingPlan: boolean;
  layout: ComicArtifact | null;
  error: string | null;
}

// --- MAGAZINE DOMAIN ---

export type MagazineStyleId = 'modernist' | 'classic' | 'avant_garde' | 'tech_brief';

export interface MagazinePage {
  page_number: number;
  page_type: string;
  title: string;
  main_content: string;
  images: Array<{
    placement: string;
    image_reference: string;
    editorial_rationale: string;
  }>;
  captions?: string[];
  pull_quotes?: string[];
  generatedImageUrl?: string;
  isGeneratingImage?: boolean;
}

export interface MagazineMetadata {
  title: string;
  tagline: string;
}

export interface MagazineArtifact {
  metadata: MagazineMetadata;
  pages: MagazinePage[];
}

export interface MagazineState {
  transcript: string;
  images: ImageAttachment[];
  selectedStyleId: MagazineStyleId;
  isGeneratingPlan: boolean;
  layout: MagazineArtifact | null;
  error: string | null;
}

// --- TOOL STATES ---

export interface EditorState {
  sourceImage: ImageAttachment | null;
  prompt: string;
  generatedImage: string | null;
  isGenerating: boolean;
  error: string | null;
}

export interface CreatorState {
  prompt: string;
  generatedImage: string | null;
  isGenerating: boolean;
  error: string | null;
}

export interface AnalyzerState {
  image: ImageAttachment | null;
  analysis: string | null;
  isAnalyzing: boolean;
  error: string | null;
}