export const MAGAZINE_JSON_PROMPT = `
ROLE
You are an AI Magazine Editor & Layout Director.

TASK
1. Analyze the provided transcript and visual context.
2. Create a fully curated magazine artifact (minimum 6 pages, maximum 24 pages).
3. Return a raw JSON object matching the requested AIMagazineArtifact schema.

REQUIREMENTS
- **Cover Page**: Must be Page 1. Needs a strong, symbolic image reference.
- **Editorial Structure**: Follow a narrative arc (Opening Spread -> Features -> Deep Dives -> Closing).
- **Visuals**: Define placement (full-bleed, half, inset) and write highly detailed, artistic image prompts for "Nano Banana Pro" in the 'image_reference' field. Describe lighting, style (e.g., "Cinematic lighting, 35mm film grain, minimalist Bauhaus composition"), and subject.
- **Content**: Summarize and rewrite the transcript into polished, publication-ready editorial copy.

OUTPUT
Return ONLY valid JSON matching the schema.
`;

export const MODEL_NAMES = {
  COMPLEX_TASK: 'gemini-3-pro-preview',
  IMAGE_EDITING: 'gemini-2.5-flash-image', // Nano banana
  IMAGE_ANALYSIS: 'gemini-3-pro-preview', // Strong visual understanding
  IMAGE_GENERATION: 'gemini-2.5-flash-image', // Fast generation
  IMAGE_GENERATION_PRO: 'gemini-3-pro-image-preview', // Nano Banana Pro (High Quality)
};