
import { readFile } from "node:fs/promises";
import path from "node:path";
import { analyzeWasteImage } from "./analyze.js";

async function main() {
  const imagePath = process.argv[2];

  if (!imagePath) {
    throw new Error("Please provide an image path.");
  }

  const absolutePath = path.resolve(imagePath);
  const imageBuffer = await readFile(absolutePath);

  const extension = path.extname(absolutePath).toLowerCase();

  const mimeTypes: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".jfif": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".avif": "image/avif"
  };

  const mimeType = mimeTypes[extension];

  if (!mimeType) {
    throw new Error(
      "Unsupported image format. Use JPG, JPEG, JFIF, PNG, WEBP, or AVIF."
    );
  }

  console.log("Analyzing waste image:", path.basename(absolutePath));

  const result = await analyzeWasteImage(imageBuffer, mimeType);

  console.log("\nAI Analysis Result:\n");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error: unknown) => {
  console.error("Analysis failed:", error);
  process.exitCode = 1;
});
