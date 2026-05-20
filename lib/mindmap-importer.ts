import JSZip from "jszip";
import { knowledgeCategories, sensitiveReplacements } from "@/lib/constants";

export type ImportedKnowledge = {
  title: string;
  category: string;
  body: string;
};

type MindNode = {
  title: string;
  path: string[];
};

const categoryRules: Array<{ category: (typeof knowledgeCategories)[number]; keywords: string[] }> = [
  {
    category: "风控词库",
    keywords: ["风控", "敏感", "违规", "禁词", "风险词", "不能说", "不要说", ...Object.keys(sensitiveReplacements)]
  },
  {
    category: "价格说明",
    keywords: ["价格", "报价", "费用", "套餐", "成本", "折扣", "付款", "收款", "定金", "尾款"]
  },
  {
    category: "售后规则",
    keywords: ["售后", "退款", "赔付", "异常", "投诉", "复盘", "补救", "维护", "交付后"]
  },
  {
    category: "客户话术",
    keywords: ["话术", "回复", "私信", "评论", "沟通", "咨询", "邀约", "开场", "客户说", "怎么说"]
  },
  {
    category: "接单规则",
    keywords: ["接单", "订单", "下单", "交付", "流程", "周期", "资料", "要求", "审核", "排期"]
  },
  {
    category: "业务介绍",
    keywords: ["业务", "服务", "介绍", "优势", "案例", "适合", "客户", "站点", "类目", "方案"]
  }
];

export async function parseKnowledgeImport(file: File): Promise<ImportedKnowledge[]> {
  const fileName = file.name || "未命名资料";
  const lowerName = fileName.toLowerCase();
  const buffer = await file.arrayBuffer();

  let nodes: MindNode[] = [];
  if (lowerName.endsWith(".xmind")) {
    nodes = await parseXmind(buffer);
  } else if (lowerName.endsWith(".mm") || lowerName.endsWith(".xml")) {
    nodes = parseXmlTitles(decodeBuffer(buffer), fileName);
  } else if (lowerName.endsWith(".json")) {
    nodes = parseJsonNodes(decodeBuffer(buffer), fileName);
  } else {
    nodes = parsePlainText(decodeBuffer(buffer), fileName);
  }

  return groupNodes(fileName, nodes);
}

async function parseXmind(buffer: ArrayBuffer) {
  const zip = await JSZip.loadAsync(buffer);
  const contentJson = zip.file("content.json");
  if (contentJson) {
    const sheets = JSON.parse(await contentJson.async("string")) as Array<{ rootTopic?: XmindTopic }>;
    return sheets.flatMap((sheet) => flattenXmindTopic(sheet.rootTopic, []));
  }

  const contentXml = zip.file("content.xml");
  if (contentXml) {
    return parseXmlTitles(await contentXml.async("string"), "XMind");
  }

  return [];
}

type XmindTopic = {
  title?: string;
  children?: {
    attached?: XmindTopic[];
    detached?: XmindTopic[];
  };
};

function flattenXmindTopic(topic: XmindTopic | undefined, parentPath: string[]): MindNode[] {
  if (!topic?.title) return [];
  const title = cleanText(topic.title);
  const path = [...parentPath, title];
  const children = [...(topic.children?.attached ?? []), ...(topic.children?.detached ?? [])];
  return [{ title, path }, ...children.flatMap((child) => flattenXmindTopic(child, path))];
}

function parseXmlTitles(text: string, fallbackTitle: string) {
  const matches = [...text.matchAll(/<(?:title|node)[^>]*(?:TEXT="([^"]+)"[^>]*|>([^<]+)<\/title>)/gi)];
  const titles = matches.map((match) => cleanText(decodeEntities(match[1] || match[2] || ""))).filter(Boolean);
  return titles.map((title, index) => ({
    title,
    path: index === 0 ? [title] : [fallbackTitle, title]
  }));
}

function parseJsonNodes(text: string, fallbackTitle: string) {
  try {
    const data = JSON.parse(text) as unknown;
    const nodes: MindNode[] = [];
    walkJson(data, [fallbackTitle], nodes);
    return nodes;
  } catch {
    return parsePlainText(text, fallbackTitle);
  }
}

function walkJson(value: unknown, path: string[], nodes: MindNode[]) {
  if (typeof value === "string") {
    const title = cleanText(value);
    if (title) nodes.push({ title, path: [...path, title] });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => walkJson(item, path, nodes));
    return;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const title = cleanText(String(record.title ?? record.name ?? record.text ?? record.label ?? ""));
    const nextPath = title ? [...path, title] : path;
    if (title) nodes.push({ title, path: nextPath });
    Object.values(record).forEach((item) => walkJson(item, nextPath, nodes));
  }
}

function parsePlainText(text: string, fallbackTitle: string) {
  return text
    .split(/\r?\n/)
    .map((line) => cleanText(line.replace(/^[-*#\d.\s]+/, "")))
    .filter(Boolean)
    .map((title) => ({ title, path: [fallbackTitle, title] }));
}

function groupNodes(fileName: string, nodes: MindNode[]) {
  const buckets = new Map<string, MindNode[]>();
  for (const category of knowledgeCategories) {
    buckets.set(category, []);
  }

  for (const node of nodes) {
    const category = detectCategory(node.path.join(" "));
    buckets.get(category)?.push(node);
  }

  return [...buckets.entries()]
    .filter(([, items]) => items.length > 0)
    .map(([category, items]) => ({
      title: `导入：${category}｜${fileName}`,
      category,
      body: items
        .map((item) => `- ${item.path.join(" > ")}`)
        .filter((line, index, arr) => arr.indexOf(line) === index)
        .join("\n")
    }));
}

function detectCategory(text: string) {
  const normalized = text.toLowerCase();
  return categoryRules.find((rule) => rule.keywords.some((keyword) => normalized.includes(keyword.toLowerCase())))?.category ?? "业务介绍";
}

function decodeBuffer(buffer: ArrayBuffer) {
  return new TextDecoder("utf-8").decode(buffer);
}

function cleanText(text: string) {
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

function decodeEntities(text: string) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
