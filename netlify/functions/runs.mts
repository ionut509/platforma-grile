import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import {
  getSession,
  loadUserBundle,
  readJsonBody,
  sanitizeIdArray,
  sanitizeSubjectKey,
} from "../lib/auth.js";

const db = getDatabase();

export default async (req: Request, context: Context) => {
  const session = getSession(req, context);
  if (!session) {
    return Response.json({ error: "Autentificare necesară." }, { status: 401 });
  }

  if (req.method === "GET") {
    const bundle = await loadUserBundle(db, session.uid);
    const url = new URL(req.url);
    const subjectFilter = url.searchParams.get("subject");
    const runs = subjectFilter
      ? bundle.runs.filter((r) => r.subjectKey === subjectFilter)
      : bundle.runs;
    return Response.json({ runs });
  }

  if (req.method === "POST") {
    const body = await readJsonBody<{
      subjectKey?: unknown;
      mode?: unknown;
      label?: unknown;
      scoreCorrect?: unknown;
      scoreTotal?: unknown;
      grade?: unknown;
      durationSec?: unknown;
      timeLimitSec?: unknown;
      timedOut?: unknown;
      categoryBreakdown?: unknown;
      progress?: {
        masteredIds?: unknown;
        wrongIds?: unknown;
        studiedIds?: unknown;
        bestPct?: unknown;
        sessionsCount?: unknown;
      };
    }>(req);

    if (!body) {
      return Response.json({ error: "Corp JSON invalid." }, { status: 400 });
    }

    let subjectKey: string;
    try {
      subjectKey = sanitizeSubjectKey(body.subjectKey);
    } catch {
      return Response.json({ error: "Cheie materie invalidă." }, { status: 400 });
    }

    const mode = typeof body.mode === "string" && ["practice", "exam", "ordered", "wrong"].includes(body.mode)
      ? body.mode
      : "practice";
    const label = typeof body.label === "string" && body.label.trim() ? body.label.trim().slice(0, 140) : "Sesiune";
    const scoreCorrect = Math.max(0, Math.round(Number(body.scoreCorrect) || 0));
    const scoreTotal = Math.max(1, Math.round(Number(body.scoreTotal) || 1));
    const grade = Number(Math.max(0, Math.min(10, Number(body.grade) || 0)).toFixed(2));
    const durationSec = Math.max(0, Math.round(Number(body.durationSec) || 0));
    const timeLimitSec = body.timeLimitSec === null || body.timeLimitSec === undefined
      ? null
      : Math.max(0, Math.round(Number(body.timeLimitSec) || 0));
    const timedOut = Boolean(body.timedOut);
    const breakdown = body.categoryBreakdown && typeof body.categoryBreakdown === "object"
      ? body.categoryBreakdown
      : {};

    const insertedRuns = await db.sql<{ id: number; created_at: string | Date }>`
      INSERT INTO quiz_runs (
        user_id, subject_key, mode, label, score_correct, score_total, grade,
        duration_sec, time_limit_sec, timed_out, category_breakdown
      )
      VALUES (
        ${session.uid},
        ${subjectKey},
        ${mode},
        ${label},
        ${scoreCorrect},
        ${scoreTotal},
        ${grade},
        ${durationSec},
        ${timeLimitSec},
        ${timedOut},
        ${JSON.stringify(breakdown)}::jsonb
      )
      RETURNING id, created_at
    `;

    if (body.progress) {
      const masteredIds = sanitizeIdArray(body.progress.masteredIds);
      const wrongIds = sanitizeIdArray(body.progress.wrongIds);
      const studiedIds = sanitizeIdArray(body.progress.studiedIds);
      const bestPct = body.progress.bestPct === null || body.progress.bestPct === undefined
        ? null
        : Math.max(0, Math.min(100, Math.round(Number(body.progress.bestPct) || 0)));
      const sessionsCount = Math.max(1, Math.round(Number(body.progress.sessionsCount) || 1));

      await db.sql`
        INSERT INTO user_progress (user_id, subject_key, mastered_ids, wrong_ids, studied_ids, best_pct, sessions_count, updated_at)
        VALUES (
          ${session.uid},
          ${subjectKey},
          ${JSON.stringify(masteredIds)}::jsonb,
          ${JSON.stringify(wrongIds)}::jsonb,
          ${JSON.stringify(studiedIds)}::jsonb,
          ${bestPct},
          ${sessionsCount},
          NOW()
        )
        ON CONFLICT (user_id, subject_key)
        DO UPDATE SET
          mastered_ids = EXCLUDED.mastered_ids,
          wrong_ids = EXCLUDED.wrong_ids,
          studied_ids = EXCLUDED.studied_ids,
          best_pct = CASE
            WHEN user_progress.best_pct IS NULL THEN EXCLUDED.best_pct
            WHEN EXCLUDED.best_pct IS NULL THEN user_progress.best_pct
            ELSE GREATEST(user_progress.best_pct, EXCLUDED.best_pct)
          END,
          sessions_count = GREATEST(user_progress.sessions_count, EXCLUDED.sessions_count),
          updated_at = NOW()
      `;
    }

    const bundle = await loadUserBundle(db, session.uid);
    return Response.json(
      {
        runId: Number(insertedRuns[0]?.id),
        progress: bundle.progress,
        runs: bundle.runs,
      },
      { status: 201 }
    );
  }

  return Response.json({ error: "Metodă nepermisă." }, { status: 405 });
};

export const config: Config = {
  path: "/api/runs",
  method: ["GET", "POST"],
};
