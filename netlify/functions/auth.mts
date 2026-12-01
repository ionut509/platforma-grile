import crypto from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import {
  clearSessionCookie,
  createOAuthState,
  getGoogleConfig,
  getSession,
  hashPassword,
  loadUserBundle,
  readJsonBody,
  setSessionCookie,
  signToken,
  verifyAndClearOAuthState,
  verifyPassword,
} from "../lib/auth.js";

const db = getDatabase();

interface DbUserRow {
  id: number;
  username_display: string;
  auth_provider: string;
  google_email: string | null;
  avatar_url: string | null;
}

function serializeUser(row: DbUserRow) {
  return {
    id: Number(row.id),
    username: row.username_display,
    provider: row.auth_provider || "local",
    email: row.google_email || null,
    avatarUrl: row.avatar_url || null,
  };
}

function redirectToApp(req: Request, pathWithQuery: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: new URL(pathWithQuery, req.url).toString() },
  });
}

async function allocateUniqueUsername(baseRaw: string): Promise<{ lower: string; display: string }> {
  const cleaned = baseRaw.replace(/\s+/g, " ").trim().slice(0, 32) || "Utilizator Google";
  const baseLower = cleaned.toLowerCase();

  const exact = await db.sql<{ id: number }>`
    SELECT id FROM users WHERE username_lower = ${baseLower} LIMIT 1
  `;
  if (exact.length === 0) {
    return { lower: baseLower, display: cleaned };
  }

  for (let i = 2; i <= 25; i++) {
    const candidateDisplay = `${cleaned} ${i}`.slice(0, 36);
    const candidateLower = candidateDisplay.toLowerCase();
    const exists = await db.sql<{ id: number }>`
      SELECT id FROM users WHERE username_lower = ${candidateLower} LIMIT 1
    `;
    if (exists.length === 0) {
      return { lower: candidateLower, display: candidateDisplay };
    }
  }

  const suffix = crypto.randomBytes(3).toString("hex");
  const fallbackDisplay = `${cleaned.slice(0, 24)}_${suffix}`;
  return { lower: fallbackDisplay.toLowerCase(), display: fallbackDisplay };
}

export default async (req: Request, context: Context) => {
  const action = context.params.action;
  const googleEnabled = Boolean(getGoogleConfig());

  if (req.method === "GET" && action === "me") {
    const session = getSession(req, context);
    if (!session) {
      return Response.json({ user: null, googleEnabled });
    }
    const rows = await db.sql<DbUserRow>`
      SELECT id, username_display, auth_provider, google_email, avatar_url
      FROM users WHERE id = ${session.uid} LIMIT 1
    `;
    if (rows.length === 0) {
      clearSessionCookie(context);
      return Response.json({ user: null, googleEnabled });
    }
    const userRow = rows[0];
    const bundle = await loadUserBundle(db, userRow.id);
    return Response.json({
      user: serializeUser(userRow),
      googleEnabled,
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

    if (rawPass.length < 4) {
      return Response.json(
        { error: "Parola trebuie să aibă cel puțin 4 caractere." },
        { status: 400 }
      );
    }

    const usernameLower = rawUser.toLowerCase();
    const existing = await db.sql<{ id: number }>`
      SELECT id FROM users WHERE username_lower = ${usernameLower} LIMIT 1
    `;
    if (existing.length > 0) {
      return Response.json(
        { error: "Acest nume de utilizator este deja folosit." },
        { status: 409 }
      );
    }

    const { hash, salt } = hashPassword(rawPass);

    try {
      const inserted = await db.sql<DbUserRow>`
        INSERT INTO users (username_lower, username_display, password_hash, password_salt, auth_provider)
        VALUES (${usernameLower}, ${rawUser}, ${hash}, ${salt}, 'local')
        RETURNING id, username_display, auth_provider, google_email, avatar_url
      `;
      const userRow = inserted[0];
      const token = signToken(Number(userRow.id), userRow.username_display);
      setSessionCookie(context, token, req);
      return Response.json(
        {
          user: serializeUser(userRow),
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
    const rows = await db.sql<DbUserRow & { password_hash: string; password_salt: string }>`
      SELECT id, username_display, password_hash, password_salt, auth_provider, google_email, avatar_url
      FROM users
      WHERE username_lower = ${usernameLower}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return Response.json(
        { error: "Nume de utilizator sau parolă incorectă." },
        { status: 401 }
      );
    }

    const userRow = rows[0];
    if (userRow.auth_provider === "google" && !userRow.password_hash) {
      return Response.json(
        { error: "Acest cont folosește autentificarea cu Google. Apasă «Continuă cu Google»." },
        { status: 401 }
      );
    }

    if (!verifyPassword(rawPass, userRow.password_hash, userRow.password_salt)) {
      return Response.json(
        { error: "Nume de utilizator sau parolă incorectă." },
        { status: 401 }
      );
    }

    const token = signToken(Number(userRow.id), userRow.username_display);
    setSessionCookie(context, token, req);
    const bundle = await loadUserBundle(db, Number(userRow.id));

    return Response.json({
      user: serializeUser(userRow),
      token,
      progress: bundle.progress,
      runs: bundle.runs,
    });
  }

  if (req.method === "GET" && action === "google") {
    const googleCfg = getGoogleConfig();
    if (!googleCfg) {
      return redirectToApp(req, "/?auth_error=google_not_configured");
    }
    const state = createOAuthState(context, req);
    const redirectUri = new URL("/api/auth/google-callback", req.url).toString();
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", googleCfg.clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("prompt", "select_account");

    return new Response(null, {
      status: 302,
      headers: { Location: authUrl.toString() },
    });
  }

  if (req.method === "GET" && action === "google-callback") {
    const googleCfg = getGoogleConfig();
    if (!googleCfg) {
      return redirectToApp(req, "/?auth_error=google_not_configured");
    }

    const reqUrl = new URL(req.url);
    const oauthErr = reqUrl.searchParams.get("error");
    const code = reqUrl.searchParams.get("code") || "";
    const state = reqUrl.searchParams.get("state") || "";

    if (oauthErr) {
      return redirectToApp(req, "/?auth_error=google_cancelled");
    }
    if (!code || !verifyAndClearOAuthState(context, state)) {
      return redirectToApp(req, "/?auth_error=google_failed");
    }

    try {
      const redirectUri = new URL("/api/auth/google-callback", req.url).toString();
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: googleCfg.clientId,
          client_secret: googleCfg.clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenRes.ok || !tokenJson.access_token) {
        return redirectToApp(req, "/?auth_error=google_failed");
      }

      const userInfoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      const profile = (await userInfoRes.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        picture?: string;
      };
      if (!userInfoRes.ok || !profile.sub) {
        return redirectToApp(req, "/?auth_error=google_failed");
      }

      const sub = String(profile.sub);
      const email = profile.email ? String(profile.email) : null;
      const picture = profile.picture ? String(profile.picture) : null;
      const existingRows = await db.sql<DbUserRow>`
        SELECT id, username_display, auth_provider, google_email, avatar_url
        FROM users WHERE google_sub = ${sub} LIMIT 1
      `;

      let userRow: DbUserRow;
      if (existingRows.length > 0) {
        userRow = existingRows[0];
        if (userRow.google_email !== email || userRow.avatar_url !== picture) {
          const updated = await db.sql<DbUserRow>`
            UPDATE users
            SET google_email = ${email}, avatar_url = ${picture}
            WHERE id = ${userRow.id}
            RETURNING id, username_display, auth_provider, google_email, avatar_url
          `;
          if (updated.length > 0) userRow = updated[0];
        }
      } else {
        const baseName = (profile.name && profile.name.trim()) || (email ? email.split("@")[0] : "") || "Utilizator Google";
        const unique = await allocateUniqueUsername(baseName);
        const inserted = await db.sql<DbUserRow>`
          INSERT INTO users (username_lower, username_display, password_hash, password_salt, auth_provider, google_sub, google_email, avatar_url)
          VALUES (${unique.lower}, ${unique.display}, '', '', 'google', ${sub}, ${email}, ${picture})
          RETURNING id, username_display, auth_provider, google_email, avatar_url
        `;
        userRow = inserted[0];
      }

      const token = signToken(Number(userRow.id), userRow.username_display);
      setSessionCookie(context, token, req);
      return redirectToApp(req, "/");
    } catch (err) {
      console.error("Google callback error:", err);
      return redirectToApp(req, "/?auth_error=google_failed");
    }
  }

  return Response.json({ error: "Rută inexistentă." }, { status: 404 });
};

export const config: Config = {
  path: "/api/auth/:action",
  method: ["GET", "POST"],
};
