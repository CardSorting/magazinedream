import { PublicationStyle, ComicStyleId } from "../types";

export const COMIC_STYLES: Record<ComicStyleId, PublicationStyle> = {
  manga: {
    id: 'manga',
    name: 'Shonen Manga',
    description: 'Black and white, high energy, dynamic speed lines, expressive faces.',
    visualPreviewColor: 'bg-neutral-900',
    systemInstruction: `
      ROLE: Manga Editor.
      VISUAL STYLE: Black and white ink, screentones, dynamic angles, emotional intensity.
      LAYOUT: Read right-to-left flow simulated in panel ordering, vertical emphasis.
    `,
    imagePromptModifier: "Style: Manga, black and white ink illustration, screentones, sharp lineart, high contrast, dramatic camera angles, anime aesthetic."
  },
  western_hero: {
    id: 'western_hero',
    name: 'Modern Hero',
    description: 'Full color, muscular anatomy, cinematic lighting, bold outlines.',
    visualPreviewColor: 'bg-blue-600',
    systemInstruction: `
      ROLE: Superhero Comic Editor.
      VISUAL STYLE: Vibrant colors, dynamic action, muscular figures, cinematic "widescreen" panels.
      LAYOUT: Standard western grid, clean gutters.
    `,
    imagePromptModifier: "Style: Modern American superhero comic, vibrant digital coloring, cel shading, dynamic action pose, detailed backgrounds, bold ink lines."
  },
  noir: {
    id: 'noir',
    name: 'Neo Noir',
    description: 'High contrast, shadows, muted palette, gritty atmosphere.',
    visualPreviewColor: 'bg-stone-700',
    systemInstruction: `
      ROLE: Noir Graphic Novel Editor.
      VISUAL STYLE: Chiaroscuro lighting, heavy shadows, muted/sepia tones, gritty texture.
      LAYOUT: Cinematic, sparse, focus on atmosphere.
    `,
    imagePromptModifier: "Style: Noir graphic novel, high contrast chiaroscuro lighting, Frank Miller aesthetic, heavy shadows, gritty texture, muted color palette, cinematic."
  },
  sunday_strip: {
    id: 'sunday_strip',
    name: 'Sunday Strip',
    description: 'Playful, flat colors, simple shapes, clear readability.',
    visualPreviewColor: 'bg-yellow-400',
    systemInstruction: `
      ROLE: Newspaper Comic Strip Editor.
      VISUAL STYLE: Flat colors, clear outlines, simple character designs, bright lighting.
      LAYOUT: Horizontal strips, steady rhythm.
    `,
    imagePromptModifier: "Style: Classic Sunday newspaper comic strip, flat colors, clear black outlines, simple charming character design, bright and cheerful."
  }
};

export const getStyleById = (id: ComicStyleId): PublicationStyle => {
  return COMIC_STYLES[id] || COMIC_STYLES.western_hero;
};