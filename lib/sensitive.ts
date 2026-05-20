import { sensitiveReplacements } from "@/lib/constants";

export type ReplacementHit = {
  from: string;
  to: string;
};

export function cleanSensitiveText(text: string) {
  let cleaned = text;
  const hits: ReplacementHit[] = [];

  for (const [from, to] of Object.entries(sensitiveReplacements)) {
    if (cleaned.includes(from)) {
      cleaned = cleaned.split(from).join(to);
      hits.push({ from, to });
    }
  }

  return { cleaned, hits };
}

export function cleanContentFields<T extends Record<string, string>>(content: T) {
  const allHits: ReplacementHit[] = [];
  const cleaned = { ...content };

  for (const key of Object.keys(content)) {
    const result = cleanSensitiveText(content[key]);
    cleaned[key as keyof T] = result.cleaned as T[keyof T];
    allHits.push(...result.hits);
  }

  const uniqueHits = Array.from(new Map(allHits.map((hit) => [hit.from, hit])).values());
  return { cleaned, hits: uniqueHits };
}
