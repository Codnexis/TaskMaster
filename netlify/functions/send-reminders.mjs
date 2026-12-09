
import { normalizeSettings, scheduledNotifications } from "./lib/notification-core.mjs";
import {
  getVapidConfig,
  getNotificationsStore,
  sendPushOnce,
} from "./lib/push-service.mjs";

const PROFILE_PREFIX = "profiles/";

async function disableExpiredSubscription(store, sessionId) {
  const key = `${PROFILE_PREFIX}${sessionId}`;

  const profile = await store.get(key, {
    type: "json",
    consistency: "strong",
  });

  if (!profile) return;

  profile.subscription = null;
  profile.settings = {
    ...normalizeSettings(profile.settings),
    enabled: false,
  };
  profile.tasks = [];

  await store.setJSON(key, profile);
}

export default async function handler() {
  if (!getVapidConfig()) {
    throw new Error("Web Push credentials are not configured.");
  }

  const store = getNotificationsStore();
  const now = new Date();

  const { blobs } = await store.list({
    prefix: PROFILE_PREFIX,
  });

  for (const blob of blobs) {
    const sessionId = blob.key.slice(PROFILE_PREFIX.length);

    const profile = await store.get(blob.key, {
      type: "json",
      consistency: "strong",
    });

    if (!profile || !profile.subscription || !profile.settings?.enabled) {
      continue;
    }

    try {
      const notifications = scheduledNotifications(profile, now);

      for (const notification of notifications) {
        const result = await sendPushOnce(
          sessionId,
          profile.subscription,
          notification,
          now
        );

        if (result.status === "expired") {
          await disableExpiredSubscription(store, sessionId);
          break;
        }
      }
    } catch (error) {
      console.error("A browser's reminders could not be processed.", {
        statusCode: Number.isInteger(error.statusCode)
          ? error.statusCode
          : null,
      });
    }
  }
}

export const config = {
  schedule: "* * * * *",
};
