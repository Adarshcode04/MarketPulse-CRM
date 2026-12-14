import env from '../config/env.js';

const GEMINI_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Calls Google Gemini REST API with a timeout and safe JSON/text extraction.
 * Returns { ok: true, text, model } or { ok: false, reason }.
 */
export async function generateWithGemini(prompt, { temperature = 0.3, maxOutputTokens = 700 } = {}) {
  if (!env.geminiApiKey) {
    return { ok: false, reason: 'GEMINI_API_KEY is not configured' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(env.geminiModel)}:generateContent`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.geminiApiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens,
        },
      }),
    });

    if (!response.ok) {
      return { ok: false, reason: `Gemini HTTP ${response.status}` };
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      return { ok: false, reason: 'Empty Gemini response' };
    }

    return { ok: true, text, model: env.geminiModel };
  } catch (error) {
    return { ok: false, reason: error?.name === 'AbortError' ? 'Gemini timeout' : error?.message || 'Gemini error' };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Safely parses a JSON object from an LLM response (handles ```json fences).
 */
export function extractJsonObject(text) {
  if (!text) return null;
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}
