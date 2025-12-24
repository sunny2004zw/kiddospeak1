
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Sentence, Lesson, Book } from "./types.ts";

// --- Audio Utilities ---
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Gemini Service ---
const getApiKey = () => {
  try {
    return process.env.API_KEY || '';
  } catch (e) {
    return '';
  }
};

export const geminiService = {
  async processDocument(text: string): Promise<Sentence[]> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an expert English teacher. Split the following English text into individual sentences suitable for a read-along app. 
                 Provide a clear Chinese translation for each.
                 Text: ${text}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              translation: { type: Type.STRING },
            },
            required: ["original", "translation"]
          }
        }
      }
    });
    const data = JSON.parse(response.text || "[]");
    return data.map((item: any, index: number) => ({ id: `s-${index}`, ...item }));
  },

  async syncAudioWithText(docBase64: string, docMimeType: string, audioBase64: string, audioMimeType: string): Promise<Sentence[]> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { data: docBase64, mimeType: docMimeType } },
          { inlineData: { data: audioBase64, mimeType: audioMimeType } },
          { text: `Extract text, split sentences, translate to Chinese, and find start/end timestamps in the audio for each sentence. Return JSON array with original, translation, start, end.` }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              translation: { type: Type.STRING },
              start: { type: Type.NUMBER },
              end: { type: Type.NUMBER }
            },
            required: ["original", "translation", "start", "end"]
          }
        }
      }
    });
    const data = JSON.parse(response.text || "[]");
    return data.map((item: any, index: number) => ({ id: `s-${index}`, ...item }));
  },

  async extractTextFromImage(base64Data: string, mimeType: string): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: "Extract all English text." }
        ]
      }
    });
    return response.text || "";
  },

  async speak(text: string, audioCtx: AudioContext): Promise<AudioBuffer> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data");
    return await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
  }
};

// --- Storage Service ---
const DB_NAME = 'KiddoSpeakDB';
const STORE_LESSONS = 'lessons';
const STORE_BOOKS = 'books';
const DB_VERSION = 2;

export const storageService = {
  getDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_LESSONS)) db.createObjectStore(STORE_LESSONS, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORE_BOOKS)) db.createObjectStore(STORE_BOOKS, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },
  async saveBook(book: Book): Promise<void> {
    const db = await this.getDB();
    const transaction = db.transaction(STORE_BOOKS, 'readwrite');
    transaction.objectStore(STORE_BOOKS).put(book);
  },
  async getAllBooks(): Promise<Book[]> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const request = db.transaction(STORE_BOOKS, 'readonly').objectStore(STORE_BOOKS).getAll();
      request.onsuccess = () => resolve(request.result);
    });
  },
  async deleteBook(id: string): Promise<void> {
    const db = await this.getDB();
    const lessons = await this.getAllLessons();
    const transaction = db.transaction([STORE_BOOKS, STORE_LESSONS], 'readwrite');
    transaction.objectStore(STORE_BOOKS).delete(id);
    const lessonStore = transaction.objectStore(STORE_LESSONS);
    lessons.filter(l => l.bookId === id).forEach(l => lessonStore.delete(l.id));
  },
  async saveLesson(lesson: Lesson): Promise<void> {
    const db = await this.getDB();
    const transaction = db.transaction(STORE_LESSONS, 'readwrite');
    transaction.objectStore(STORE_LESSONS).put(lesson);
  },
  async getAllLessons(): Promise<Lesson[]> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const request = db.transaction(STORE_LESSONS, 'readonly').objectStore(STORE_LESSONS).getAll();
      request.onsuccess = () => resolve(request.result);
    });
  },
  async deleteLesson(id: string): Promise<void> {
    const db = await this.getDB();
    db.transaction(STORE_LESSONS, 'readwrite').objectStore(STORE_LESSONS).delete(id);
  }
};
