import crypto from "node:crypto";
import type { Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

const SESSION_COOKIE = "grile_session";
const OAUTH_STATE_COOKIE = "grile_oauth_state";
const TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export function getEnv(key: string): string | undefined {
  const fromNetlify = (globalThis as { Netlify?: { env?: { get: (k: string) => string | undefined } } }).Netlify?.env?.get(key);
  if (fromNetlify !== undefined) return fromNetlify;
  return typeof process !== "undefined" ? process.env[key] : undefined;
}

export function getGoogleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = getEnv("GOOGLE_CLIENT_ID")?.trim();
  const clientSecret = getEnv("GOOGLE_CLIENT_SECRET")?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export interface SessionPayload {
  uid: number;
  username: string;
  exp: number;
}

export interface ProgressEntry {
  masteredIds: number[];
  wrongIds: number[];
  studiedIds: number[];
  bestPct: number | null;
  sessionsCount: number;
  updatedAt: string;
}

export interface RunEntry {
  id: number;
  subjectKey: string;
  mode: string;
  label: string;
  scoreCorrect: number;
  scoreTotal: number;
  grade: number;
  durationSec: number;
  timeLimitSec: number | null;
  timedOut: boolean;
  categoryBreakdown: Record<string, { ok: number; total: number }>;
  createdAt: string;
}

function getSecret(): string {
  const secret = getEnv("AUTH_SESSION_SECRET");
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SESSION_SECRET environment variable is not configured.");
  }
  return secret;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPassword(password: string, hashHex: string, saltHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const stored = Buffer.from(hashHex, "hex");
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function signToken(uid: number, username: string): string {
  const payload: SessionPayload = {
    uid,
    username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    const dotIdx = token.indexOf(".");
    if (dotIdx <= 0) return null;
    const encodedPayload = token.slice(0, dotIdx);
    const providedSig = token.slice(dotIdx + 1);
    const expectedSig = crypto.createHmac("sha256", getSecret()).update(encodedPayload).digest("base64url");
    const bufA = Buffer.from(providedSig, "utf8");
    const bufB = Buffer.from(expectedSig, "utf8");
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed || typeof parsed.uid !== "number" || typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getSession(req: Request, context: Context): SessionPayload | null {
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return verifyToken(token);
  }
  const cookieVal = context.cookies.get(SESSION_COOKIE);
  if (cookieVal) {
    return verifyToken(cookieVal);
  }
  return null;
}

export function setSessionCookie(context: Context, token: string, req: Request): void {
  const isHttps = req.url.startsWith("https://") || req.headers.get("x-forwarded-proto") === "https";
  context.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor(TOKEN_TTL_MS / 1000),
    secure: isHttps,
  });
}

export function clearSessionCookie(context: Context): void {
  context.cookies.delete({ name: SESSION_COOKIE, path: "/" });
}

export function createOAuthState(context: Context, req: Request): string {
  const state = crypto.randomBytes(24).toString("base64url");
  const isHttps = req.url.startsWith("https://") || req.headers.get("x-forwarded-proto") === "https";
  context.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: state,
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: 600,
    secure: isHttps,
  });
  return state;
}

export function verifyAndClearOAuthState(context: Context, providedState: string): boolean {
  const stored = context.cookies.get(OAUTH_STATE_COOKIE) || "";
  context.cookies.delete({ name: OAUTH_STATE_COOKIE, path: "/" });
  if (!stored || !providedState) return false;
  const bufA = Buffer.from(stored, "utf8");
  const bufB = Buffer.from(providedState, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeIdArray(input: unknown): number[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<number>();
  for (const item of input) {
    const n = Number(item);
    if (Number.isInteger(n) && n > 0 && n < 100000) {
      seen.add(n);
    }
  }
  return Array.from(seen);
}

export function sanitizeSubjectKey(input: unknown): string {
  const s = typeof input === "string" ? input.trim().toLowerCase() : "";
  if (!s || !/^[a-z0-9_-]{1,32}$/.test(s)) {
    throw new Error("Invalid subjectKey");
  }
  return s;
}

export async function loadUserBundle(db: ReturnType<typeof getDatabase>, uid: number): Promise<{
  progress: Record<string, ProgressEntry>;
  runs: RunEntry[];
}> {
  const progRows = await db.sql<{
    subject_key: string;
    mastered_ids: number[] | string;
    wrong_ids: number[] | string;
    studied_ids: number[] | string;
    best_pct: number | null;
    sessions_count: number;
    updated_at: string | Date;
  }>`
    SELECT subject_key, mastered_ids, wrong_ids, studied_ids, best_pct, sessions_count, updated_at
    FROM user_progress
    WHERE user_id = ${uid}
  `;

  const progress: Record<string, ProgressEntry> = {};
  for (const row of progRows) {
    const parseArr = (val: unknown) => {
      if (Array.isArray(val)) return sanitizeIdArray(val);
      if (typeof val === "string") {
        try { return sanitizeIdArray(JSON.parse(val)); } catch { return []; }
      }
      return [];
    };
    progress[row.subject_key] = {
      masteredIds: parseArr(row.mastered_ids),
      wrongIds: parseArr(row.wrong_ids),
      studiedIds: parseArr(row.studied_ids),
      bestPct: row.best_pct === null ? null : Number(row.best_pct),
      sessionsCount: Number(row.sessions_count || 0),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  const runRows = await db.sql<{
    id: number;
    subject_key: string;
    mode: string;
    label: string;
    score_correct: number;
    score_total: number;
    grade: string | number;
    duration_sec: number;
    time_limit_sec: number | null;
    timed_out: boolean;
    category_breakdown: Record<string, { ok: number; total: number }> | string;
    created_at: string | Date;
  }>`
    SELECT id, subject_key, mode, label, score_correct, score_total, grade, duration_sec, time_limit_sec, timed_out, category_breakdown, created_at
    FROM quiz_runs
    WHERE user_id = ${uid}
    ORDER BY created_at DESC, id DESC
    LIMIT 50
  `;

  const runs: RunEntry[] = runRows.map((r) => {
    let breakdown: Record<string, { ok: number; total: number }> = {};
    if (r.category_breakdown && typeof r.category_breakdown === "object") {
      breakdown = r.category_breakdown;
    } else if (typeof r.category_breakdown === "string") {
      try { breakdown = JSON.parse(r.category_breakdown); } catch { breakdown = {}; }
    }
    return {
      id: Number(r.id),
      subjectKey: r.subject_key,
      mode: r.mode,
      label: r.label,
      scoreCorrect: Number(r.score_correct),
      scoreTotal: Number(r.score_total),
      grade: Number(r.grade),
      durationSec: Number(r.duration_sec),
      timeLimitSec: r.time_limit_sec === null ? null : Number(r.time_limit_sec),
      timedOut: Boolean(r.timed_out),
      categoryBreakdown: breakdown,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  });

  return { progress, runs };
}

export async function readJsonBody<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}
