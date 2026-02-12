
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzePrompt = async (prompt: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze this basic prompt and identify 3-4 specific missing pieces of information that would make it a "super prompt" (e.g., target audience, specific constraints, persona, desired output format, or external context). 
    
    Original Prompt: "${prompt}"
    
    Return a JSON object with:
    1. "analysis": A short summary of what's missing.
    2. "questions": An array of 3-4 clear, short questions to ask the user to fill those gaps.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analysis: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["analysis", "questions"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const generateSuperPrompt = async (
  originalPrompt: string, 
  qaPairs: { question: string; answer: string }[]
) => {
  const ai = getAI();
  
  // Format the Q&A for the model
  const interactionContext = qaPairs
    .map(pair => `Q: ${pair.question}\nA: ${pair.answer}`)
    .join('\n\n');

  const systemInstruction = `You are an expert Prompt Engineer. Your goal is to transform a simple prompt into a high-performance "Super Prompt" using the CO-STAR framework (Context, Objective, Style, Tone, Audience, Response). 
  Use a professional, clear, and highly detailed tone. Ensure the final output is formatted in Markdown and includes variables [LIKE THIS] where user input might still be needed.`;

  const prompt = `
    Transform the following basic prompt into a "Super Prompt" based on the user's additional context.
    
    BASIC PROMPT: ${originalPrompt}
    
    USER'S ADDITIONAL CONTEXT:
    ${interactionContext}
    
    FINAL OUTPUT REQUIREMENTS:
    1. Create a "Super Prompt" that is comprehensive and effective.
    2. Use advanced techniques like Few-Shot prompting, Chain of Thought instructions, or Persona adoption.
    3. Include a "Tips for use" section at the end.
    
    I am using Gemini 3 Pro thinking mode for this task to ensure peak quality.
  `;

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingBudget: 32768 }
    },
  });

  return response.text;
};

export const searchExtraContext = async (topic: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Find up-to-date best practices or trending context for: ${topic}. Provide a brief summary to help refine an AI prompt.`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'Source',
    uri: chunk.web?.uri || ''
  })).filter((s: any) => s.uri) || [];

  return {
    text: response.text,
    sources
  };
};
