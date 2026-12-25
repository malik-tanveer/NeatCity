import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import { WASTE_ANALYSIS_PROMPT } from "./prompt.js";
import { WasteAnalysisSchema, type WasteAnalysis } from "./schema.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, "../.env") });

export function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const keyConfigured =
    Boolean(apiKey) && apiKey !== "your_gemini_api_key_here";
  return { apiKey, model, keyConfigured };
}

export async function analyzeWasteImage(
  imageBuffer: Buffer,
  mimeType: string
): Promise<WasteAnalysis> {
  const { apiKey, model, keyConfigured } = getGeminiConfig();

  if (!keyConfigured) {
    const err = new Error(
      "GEMINI_API_KEY is missing or still set to a placeholder. Configure a valid key in imagededection/.env."
    );
    err.name = "MissingApiKeyError";
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });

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
  const parsedResponse: unknown = JSON.parse(responseText);

  return WasteAnalysisSchema.parse(parsedResponse);
}

