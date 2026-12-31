import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { list, put } from "@vercel/blob";
import type { PersonalityProfile, QuizAnswer } from "./quiz";

let clientInstance: Client | null = null;
let initPromise: Promise<void> | null = null;

function useVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim()) && !process.env.DATABASE_URL?.trim();
}

function getDbUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
  if (configured) return configured;
  if (process.env.VERCEL === "1") return "file:/tmp/app.db";
  return "file:data/app.db";
}

function getClient(): Client {
  if (clientInstance) return clientInstance;

  const url = getDbUrl();
  if (url.startsWith("file:")) {
    const rawFilePath = url.slice("file:".length);
    if (rawFilePath && rawFilePath !== ":memory:") {
      const dir = path.dirname(path.resolve(process.cwd(), rawFilePath));
      mkdirSync(dir, { recursive: true });
    }
  }

  clientInstance = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined,
  });
  return clientInstance;
}

export async function ensureDbReady(): Promise<Client> {
  const client = getClient();
  if (!initPromise) {
    initPromise = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS respondents (
          id TEXT PRIMARY KEY,
          full_name TEXT NOT NULL,
          identifier TEXT,
          created_at TEXT NOT NULL
        )
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS quiz_submissions (
          id TEXT PRIMARY KEY,
          respondent_id TEXT NOT NULL,
          answers_json TEXT NOT NULL,
          trait_scores_json TEXT NOT NULL,
          personality_code TEXT NOT NULL,
          archetype TEXT NOT NULL,
          personality_summary TEXT NOT NULL,
          report_preference_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (respondent_id) REFERENCES respondents(id)
        )
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS reports (
          id TEXT PRIMARY KEY,
          submission_id TEXT NOT NULL,
          topic TEXT NOT NULL,
          title TEXT NOT NULL,
          angle_summary TEXT NOT NULL,
          headings_json TEXT NOT NULL,
          content_md TEXT NOT NULL,
          similarity_score REAL NOT NULL,
          generation_mode TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (submission_id) REFERENCES quiz_submissions(id)
        )
      `);
    })();
  }
  await initPromise;
  return client;
}

export interface ExclusionRecord {
  id: string;
  title: string;
  angleSummary: string;
  headings: string[];
  contentMd: string;
}

export interface SaveRecordInput {
  respondentId: string;
  fullName: string;
  identifier?: string;
  submissionId: string;
  answers: QuizAnswer[];
  profile: PersonalityProfile;
  reportId: string;
  topic: string;
  title: string;
  angleSummary: string;
  headings: string[];
  contentMd: string;
  similarityScore: number;
  generationMode: "gemini" | "local-engine";
}

export interface PublicReportSummary {
  id: string;
  fullName: string;
  identifier: string | null;
  personalityCode: string;
  archetype: string;
  title: string;
  angleSummary: string;
  similarityScore: number;
  generationMode: string;
  createdAt: string;
}

export interface ReportDetail {
  id: string;
  fullName: string;
  identifier: string | null;
  answers: QuizAnswer[];
  profile: PersonalityProfile;
  topic: string;
  title: string;
  angleSummary: string;
  headings: string[];
  contentMd: string;
  similarityScore: number;
  generationMode: string;
  createdAt: string;
}

async function fetchBlobReport(url: string): Promise<ReportDetail | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as ReportDetail;
  } catch {
    return null;
  }
}

async function listBlobReportDetails(limit = 30): Promise<ReportDetail[]> {
  const { blobs } = await list({ prefix: "reports/", limit: Math.min(limit, 100) });
  const sorted = [...blobs].sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
  );
  const details = await Promise.all(sorted.slice(0, limit).map((b) => fetchBlobReport(b.url)));
  return details.filter((item): item is ReportDetail => item !== null);
}

export async function getRecentReportExclusions(limit = 30): Promise<ExclusionRecord[]> {
  if (useVercelBlob()) {
    const items = await listBlobReportDetails(limit);
    return items.map((item) => ({
      id: item.id,
      title: item.title,
      angleSummary: item.angleSummary,
      headings: item.headings,
      contentMd: item.contentMd,
    }));
  }

  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT id, title, angle_summary, headings_json, content_md
          FROM reports
          ORDER BY created_at DESC
          LIMIT ?`,
    args: [limit],
  });

  return res.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    angleSummary: String(row.angle_summary),
    headings: safeJsonParse<string[]>(String(row.headings_json), []),
    contentMd: String(row.content_md),
  }));
}

export async function saveSubmissionAndReport(input: SaveRecordInput): Promise<void> {
  const now = new Date().toISOString();

  if (useVercelBlob()) {
    const record: ReportDetail = {
      id: input.reportId,
      fullName: input.fullName,
      identifier: input.identifier ?? null,
      answers: input.answers,
      profile: input.profile,
      topic: input.topic,
      title: input.title,
      angleSummary: input.angleSummary,
      headings: input.headings,
      contentMd: input.contentMd,
      similarityScore: input.similarityScore,
      generationMode: input.generationMode,
      createdAt: now,
    };

    await put(`reports/${input.reportId}.json`, JSON.stringify(record), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json; charset=utf-8",
    });
    return;
  }

  const db = await ensureDbReady();
  await db.batch(
    [
      {
        sql: `INSERT INTO respondents (id, full_name, identifier, created_at)
              VALUES (?, ?, ?, ?)`,
        args: [input.respondentId, input.fullName, input.identifier ?? null, now],
      },
      {
        sql: `INSERT INTO quiz_submissions (
                id, respondent_id, answers_json, trait_scores_json,
                personality_code, archetype, personality_summary,
                report_preference_json, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          input.submissionId,
          input.respondentId,
          JSON.stringify(input.answers),
          JSON.stringify(input.profile.scores),
          input.profile.code,
          input.profile.archetype,
          input.profile.summary,
          JSON.stringify(input.profile.reportPreference),
          now,
        ],
      },
      {
        sql: `INSERT INTO reports (
                id, submission_id, topic, title, angle_summary,
                headings_json, content_md, similarity_score,
                generation_mode, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          input.reportId,
          input.submissionId,
          input.topic,
          input.title,
          input.angleSummary,
          JSON.stringify(input.headings),
          input.contentMd,
          input.similarityScore,
          input.generationMode,
          now,
        ],
      },
    ],
    "write",
  );
}

export async function listPublicReports(limit = 30): Promise<PublicReportSummary[]> {
  if (useVercelBlob()) {
    const items = await listBlobReportDetails(limit);
    return items.map((item) => ({
      id: item.id,
      fullName: item.fullName,
      identifier: item.identifier,
      personalityCode: item.profile.code,
      archetype: item.profile.archetype,
      title: item.title,
      angleSummary: item.angleSummary,
      similarityScore: item.similarityScore,
      generationMode: item.generationMode,
      createdAt: item.createdAt,
    }));
  }

  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT
            r.id,
            p.full_name,
            p.identifier,
            s.personality_code,
            s.archetype,
            r.title,
            r.angle_summary,
            r.similarity_score,
            r.generation_mode,
            r.created_at
          FROM reports r
          INNER JOIN quiz_submissions s ON r.submission_id = s.id
          INNER JOIN respondents p ON s.respondent_id = p.id
          ORDER BY r.created_at DESC
          LIMIT ?`,
    args: [limit],
  });

  return res.rows.map((row) => ({
    id: String(row.id),
    fullName: String(row.full_name),
    identifier: row.identifier ? String(row.identifier) : null,
    personalityCode: String(row.personality_code),
    archetype: String(row.archetype),
    title: String(row.title),
    angleSummary: String(row.angle_summary),
    similarityScore: Number(row.similarity_score),
    generationMode: String(row.generation_mode),
    createdAt: String(row.created_at),
  }));
}

export async function getReportDetail(id: string): Promise<ReportDetail | null> {
  if (useVercelBlob()) {
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
    if (!safeId) return null;
    const { blobs } = await list({ prefix: `reports/${safeId}.json`, limit: 1 });
    const match = blobs.find((b) => b.pathname === `reports/${safeId}.json`);
    if (!match) return null;
    return fetchBlobReport(match.url);
  }

  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT
            r.id,
            p.full_name,
            p.identifier,
            s.answers_json,
            s.trait_scores_json,
            s.personality_code,
            s.archetype,
            s.personality_summary,
            s.report_preference_json,
            r.topic,
            r.title,
            r.angle_summary,
            r.headings_json,
            r.content_md,
            r.similarity_score,
            r.generation_mode,
            r.created_at
          FROM reports r
          INNER JOIN quiz_submissions s ON r.submission_id = s.id
          INNER JOIN respondents p ON s.respondent_id = p.id
          WHERE r.id = ?
          LIMIT 1`,
    args: [id],
  });

  const row = res.rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    fullName: String(row.full_name),
    identifier: row.identifier ? String(row.identifier) : null,
    answers: safeJsonParse<QuizAnswer[]>(String(row.answers_json), []),
    profile: {
      scores: safeJsonParse(String(row.trait_scores_json), {
        analytical: 50,
        structured: 50,
        concise: 50,
        practical: 50,
      }),
      code: String(row.personality_code),
      archetype: String(row.archetype),
      summary: String(row.personality_summary),
      reportPreference: safeJsonParse(String(row.report_preference_json), {
        structureStyle: "",
        toneStyle: "",
        evidenceStyle: "",
        depthLevel: "",
        focusPriority: "",
        summary: "",
        signals: [],
      }),
    },
    topic: String(row.topic),
    title: String(row.title),
    angleSummary: String(row.angle_summary),
    headings: safeJsonParse<string[]>(String(row.headings_json), []),
    contentMd: String(row.content_md),
    similarityScore: Number(row.similarity_score),
    generationMode: String(row.generation_mode),
    createdAt: String(row.created_at),
  };
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
