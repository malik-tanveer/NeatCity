import { z } from "zod";

export const WasteItemSchema = z.object({
  waste_name: z.string(),
  category: z.enum([
    "plastic",
    "paper",
    "cardboard",
    "glass",
    "metal",
    "organic",
    "electronic",
    "textile",
    "mixed_waste",
    "other",
    "unknown"
  ]),
  material_type: z.string(),
  recyclable: z.boolean(),
  recycling_classification: z.enum([
    "Recyclable",
    "Non-Recyclable",
    "Conditionally Recyclable"
  ]),
  disposal_guidance: z.string().min(1),
  condition: z.string(),
  confidence: z.number().min(0).max(1)
});

export const WasteAnalysisSchema = z.object({
  image_status: z.enum(["waste_detected", "no_waste_detected"]),
  items: z.array(WasteItemSchema),
  summary: z.string()
});

export type WasteAnalysis = z.infer<typeof WasteAnalysisSchema>;
