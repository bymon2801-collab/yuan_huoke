import fs from "fs";
import path from "path";
import initSqlJs, { type Database as SqlJsDatabase } from "sql.js";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "yuan-growth.db");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

type RunResult = {
  lastInsertRowid: number;
  changes: number;
};

type PreparedQuery = {
  all: (...params: unknown[]) => unknown[];
  get: (...params: unknown[]) => unknown;
  run: (...params: unknown[]) => RunResult;
};

type DbClient = {
  prepare: (sql: string) => PreparedQuery;
  exec: (sql: string) => void;
  transaction: (callback: () => void) => () => void;
};

const globalForDb = globalThis as unknown as {
  yuanSqlJs?: Promise<DbClient>;
  yuanTransactionDepth?: number;
};

export const db = createLazyDb();

function createLazyDb(): DbClient {
  return {
    prepare(sql) {
      return {
        all: (...params) => runSync((database) => all(database, sql, params)),
        get: (...params) => runSync((database) => all(database, sql, params)[0]),
        run: (...params) => runSync((database) => run(database, sql, params))
      };
    },
    exec(sql) {
      runSync((database) => {
        database.exec(sql);
        persist(database);
      });
    },
    transaction(callback) {
      return () => {
        runSync((database) => {
          database.run("BEGIN TRANSACTION");
          globalForDb.yuanTransactionDepth = (globalForDb.yuanTransactionDepth ?? 0) + 1;
          try {
            callback();
            database.run("COMMIT");
          } catch (error) {
            try {
              database.run("ROLLBACK");
            } catch {
              // Keep the original error visible if SQLite has already ended the transaction.
            }
            throw error;
          } finally {
            globalForDb.yuanTransactionDepth = Math.max((globalForDb.yuanTransactionDepth ?? 1) - 1, 0);
            persist(database);
          }
        });
      };
    }
  };
}

function runSync<T>(callback: (database: SqlJsDatabase) => T): T {
  const store = globalForDb as typeof globalForDb & { yuanDbReady?: SqlJsDatabase };
  if (!store.yuanDbReady) {
    throw new Error("Database is not initialized yet. Use getDb() from async server components/actions.");
  }
  return callback(store.yuanDbReady);
}

export async function getDb() {
  if (!globalForDb.yuanSqlJs) {
    globalForDb.yuanSqlJs = initSqlJs({
      locateFile: (file) => path.join(process.cwd(), "node_modules", "sql.js", "dist", file)
    }).then((SQL) => {
      const bytes = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : undefined;
      const database = bytes ? new SQL.Database(bytes) : new SQL.Database();
      (globalForDb as typeof globalForDb & { yuanDbReady?: SqlJsDatabase }).yuanDbReady = database;
      initialize(database);
      persist(database);
      return db;
    });
  }
  return globalForDb.yuanSqlJs;
}

function initialize(database: SqlJsDatabase) {
  database.exec(`
CREATE TABLE IF NOT EXISTS knowledge (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  cover_title TEXT NOT NULL,
  comment_reply TEXT NOT NULL,
  dm_script TEXT NOT NULL,
  platform TEXT NOT NULL,
  tags TEXT NOT NULL,
  topic TEXT NOT NULL,
  replaced_words TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS calendar_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_id INTEGER,
  publish_date TEXT NOT NULL,
  publish_time TEXT NOT NULL,
  platform TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT '待发布',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_id INTEGER NOT NULL UNIQUE,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  favorites INTEGER NOT NULL DEFAULT 0,
  comments INTEGER NOT NULL DEFAULT 0,
  dms INTEGER NOT NULL DEFAULT 0,
  wechat_adds INTEGER NOT NULL DEFAULT 0,
  deals INTEGER NOT NULL DEFAULT 0,
  revenue REAL NOT NULL DEFAULT 0,
  customer_type TEXT NOT NULL DEFAULT '未知',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_platform TEXT NOT NULL,
  nickname TEXT NOT NULL,
  customer_type TEXT NOT NULL,
  site TEXT NOT NULL DEFAULT '',
  need TEXT NOT NULL DEFAULT '',
  added_wechat INTEGER NOT NULL DEFAULT 0,
  owner TEXT NOT NULL DEFAULT '',
  deal_amount REAL NOT NULL DEFAULT 0,
  tags TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);
}

function all(database: SqlJsDatabase, sql: string, params: unknown[]) {
  const stmt = database.prepare(sql);
  try {
    stmt.bind(params as SqlValue[]);
    const rows: Record<string, SqlValue>[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as Record<string, SqlValue>);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function run(database: SqlJsDatabase, sql: string, params: unknown[]): RunResult {
  database.run(sql, params as SqlValue[]);
  const lastInsert = all(database, "SELECT last_insert_rowid() AS id", [])[0] as { id?: number };
  const changes = all(database, "SELECT changes() AS changes", [])[0] as { changes?: number };
  if (!globalForDb.yuanTransactionDepth) {
    persist(database);
  }
  return {
    lastInsertRowid: Number(lastInsert?.id ?? 0),
    changes: Number(changes?.changes ?? 0)
  };
}

function persist(database: SqlJsDatabase) {
  fs.writeFileSync(dbPath, Buffer.from(database.export()));
}

type SqlValue = string | number | Uint8Array | null;

export type Knowledge = {
  id: number;
  title: string;
  category: string;
  body: string;
  created_at: string;
};

export type Content = {
  id: number;
  title: string;
  body: string;
  cover_title: string;
  comment_reply: string;
  dm_script: string;
  platform: string;
  tags: string;
  topic: string;
  replaced_words: string;
  created_at: string;
};

export type CalendarItem = {
  id: number;
  content_id: number | null;
  publish_date: string;
  publish_time: string;
  platform: string;
  title: string;
  body: string;
  status: string;
  created_at: string;
};

export type Metric = {
  id: number;
  content_id: number;
  views: number;
  likes: number;
  favorites: number;
  comments: number;
  dms: number;
  wechat_adds: number;
  deals: number;
  revenue: number;
  customer_type: string;
  notes: string;
  updated_at: string;
};

export type Lead = {
  id: number;
  source_platform: string;
  nickname: string;
  customer_type: string;
  site: string;
  need: string;
  added_wechat: number;
  owner: string;
  deal_amount: number;
  tags: string;
  notes: string;
  created_at: string;
};

export type ContentWithMetric = Content & Partial<Metric>;

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(date: string, offset: number) {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}
