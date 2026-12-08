import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSettings, normalizeTasks, scheduledNotifications } from "../netlify/functions/lib/notification-core.mjs";

const enabledProfile = {
  subscription: { endpoint: "https://push.example.test" },
  settings: {
    enabled: true,
    taskReminders: true,
    deadlineReminders: true,
    overdueReminders: true,
    dailyEnabled: true,
    dailyTime: "09:00",
    timeZone: "Asia/Kolkata",
  },
  tasks: [],
};

test("schedules due and daily reminders in the user's time zone", () => {
  const profile = {
    ...enabledProfile,
    tasks: [{
      id: "task-1",
      title: "Finish project",
      dueDate: "2026-12-08",
      dueTime: "09:00",
      completed: false,
    }],
  };
  const notifications = scheduledNotifications(profile, new Date("2026-12-08T03:00:00.000Z"));

  assert.deepEqual(notifications.map(({ key }) => key).sort(), ["daily:2026-12-08", "task:task-1:2026-12-08:09:00"]);
});

test("does not schedule reminders for completed tasks or when disabled", () => {
  const profile = {
    ...enabledProfile,
    tasks: [{
      id: "task-1",
      title: "Finished",
      dueDate: "2026-12-08",
      dueTime: "09:00",
      completed: true,
    }],
  };
  assert.deepEqual(scheduledNotifications(profile, new Date("2026-12-08T03:00:00.000Z")), []);
  assert.deepEqual(scheduledNotifications({
    ...profile,
    settings: { ...profile.settings, enabled: false },
  }, new Date("2026-12-08T03:00:00.000Z")), []);
});

test("uses stable keys for overdue and upcoming deadline reminders", () => {
  const profile = {
    ...enabledProfile,
    settings: { ...enabledProfile.settings, dailyEnabled: false },
    tasks: [
      { id: "late", title: "Late task", dueDate: "2026-12-07", dueTime: "", completed: false },
      { id: "tomorrow", title: "Tomorrow task", dueDate: "2026-12-09", dueTime: "", completed: false },
    ],
  };
  const now = new Date("2026-12-08T03:00:00.000Z");
  const first = scheduledNotifications(profile, now);
  const second = scheduledNotifications(profile, now);

  assert.deepEqual(first.map(({ key }) => key).sort(), ["deadline:tomorrow:2026-12-09", "overdue:late:2026-12-07"]);
  assert.deepEqual(second.map(({ key }) => key), first.map(({ key }) => key));
});

test("rejects malformed notification settings and task payloads", () => {
  assert.throws(() => normalizeSettings({ dailyTime: "9:00" }), /HH:MM/);
  assert.throws(() => normalizeSettings({ timeZone: "Not/AZone" }), /time zone/);
  assert.throws(() => normalizeTasks([{ id: "bad", title: "", dueDate: "", completed: false }]), /invalid notification data/);
});
