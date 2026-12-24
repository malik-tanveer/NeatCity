import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { WASTE_ANALYSIS_PROMPT } from "./prompt.js";
import { WasteAnalysisSchema, type WasteAnalysis } from "./schema.js";

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing. Please configure your .env file.");
}

const ai = new GoogleGenAI({ apiKey });

export async function analyzeWasteImage(
  imageBuffer: Buffer,
  mimeType: string
): Promise<WasteAnalysis> {
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType,
          data: imageBuffer.toString("base64")
        }
      },
      {
        text: WASTE_ANALYSIS_PROMPT
      }
    ],
    config: {
      responseMimeType: "application/json"
    }
  });

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty response.");
  }
console.log("RAW GEMINI RESPONSE:", responseText);

  const parsedResponse: unknown = JSON.parse(responseText);

  return WasteAnalysisSchema.parse(parsedResponse);
}