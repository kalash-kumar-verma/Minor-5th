import { GoogleGenAI } from '@google/genai';

// Initialize Gemini SDK with available API key
const apiKey =
  (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) ||
  (import.meta as any).env?.VITE_GEMINI_API_KEY ||
  '';

let aiInstance: GoogleGenAI | null = null;
if (apiKey) {
  try {
    aiInstance = new GoogleGenAI({ apiKey });
  } catch (e) {
    console.warn('GoogleGenAI initialization notice:', e);
  }
}

/**
 * Transcribe raw audio blob using Gemini 2.5 Flash with auto-punctuation and language detection
 */
export async function transcribeAudioWithGemini(audioBlob: Blob): Promise<{ text: string; language?: string }> {
  if (!aiInstance) {
    try {
      aiInstance = new GoogleGenAI({ apiKey: apiKey || '' });
    } catch (_) {}
  }

  // Convert Blob to Base64
  const arrayBuffer = await audioBlob.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);
  let binary = '';
  for (let i = 0; i < buffer.byteLength; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  const base64Audio = btoa(binary);

  const mimeType = audioBlob.type || 'audio/webm';

  try {
    if (aiInstance) {
      const response = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Audio,
                },
              },
              {
                text: 'Transcribe this spoken voice message into accurate text with automatic punctuation (periods, commas, questions, capitalization). Output ONLY the final transcribed text, nothing else. Do not add quotes or markdown.',
              },
            ],
          },
        ],
      });

      const text = response.text?.trim() || '';
      return { text };
    }
  } catch (error) {
    console.warn('Gemini audio transcription fallback:', error);
  }

  return { text: '' };
}

/**
 * Windows 11 Auto-Punctuation rules for live interim speech
 */
export function applyAutoPunctuation(rawText: string): string {
  if (!rawText) return '';

  let text = rawText.trim();

  // Capitalize first character
  text = text.charAt(0).toUpperCase() + text.slice(1);

  // Common voice typing punctuation commands
  text = text
    .replace(/\b(period|full stop)\b/gi, '.')
    .replace(/\b(comma)\b/gi, ',')
    .replace(/\b(question mark)\b/gi, '?')
    .replace(/\b(exclamation mark|exclamation point)\b/gi, '!')
    .replace(/\b(new line|newline)\b/gi, '\n')
    .replace(/\b(new paragraph)\b/gi, '\n\n')
    .replace(/\s+([.,!?:;])/g, '$1');

  // If text is long enough and ends without punctuation, add period
  if (text.length > 5 && !/[.!?]$/.test(text)) {
    // If it looks like a question
    if (/^(who|what|where|when|why|how|is|are|can|could|would|will|do|does|did)\b/i.test(text)) {
      text += '?';
    } else {
      text += '.';
    }
  }

  return text;
}
