"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calendarStatuses, contentSkills, customerTypes, knowledgeCategories, platforms } from "@/lib/constants";
import { db, getDb, addDays, today } from "@/lib/db";
import { generateMockContents } from "@/lib/mock-generator";
import { parseKnowledgeImport } from "@/lib/mindmap-importer";

function value(formData: FormData, key: string, fallback = "") {
  return String(formData.get(key) ?? fallback).trim();
}

function numberValue(formData: FormData, key: string) {
  return Number(formData.get(key) ?? 0) || 0;
}

function ensureChoice(valueToCheck: string, choices: readonly string[], fallback: string) {
  return choices.includes(valueToCheck) ? valueToCheck : fallback;
}

export async function saveKnowledge(formData: FormData) {
  await getDb();
  const id = value(formData, "id");
  const title = value(formData, "title");
  const category = ensureChoice(value(formData, "category"), knowledgeCategories, "业务介绍");
  const body = value(formData, "body");

  if (!title || !body) return;

  if (id) {
    db.prepare("UPDATE knowledge SET title = ?, category = ?, body = ? WHERE id = ?").run(title, category, body, id);
  } else {
    db.prepare("INSERT INTO knowledge (title, category, body) VALUES (?, ?, ?)").run(title, category, body);
  }
  revalidatePath("/knowledge");
  redirect("/knowledge");
}

export async function deleteKnowledge(formData: FormData) {
  await getDb();
  db.prepare("DELETE FROM knowledge WHERE id = ?").run(value(formData, "id"));
  revalidatePath("/knowledge");
}

export async function importKnowledgeFile(formData: FormData) {
  await getDb();
  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) {
    redirect("/import?error=empty");
  }

  const items = await parseKnowledgeImport(file);
  if (!items.length) {
    redirect("/import?error=empty");
  }

  const insert = db.prepare("INSERT INTO knowledge (title, category, body) VALUES (?, ?, ?)");
  const transaction = db.transaction(() => {
    for (const item of items) {
      insert.run(item.title, item.category, item.body);
    }
  });
  transaction();

  revalidatePath("/import");
  revalidatePath("/knowledge");
  redirect(`/import?imported=${items.length}`);
}

export async function generateContent(formData: FormData) {
  await getDb();
  const platform = ensureChoice(value(formData, "platform"), platforms, "朋友圈");
  const topic = value(formData, "topic", "跨境卖家获客");
  const skill = ensureChoice(value(formData, "skill"), contentSkills, "亚马逊评价业务");
  const count = Math.min(Math.max(numberValue(formData, "count"), 1), 20);
  const startDate = value(formData, "startDate", today());
  const publishTime = value(formData, "publishTime", "10:00");
  const knowledge = db.prepare("SELECT title, category, body FROM knowledge ORDER BY created_at DESC").all() as {
    title: string;
    category: string;
    body: string;
  }[];

  const insertContent = db.prepare(
    `INSERT INTO contents (title, body, cover_title, comment_reply, dm_script, platform, tags, topic, replaced_words)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertCalendar = db.prepare(
    `INSERT INTO calendar_items (content_id, publish_date, publish_time, platform, title, body, status)
     VALUES (?, ?, ?, ?, ?, ?, '待发布')`
  );

  const transaction = db.transaction(() => {
    const generated = generateMockContents({ platform, topic, count, knowledge, skill });
    generated.forEach((item, index) => {
      const result = insertContent.run(
        item.title,
        item.body,
        item.coverTitle,
        item.commentReply,
        item.dmScript,
        item.platform,
        item.tags,
        topic,
        item.replacedWords
      );
      insertCalendar.run(result.lastInsertRowid, addDays(startDate, index), publishTime, item.platform, item.title, item.body);
    });
  });
  transaction();

  revalidatePath("/");
  revalidatePath("/content");
  revalidatePath("/calendar");
  redirect("/calendar");
}

export async function updateCalendarStatus(formData: FormData) {
  await getDb();
  const status = ensureChoice(value(formData, "status"), calendarStatuses, "待发布");
  db.prepare("UPDATE calendar_items SET status = ? WHERE id = ?").run(status, value(formData, "id"));
  revalidatePath("/calendar");
}

export async function deleteCalendarItems(formData: FormData) {
  await getDb();
  const ids = formData
    .getAll("calendarIds")
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0);

  if (!ids.length) {
    revalidatePath("/calendar");
    return;
  }

  const remove = db.prepare("DELETE FROM calendar_items WHERE id = ?");
  const transaction = db.transaction(() => {
    for (const id of ids) {
      remove.run(id);
    }
  });
  transaction();
  revalidatePath("/");
  revalidatePath("/calendar");
}

export async function saveMetrics(formData: FormData) {
  await getDb();
  const contentId = numberValue(formData, "contentId");
  const customerType = ensureChoice(value(formData, "customerType"), customerTypes, "未知");
  db.prepare(
    `INSERT INTO metrics (content_id, views, likes, favorites, comments, dms, wechat_adds, deals, revenue, customer_type, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(content_id) DO UPDATE SET
       views = excluded.views,
       likes = excluded.likes,
       favorites = excluded.favorites,
       comments = excluded.comments,
       dms = excluded.dms,
       wechat_adds = excluded.wechat_adds,
       deals = excluded.deals,
       revenue = excluded.revenue,
       customer_type = excluded.customer_type,
       notes = excluded.notes,
       updated_at = CURRENT_TIMESTAMP`
  ).run(
    contentId,
    numberValue(formData, "views"),
    numberValue(formData, "likes"),
    numberValue(formData, "favorites"),
    numberValue(formData, "comments"),
    numberValue(formData, "dms"),
    numberValue(formData, "wechatAdds"),
    numberValue(formData, "deals"),
    numberValue(formData, "revenue"),
    customerType,
    value(formData, "notes")
  );
  revalidatePath("/data");
  revalidatePath("/analysis");
  redirect("/analysis");
}

export async function saveLead(formData: FormData) {
  await getDb();
  const id = value(formData, "id");
  const sourcePlatform = ensureChoice(value(formData, "sourcePlatform"), platforms, "朋友圈");
  const customerType = ensureChoice(value(formData, "customerType"), customerTypes, "未知");
  const data = [
    sourcePlatform,
    value(formData, "nickname"),
    customerType,
    value(formData, "site"),
    value(formData, "need"),
    formData.get("addedWechat") ? 1 : 0,
    value(formData, "owner"),
    numberValue(formData, "dealAmount"),
    formData.getAll("tags").join(","),
    value(formData, "notes")
  ];

  if (!data[1]) return;

  if (id) {
    db.prepare(
      `UPDATE leads SET source_platform = ?, nickname = ?, customer_type = ?, site = ?, need = ?, added_wechat = ?,
       owner = ?, deal_amount = ?, tags = ?, notes = ? WHERE id = ?`
    ).run(...data, id);
  } else {
    db.prepare(
      `INSERT INTO leads (source_platform, nickname, customer_type, site, need, added_wechat, owner, deal_amount, tags, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(...data);
  }
  revalidatePath("/leads");
  redirect("/leads");
}

export async function deleteLead(formData: FormData) {
  await getDb();
  db.prepare("DELETE FROM leads WHERE id = ?").run(value(formData, "id"));
  revalidatePath("/leads");
}
