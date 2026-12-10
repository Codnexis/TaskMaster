export const DEFAULT_SETTINGS = Object.freeze({
  enabled: false,
  taskReminders: true,
  deadlineReminders: true,
  overdueReminders: true,
  dailyEnabled: false,
  dailyTime: "09:00",
  timeZone: "UTC",
});

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const REMINDER_GRACE_MS = 30 * 60 * 1000;

export function normalizeSettings(value = {}) {
  for (const key of ["enabled", "taskReminders", "deadlineReminders", "overdueReminders", "dailyEnabled"]) {
    if (value[key] !== undefined && typeof value[key] !== "boolean") {
      throw new TypeError(`Notification setting "${key}" must be a boolean.`);
    }
  }
  if (typeof value.timeZone === "string" && value.timeZone.length > 100) {
    throw new TypeError("The time zone is invalid.");
  }
  const settings = {
    enabled: value.enabled === true,
    taskReminders: value.taskReminders !== false,
    deadlineReminders: value.deadlineReminders !== false,
    overdueReminders: value.overdueReminders !== false,
    dailyEnabled: value.dailyEnabled === true,
    dailyTime: typeof value.dailyTime === "string" ? value.dailyTime : DEFAULT_SETTINGS.dailyTime,
    timeZone: typeof value.timeZone === "string" ? value.timeZone : DEFAULT_SETTINGS.timeZone,
  };

  if (!TIME_PATTERN.test(settings.dailyTime)) {
    throw new TypeError("Daily reminder time must use HH:MM format.");
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: settings.timeZone });
  } catch {
    throw new TypeError("A valid time zone is required.");
  }
  return settings;
}

export function normalizeTasks(value) {
  if (!Array.isArray(value)) throw new TypeError("Tasks must be an array.");
  if (value.length > 1000) throw new RangeError("At most 1000 tasks can be synced for notifications.");

  return value.map((task) => {
    if (!task || typeof task !== "object" || typeof task.id !== "string" ||
        !/^[\w-]{1,128}$/.test(task.id) || typeof task.title !== "string" ||
        !task.title.trim() || task.title.length > 120 || typeof task.completed !== "boolean") {
      throw new TypeError("A task has invalid notification data.");
    }

    const dueDate = task.dueDate === "" ? "" : task.dueDate;
    if (dueDate) {
      if (typeof dueDate !== "string" || !DATE_PATTERN.test(dueDate) ||
          new Date(`${dueDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== dueDate) {
        throw new TypeError("A task has an invalid due date.");
      }
    }

    const dueTime = typeof task.dueTime === "string" ? task.dueTime : "";
    if (dueTime && !TIME_PATTERN.test(dueTime)) {
      throw new TypeError("A task has an invalid due time.");
    }
    return {
      id: task.id,
      title: task.title.trim(),
      dueDate,
      dueTime,
      completed: task.completed,
    };
  });
}

function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

function localDateTimeToEpoch(date, time, timeZone) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let guess = target;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const actual = zonedParts(new Date(guess), timeZone);
    const actualAsUtc = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute);
    const difference = target - actualAsUtc;
    if (difference === 0) return guess;
    guess += difference;
  }
  return null;
}

function addDays(date, amount) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

export function scheduledNotifications(profile, now = new Date()) {
  const settings = normalizeSettings(profile.settings);
  if (!settings.enabled || !profile.subscription) return [];

  const localNow = zonedParts(now, settings.timeZone);
  const pending = profile.tasks.filter((task) => !task.completed);
  const notifications = [];
  const addIfDue = (notification, date, time) => {
    const scheduledAt = localDateTimeToEpoch(date, time, settings.timeZone);
    if (scheduledAt === null) return;
    const age = now.getTime() - scheduledAt;
    if (age >= -REMINDER_GRACE_MS && age < REMINDER_GRACE_MS) notifications.push(notification);
  };

  if (settings.dailyEnabled && pending.length) {
    const count = pending.length;
    addIfDue({
      key: `daily:${localNow.date}`,
      title: "TaskMaster — Daily reminder",
      body: `You have ${count} pending ${count === 1 ? "task" : "tasks"}.`,
      url: "/#dashboard",
    }, localNow.date, settings.dailyTime);
  }

  for (const task of pending) {
    if (!task.dueDate) continue;
    const taskUrl = `/?taskId=${encodeURIComponent(task.id)}#dashboard`;
    if (settings.taskReminders && task.dueDate === localNow.date) {
      const time = task.dueTime || settings.dailyTime;
      addIfDue({
        key: `task:${task.id}:${task.dueDate}:${time}`,
        title: "⏰ Task reminder",
        body: `${task.title} — due today${task.dueTime ? ` at ${task.dueTime}` : ""}.`,
        url: taskUrl,
      }, task.dueDate, time);
    }

    if (settings.deadlineReminders && task.dueDate === addDays(localNow.date, 1)) {
      addIfDue({
        key: `deadline:${task.id}:${task.dueDate}`,
        title: "📅 Upcoming deadline",
        body: `${task.title} is due tomorrow (${task.dueDate}).`,
        url: "/#calendar",
      }, localNow.date, settings.dailyTime);
    }

    if (settings.overdueReminders && task.dueDate < localNow.date) {
      addIfDue({
        key: `overdue:${task.id}:${task.dueDate}`,
        title: "⚠️ Overdue task",
        body: `${task.title} was due on ${task.dueDate}.`,
        url: taskUrl,
      }, localNow.date, settings.dailyTime);
    }
  }

  return notifications;
}
