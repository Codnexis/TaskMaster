
import { createHash, randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import webPush from "web-push";

export function getNotificationsStore() {
  return getStore("taskmaster-notifications");
}

export function getVapidConfig() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    return null;
  }

  return {
    publicKey: VAPID_PUBLIC_KEY,
    privateKey: VAPID_PRIVATE_KEY,
    subject: VAPID_SUBJECT,
  };
}

export function validateSubscription(value) {
  if (
    !value ||
    typeof value !== "object" ||
    typeof value.endpoint !== "string" ||
    value.endpoint.length > 2048 ||
    !value.keys ||
    typeof value.keys !== "object" ||
    typeof value.keys.p256dh !== "string" ||
    typeof value.keys.auth !== "string"
  ) {
    throw new TypeError("The browser push subscription is invalid.");
  }

  const endpoint = new URL(value.endpoint);

  const allowedHosts = [
    "fcm.googleapis.com",
    "updates.push.services.mozilla.com",
    "push.services.mozilla.com",
    "web.push.apple.com",
  ];

  if (
    endpoint.protocol !== "https:" ||
    !allowedHosts.some(
      (host) =>
        endpoint.hostname === host ||
        endpoint.hostname.endsWith(`.${host}`)
    )
  ) {
    throw new TypeError("The browser push service is not supported.");
  }

  return {
    endpoint: endpoint.href,
    expirationTime: Number.isFinite(value.expirationTime)
      ? value.expirationTime
      : null,
    keys: {
      p256dh: value.keys.p256dh,
      auth: value.keys.auth,
    },
  };
}

export async function sendPushOnce(
  userId,
  subscription,
  notification,
  now = new Date()
) {
  const config = getVapidConfig();

  if (!config) {
    throw new Error("Web Push credentials are not configured.");
  }

  const store = getNotificationsStore();

  const eventHash = createHash("sha256")
    .update(notification.key)
    .digest("hex");

  const markerKey = `deliveries/${userId}/${eventHash}`;
  const claimToken = randomUUID();

  const existing = await store.get(markerKey, {
    consistency: "strong",
  });

  if (existing) {
    return { status: "duplicate" };
  }

  try {
    await store.set(markerKey, claimToken, {
      onlyIfNew: true,
    });
  } catch (error) {
    const storedToken = await store.get(markerKey, {
      consistency: "strong",
    });

    if (storedToken !== claimToken) {
      return { status: "duplicate" };
    }

    throw error;
  }

  const storedToken = await store.get(markerKey, {
    consistency: "strong",
  });

  if (storedToken !== claimToken) {
    return { status: "duplicate" };
  }

  try {
    await webPush.sendNotification(
      subscription,
      JSON.stringify({
        title: notification.title,
        body: notification.body,
        url: notification.url,
        tag: eventHash.slice(0, 32),
      }),
      {
        TTL: 86400,
        urgency: "high",
        topic: eventHash.slice(0, 32),
        vapidDetails: {
          subject: config.subject,
          publicKey: config.publicKey,
          privateKey: config.privateKey,
        },
      }
    );

    await store.setJSON(markerKey, {
      status: "sent",
      sentAt: now.toISOString(),
    });

    return { status: "sent" };
  } catch (error) {
    if (error.statusCode === 404 || error.statusCode === 410) {
      await store.setJSON(markerKey, {
        status: "expired",
        failedAt: now.toISOString(),
      });

      return { status: "expired" };
    }

    if (
      error.statusCode === 408 ||
      error.statusCode === 429 ||
      error.statusCode >= 500
    ) {
      await store.delete(markerKey);
      return { status: "retry" };
    }

    console.error("Web Push delivery failed.", {
      statusCode: Number.isInteger(error.statusCode)
        ? error.statusCode
        : null,
    });

    throw new Error("Web Push delivery failed.");
  }
}
