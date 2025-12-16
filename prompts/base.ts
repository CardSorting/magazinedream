import { PublicationStyle } from "../types";

/**
 * Standardized System Prompt Builder
 * Ensures consistent instruction structure across all creative domains.
 */
export const buildSystemPrompt = (
  role: string,
  tasks: string[],
  style: PublicationStyle,
  extraRequirements: string = ""
): string => {
  return `
ROLE
${role}

TASK
${tasks.map((task, index) => `${index + 1}. ${task}`).join('\n')}

SELECTED STYLE: "${style.name}"
${style.systemInstruction}

${extraRequirements ? `REQUIREMENTS\n${extraRequirements}` : ''}

OUTPUT
Return ONLY valid JSON matching the schema.
`;
};