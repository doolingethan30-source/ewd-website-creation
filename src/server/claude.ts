import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { HttpError } from './http';

export const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
export const claudeConfigured = () => !!process.env.ANTHROPIC_API_KEY;

let client: Anthropic | null = null;
function anthropic() {
  if (!process.env.ANTHROPIC_API_KEY) throw new HttpError(503, 'AI is not configured (missing ANTHROPIC_API_KEY).');
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

/** Extract the first top-level JSON object from a model response. */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) throw new HttpError(502, 'The AI response was not valid JSON. Please try again.');
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new HttpError(502, 'The AI response was not valid JSON. Please try again.');
  }
}

/** Ask Claude for a JSON answer. Retries once with a repair prompt if parsing fails. */
export async function claudeJson(system: string, user: string, maxTokens = 16000): Promise<unknown> {
  const ai = anthropic();
  const run = async (messages: Anthropic.MessageParam[]) => {
    const res = await ai.messages.create({ model: CLAUDE_MODEL, max_tokens: maxTokens, system, messages });
    return res.content.map((c) => (c.type === 'text' ? c.text : '')).join('');
  };
  const first = await run([{ role: 'user', content: user }]);
  try {
    return extractJson(first);
  } catch {
    const second = await run([
      { role: 'user', content: user },
      { role: 'assistant', content: first },
      { role: 'user', content: 'That was not valid JSON. Reply again with ONLY the corrected JSON object, nothing else.' },
    ]);
    return extractJson(second);
  }
}

/** Model for the visitor chat on published sites: fast and inexpensive. */
export const CHAT_MODEL = process.env.ANTHROPIC_CHAT_MODEL || 'claude-haiku-5-5';

/** Short multi-turn reply (visitor chat). Returns the raw text. */
export async function claudeChat(system: string, messages: { role: 'user' | 'assistant'; content: string }[], maxTokens = 600): Promise<string> {
  const res = await anthropic().messages.create({ model: CHAT_MODEL, max_tokens: maxTokens, system, messages });
  return res.content.map((c) => (c.type === 'text' ? c.text : '')).join('');
}
