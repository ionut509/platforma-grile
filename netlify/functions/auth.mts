import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import {
  clearSessionCookie,
  getSession,
  hashPassword,
  loadUserBundle,
  readJsonBody,
  setSessionCookie,
  signToken,
  verifyPassword,
} from "../lib/auth.js";

const db = getDatabase();

export default async (req: Request, context: Context) => {
  const action = context.params.action;

  if (req.method === "GET" && action === "me") {
    const session = getSession(req, context);
    if (!session) {
      return Response.json({ user: null });
    }
    const rows = await db.sql<{ id: number; username_display: string }>`
      SELECT id, username_display FROM users WHERE id = ${session.uid} LIMIT 1
    `;
    if (rows.length === 0) {
      clearSessionCookie(context);
      return Response.json({ user: null });
    }
    const userRow = rows[0];
    const bundle = await loadUserBundle(db, userRow.id);
    return Response.json({
      user: { id: Number(userRow.id), username: userRow.username_display },
      progress: bundle.progress,
      runs: bundle.runs,
    });
  }

  if (req.method === "POST" && action === "logout") {
    clearSessionCookie(context);
    return Response.json({ ok: true });
  }

  if (req.method === "POST" && action === "register") {
    const body = await readJsonBody<{ username?: unknown; password?: unknown }>(req);
    const rawUser = typeof body?.username === "string" ? body.username.trim() : "";
    const rawPass = typeof body?.password === "string" ? body.password : "";

    if (!rawUser || rawPass.length === 0) {
      return Response.json(
        { error: "Completează numele de utilizator și parola." },
        { status: 400 }
      );
    }

    const usernameLower = rawUser.toLowerCase();
    const { hash, salt } = hashPassword(rawPass);

    try {
      const inserted = await db.sql<{ id: number; username_display: string }>`
        INSERT INTO users (username_lower, username_display, password_hash, password_salt)
        VALUES (${usernameLower}, ${rawUser}, ${hash}, ${salt})
        RETURNING id, username_display
      `;
      const userRow = inserted[0];
      const token = signToken(Number(userRow.id), userRow.username_display);
      setSessionCookie(context, token, req);
      return Response.json(
        {
          user: { id: Number(userRow.id), username: userRow.username_display },
          token,
          progress: {},
          runs: [],
        },
        { status: 201 }
      );
    } catch (err: unknown) {
      const e = err as { code?: string; cause?: { code?: string }; message?: string };
      const pgCode = e?.code || e?.cause?.code;
      if (pgCode === "23505" || (e?.message && e.message.toLowerCase().includes("unique"))) {
        return Response.json(
          { error: "Acest nume de utilizator este deja folosit." },
          { status: 409 }
        );
      }
      console.error("Register error:", err);
      return Response.json({ error: "Eroare la crearea contului." }, { status: 500 });
    }
  }

  if (req.method === "POST" && action === "login") {
    const body = await readJsonBody<{ username?: unknown; password?: unknown }>(req);
    const rawUser = typeof body?.username === "string" ? body.username.trim() : "";
    const rawPass = typeof body?.password === "string" ? body.password : "";

    if (!rawUser || rawPass.length === 0) {
      return Response.json(
        { error: "Completează numele de utilizator și parola." },
        { status: 400 }
      );
    }

    const usernameLower = rawUser.toLowerCase();
    const rows = await db.sql<{
      id: number;
      username_display: string;
      password_hash: string;
      password_salt: string;
    }>`
      SELECT id, username_display, password_hash, password_salt
      FROM users
      WHERE username_lower = ${usernameLower}
      LIMIT 1
    `;

    if (rows.length === 0 || !verifyPassword(rawPass, rows[0].password_hash, rows[0].password_salt)) {
      return Response.json(
        { error: "Nume de utilizator sau parolă incorectă." },
        { status: 401 }
      );
    }

    const userRow = rows[0];
    const token = signToken(Number(userRow.id), userRow.username_display);
    setSessionCookie(context, token, req);
    const bundle = await loadUserBundle(db, Number(userRow.id));

    return Response.json({
      user: { id: Number(userRow.id), username: userRow.username_display },
      token,
      progress: bundle.progress,
      runs: bundle.runs,
    });
  }

  return Response.json({ error: "Rută inexistentă." }, { status: 404 });
};

export const config: Config = {
  path: "/api/auth/:action",
  method: ["GET", "POST"],
};
