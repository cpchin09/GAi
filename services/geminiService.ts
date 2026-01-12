
import { GoogleGenAI, Modality } from "@google/genai";
import { SearchResult } from "../types";

// Fix: Always use process.env.API_KEY directly as per guidelines
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const performCosmicSearch = async (query: string): Promise<SearchResult> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Search for the most recent and detailed technical information about: ${query}. 
                 Provide a structured, scientific, and accurate summary of current knowledge or status.`,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const text = response.text || "No response received from the cosmos.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks
      .filter(chunk => chunk.web)
      .map(chunk => ({
        title: chunk.web?.title || "Verified Source",
        url: chunk.web?.uri || "#",
        type: 'web' as const
      }));

    return { text, sources, timestamp: Date.now() };
  } catch (error) {
    console.error("Gemini Search Error:", error);
    throw new Error("Failed to communicate with the intelligence network.");
  }
};

export const performDeepAnalysis = async (query: string): Promise<SearchResult> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Perform an advanced, multi-step analytical analysis of the following physics or mission problem: ${query}. 
                 Include mathematical derivations if applicable and consider long-term variables.`,
      config: {
        thinkingConfig: { thinkingBudget: 32768 },
        temperature: 0.1,
      },
    });

    return { 
      text: response.text || "Reasoning engine produced no output.", 
      sources: [], 
      timestamp: Date.now() 
    };
  } catch (error) {
    console.error("Pro Analysis Error:", error);
    throw new Error("Reasoning engine failed to initialize.");
  }
};

export const performGeospatialSearch = async (query: string, lat?: number, lng?: number): Promise<SearchResult> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Find geospatial information, locations, or facilities related to: ${query}.`,
      config: {
        tools: [{ googleMaps: {} }, { googleSearch: {} }],
        toolConfig: lat && lng ? {
          retrievalConfig: {
            latLng: { latitude: lat, longitude: lng }
          }
        } : undefined
      },
    });

    const text = response.text || "Geospatial scan returned no textual context.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const sources = chunks.map(chunk => {
      if (chunk.maps) return { title: chunk.maps.title || "Facility Location", url: chunk.maps.uri || "#", type: 'maps' as const };
      if (chunk.web) return { title: chunk.web.title || "Info Link", url: chunk.web.uri || "#", type: 'web' as const };
      return null;
    }).filter(Boolean) as { title: string; url: string; type: 'web' | 'maps' }[];

    return { text, sources, timestamp: Date.now() };
  } catch (error) {
    console.error("Geospatial Error:", error);
    throw new Error("Failed to access planetary mapping system.");
  }
};

export const generateCosmicImage = async (prompt: string): Promise<string> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A cinematic space rendering of: ${prompt}. Cinematic lighting, astronomical accuracy.` }]
      },
      config: { imageConfig: { aspectRatio: "1:1" } }
    });
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("No image returned.");
  } catch (error) { throw error; }
};

export const generateCosmicVideo = async (prompt: string): Promise<string> => {
  const ai = getAI();
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Cinematic space simulation: ${prompt}.`,
      config: { numberOfVideos: 1, resolution: '720p', aspectRatio: '16:9' }
    });
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }
    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) { throw error; }
};

export const generateAudioBriefing = async (text: string): Promise<Uint8Array> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this mission briefing with technical authority: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio returned");
    // Fix: Use the defined decode helper instead of manual implementation
    return decode(base64Audio);
  } catch (error) { throw error; }
};

export function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}
