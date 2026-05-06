import { ChatGroq } from '@langchain/groq';
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

if (!process.env.GROQ_API_KEY) {
  throw new Error('GROQ_API_KEY is not set');
}

// export const groqModel = new ChatGroq({
//   apiKey: process.env.GROQ_API_KEY,
//   model: 'llama-3.3-70b-versatile',
//   temperature: 0.4,
// });

export const groqModel = new ChatGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY,
  model: "gemini-2.5-flash", // Use "gemini-2.5-pro" for higher complexity tasks
  temperature: 0.4,
  maxOutputTokens: 2048,
});
