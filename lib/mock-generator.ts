import { cleanContentFields } from "@/lib/sensitive";

type KnowledgeSource = {
  title: string;
  category: string;
  body: string;
};

export type GeneratedContent = {
  title: string;
  body: string;
  coverTitle: string;
  commentReply: string;
  dmScript: string;
  platform: string;
  tags: string;
  replacedWords: string;
};

const platformStyles: Record<string, string> = {
  "朋友圈": "老板口吻、成交感强、适合私域",
  "小红书": "避坑清单、案例感、适合搜索",
  "抖音": "开头抓痛点、短句、强节奏",
  "视频号": "专业可信、适合讲风险和方法",
  "公众号": "结构完整、适合深度科普",
  "官网文章": "正式清晰、适合沉淀搜索流量"
};

const skillAngles: Record<string, string[]> = {
  "亚马逊评价业务": [
    "卖家为什么需要先做评价风险诊断",
    "评价内容对转化率的真实影响",
    "哪些店铺阶段更适合做客户反馈管理",
    "评价维护不是万能药，先看链接基础"
  ],
  "优势卖点": [
    "为什么页面信任度会影响广告转化",
    "新品早期最缺的不是流量，而是信任证据",
    "稳定服务流程比低价更重要",
    "从咨询到成交，客户最看重的3个确定性"
  ],
  "风险科普": [
    "评价相关服务最容易踩的风险点",
    "高风险需求应该如何提前筛掉",
    "卖家不要只看结果承诺，更要看风控边界",
    "亚马逊链接异常前通常有哪些信号"
  ],
  "新品冷启动": [
    "新品快速冷启动的正确顺序",
    "新品没有反馈时怎么建立第一轮信任",
    "冷启动阶段要先优化哪些页面信号",
    "广告投放前先补齐哪些转化基础"
  ],
  "客户转化话术": [
    "客户问效果时怎么回答更稳",
    "客户担心风险时的解释顺序",
    "从询盘到加微信的3句引导",
    "价格敏感客户怎么先讲价值"
  ],
  "代理招商": [
    "代理最关心的交付边界怎么讲",
    "适合代理转介绍的服务卖点",
    "代理合作前必须讲清楚的风控规则",
    "让代理愿意长期合作的资料包"
  ],
  "价格异议处理": [
    "客户嫌贵时不要马上降价",
    "报价前先确认这4个店铺信息",
    "价格差异背后的服务差异",
    "低价需求为什么反而更高风险"
  ]
};

const skillKeywords: Record<string, string[]> = {
  "亚马逊评价业务": ["亚马逊", "评价", "反馈", "review", "直评", "上评", "评分"],
  "优势卖点": ["优势", "卖点", "转化", "信任", "反馈", "评价", "冷启动"],
  "风险科普": ["风险", "风控", "敏感", "异常", "违规", "封号", "掉评"],
  "新品冷启动": ["新品", "冷启动", "新链接", "广告", "转化", "起量"],
  "客户转化话术": ["话术", "回复", "私信", "咨询", "客户", "成交", "加微信"],
  "代理招商": ["代理", "招商", "合作", "分销", "渠道", "转介绍"],
  "价格异议处理": ["价格", "报价", "费用", "贵", "套餐", "成本"]
};

export function generateMockContents(params: {
  platform: string;
  topic: string;
  count: number;
  knowledge: KnowledgeSource[];
  skill?: string;
}): GeneratedContent[] {
  const skill = params.skill || inferSkill(params.topic, params.knowledge);
  const source = pickRelevantKnowledge(params.knowledge, params.topic, skill).slice(0, 6);
  const sourceText = source.length
    ? source.map((item) => `${item.category}：${item.title}\n${item.body}`).join("\n\n")
    : "知识库里还没有相关资料。建议先导入亚马逊评价业务、接单规则、风控边界、价格说明和客户话术。";

  return Array.from({ length: params.count }).map((_, index) => {
    const angle = pickAngle(skill, params.topic, index);
    const raw = {
      title: buildTitle(params.platform, params.topic, skill, angle, index),
      body: buildBody(params.platform, params.topic, skill, angle, sourceText, index),
      coverTitle: buildCoverTitle(params.topic, skill, angle),
      commentReply: buildCommentReply(params.topic, skill, index),
      dmScript: buildDmScript(params.topic, skill),
      platform: params.platform,
      tags: `${params.topic}, ${skill}, ${angle}, ${platformStyles[params.platform] ?? "通用内容"}`
    };
    const { cleaned, hits } = cleanContentFields(raw);

    return {
      ...cleaned,
      replacedWords: JSON.stringify(hits)
    };
  });
}

function inferSkill(topic: string, knowledge: KnowledgeSource[]) {
  const text = `${topic}\n${knowledge.map((item) => `${item.title}\n${item.body}`).join("\n")}`;
  const match = Object.entries(skillKeywords).find(([, keywords]) => keywords.some((keyword) => text.includes(keyword)));
  return match?.[0] ?? "亚马逊评价业务";
}

function pickRelevantKnowledge(knowledge: KnowledgeSource[], topic: string, skill: string) {
  const keywords = [...(skillKeywords[skill] ?? []), ...topic.split(/[，,、\s]+/).filter(Boolean)];
  return [...knowledge].sort((a, b) => scoreKnowledge(b, keywords) - scoreKnowledge(a, keywords));
}

function scoreKnowledge(item: KnowledgeSource, keywords: string[]) {
  const text = `${item.title}\n${item.category}\n${item.body}`.toLowerCase();
  return keywords.reduce((score, keyword) => score + (text.includes(keyword.toLowerCase()) ? 1 : 0), 0);
}

function pickAngle(skill: string, topic: string, index: number) {
  const angles = skillAngles[skill] ?? skillAngles["亚马逊评价业务"];
  const angle = angles[index % angles.length];
  if (topic.includes("新品") && skill !== "新品冷启动") {
    return "新品冷启动阶段：" + angle;
  }
  return angle;
}

function buildTitle(platform: string, topic: string, skill: string, angle: string, index: number) {
  const prefixes: Record<string, string> = {
    "朋友圈": "卖家咨询最多的问题",
    "小红书": "亚马逊卖家避坑",
    "抖音": "别急着投广告",
    "视频号": "跨境卖家经营笔记",
    "公众号": "亚马逊评价业务拆解",
    "官网文章": "亚马逊卖家服务指南"
  };
  return `${prefixes[platform] ?? "跨境卖家指南"}｜${topic}：${angle}${index % 2 === 0 ? "" : "怎么做更稳"}`;
}

function buildCoverTitle(topic: string, skill: string, angle: string) {
  if (skill === "新品冷启动") return `新品冷启动：先补信任，再放流量`;
  if (skill === "风险科普") return `做${topic}前，先看风险边界`;
  if (skill === "优势卖点") return `${topic}的3个核心价值`;
  return `${topic}：${angle}`;
}

function buildBody(platform: string, topic: string, skill: string, angle: string, sourceText: string, index: number) {
  const hook = platform === "抖音"
    ? `新品没转化，不一定是广告不行，可能是页面信任度还没搭起来。`
    : `很多亚马逊卖家问${topic}，真正要先判断的不是“能不能做”，而是“这个链接适不适合做、风险在哪里”。`;

  const core = buildSkillSection(skill, topic);
  const source = sourceText.slice(0, 520);
  const close = index % 2 === 0
    ? `如果你现在是新品、低评星、广告烧不动，建议先做一次链接诊断，再决定下一步。`
    : `适合先把站点、类目、链接阶段和当前卡点发出来，按风险等级拆方案。`;

  return `${hook}

主题：${topic}
内容方向：${skill}
切入角度：${angle}

${core}

结合知识库资料，可以这样讲：
${source}

营销表达建议：
1. 先讲卖家的真实痛点，比如新品没有信任、广告转化差、询盘少；
2. 再讲合规边界和服务流程，不做绝对承诺；
3. 最后引导客户发站点、类目、链接阶段，进入人工诊断。

${close}`;
}

function buildSkillSection(skill: string, topic: string) {
  const sections: Record<string, string> = {
    "亚马逊评价业务": `这类内容要围绕“评价信任度、链接基础、买家反馈、风险诊断”展开。不要只讲${topic}本身，要把卖家为什么需要它、什么阶段适合、哪些情况不建议做讲清楚。`,
    "优势卖点": `重点讲优势：提升页面信任感、辅助新品建立第一轮信任证据、帮助客户理解真实转化问题、让服务边界更清晰。`,
    "风险科普": `重点讲风险：平台规则、异常展示、客户预期过高、服务承诺过度、资料不完整。越是风险业务，越要先讲边界。`,
    "新品冷启动": `重点讲新品冷启动顺序：先检查链接基础，再梳理评价反馈与页面信任度，再配合广告和内容种草，不建议一上来只盯单一指标。`,
    "客户转化话术": `重点讲话术：先问站点和类目，再问链接阶段和卡点，最后解释周期、边界、价格和风险，不用绝对化承诺压成交。`,
    "代理招商": `重点讲代理合作：资料包、交付边界、客户筛选、风控词库、报价规则和售后协同，让代理知道什么客户能接、什么客户不能接。`,
    "价格异议处理": `重点讲价格：不要只比单价，要解释诊断、风控、交付、售后和长期稳定性的差异。价格敏感客户要先判断需求风险。`
  };
  return sections[skill] ?? sections["亚马逊评价业务"];
}

function buildCommentReply(topic: string, skill: string, index: number) {
  if (skill === "新品冷启动") {
    return `可以先发我站点、类目和新品当前阶段，我帮你看是页面基础问题、反馈问题，还是广告转化问题。`;
  }
  if (skill === "风险科普") {
    return `这类需求建议先做风险诊断，不同站点、类目和链接状态，处理方式不一样。`;
  }
  return index % 2 === 0
    ? `你可以把站点、类目、链接阶段发我，我帮你判断适合从哪一步优化。`
    : `先不要急着定方案，发我当前卡点，我按风险和转化两个维度帮你拆。`;
}

function buildDmScript(topic: string, skill: string) {
  return `你好，我看你关注的是${topic}。你可以发我：平台站点、类目、新品/老品、当前评价反馈情况、主要卡点。我先帮你做一版${skill}诊断。`;
}
