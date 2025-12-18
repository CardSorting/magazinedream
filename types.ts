
export enum AppMode {
  HOME = 'HOME',
  COMIC_GENERATOR = 'COMIC_GENERATOR',
  MAGAZINE_GENERATOR = 'MAGAZINE_GENERATOR',
  STORYBOOK_GENERATOR = 'STORYBOOK_GENERATOR',
  COOKBOOK_GENERATOR = 'COOKBOOK_GENERATOR',
  EDUCATION_GENERATOR = 'EDUCATION_GENERATOR',
  CALENDAR_GENERATOR = 'CALENDAR_GENERATOR',
  COLORING_BOOK_GENERATOR = 'COLORING_BOOK_GENERATOR',
  TAROT_GENERATOR = 'TAROT_GENERATOR',
  POKER_GENERATOR = 'POKER_GENERATOR',
  STICKER_GENERATOR = 'STICKER_GENERATOR',
  PLANNER_GENERATOR = 'PLANNER_GENERATOR',
  MANHWA_GENERATOR = 'MANHWA_GENERATOR',
  MANGA_GENERATOR = 'MANGA_GENERATOR',
  INSTRUCTIONAL_GENERATOR = 'INSTRUCTIONAL_GENERATOR',
  NOVEL_GENERATOR = 'NOVEL_GENERATOR',
  EDITOR = 'EDITOR',
  ANALYZER = 'ANALYZER',
  ASSET_STUDIO = 'ASSET_STUDIO',
}

// ==========================================
// SHARED CORE TYPES
// ==========================================

export type StyleId = string;
export type UrlString = string;
export type Base64String = string;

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
  previewUrl: UrlString;
  base64: Base64String;
  mimeType: string;
}

/**
 * Generic State for all Generative Tools
 * Reduces boilerplate across Comic, Magazine, etc.
 */
export interface GeneratorState<TArtifact, TStyleId extends string> {
  transcript: string;
  images: ImageAttachment[];
  selectedStyleId: TStyleId;
  isGeneratingPlan: boolean;
  layout: TArtifact | null;
  error: string | null;
}

export interface BaseArtifact<TMeta> {
  metadata: TMeta;
}

// ==========================================
// DOMAIN: COMIC
// ==========================================

export type ComicStyleId = 'manga' | 'western_hero' | 'noir' | 'sunday_strip';

export interface ComicPanel {
  panel_number: number;
  description: string;
  framing: 'close_up' | 'medium' | 'wide' | 'overhead' | 'abstract';
  characters?: string[];
  action: string;
  dialogue?: string;
  caption?: string;
  sfx?: string;
  emotional_beat: string;
  generatedImageUrl?: UrlString;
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
  generatedImageUrl?: UrlString;
  isGenerating?: boolean;
}

export interface ComicMetadata {
  title: string;
  genre_mood: string;
  narrative_type: string;
}

export interface ComicArtifact extends BaseArtifact<ComicMetadata> {
  visual_style: {
    art_style: string;
    style_locked: boolean;
  };
  pages: ComicPage[];
}

export type ComicState = GeneratorState<ComicArtifact, ComicStyleId>;

// ==========================================
// DOMAIN: MANGA
// ==========================================

export type MangaStyleId = 'shonen_jump' | 'shojo_sparkle' | 'seinen_gritty' | 'yonkoma_gag';

// Reusing ComicPanel structure as it fits, but wrapped in Manga context
export interface MangaPage {
  page_number: number;
  type: 'story' | 'splash' | 'yonkoma';
  page_purpose: string;
  panels: ComicPanel[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface MangaMetadata {
  title: string;
  demographic: 'Shonen' | 'Shojo' | 'Seinen' | 'Josei';
  theme: string;
}

export interface MangaArtifact extends BaseArtifact<MangaMetadata> {
  pages: MangaPage[];
}

export type MangaState = GeneratorState<MangaArtifact, MangaStyleId>;

// ==========================================
// DOMAIN: MANHWA / WEBTOON
// ==========================================

export type ManhwaStyleId = 'fantasy_leveling' | 'modern_romance' | 'murim_martial' | 'isekai_royal';

export interface ManhwaPanel {
  panel_number: number;
  type: 'establishing' | 'action' | 'reaction' | 'dialogue' | 'cliffhanger';
  description: string;
  dialogue?: string;
  sfx?: string; // Sound effects common in manhwa (e.g., "SWISH", "BAM")
}

export interface ManhwaStrip {
  strip_number: number; // Represents a vertical segment/scroll
  title: string; // e.g. "Episode 1 - The Awakening"
  narrative_beat: string;
  panels: ManhwaPanel[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface ManhwaMetadata {
  title: string;
  genre: string;
  protagonist: string;
  setting: string;
}

export interface ManhwaArtifact extends BaseArtifact<ManhwaMetadata> {
  strips: ManhwaStrip[];
}

export type ManhwaState = GeneratorState<ManhwaArtifact, ManhwaStyleId>;

// ==========================================
// DOMAIN: MAGAZINE
// ==========================================

export type MagazineStyleId = 'modernist' | 'classic' | 'avant_garde' | 'tech_brief';

export interface MagazinePage {
  page_number: number;
  page_type: string;
  title: string;
  main_content: string;
  layout_description?: string;
  images: Array<{
    placement: string;
    image_reference: string;
    editorial_rationale: string;
  }>;
  captions?: string[];
  pull_quotes?: string[];
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface MagazineMetadata {
  title: string;
  tagline: string;
}

export interface MagazineArtifact extends BaseArtifact<MagazineMetadata> {
  pages: MagazinePage[];
}

export type MagazineState = GeneratorState<MagazineArtifact, MagazineStyleId>;

// ==========================================
// DOMAIN: STORYBOOK
// ==========================================

export type StorybookStyleId = 'watercolor' | 'paper_cutout' | 'flat_vector' | 'pencil_sketch';

export interface StorybookPage {
  page_number: number;
  page_purpose: string;
  text: string;
  illustration_description: string;
  emotional_beat: string;
  read_aloud_notes?: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface StorybookMetadata {
  title: string;
  age_range: string;
  theme: string;
}

export interface StorybookArtifact extends BaseArtifact<StorybookMetadata> {
  storybook_style: {
    illustration_style: string;
    color_mood: string;
  };
  pages: StorybookPage[];
}

export type StorybookState = GeneratorState<StorybookArtifact, StorybookStyleId>;

// ==========================================
// DOMAIN: COOKBOOK
// ==========================================

export type CookbookStyleId = 'rustic_homey' | 'minimalist_refined' | 'editorial_studio' | 'playful_modern';

export interface CookbookIngredient {
  item: string;
  quantity?: number;
  unit?: string;
  prep?: string;
  optional?: boolean;
}

export interface CookbookStep {
  step_number: number;
  instruction: string;
  timer_minutes?: number;
  warning?: string;
}

export interface CookbookRecipe {
  recipe_id: string;
  title: string;
  one_line_hook: string;
  headnote_story?: string;
  yield: { quantity: number; unit: string };
  time: { prep_minutes: number; cook_minutes: number; total_minutes: number };
  difficulty: string;
  ingredients: CookbookIngredient[];
  steps: CookbookStep[];
  image_plan?: Array<{ image_reference: string; placement: string; caption?: string }>;
  layout_description?: string; 
  chef_notes?: {
    success_tips: string[];
    common_mistakes: string[];
    substitutions?: string[];
    variations?: string[];
    make_ahead_and_storage?: string;
  };
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface CookbookChapter {
  chapter_number: number;
  title: string;
  chapter_purpose: string;
  recipes: CookbookRecipe[];
}

export interface CookbookMetadata {
  title: string;
  tagline: string;
  cuisine_focus: string;
}

export interface CookbookArtifact extends BaseArtifact<CookbookMetadata> {
  chapters: CookbookChapter[];
}

export type CookbookState = GeneratorState<CookbookArtifact, CookbookStyleId>;

// ==========================================
// DOMAIN: LANGUAGE LEARNING
// ==========================================

export type LanguageStyleId = 'textbook' | 'immersive_story' | 'travel_guide' | 'gamified';

export interface LanguageContentBlock {
  block_type: 'explanation' | 'example' | 'dialogue' | 'visual_hint' | 'pronunciation_guide' | 'cultural_note';
  content: string;
}

export interface LanguageExercise {
  exercise_type: 'multiple_choice' | 'fill_in_blank' | 'translation' | 'matching' | 'speaking_prompt' | 'writing_prompt';
  prompt: string;
  expected_answer?: string;
  feedback_hint?: string;
}

export interface LanguageAssessment {
  assessment_type: 'self_check' | 'quiz' | 'performance_task' | 'reflection';
  criteria: string[];
}

export interface LanguageLesson {
  lesson_number: number;
  lesson_title: string;
  lesson_focus: string;
  content_blocks: LanguageContentBlock[];
  practice: LanguageExercise[];
  assessment?: LanguageAssessment;
  layout_description?: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface LanguageUnit {
  unit_number: number;
  unit_title: string;
  unit_goal: string;
  lessons: LanguageLesson[];
}

export interface LanguageMetadata {
  title: string;
  target_language: string;
  source_language: string;
  proficiency_level: string;
  intended_audience: string;
  estimated_duration: string;
}

export interface LanguageArtifact extends BaseArtifact<LanguageMetadata> {
  pedagogical_style: {
    instructional_voice: string;
    learning_mode: string;
    cognitive_load: string;
    practice_emphasis: string;
    style_locked: boolean;
  };
  learning_objectives: string[];
  units: LanguageUnit[];
}

export type LanguageState = GeneratorState<LanguageArtifact, LanguageStyleId>;

// ==========================================
// DOMAIN: ACADEMIC / EDUCATION
// ==========================================

export type EducationStyleId = 'textbook' | 'socratic' | 'case_study' | 'lab_manual' | 'visual_guide';

export interface EducationContentBlock {
  block_type: 'theory' | 'example' | 'diagram_desc' | 'historical_context' | 'code_snippet' | 'formula' | 'critical_thinking';
  content: string;
}

export interface EducationActivity {
  activity_type: 'quiz' | 'discussion' | 'experiment' | 'coding_challenge' | 'essay_prompt';
  instruction: string;
  solution_key?: string;
}

export interface EducationSection {
  section_number: number;
  title: string;
  learning_goal: string;
  content_blocks: EducationContentBlock[];
  activities: EducationActivity[];
  layout_description?: string; // For image generation
  figure_caption?: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface EducationModule {
  module_number: number;
  title: string;
  description: string;
  sections: EducationSection[];
}

export interface EducationMetadata {
  title: string;
  subject: string;
  target_audience: string;
  difficulty_level: string;
}

export interface EducationArtifact extends BaseArtifact<EducationMetadata> {
  course_overview: string;
  modules: EducationModule[];
}

export type EducationState = GeneratorState<EducationArtifact, EducationStyleId>;

// ==========================================
// DOMAIN: CALENDAR
// ==========================================

export type CalendarStyleId = 'minimalist_clean' | 'nature_photography' | 'art_illustration' | 'corporate_planner';

export interface CalendarEvent {
  date: number; // Day of the month
  title: string;
  type: 'holiday' | 'fun' | 'reminder';
}

export interface CalendarMonth {
  month_number: number; // 1-12
  month_name: string;
  year: number;
  theme_title: string;
  theme_description: string;
  quote?: string;
  featured_events: CalendarEvent[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface CalendarMetadata {
  title: string;
  year: number;
  theme: string;
}

export interface CalendarArtifact extends BaseArtifact<CalendarMetadata> {
  months: CalendarMonth[];
}

export type CalendarState = GeneratorState<CalendarArtifact, CalendarStyleId>;

// ==========================================
// DOMAIN: COLORING BOOK
// ==========================================

export type ColoringBookStyleId = 'mandala' | 'cute_character' | 'geometric_pattern' | 'fantasy_scene';

export interface ColoringBookPage {
  page_number: number;
  title: string;
  description: string;
  complexity: 'simple' | 'moderate' | 'intricate';
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface ColoringBookMetadata {
  title: string;
  target_audience: string;
  theme: string;
}

export interface ColoringBookArtifact extends BaseArtifact<ColoringBookMetadata> {
  pages: ColoringBookPage[];
}

export type ColoringBookState = GeneratorState<ColoringBookArtifact, ColoringBookStyleId>;

// ==========================================
// DOMAIN: TAROT DECK
// ==========================================

export type TarotStyleId = 'classic_rider' | 'art_nouveau' | 'surreal_collage' | 'minimalist_symbol';

export interface TarotCard {
  number: string; // e.g., "0", "XIII", "Ace"
  name: string;   // e.g., "The Fool", "Ace of Cups"
  suit?: string;  // Optional
  visual_description: string;
  meaning_upright: string;
  meaning_reversed: string;
  symbols: string[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface TarotDeckMetadata {
  title: string;
  theme: string;
  intended_use: 'divination' | 'storytelling' | 'art_collection';
}

export interface TarotDeckArtifact extends BaseArtifact<TarotDeckMetadata> {
  cards: TarotCard[];
}

export type TarotState = GeneratorState<TarotDeckArtifact, TarotStyleId>;

// ==========================================
// DOMAIN: POKER DECK
// ==========================================

export type PokerStyleId = 'classic_bicycle' | 'cyber_neon' | 'fantasy_rpg' | 'vintage_western';

export interface PokerCard {
  rank: string; // "A", "K", "Q", "J", "10", etc.
  suit: string; // "Spades", "Hearts", "Diamonds", "Clubs"
  name: string; // "Ace of Spades"
  visual_description: string;
  theme_elements: string[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface PokerDeckMetadata {
  title: string;
  theme: string;
}

export interface PokerDeckArtifact extends BaseArtifact<PokerDeckMetadata> {
  cards: PokerCard[];
}

export type PokerState = GeneratorState<PokerDeckArtifact, PokerStyleId>;

// ==========================================
// DOMAIN: STICKER BOOK
// ==========================================

export type StickerStyleId = 'kawaii_pastel' | 'vintage_travel' | 'holographic_vaporwave' | 'urban_vinyl';

export interface StickerItem {
  description: string;
  complexity: string;
}

export interface StickerPage {
  page_number: number;
  theme_title: string;
  description: string;
  stickers_list: StickerItem[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface StickerBookMetadata {
  title: string;
  target_audience: string;
  main_theme: string;
}

export interface StickerBookArtifact extends BaseArtifact<StickerBookMetadata> {
  pages: StickerPage[];
}

export type StickerState = GeneratorState<StickerBookArtifact, StickerStyleId>;

// ==========================================
// DOMAIN: PLANNER
// ==========================================

export type PlannerStyleId = 'minimalist_grid' | 'floral_botanical' | 'corporate_structure' | 'bullet_journal_doodle';

export interface PlannerSection {
  title: string;
  type: 'list' | 'grid' | 'blank' | 'tracker' | 'schedule';
  description: string;
}

export interface PlannerPage {
  page_number: number;
  type: 'daily' | 'weekly' | 'monthly' | 'tracker' | 'goal_setting';
  title: string;
  sections: PlannerSection[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface PlannerMetadata {
  title: string;
  year: string;
  focus: string; // Productivity, Wellness, Academic, etc.
}

export interface PlannerArtifact extends BaseArtifact<PlannerMetadata> {
  pages: PlannerPage[];
}

export type PlannerState = GeneratorState<PlannerArtifact, PlannerStyleId>;

// ==========================================
// DOMAIN: INSTRUCTIONAL / MANUAL
// ==========================================

export type InstructionalStyleId = 'assembly_minimalist' | 'tech_blueprint' | 'field_survival' | 'modern_guide';

export interface InstructionalStep {
  step_number: number;
  instruction: string;
  warning?: string;
}

export interface InstructionalPage {
  page_number: number;
  title: string;
  description: string;
  steps: InstructionalStep[];
  tools_needed?: string[];
  visual_prompt: string;
  generatedImageUrl?: UrlString;
  isGeneratingImage?: boolean;
}

export interface InstructionalMetadata {
  title: string;
  subject_matter: string;
  target_audience: string;
}

export interface InstructionalArtifact extends BaseArtifact<InstructionalMetadata> {
  pages: InstructionalPage[];
}

export type InstructionalState = GeneratorState<InstructionalArtifact, InstructionalStyleId>;

// ==========================================
// DOMAIN: NOVEL / BOOK
// ==========================================

export type NovelStyleId = 'literary_fiction' | 'fantasy_epic' | 'cozy_mystery' | 'sci_fi_hard';

export interface NovelChapter {
  chapter_number: number;
  title: string;
  summary: string;
  content: string;
  isGenerating?: boolean; // Text generation state
}

export interface NovelMetadata {
  title: string;
  genre: string;
  author_pen_name: string;
  target_audience: string;
}

export interface NovelArtifact extends BaseArtifact<NovelMetadata> {
  chapters: NovelChapter[];
}

export type NovelState = GeneratorState<NovelArtifact, NovelStyleId>;

// ==========================================
// DOMAIN: TOOLS
// ==========================================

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
