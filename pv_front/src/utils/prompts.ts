import { Instructions } from '../types';

const embedInstructions = ({ agents, rules }: Instructions): string =>
  `The instructions for this database follow. You can't access its files, so reply with the finished entry as a single JSON code block that I can paste into the app.

<AGENTS.md>
${agents.trim()}
</AGENTS.md>

<RULES.md>
${rules.trim()}
</RULES.md>`;

/** For an LLM that can read and write files on this computer. */
export const addPrompt = ({ path }: Instructions, request: string): string =>
  `Read ${path}/AGENTS.md and follow it. Then add this paper to the vault:

${request.trim()}`;

/** For a chat without file access: everything it needs is in the prompt. */
export const addPromptForChat = (instructions: Instructions, request: string): string =>
  `I keep a database of research papers. Prepare an entry for this paper:

${request.trim()}

${embedInstructions(instructions)}`;

export const checkPrompt = ({ path }: Instructions): string =>
  `Read ${path}/AGENTS.md and follow it. Then check the vault, fix what you can and tell me what you changed.`;

/** Reads the entry from an LLM's reply: bare JSON or a reply with a code block. */
export const parseEntry = (reply: string): unknown => {
  const block = reply.match(/```(?:json)?\s*\n([\s\S]*?)```/);
  return JSON.parse(block ? block[1] : reply);
};
