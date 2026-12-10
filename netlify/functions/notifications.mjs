
import { randomUUID } from "node:crypto";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  normalizeTasks,
} from "./lib/notification-core.mjs";
import {
  getVapidConfig,
  getNotificationsStore,
  validateSubscription,
} from "./lib/push-service.mjs";

const SESSION_COOKIE = "taskmaster_session";
const PROFILE_PREFIX = "profiles/";
const MAX_REQUEST_BYTES = 1024 * 1024;

const DEFAULT_PROFILE = Object.freeze({
  subscription: null,
  settings: DEFAULT_SETTINGS,
  tasks: [],
});

function getCookie(request, name) {
  const cookie = request.headers.get("cookie") || "";

  const entry = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return entry ? entry.slice(name.length + 1) : null;
}

function isSessionId(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}

function response(request, body, status = 200, newSessionId = null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });

  if (newSessionId) {
    const secure =
      new URL(request.url).protocol === "https:" ? "; Secure" : "";

    headers.set(
      "set-cookie",
      `${SESSION_COOKIE}=${newSessionId}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${secure}`
    );
  }

  return new Response(JSON.stringify(body), { status, headers });
}

function profileKey(sessionId) {
  return `${PROFILE_PREFIX}${sessionId}`;
}

async function readProfile(sessionId) {
  const store = getNotificationsStore();

  return (
    (await store.get(profileKey(sessionId), {
      type: "json",
      consistency: "strong",
    })) || {
      ...DEFAULT_PROFILE,
      settings: { ...DEFAULT_SETTINGS },
      tasks: [],
    }
  );
}

async function writeProfile(sessionId, profile) {
  const store = getNotificationsStore();

  await store.setJSON(profileKey(sessionId), profile);
}

async function readRequestBody(request) {
  const contentLength = Number(
    request.headers.get("content-length") || 0
  );

  if (contentLength > MAX_REQUEST_BYTES) {
    throw new RangeError("Request is too large.");
  }

  try {
    return await request.json();
  } catch {
    throw new TypeError("Request body must be valid JSON.");
  }
}

async function deleteUserData(sessionId) {
  const store = getNotificationsStore();

  await store.delete(profileKey(sessionId));

  const { blobs } = await store.list({
    prefix: `deliveries/${sessionId}/`,
  });

  await Promise.all(
    blobs.map(({ key }) => store.delete(key))
  );
}

export default async function handler(request) {
  const cookieId = getCookie(request, SESSION_COOKIE);
  const sessionId = isSessionId(cookieId) ? cookieId : randomUUID();
  const newSessionId = sessionId === cookieId ? null : sessionId;

  try {
    if (request.method === "GET") {
      const profile = await readProfile(sessionId);
      const vapid = getVapidConfig();

      return response(
        request,
        {
          configured: Boolean(vapid),
          vapidPublicKey: vapid?.publicKey || null,
          settings: profile.settings,
          subscribed: Boolean(
            profile.subscription && profile.settings.enabled
          ),
        },
        200,
        newSessionId
      );
    }

    if (request.method !== "POST") {
      return response(
        request,
        { error: "Method not allowed." },
        405,
        newSessionId
      );
    }

    const origin = request.headers.get("origin");
    const requestOrigin = new URL(request.url).origin;

    const localOrigin =
      origin &&
      ["localhost", "127.0.0.1"].includes(
        new URL(origin).hostname
      );

    if (
      !origin ||
      origin !== requestOrigin ||
      (process.env.PUBLIC_ORIGIN &&
        origin !== process.env.PUBLIC_ORIGIN &&
        !localOrigin)
    ) {
      return response(
        request,
        { error: "Cross-origin requests are not allowed." },
        403,
        newSessionId
      );
    }

    const body = await readRequestBody(request);

    if (!body || typeof body.action !== "string") {
      return response(
        request,
        { error: "An action is required." },
        400,
        newSessionId
      );
    }

    if (body.action === "enable") {
      if (!getVapidConfig()) {
        return response(
          request,
          { error: "Web Push is not configured on the server." },
          503,
          newSessionId
        );
      }

      const profile = {
        subscription: validateSubscription(body.subscription),
        settings: {
          ...normalizeSettings(body.settings),
          enabled: true,
        },
        tasks: normalizeTasks(body.tasks),
      };

      await writeProfile(sessionId, profile);

      return response(
        request,
        { ok: true, subscribed: true },
        200,
        newSessionId
      );
    }

    if (body.action === "disable") {
      await deleteUserData(sessionId);

      return response(
        request,
        { ok: true, subscribed: false },
        200,
        newSessionId
      );
    }

    if (
      body.action !== "settings" &&
      body.action !== "sync-tasks"
    ) {
      return response(
        request,
        { error: "Unknown action." },
        400,
        newSessionId
      );
    }

    const profile = await readProfile(sessionId);

    if (!profile.subscription || !profile.settings.enabled) {
      return response(
        request,
        {
          error: "Notifications are not enabled for this browser.",
        },
        409,
        newSessionId
      );
    }

    if (body.action === "settings") {
      profile.settings = {
        ...normalizeSettings(body.settings),
        enabled: true,
      };

      await writeProfile(sessionId, profile);

      return response(request, { ok: true }, 200, newSessionId);
    }

    if (body.action === "sync-tasks") {
      profile.tasks = normalizeTasks(body.tasks);

      await writeProfile(sessionId, profile);

      return response(request, { ok: true }, 200, newSessionId);
    }

  } catch (error) {
    if (
      error instanceof TypeError ||
      error instanceof RangeError
    ) {
      return response(
        request,
        { error: error.message },
        400,
        newSessionId
      );
    }

    console.error("Notification API request failed.");

    return response(
      request,
      {
        error: "The notification request could not be completed.",
      },
      500,
      newSessionId
    );
  }
}

export const config = {
  path: "/api/notifications",
  method: ["GET", "POST"],
};
