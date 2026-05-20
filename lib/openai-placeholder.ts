import type { GeneratedContent } from "@/lib/mock-generator";

export async function generateWithOpenAI(): Promise<GeneratedContent[]> {
  throw new Error("OpenAI API is reserved for a later version. Set OPENAI_API_KEY and replace mock generation here.");
}
