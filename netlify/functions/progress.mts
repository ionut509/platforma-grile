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
    return Response.json(bundle);
  }

  if (req.method === "PUT") {
    const body = await readJsonBody<{
      subjectKey?: unknown;
      masteredIds?: unknown;
      wrongIds?: unknown;
      studiedIds?: unknown;
      bestPct?: unknown;
      sessionsCount?: unknown;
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

    const masteredIds = sanitizeIdArray(body.masteredIds);
    const wrongIds = sanitizeIdArray(body.wrongIds);
    const studiedIds = sanitizeIdArray(body.studiedIds);
    const bestPct = body.bestPct === null || body.bestPct === undefined
      ? null
      : Math.max(0, Math.min(100, Math.round(Number(body.bestPct) || 0)));
    const sessionsCount = Math.max(0, Math.round(Number(body.sessionsCount) || 0));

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

    return Response.json({ ok: true });
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    let subjectKey: string;
    try {
      subjectKey = sanitizeSubjectKey(url.searchParams.get("subject"));
    } catch {
      return Response.json({ error: "Cheie materie invalidă." }, { status: 400 });
    }

    await db.sql`
      DELETE FROM user_progress WHERE user_id = ${session.uid} AND subject_key = ${subjectKey}
    `;
    await db.sql`
      DELETE FROM quiz_runs WHERE user_id = ${session.uid} AND subject_key = ${subjectKey}
    `;

    const bundle = await loadUserBundle(db, session.uid);
    return Response.json({ ok: true, ...bundle });
  }

  return Response.json({ error: "Metodă nepermisă." }, { status: 405 });
};

export const config: Config = {
  path: "/api/progress",
  method: ["GET", "PUT", "DELETE"],
};
