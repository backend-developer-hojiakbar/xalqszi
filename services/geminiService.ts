
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { ComparisonData } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates a high-quality news article using Thinking Mode (Gemini 3 Pro).
 * High accuracy and reasoning.
 */
export const generateDeepArticle = async (topic: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Write a comprehensive, deep-dive news article about: ${topic}. Structure it with a headline, introduction, detailed body, and conclusion. Use professional journalistic tone in Uzbek language.`,
      config: {
        thinkingConfig: { thinkingBudget: 16000 }, // Using high budget for reasoning
      },
    });
    return response.text || "Maqola yaratishda xatolik yuz berdi.";
  } catch (error) {
    console.error("Article Gen Error:", error);
    return "Tizim xatosi: Maqola yaratib bo'lmadi.";
  }
};

/**
 * Generates an image for the article with specific aspect ratio.
 */
export const generateNewsImage = async (prompt: string, aspectRatio: string = "16:9"): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio as any, 
          imageSize: "1K"
        }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

/**
 * Chat specifically with the context of an article.
 */
export const chatWithArticle = async (articleContent: string, userQuestion: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-latest",
      contents: `Context Article: "${articleContent}"\n\nUser Question: "${userQuestion}"\n\nInstructions: Answer the user's question based ONLY on the provided article context. Be concise, professional, and helpful. Answer in Uzbek language.`,
    });
    return response.text || "Javob berishda xatolik.";
  } catch (error) {
    return "Tizim xatosi.";
  }
};

/**
 * Suggests headlines in different styles.
 */
export const suggestHeadlines = async (content: string): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-latest",
      contents: `Based on this article content, suggest 3 headlines in Uzbek language:\n1. Formal (Rasmiy)\n2. Engaging (Jalb qiluvchi)\n3. Analytical (Tahliliy)\n\nContent: ${content.substring(0, 500)}...`,
      config: {
        responseMimeType: "application/json",
      }
    });
    // Expecting simple JSON array or text list, parsing manually for safety
    const text = response.text || "";
    // Basic cleanup to get lines if JSON fails or model returns text
    try {
        const json = JSON.parse(text);
        if (Array.isArray(json)) return json;
        if (json.headlines) return json.headlines;
    } catch (e) {
        // Fallback text parsing
        return text.split('\n').filter(line => line.length > 5).map(l => l.replace(/^\d+\.\s*/, '').replace(/[\"\[\]]/g, ''));
    }
    return ["Sarlavha taklif qilinmadi"];
  } catch (error) {
    return ["Xatolik yuz berdi"];
  }
};

/**
 * Generates a concise summary/lead for the article.
 */
export const generateArticleSummary = async (content: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-latest",
      contents: `Summarize the following news article content into a concise, engaging lead paragraph (2-3 sentences) in Uzbek. This will be used as the article intro/preview.\n\nContent: ${content.substring(0, 2000)}`,
    });
    return response.text || "";
  } catch (error) {
    return "";
  }
};

/**
 * Generates SEO keywords and summary.
 */
export const generateSEO = async (content: string): Promise<{keywords: string[], summary: string}> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-latest",
      contents: `Analyze this news content and provide:\n1. A list of 5 SEO keywords (comma separated).\n2. A concise meta description (max 150 chars).\n\nContent: ${content.substring(0, 1000)}...`,
      config: { responseMimeType: "application/json" }
    });
    
    // Fallback Mock if parsing fails, but assuming JSON structure for simplicity in this demo
    const result = JSON.parse(response.text || "{}");
    return {
        keywords: result.keywords || ["Yangiliklar", "Uzbekistan"],
        summary: result.description || result.summary || "Yangilik tafsilotlari."
    };
  } catch (e) {
      return { keywords: [], summary: "" };
  }
};

/**
 * Fast summary or chat response using Flash Lite for low latency.
 */
export const quickChat = async (message: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite-latest", // Fast model
      contents: message,
      config: {
        systemInstruction: "You are a helpful news assistant for Xalq So'zi. Answer briefly and politely in Uzbek.",
      }
    });
    return response.text || "...";
  } catch (error) {
    return "Xatolik.";
  }
};

/**
 * Grounded Search for real-time news checking.
 */
export const searchNews = async (query: string): Promise<{text: string, sources: any[]}> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find the latest news about: ${query}. Summarize it in Uzbek.`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "Ma'lumot topilmadi.";
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    return { text, sources };
  } catch (error) {
    console.error("Search Error:", error);
    return { text: "Qidiruvda xatolik.", sources: [] };
  }
};

/**
 * RESEARCH TOPIC (JOURNALIST TOOL)
 * Uses Google Search grounding to find facts.
 */
export const researchTopic = async (query: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Research the following topic and provide a list of key facts, dates, and recent developments. Format as bullet points in Uzbek. Query: ${query}`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    return response.text || "Ma'lumot topilmadi.";
  } catch (error) {
    return "Qidiruvda xatolik yuz berdi.";
  }
};

/**
 * ANALYZE TONE (EDITOR TOOL)
 */
export const analyzeTone = async (content: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-latest",
      contents: `Analyze the tone and style of this article. Is it neutral, biased, formal, or informal? Suggest improvements for a professional news portal. Answer in Uzbek.\n\nContent: ${content.substring(0, 1000)}`,
    });
    return response.text || "Tahlil qilib bo'lmadi.";
  } catch (error) {
    return "Xatolik.";
  }
};

/**
 * Generate Comparative Analysis Table.
 */
export const generateComparison = async (content: string): Promise<ComparisonData | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-latest",
      contents: `Analyze this news content and compare the main facts (numbers, dates, laws) with historical data (last year, 5 years ago) or international standards.
      Return JSON with structure: { title: "Comparison Title", points: [{ criteria: "GDP Growth", current: "5%", historical: "3% (2020)", diff: "+2%" }] }.
      Content: ${content.substring(0, 1500)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                points: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            criteria: { type: Type.STRING },
                            current: { type: Type.STRING },
                            historical: { type: Type.STRING },
                            diff: { type: Type.STRING }
                        }
                    }
                }
            }
        }
      }
    });
    
    return JSON.parse(response.text || "{}");
  } catch (error) {
    return null;
  }
};

/**
 * Helper to decode base64 string to Uint8Array.
 */
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Establishes a Live API session for real-time audio interaction.
 */
export const connectLiveSession = async (
  onAudioData: (data: Uint8Array) => void,
  onClose: () => void
) => {
  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: () => {
        console.log("Live session connected");
      },
      onmessage: (message) => {
        const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          onAudioData(decode(base64Audio));
        }
        
        if (message.serverContent?.interrupted) {
             console.log("Interrupted");
        }
      },
      onclose: () => {
        console.log("Live session closed");
        onClose();
      },
      onerror: (error) => {
        console.error("Live session error:", error);
        onClose();
      }
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
      },
      systemInstruction: "You are a polite news assistant for Xalq So'zi. Speak in Uzbek.",
    }
  });

  return {
    sendAudio: (base64Data: string) => {
      sessionPromise.then((session) => {
        session.sendRealtimeInput({
          media: {
            mimeType: 'audio/pcm;rate=16000',
            data: base64Data
          }
        });
      });
    },
    close: () => {
      sessionPromise.then((session) => session.close());
    }
  };
};
