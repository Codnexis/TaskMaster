"use strict";

const DATABASE_NAME = "taskmaster-local";
const DATABASE_VERSION = 2;
const TASK_STORE = "tasks";
const HISTORY_STORE = "history";
const TIMETABLE_STORE = "timetable";
const LEGACY_STORAGE_KEY = "taskmaster.tasks.v1";
const THEME_KEY = "taskmaster.theme.v1";
const THOUGHT_STATE_KEY = "taskmaster.daily-thought.v1";
const NOTIFICATION_API = "/api/notifications";
const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: false,
  taskReminders: true,
  deadlineReminders: true,
  overdueReminders: true,
  dailyEnabled: false,
  dailyTime: "09:00",
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
};
const CATEGORIES = ["Personal", "Work", "Study", "Shopping"];
const PRIORITIES = ["High", "Medium", "Low"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const REMINDER_INTERVAL = 30 * 60 * 1000;
const HISTORY_LIMIT = 500;
const DAILY_THOUGHTS = [
  { english: "You don’t need a perfect plan—just one honest first step.", hindi: "आपको एक परफेक्ट योजना नहीं, बस एक सच्ची पहली शुरुआत चाहिए।" },
  { english: "Small steps still move you forward.", hindi: "छोटे कदम भी आपको आगे बढ़ाते हैं।" },
  { english: "Today is a fresh page. Make it yours.", hindi: "आज एक नया पन्ना है। इसे अपने अंदाज़ में लिखें।" },
  { english: "Consistency grows quietly, then changes everything.", hindi: "निरंतरता चुपचाप बढ़ती है, और फिर सब कुछ बदल देती है।" },
  { english: "You are allowed to learn as you go.", hindi: "रास्ते में सीखते हुए आगे बढ़ना बिल्कुल ठीक है।" },
  { english: "One focused hour can change the shape of your day.", hindi: "एकाग्रता से बिताया एक घंटा आपके पूरे दिन को बेहतर बना सकता है।" },
  { english: "Rest is part of the work, not a reward for finishing it.", hindi: "आराम काम का हिस्सा है, सिर्फ़ काम पूरा करने का इनाम नहीं।" },
  { english: "Make the next choice a kind one for your future self.", hindi: "अगला फैसला ऐसा लें जो आपके आने वाले कल के लिए अच्छा हो।" },
  { english: "Progress has quiet days too. Keep showing up.", hindi: "प्रगति के दिन हमेशा शानदार नहीं होते। बस आगे बढ़ते रहें।" },
  { english: "Start where you are; that is a perfectly good place.", hindi: "जहाँ हैं, वहीं से शुरू करें—शुरुआत के लिए वही सही जगह है।" },
  { english: "A finished small task is better than a perfect task postponed.", hindi: "पूरा किया हुआ छोटा काम, टाले गए परफेक्ट काम से बेहतर है।" },
  { english: "Your pace is valid. Keep moving in the direction you chose.", hindi: "आपकी रफ़्तार सही है। अपनी चुनी दिशा में आगे बढ़ते रहें।" },
];

const el = {
  form: document.querySelector("#task-form"),
  title: document.querySelector("#task-title"),
  category: document.querySelector("#task-category"),
  priority: document.querySelector("#task-priority"),
  dueDate: document.querySelector("#task-due-date"),
  dueTime: document.querySelector("#task-time"),
  description: document.querySelector("#task-description"),
  list: document.querySelector("#task-list"),
  total: document.querySelector("#total-count"),
  completed: document.querySelector("#completed-count"),
  pending: document.querySelector("#pending-count"),
  completion: document.querySelector("#completion-rate"),
  visible: document.querySelector("#visible-count"),
  clear: document.querySelector("#clear-completed"),
  search: document.querySelector("#task-search"),
  filters: [...document.querySelectorAll(".filter-button")],
  date: document.querySelector("#current-date"),
  progressDate: document.querySelector("#progress-date"),
  dailyCompleted: document.querySelector("#daily-completed"),
  dailyPending: document.querySelector("#daily-pending"),
  dailyRate: document.querySelector("#daily-progress-rate"),
  ring: document.querySelector("#progress-ring"),
  footnote: document.querySelector("#progress-footnote"),
  theme: document.querySelector("#theme-toggle"),
  dialog: document.querySelector("#edit-dialog"),
  editForm: document.querySelector("#edit-form"),
  editId: document.querySelector("#edit-task-id"),
  editTitle: document.querySelector("#edit-task-title"),
  editCategory: document.querySelector("#edit-task-category"),
  editPriority: document.querySelector("#edit-task-priority"),
  editDate: document.querySelector("#edit-task-due-date"),
  editDateHint: document.querySelector("#edit-date-hint"),
  editTime: document.querySelector("#edit-task-due-time"),
  editDescription: document.querySelector("#edit-task-description"),
  editHeading: document.querySelector("#edit-dialog-title"),
  editSubmit: document.querySelector("#edit-form button[type='submit']"),
  closeEdit: document.querySelector("#close-edit"),
  cancelEdit: document.querySelector("#cancel-edit"),
  menuToggle: document.querySelector("#menu-toggle"),
  menu: document.querySelector("#main-menu"),
  menuDashboard: document.querySelector("#menu-dashboard"),
  menuCalendar: document.querySelector("#menu-calendar"),
  menuHistory: document.querySelector("#menu-history"),
  menuTimetable: document.querySelector("#menu-timetable"),
  installButton: document.querySelector("#install-app"),
  notificationStatus: document.querySelector("#notification-status"),
  notificationHelp: document.querySelector("#notification-help"),
  notificationOptions: document.querySelector("#notification-options"),
  taskReminderSetting: document.querySelector("#task-reminder-setting"),
  deadlineReminderSetting: document.querySelector("#deadline-reminder-setting"),
  overdueReminderSetting: document.querySelector("#overdue-reminder-setting"),
  dailyReminderSetting: document.querySelector("#daily-reminder-setting"),
  dailyReminderTime: document.querySelector("#daily-reminder-time"),
  enableNotifications: document.querySelector("#enable-notifications"),
  disableNotifications: document.querySelector("#disable-notifications"),
  historyFullList: document.querySelector("#history-full-list"),
  historyCount: document.querySelector("#history-count"),
  timetableForm: document.querySelector("#timetable-form"),
  scheduleTitle: document.querySelector("#schedule-title"),
  scheduleDay: document.querySelector("#schedule-day"),
  scheduleStart: document.querySelector("#schedule-start"),
  scheduleEnd: document.querySelector("#schedule-end"),
  scheduleCount: document.querySelector("#schedule-count"),
  timetableList: document.querySelector("#timetable-list"),
  thoughtDialog: document.querySelector("#thought-dialog"),
  thoughtDate: document.querySelector("#thought-date"),
  thoughtEnglish: document.querySelector("#thought-english"),
  thoughtHindi: document.querySelector("#thought-hindi"),
  closeThought: document.querySelector("#close-thought"),
  thoughtDone: document.querySelector("#thought-done"),
  reminderDialog: document.querySelector("#reminder-dialog"),
  reminderList: document.querySelector("#reminder-task-list"),
  reminderIntro: document.querySelector("#reminder-intro"),
  closeReminder: document.querySelector("#close-reminder"),
  snoozeReminder: document.querySelector("#snooze-reminder"),
  toastRegion: document.querySelector("#toast-region"),
  dashboardPage: document.querySelector("#dashboard-page"),
  calendarPage: document.querySelector("#calendar-page"),
  historyPage: document.querySelector("#history-page"),
  timetablePage: document.querySelector("#timetable-page"),
  calendarLayout: document.querySelector("#calendar-layout"),
  calendarGrid: document.querySelector("#calendar-grid"),
  calendarWeekdays: document.querySelector("#calendar-weekdays"),
  calendarPeriod: document.querySelector("#calendar-period"),
  calendarPrevious: document.querySelector("#calendar-previous"),
  calendarNext: document.querySelector("#calendar-next"),
  calendarToday: document.querySelector("#calendar-today"),
  calendarViews: [...document.querySelectorAll(".calendar-view-button")],
  calendarFilters: [...document.querySelectorAll(".calendar-filter")],
  calendarAdd: document.querySelector("#calendar-add-task"),
  calendarSideAdd: document.querySelector("#calendar-side-add"),
  calendarSelectedTasks: document.querySelector("#calendar-selected-tasks"),
  selectedDateTitle: document.querySelector("#selected-date-title"),
  selectedDateCount: document.querySelector("#selected-date-count"),
  calendarTotal: document.querySelector("#calendar-total"),
  calendarCompleted: document.querySelector("#calendar-completed"),
  calendarPending: document.querySelector("#calendar-pending"),
  calendarOverdue: document.querySelector("#calendar-overdue"),
};

let database;
let tasks = [];
let history = [];
let timetable = [];
let databaseReady = false;
let activeFilter = "all";
let searchQuery = "";
let calendarDate = new Date();
let selectedCalendarDate = todayISO();
let calendarView = "month";
let calendarFilter = "all";
let toastTimer;
let reminderTimer;
let searchRenderFrame = 0;
let lastReminderCheck = Date.now();
let deferredInstallPrompt = null;
let notificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS };
let notificationSavedSettings = { ...DEFAULT_NOTIFICATION_SETTINGS };
let notificationSupported = false;
let notificationReady = false;
let notificationBackendConfigured = false;
let notificationSubscribed = false;
let notificationVapidPublicKey = null;
let notificationSettingsQueue = Promise.resolve();
let notificationTaskSyncQueue = Promise.resolve();
let notificationSettingsRevision = 0;

function isValidTask(task) {
  return task && typeof task.id === "string" && typeof task.title === "string" &&
    task.title.trim().length > 0 && CATEGORIES.includes(task.category) &&
    PRIORITIES.includes(task.priority) && typeof task.completed === "boolean" &&
    (task.dueDate === "" || (typeof task.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)));
}

function normalizeTask(task) {
  return {
    id: task.id,
    title: task.title.trim(),
    category: task.category,
    priority: task.priority,
    dueDate: task.dueDate,
    dueTime: typeof task.dueTime === "string" && /^\d{2}:\d{2}$/.test(task.dueTime) ? task.dueTime : "",
    description: typeof task.description === "string" ? task.description.trim() : "",
    completed: task.completed,
    createdAt: typeof task.createdAt === "string" ? task.createdAt : new Date().toISOString(),
  };
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("A database request failed."));
  });
}

function transactionComplete(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error("The database transaction was aborted."));
    transaction.onerror = () => reject(transaction.error || new Error("The database transaction failed."));
  });
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser does not support IndexedDB."));
      return;
    }
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const storeDatabase = request.result;
      if (!storeDatabase.objectStoreNames.contains(TASK_STORE)) {
        storeDatabase.createObjectStore(TASK_STORE, { keyPath: "id" });
      }
      if (!storeDatabase.objectStoreNames.contains(HISTORY_STORE)) {
        storeDatabase.createObjectStore(HISTORY_STORE, { keyPath: "id" });
      }
      if (!storeDatabase.objectStoreNames.contains(TIMETABLE_STORE)) {
        storeDatabase.createObjectStore(TIMETABLE_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open the local database."));
    request.onblocked = () => reject(new Error("The local database is blocked by another open TaskMaster tab."));
  });
}

function readLegacyTasks() {
  try {
    const stored = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || "[]");
    return Array.isArray(stored) ? stored.filter(isValidTask).map(normalizeTask) : [];
  } catch (error) {
    console.error("Could not read the previous saved tasks.", error);
    return [];
  }
}

async function initializeDatabase() {
  database = await openDatabase();
  database.onversionchange = () => database.close();

  const transaction = database.transaction(TASK_STORE, "readonly");
  const savedTasks = await requestResult(transaction.objectStore(TASK_STORE).getAll());
  await transactionComplete(transaction);

  if (savedTasks.length) {
    tasks = savedTasks.filter(isValidTask).map(normalizeTask);
  } else {
    tasks = readLegacyTasks();
    if (tasks.length) await writeDatabase();
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (error) {
      console.error("Could not remove the migrated task data.", error);
    }
  }
  history = await readHistory();
  timetable = await readTimetable();
}

async function writeDatabase(historyEntry) {
  const transaction = database.transaction([TASK_STORE, HISTORY_STORE], "readwrite");
  const taskStore = transaction.objectStore(TASK_STORE);
  taskStore.clear();
  tasks.forEach((task) => taskStore.put(task));

  if (historyEntry) {
    const historyStore = transaction.objectStore(HISTORY_STORE);
    historyStore.put(historyEntry);
    const historyRequest = historyStore.getAll();
    historyRequest.onsuccess = () => {
      const entries = historyRequest.result.sort((left, right) => left.at.localeCompare(right.at));
      entries.slice(0, Math.max(0, entries.length - HISTORY_LIMIT)).forEach((entry) => historyStore.delete(entry.id));
    };
  }
  await transactionComplete(transaction);
}

async function readHistory() {
  const transaction = database.transaction(HISTORY_STORE, "readonly");
  const entries = await requestResult(transaction.objectStore(HISTORY_STORE).getAll());
  await transactionComplete(transaction);
  return entries.filter((entry) => entry && typeof entry.at === "string")
    .sort((left, right) => right.at.localeCompare(left.at));
}

async function readTimetable() {
  const transaction = database.transaction(TIMETABLE_STORE, "readonly");
  const entries = await requestResult(transaction.objectStore(TIMETABLE_STORE).getAll());
  await transactionComplete(transaction);
  return entries
    .filter((entry) => entry && typeof entry.id === "string" && typeof entry.title === "string" &&
      WEEKDAYS.includes(entry.day) && /^\d{2}:\d{2}$/.test(entry.start) &&
      /^\d{2}:\d{2}$/.test(entry.end) && entry.end > entry.start)
    .sort((left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day) || left.start.localeCompare(right.start));
}

function todayISO() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function createId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDueDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(year, month - 1, day));
}

function dateFromISO(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function dateToISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addCalendarDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function startOfCalendarWeek(date) {
  return addCalendarDays(date, -date.getDay());
}

function calendarTasksForDate(date, applyFilter = true) {
  return tasks.filter((task) => {
    if (task.dueDate !== date) return false;
    if (!applyFilter || calendarFilter === "all") return true;
    if (calendarFilter === "pending") return !task.completed;
    if (calendarFilter === "completed") return task.completed;
    return task.priority.toLowerCase() === calendarFilter;
  }).sort((left, right) => {
    const leftTime = left.dueTime || "99:99";
    const rightTime = right.dueTime || "99:99";
    return leftTime.localeCompare(rightTime) || left.title.localeCompare(right.title);
  });
}

function calendarTaskElement(task, includeDescription = true) {
  const item = document.createElement("article");
  item.className = `calendar-task-row${task.completed ? " is-completed" : ""}`;
  item.dataset.priority = task.priority.toLowerCase();

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "calendar-task-checkbox";
  checkbox.checked = task.completed;
  checkbox.dataset.action = "toggle";
  checkbox.dataset.taskId = task.id;
  checkbox.setAttribute("aria-label", `${task.completed ? "Mark as pending" : "Complete"}: ${task.title}`);

  const detail = document.createElement("div");
  detail.className = "calendar-task-detail";
  const title = document.createElement("button");
  title.type = "button";
  title.className = "calendar-task-title";
  title.dataset.action = "edit";
  title.dataset.taskId = task.id;
  title.textContent = task.title;
  detail.append(title);

  const meta = document.createElement("div");
  meta.className = "calendar-task-meta";
  if (task.dueTime) {
    const time = document.createElement("time");
    time.textContent = task.dueTime;
    meta.append(time);
  }
  const priority = document.createElement("span");
  priority.className = `calendar-priority priority-${task.priority.toLowerCase()}`;
  priority.textContent = task.priority;
  meta.append(priority);
  const status = document.createElement("span");
  status.className = `calendar-status${task.completed ? " is-completed" : ""}`;
  status.textContent = task.completed ? "Completed" : "Pending";
  meta.append(status);
  detail.append(meta);

  if (includeDescription && task.description) {
    const description = document.createElement("p");
    description.className = "calendar-task-description";
    description.textContent = task.description;
    detail.append(description);
  }

  const actions = document.createElement("div");
  actions.className = "calendar-task-actions";
  actions.append(
    iconButton("Edit task", "edit", "m16 4 4 4M4 20l4-.8L19.2 8a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z", task.id),
    iconButton("Delete task", "delete", "M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3", task.id),
  );
  item.append(checkbox, detail, actions);
  return item;
}

function createCalendarEmpty(message) {
  const empty = document.createElement("p");
  empty.className = "calendar-empty";
  empty.textContent = message;
  return empty;
}

function renderCalendarStats() {
  let start;
  let end;
  if (calendarView === "month") {
    start = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1);
    end = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
  } else if (calendarView === "week") {
    start = startOfCalendarWeek(calendarDate);
    end = addCalendarDays(start, 7);
  } else {
    start = dateFromISO(selectedCalendarDate);
    end = addCalendarDays(start, 1);
  }
  const inPeriod = tasks.filter((task) => task.dueDate && task.dueDate >= dateToISO(start) && task.dueDate < dateToISO(end));
  el.calendarTotal.textContent = String(inPeriod.length);
  el.calendarCompleted.textContent = String(inPeriod.filter((task) => task.completed).length);
  el.calendarPending.textContent = String(inPeriod.filter((task) => !task.completed).length);
  el.calendarOverdue.textContent = String(inPeriod.filter((task) => !task.completed && task.dueDate < todayISO()).length);
}

function renderCalendarMonth() {
  el.calendarGrid.className = "calendar-grid calendar-month-grid";
  el.calendarWeekdays.hidden = false;
  const first = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1);
  const daysInMonth = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
  const start = addCalendarDays(first, -first.getDay());
  el.calendarGrid.replaceChildren();

  for (let index = 0; index < cells; index += 1) {
    const date = addCalendarDays(start, index);
    const isoDate = dateToISO(date);
    const dateTasks = calendarTasksForDate(isoDate);
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "calendar-date-cell";
    if (date.getMonth() !== calendarDate.getMonth()) cell.classList.add("is-outside-month");
    if (isoDate === todayISO()) cell.classList.add("is-today");
    if (isoDate === selectedCalendarDate) cell.classList.add("is-selected");
    cell.dataset.selectDate = isoDate;
    cell.setAttribute("aria-label", `${new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date)}, ${dateTasks.length} ${dateTasks.length === 1 ? "task" : "tasks"}`);
    if (isoDate === selectedCalendarDate) cell.setAttribute("aria-pressed", "true");

    const number = document.createElement("span");
    number.className = "calendar-date-number";
    number.textContent = String(date.getDate());
    const count = document.createElement("span");
    count.className = "calendar-date-count";
    count.textContent = dateTasks.length ? String(dateTasks.length) : "";
    const dots = document.createElement("span");
    dots.className = "calendar-date-dots";
    dateTasks.slice(0, 3).forEach((task) => {
      const dot = document.createElement("i");
      dot.className = `calendar-task-dot${task.completed ? " dot-completed" : ` dot-${task.priority.toLowerCase()}`}`;
      dots.append(dot);
    });
    cell.append(number, count, dots);
    el.calendarGrid.append(cell);
  }
}

function renderCalendarWeek() {
  el.calendarGrid.className = "calendar-grid calendar-week-grid";
  el.calendarWeekdays.hidden = true;
  el.calendarGrid.replaceChildren();
  const firstDay = startOfCalendarWeek(calendarDate);
  for (let index = 0; index < 7; index += 1) {
    const date = addCalendarDays(firstDay, index);
    const isoDate = dateToISO(date);
    const day = document.createElement("section");
    day.className = "calendar-week-day";
    if (isoDate === todayISO()) day.classList.add("is-today");
    if (isoDate === selectedCalendarDate) day.classList.add("is-selected");
    const dateButton = document.createElement("button");
    dateButton.type = "button";
    dateButton.className = "calendar-week-date";
    dateButton.dataset.selectDate = isoDate;
    const weekday = document.createElement("span");
    weekday.textContent = new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date);
    const dayNumber = document.createElement("strong");
    dayNumber.textContent = String(date.getDate());
    dateButton.append(weekday, dayNumber);
    const list = document.createElement("div");
    list.className = "calendar-week-events";
    const dayTasks = calendarTasksForDate(isoDate);
    if (dayTasks.length) {
      dayTasks.forEach((task) => {
        const event = document.createElement("button");
        event.type = "button";
        event.className = `calendar-week-event priority-${task.completed ? "completed" : task.priority.toLowerCase()}`;
        event.dataset.action = "edit";
        event.dataset.taskId = task.id;
        if (task.dueTime) {
          const time = document.createElement("time");
          time.textContent = task.dueTime;
          event.append(time);
        }
        const title = document.createElement("span");
        title.textContent = task.title;
        event.append(title);
        list.append(event);
      });
    } else {
      const noTasks = document.createElement("span");
      noTasks.className = "calendar-week-empty";
      noTasks.textContent = "No tasks";
      list.append(noTasks);
    }
    day.append(dateButton, list);
    el.calendarGrid.append(day);
  }
}

function renderCalendarDay() {
  el.calendarGrid.className = "calendar-grid calendar-day-agenda";
  el.calendarWeekdays.hidden = true;
  el.calendarGrid.replaceChildren();
  const dateTasks = calendarTasksForDate(selectedCalendarDate);
  if (!dateTasks.length) {
    el.calendarGrid.append(createCalendarEmpty(
      calendarTasksForDate(selectedCalendarDate, false).length
        ? "No tasks match this filter. Choose another filter to see this day’s schedule."
        : "Nothing scheduled for this day. Add a task to get started.",
    ));
    return;
  }
  dateTasks.forEach((task) => el.calendarGrid.append(calendarTaskElement(task)));
}

function renderSelectedCalendarTasks() {
  const selectedDate = dateFromISO(selectedCalendarDate);
  el.selectedDateTitle.textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(selectedDate);
  const dateTasks = calendarTasksForDate(selectedCalendarDate);
  el.selectedDateCount.textContent = String(dateTasks.length);
  el.calendarSelectedTasks.replaceChildren();
  if (!dateTasks.length) {
    const allTasks = calendarTasksForDate(selectedCalendarDate, false);
    el.calendarSelectedTasks.append(createCalendarEmpty(
      allTasks.length ? "No tasks match this filter." : "No tasks scheduled for this date yet.",
    ));
    return;
  }
  dateTasks.forEach((task) => el.calendarSelectedTasks.append(calendarTaskElement(task, false)));
}

function renderCalendar() {
  if (!el.calendarGrid) return;
  if (calendarView === "month") {
    el.calendarPeriod.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(calendarDate);
    el.calendarPrevious.setAttribute("aria-label", "Previous month");
    el.calendarNext.setAttribute("aria-label", "Next month");
    renderCalendarMonth();
  } else if (calendarView === "week") {
    const start = startOfCalendarWeek(calendarDate);
    const end = addCalendarDays(start, 6);
    const startLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(start);
    const endLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(end);
    el.calendarPeriod.textContent = `${startLabel} – ${endLabel}`;
    el.calendarPrevious.setAttribute("aria-label", "Previous week");
    el.calendarNext.setAttribute("aria-label", "Next week");
    renderCalendarWeek();
  } else {
    el.calendarPeriod.textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(dateFromISO(selectedCalendarDate));
    el.calendarPrevious.setAttribute("aria-label", "Previous day");
    el.calendarNext.setAttribute("aria-label", "Next day");
    renderCalendarDay();
  }
  el.calendarViews.forEach((button) => {
    const selected = button.dataset.calendarView === calendarView;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  el.calendarFilters.forEach((button) => {
    const selected = button.dataset.calendarFilter === calendarFilter;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  el.calendarLayout.classList.toggle("is-day-view", calendarView === "day");
  renderSelectedCalendarTasks();
  renderCalendarStats();
}

function setCurrentDate() {
  const now = new Date();
  const fullDate = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now);
  const shortDate = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(now);
  const compactDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(now);
  const isCompact = window.matchMedia && window.matchMedia("(max-width: 380px)").matches;
  el.date.textContent = isCompact ? compactDate : shortDate;
  el.date.title = fullDate;
  el.progressDate.textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(now);
}

function iconButton(label, action, path, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `task-action ${action}-action`;
  button.setAttribute("aria-label", label);
  button.title = label;
  button.dataset.action = action;
  button.dataset.taskId = id;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  button.append(svg);
  return button;
}

function createTaskCard(task, index) {
  const card = document.createElement("article");
  card.className = `task-card${task.completed ? " is-completed" : ""}`;
  card.style.animationDelay = `${Math.min(index * 35, 175)}ms`;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `${task.completed ? "Mark as active" : "Complete"}: ${task.title}`);
  checkbox.dataset.action = "toggle";
  checkbox.dataset.taskId = task.id;

  const main = document.createElement("div");
  main.className = "task-main";
  const title = document.createElement("p");
  title.className = "task-title";
  title.textContent = task.title;
  title.title = task.title;
  const meta = document.createElement("div");
  meta.className = "task-meta";
  const category = document.createElement("span");
  category.className = `category-badge category-${task.category.toLowerCase()}`;
  category.textContent = task.category;
  const priority = document.createElement("span");
  priority.className = `priority-badge priority-${task.priority.toLowerCase()}`;
  priority.textContent = task.priority;
  meta.append(category, priority);

  if (task.dueDate) {
    const due = document.createElement("span");
    const today = todayISO();
    due.className = `due-badge${!task.completed && task.dueDate < today ? " is-overdue" : ""}${task.dueDate === today ? " is-today" : ""}`;
    due.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4m9-4v4m-13 3h17"/></svg>';
    due.append(document.createTextNode(task.dueDate === today ? "Today" : formatDueDate(task.dueDate)));
    meta.append(due);
  }
  if (task.dueTime) {
    const time = document.createElement("span");
    time.className = "due-badge task-time-badge";
    time.textContent = task.dueTime;
    meta.append(time);
  }
  main.append(title, meta);
  if (task.description) {
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description;
    main.append(description);
  }

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(
    iconButton("Edit task", "edit", "m16 4 4 4M4 20l4-.8L19.2 8a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z", task.id),
    iconButton("Delete task", "delete", "M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3", task.id),
  );
  card.append(checkbox, main, actions);
  return card;
}

function emptyState() {
  const state = document.createElement("div");
  state.className = "empty-state";
  const image = document.createElement("div");
  image.className = "empty-illustration";
  image.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h11v15H5V5h2m2-2h6v4H9z"/><path d="m8 13 2.2 2.2L16 9.5"/></svg>';
  const heading = document.createElement("h3");
  const message = document.createElement("p");
  if (searchQuery) {
    heading.textContent = "No matching tasks";
    message.textContent = "Try another search or clear the search field to see your tasks.";
  } else if (activeFilter === "completed") {
    heading.textContent = "Nothing completed just yet";
    message.textContent = "Finish a task and it will show up here. You’ve got this!";
  } else if (activeFilter === "active") {
    heading.textContent = "You’re all caught up";
    message.textContent = "No active tasks right now. Enjoy the breathing room or add something new.";
  } else if (activeFilter === "high") {
    heading.textContent = "No high-priority tasks";
    message.textContent = "When something urgent comes up, you’ll find it here.";
  } else {
    heading.textContent = "A fresh start";
    message.textContent = "Add your first task above and turn a plan into progress.";
  }
  state.append(image, heading, message);
  return state;
}

function visibleTasks() {
  const query = searchQuery.trim().toLocaleLowerCase();
  return tasks.filter((task) => {
    const matches = activeFilter === "all" ||
      (activeFilter === "active" && !task.completed) ||
      (activeFilter === "completed" && task.completed) ||
      (activeFilter === "high" && task.priority === "High");
    return matches && (!query || task.title.toLocaleLowerCase().includes(query));
  });
}

function updateStats() {
  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;
  const rate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  el.total.textContent = String(tasks.length);
  el.completed.textContent = String(completed);
  el.pending.textContent = String(pending);
  el.completion.textContent = String(rate);
  el.clear.disabled = completed === 0;

  const dueToday = tasks.filter((task) => task.dueDate === todayISO());
  const doneToday = dueToday.filter((task) => task.completed).length;
  const remainingToday = dueToday.length - doneToday;
  const dailyRate = dueToday.length ? Math.round((doneToday / dueToday.length) * 100) : 0;
  el.dailyCompleted.textContent = String(doneToday);
  el.dailyPending.textContent = String(remainingToday);
  el.dailyRate.innerHTML = `${dailyRate}<span>%</span>`;
  el.ring.style.setProperty("--progress", `${dailyRate}%`);
  el.ring.setAttribute("aria-label", `${dailyRate}% of today's tasks completed`);
  el.footnote.textContent = dueToday.length
    ? dailyRate === 100 ? "All of today’s tasks are complete. Amazing work!" : "You’re making progress. Keep going!"
    : "Add a task due today to track your daily progress.";
}

function render(updateCalendar = true) {
  const shown = visibleTasks();
  el.list.replaceChildren();
  el.visible.textContent = String(shown.length);
  if (shown.length) shown.forEach((task, index) => el.list.append(createTaskCard(task, index)));
  else el.list.append(emptyState());
  updateStats();
  if (updateCalendar) renderCalendar();
}

function historyTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date)
    : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function createHistoryItem(entry) {
  const item = document.createElement("li");
  item.className = "history-item";
  const marker = document.createElement("span");
  marker.className = `history-marker history-marker-${entry.type || "update"}`;
  marker.setAttribute("aria-hidden", "true");
  const copy = document.createElement("div");
  copy.className = "history-copy";
  const action = document.createElement("strong");
  action.textContent = entry.action;
  const title = document.createElement("span");
  title.className = "history-task-title";
  title.textContent = entry.title;
  const time = document.createElement("time");
  time.dateTime = entry.at;
  time.textContent = historyTime(entry.at);
  copy.append(action, title, time);
  item.append(marker, copy);
  return item;
}

function fillHistoryList(container, entries, limit) {
  container.replaceChildren();
  const shown = Number.isInteger(limit) ? entries.slice(0, limit) : entries;
  if (shown.length) {
    shown.forEach((entry) => container.append(createHistoryItem(entry)));
    return;
  }
  const empty = document.createElement("li");
  empty.className = "history-empty";
  empty.textContent = "Your task activity will appear here.";
  container.append(empty);
}

function renderHistory() {
  fillHistoryList(el.historyFullList, history);
  el.historyCount.textContent = `${history.length} ${history.length === 1 ? "event" : "events"}`;
}

function closeMenu() {
  el.menu.classList.remove("is-open");
  el.menuToggle.setAttribute("aria-expanded", "false");
  el.menuToggle.setAttribute("aria-label", "Open menu");
}

function toggleMenu() {
  const isOpen = el.menu.classList.toggle("is-open");
  el.menuToggle.setAttribute("aria-expanded", String(isOpen));
  el.menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
}

function showPageFromHash(scrollToTop = false) {
  const pages = {
    dashboard: el.dashboardPage,
    calendar: el.calendarPage,
    history: el.historyPage,
    timetable: el.timetablePage,
  };
  const links = {
    dashboard: el.menuDashboard,
    calendar: el.menuCalendar,
    history: el.menuHistory,
    timetable: el.menuTimetable,
  };
  const requestedPage = window.location.hash.slice(1);
  const currentPage = Object.prototype.hasOwnProperty.call(pages, requestedPage) ? requestedPage : "dashboard";

  Object.entries(pages).forEach(([name, page]) => {
    page.hidden = name !== currentPage;
    links[name].classList.toggle("is-current", name === currentPage);
    if (name === currentPage) links[name].setAttribute("aria-current", "page");
    else links[name].removeAttribute("aria-current");
  });
  closeMenu();
  if (currentPage === "calendar") renderCalendar();
  if (currentPage === "history") renderHistory();
  if (currentPage === "timetable") renderTimetable();
  document.title = `${currentPage === "dashboard" ? "Dashboard" : currentPage === "calendar" ? "Calendar" : currentPage === "history" ? "Task history" : "Timetable"} — TaskMaster`;
  if (scrollToTop) window.scrollTo({ top: 0, behavior: "smooth" });
}

function navigateCalendar(amount) {
  const selected = dateFromISO(selectedCalendarDate);
  if (calendarView === "month") {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + amount, 1);
    selectedCalendarDate = dateToISO(calendarDate);
  } else {
    const increment = calendarView === "week" ? amount * 7 : amount;
    selectedCalendarDate = dateToISO(addCalendarDays(selected, increment));
    calendarDate = dateFromISO(selectedCalendarDate);
  }
  renderCalendar();
}

function chooseCalendarDate(date) {
  selectedCalendarDate = date;
  calendarDate = dateFromISO(date);
  renderCalendar();
}

function setCalendarView(view) {
  if (!["month", "week", "day"].includes(view)) return;
  calendarView = view;
  calendarDate = dateFromISO(selectedCalendarDate);
  renderCalendar();
}

function setCalendarFilter(filter) {
  const validFilters = ["all", "pending", "completed", "high", "medium", "low"];
  if (!validFilters.includes(filter)) return;
  calendarFilter = filter;
  renderCalendar();
}

function sortTimetable(entries) {
  return entries.slice().sort((left, right) =>
    WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day) || left.start.localeCompare(right.start));
}

function renderTimetable() {
  el.timetableList.replaceChildren();
  el.scheduleCount.textContent = `${timetable.length} ${timetable.length === 1 ? "item" : "items"}`;
  const todayName = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
  WEEKDAYS.forEach((day) => {
    const entries = timetable.filter((entry) => entry.day === day);
    const section = document.createElement("section");
    section.className = "schedule-day";
    if (day === todayName) section.classList.add("is-today");
    if (!entries.length) section.classList.add("is-empty");
    const heading = document.createElement("h4");
    heading.textContent = day;
    section.append(heading);
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "schedule-day-empty";
      empty.textContent = "Nothing planned yet.";
      section.append(empty);
      el.timetableList.append(section);
      return;
    }
    const list = document.createElement("ul");
    list.className = "schedule-day-list";
    entries.forEach((entry) => {
      const item = document.createElement("li");
      item.className = "schedule-item";
      const time = document.createElement("time");
      time.className = "schedule-time";
      time.textContent = `${entry.start} – ${entry.end}`;
      const title = document.createElement("strong");
      title.className = "schedule-title";
      title.textContent = entry.title;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "schedule-delete";
      remove.dataset.scheduleId = entry.id;
      remove.setAttribute("aria-label", `Delete ${entry.title} on ${entry.day}`);
      remove.title = "Delete schedule item";
      remove.textContent = "×";
      item.append(time, title, remove);
      list.append(item);
    });
    section.append(list);
    el.timetableList.append(section);
  });
}

async function addTimetableEntry(event) {
  event.preventDefault();
  const title = el.scheduleTitle.value.trim();
  const day = el.scheduleDay.value;
  const start = el.scheduleStart.value;
  const end = el.scheduleEnd.value;
  if (!title || !WEEKDAYS.includes(day) || !start || !end) return;
  if (end <= start) {
    showToast("Choose an end time that comes after the start time.", "error");
    el.scheduleEnd.focus();
    return;
  }
  if (!databaseReady) {
    showToast("The local database is not ready yet. Please try again.", "error");
    return;
  }

  const entry = { id: createId(), title, day, start, end };
  try {
    const transaction = database.transaction(TIMETABLE_STORE, "readwrite");
    transaction.objectStore(TIMETABLE_STORE).add(entry);
    await transactionComplete(transaction);
    timetable = sortTimetable([...timetable, entry]);
    renderTimetable();
    el.timetableForm.reset();
    el.scheduleDay.value = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
    showToast("Added to your timetable.");
  } catch (error) {
    console.error("Could not save this timetable item.", error);
    showToast("This timetable item could not be saved.", "error");
  }
}

async function deleteTimetableEntry(id) {
  const entry = timetable.find((item) => item.id === id);
  if (!entry || !window.confirm(`Delete “${entry.title}” from your timetable?`)) return;
  try {
    const transaction = database.transaction(TIMETABLE_STORE, "readwrite");
    transaction.objectStore(TIMETABLE_STORE).delete(id);
    await transactionComplete(transaction);
    timetable = timetable.filter((item) => item.id !== id);
    renderTimetable();
    showToast("Timetable item deleted.");
  } catch (error) {
    console.error("Could not delete this timetable item.", error);
    showToast("This timetable item could not be deleted.", "error");
  }
}

function showDailyThought() {
  let savedState = null;
  try {
    savedState = JSON.parse(localStorage.getItem(THOUGHT_STATE_KEY) || "null");
  } catch (error) {
    console.error("Could not read the daily thought state.", error);
  }
  const today = todayISO();
  if (savedState && savedState.date === today) return;

  let index = Math.floor(Math.random() * DAILY_THOUGHTS.length);
  if (savedState && Number.isInteger(savedState.index) &&
      savedState.index >= 0 && savedState.index < DAILY_THOUGHTS.length &&
      DAILY_THOUGHTS.length > 1 && index === savedState.index) {
    index = (index + 1) % DAILY_THOUGHTS.length;
  }
  const thought = DAILY_THOUGHTS[index];
  el.thoughtDate.textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  el.thoughtEnglish.textContent = thought.english;
  el.thoughtHindi.textContent = thought.hindi;
  try {
    localStorage.setItem(THOUGHT_STATE_KEY, JSON.stringify({ date: today, index }));
  } catch (error) {
    console.error("Could not save the daily thought state.", error);
  }
  el.thoughtDialog.showModal();
}

function closeThought() {
  if (el.thoughtDialog.open) el.thoughtDialog.close();
}

function renderReminderTasks() {
  const overdue = tasks
    .filter((task) => !task.completed && task.dueDate && task.dueDate < todayISO())
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
  el.reminderList.replaceChildren();
  el.reminderIntro.textContent = overdue.length === 1
    ? "This task is past its due date. Move it to today or remove it from your list."
    : `You have ${overdue.length} tasks past their due date. Move them to today or remove them from your list.`;

  overdue.forEach((task) => {
    const row = document.createElement("article");
    row.className = "reminder-task";
    const detail = document.createElement("div");
    detail.className = "reminder-task-detail";
    const title = document.createElement("strong");
    title.textContent = task.title;
    const due = document.createElement("span");
    due.textContent = `Was due ${formatDueDate(task.dueDate)}`;
    detail.append(title, due);

    const actions = document.createElement("div");
    actions.className = "reminder-task-actions";
    const move = document.createElement("button");
    move.type = "button";
    move.className = "reminder-move-button";
    move.textContent = "Move to today";
    move.dataset.reminderAction = "move";
    move.dataset.taskId = task.id;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "reminder-remove-button";
    remove.textContent = "Remove";
    remove.dataset.reminderAction = "remove";
    remove.dataset.taskId = task.id;
    actions.append(move, remove);
    row.append(detail, actions);
    el.reminderList.append(row);
  });
}

function overdueTasksExist() {
  return tasks.some((task) => !task.completed && task.dueDate && task.dueDate < todayISO());
}

function checkOverdueTasks() {
  const anotherDialogOpen = el.dialog.open || el.thoughtDialog.open;
  if (!databaseReady || el.reminderDialog.open || anotherDialogOpen || !overdueTasksExist()) return;
  renderReminderTasks();
  el.reminderDialog.showModal();
}

function scheduleReminder(delay = REMINDER_INTERVAL) {
  window.clearTimeout(reminderTimer);
  reminderTimer = window.setTimeout(() => {
    lastReminderCheck = Date.now();
    checkOverdueTasks();
    scheduleReminder();
  }, delay);
}

function showToast(message, type = "success") {
  window.clearTimeout(toastTimer);
  el.toastRegion.replaceChildren();
  const toast = document.createElement("div");
  toast.className = "toast";
  const icon = document.createElement("span");
  icon.className = "toast-icon";
  icon.textContent = type === "error" ? "!" : "✓";
  if (type === "error") icon.style.background = "#b75f63";
  const text = document.createElement("span");
  text.textContent = message;
  toast.append(icon, text);
  el.toastRegion.append(toast);
  toastTimer = window.setTimeout(() => {
    toast.classList.add("is-leaving");
    window.setTimeout(() => toast.remove(), 220);
  }, 2800);
}

function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandaloneApp() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
}

function needsIOSHomeScreenInstall() {
  return isIOSDevice() && !isStandaloneApp();
}

function isStaticLocalPreview() {
  return ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
    window.location.port !== "8888";
}

function isNotificationServiceEnabled() {
  return notificationSupported && notificationBackendConfigured &&
    Notification.permission === "granted" && notificationSubscribed &&
    notificationSettings.enabled;
}

function normalizeLocalNotificationSettings(value) {
  const settings = { ...DEFAULT_NOTIFICATION_SETTINGS, ...value };
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(settings.dailyTime)) {
    settings.dailyTime = DEFAULT_NOTIFICATION_SETTINGS.dailyTime;
  }
  if (typeof settings.timeZone !== "string" || !settings.timeZone) {
    settings.timeZone = DEFAULT_NOTIFICATION_SETTINGS.timeZone;
  }
  return {
    enabled: settings.enabled === true,
    taskReminders: settings.taskReminders !== false,
    deadlineReminders: settings.deadlineReminders !== false,
    overdueReminders: settings.overdueReminders !== false,
    dailyEnabled: settings.dailyEnabled === true,
    dailyTime: settings.dailyTime,
    timeZone: settings.timeZone,
  };
}

function renderNotificationSettings() {
  if (!el.notificationStatus) return;
  const permission = notificationSupported ? Notification.permission : "unsupported";
  const remoteEnabled = notificationSubscribed && notificationSettings.enabled;
  let status;
  let state;
  let help;

  if (!notificationSupported) {
    status = "Notifications Not Supported";
    state = "unavailable";
    help = "This browser does not support the APIs TaskMaster needs for push notifications.";
  } else if (permission === "denied") {
    status = "Notifications Blocked";
    state = "blocked";
    help = "Allow notifications for TaskMaster in your browser or device settings, then enable them here.";
  } else if (!notificationReady) {
    status = "Checking notification service…";
    state = "pending";
    help = "Checking whether background push is available.";
  } else if (!notificationBackendConfigured) {
    status = "Notification service unavailable";
    state = "unavailable";
    help = "The secure push service is not configured or could not be reached.";
  } else if (remoteEnabled && permission === "granted") {
    status = "Notifications Enabled";
    state = "enabled";
    help = "Task reminders are saved for this browser and device.";
  } else if (needsIOSHomeScreenInstall()) {
    status = "Install TaskMaster to enable notifications";
    state = "pending";
    help = "On iPhone or iPad, add TaskMaster to your Home Screen and open the installed app first.";
  } else {
    status = "Notifications Not Enabled";
    state = "off";
    help = "Enable notifications to receive reminders when TaskMaster is closed.";
  }

  el.notificationStatus.textContent = status;
  el.notificationStatus.dataset.state = state;
  el.notificationHelp.textContent = help;
  el.taskReminderSetting.checked = notificationSettings.taskReminders;
  el.deadlineReminderSetting.checked = notificationSettings.deadlineReminders;
  el.overdueReminderSetting.checked = notificationSettings.overdueReminders;
  el.dailyReminderSetting.checked = notificationSettings.dailyEnabled;
  el.dailyReminderTime.value = notificationSettings.dailyTime;
  el.notificationOptions.querySelectorAll("input").forEach((input) => {
    input.disabled = !isNotificationServiceEnabled();
  });
  el.enableNotifications.hidden = remoteEnabled;
  el.enableNotifications.disabled = !notificationSupported || !notificationReady ||
    !notificationBackendConfigured || permission === "denied" || needsIOSHomeScreenInstall();
  el.disableNotifications.hidden = !remoteEnabled;
}

async function notificationApi(method = "GET", body = null) {
  const options = {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: {},
  };
  if (body) {
    options.headers["content-type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const response = await fetch(NOTIFICATION_API, options);
  let result = {};
  try {
    result = await response.json();
  } catch {
    result = {};
  }
  if (!response.ok) {
    throw new Error(typeof result.error === "string" ? result.error : "The notification service returned an error.");
  }
  return result;
}

function notificationTaskSnapshot() {
  return tasks.map((task) => ({
    id: task.id,
    title: task.title,
    dueDate: task.dueDate || "",
    dueTime: task.dueTime || "",
    completed: task.completed,
  }));
}

async function initializeNotificationSettings() {
  notificationSupported = window.isSecureContext &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window;

  if (!notificationSupported) {
    notificationReady = true;
    renderNotificationSettings();
    return;
  }

  if (isStaticLocalPreview()) {
    notificationReady = true;
    renderNotificationSettings();
    return;
  }

  try {
    const data = await notificationApi();
    notificationBackendConfigured = data.configured === true &&
      typeof data.vapidPublicKey === "string";
    notificationVapidPublicKey = notificationBackendConfigured ? data.vapidPublicKey : null;
    notificationSettings = normalizeLocalNotificationSettings(data.settings);
    notificationSavedSettings = { ...notificationSettings };
    notificationSubscribed = data.subscribed === true;

    if (notificationSubscribed && Notification.permission !== "granted") {
      await notificationApi("POST", { action: "disable" });
      notificationSubscribed = false;
      notificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS };
      notificationSavedSettings = { ...notificationSettings };
    } else if (notificationSubscribed) {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = registration ? await registration.pushManager.getSubscription() : null;
      if (!subscription || !subscriptionUsesVapidKey(subscription, notificationVapidPublicKey)) {
        await notificationApi("POST", { action: "disable" });
        notificationSubscribed = false;
        notificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS };
        notificationSavedSettings = { ...notificationSettings };
        if (subscription) await subscription.unsubscribe();
      }
    }
  } catch (error) {
    console.error("Could not load TaskMaster notification settings.", error);
    notificationBackendConfigured = false;
    notificationVapidPublicKey = null;
  } finally {
    notificationReady = true;
    renderNotificationSettings();
  }

  if (isNotificationServiceEnabled()) {
    syncNotificationTasks().catch((error) => {
      console.error("Could not synchronize tasks with the push service.", error);
      showToast("Notifications are enabled, but task reminders could not be synchronized.", "error");
    });
  }
}

function decodeVapidPublicKey(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function subscriptionUsesVapidKey(subscription, publicKey) {
  const applicationServerKey = subscription?.options?.applicationServerKey;
  if (!applicationServerKey) return true;

  const actual = new Uint8Array(applicationServerKey);
  const expected = decodeVapidPublicKey(publicKey);
  return actual.length === expected.length &&
    actual.every((byte, index) => byte === expected[index]);
}

async function enableTaskNotifications() {
  if (!notificationSupported || !notificationReady || !notificationBackendConfigured ||
      !notificationVapidPublicKey) {
    renderNotificationSettings();
    return;
  }
  if (needsIOSHomeScreenInstall()) {
    renderNotificationSettings();
    showToast("Add TaskMaster to your Home Screen before enabling iPhone or iPad notifications.", "error");
    return;
  }

  try {
    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission !== "granted") {
      renderNotificationSettings();
      if (permission === "denied") {
        showToast("Notifications are blocked. Change the browser permission to enable them.", "error");
      }
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription || !subscriptionUsesVapidKey(subscription, notificationVapidPublicKey)) {
      if (subscription) await subscription.unsubscribe();
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidPublicKey(notificationVapidPublicKey),
      });
    }

    const settings = normalizeLocalNotificationSettings({
      ...notificationSettings,
      enabled: true,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    });
    await notificationApi("POST", {
      action: "enable",
      subscription: subscription.toJSON(),
      settings,
      tasks: notificationTaskSnapshot(),
    });
    notificationSettings = settings;
    notificationSavedSettings = { ...settings };
    notificationSubscribed = true;
    renderNotificationSettings();
    showToast("Notifications enabled for this browser.");
  } catch (error) {
    console.error("Could not enable TaskMaster notifications.", error);
    renderNotificationSettings();
    showToast("TaskMaster could not enable notifications. Please try again.", "error");
  }
}

async function disableTaskNotifications() {
  try {
    await notificationApi("POST", { action: "disable" });
    notificationSettings = {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    };
    notificationSavedSettings = { ...notificationSettings };
    notificationSubscribed = false;
    renderNotificationSettings();
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = registration ? await registration.pushManager.getSubscription() : null;
    if (subscription) await subscription.unsubscribe();
    showToast("All TaskMaster notifications have been disabled.");
  } catch (error) {
    console.error("Could not disable TaskMaster notifications.", error);
    if (!notificationSubscribed) {
      showToast("Notifications are disabled, but this browser could not clear its local subscription.", "error");
    } else {
      showToast("TaskMaster could not disable notifications. Please try again.", "error");
    }
  }
}

function saveNotificationSettings() {
  if (!isNotificationServiceEnabled()) return;
  const next = normalizeLocalNotificationSettings({
    enabled: true,
    taskReminders: el.taskReminderSetting.checked,
    deadlineReminders: el.deadlineReminderSetting.checked,
    overdueReminders: el.overdueReminderSetting.checked,
    dailyEnabled: el.dailyReminderSetting.checked,
    dailyTime: el.dailyReminderTime.value,
    timeZone: notificationSettings.timeZone,
  });
  const revision = ++notificationSettingsRevision;
  notificationSettings = next;
  renderNotificationSettings();

  notificationSettingsQueue = notificationSettingsQueue.then(async () => {
    await notificationApi("POST", { action: "settings", settings: next });
    notificationSavedSettings = { ...next };
  }).catch((error) => {
    console.error("Could not save TaskMaster notification preferences.", error);
    if (revision === notificationSettingsRevision) {
      notificationSettings = { ...notificationSavedSettings };
      renderNotificationSettings();
      showToast("Notification preferences could not be saved.", "error");
    }
  });
}

function syncNotificationTasks() {
  if (!isNotificationServiceEnabled()) return Promise.resolve();
  const request = notificationTaskSyncQueue.then(() => notificationApi("POST", {
    action: "sync-tasks",
    tasks: notificationTaskSnapshot(),
  }));
  notificationTaskSyncQueue = request.catch(() => undefined);
  return request;
}

async function showTaskCompletionNotification(task) {
  if (!isNotificationServiceEnabled() || !notificationSettings.taskReminders) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) throw new Error("The TaskMaster service worker is not registered.");
    await registration.showNotification("🎉 Task completed", {
      body: task.title,
      icon: "/assets/task-logo.webp",
      badge: "/assets/app-icon-192.webp",
      tag: `completed-${task.id}-${Date.now()}`,
      data: { url: `/?taskId=${encodeURIComponent(task.id)}#dashboard` },
    });
  } catch (error) {
    console.error("Could not display the task completion notification.", error);
    showToast("The task was saved, but its completion notification could not be displayed.", "error");
  }
}

function createHistoryEntry(type, action, title, taskId = "") {
  return { id: createId(), type, action, title, taskId, at: new Date().toISOString() };
}

async function commitTasks(nextTasks, historyEntry, successMessage) {
  if (!databaseReady) {
    showToast("The local database is not ready yet. Please try again.", "error");
    return false;
  }
  const previousTasks = tasks;
  tasks = nextTasks;
  try {
    await writeDatabase(historyEntry);
    render();
    const justCompleted = nextTasks.filter((task) => task.completed &&
      previousTasks.some((previous) => previous.id === task.id && !previous.completed));
    justCompleted.forEach((task) => showTaskCompletionNotification(task));
    let taskSyncFailed = false;
    if (isNotificationServiceEnabled()) {
      try {
        await syncNotificationTasks();
      } catch (error) {
        taskSyncFailed = true;
        console.error("Task saved locally, but notification reminders could not be synchronized.", error);
        showToast("Task saved, but its reminder could not be synchronized.", "error");
      }
    }
    try {
      history = await readHistory();
      renderHistory();
    } catch (error) {
      console.error("The task was saved, but history could not be refreshed.", error);
      showToast("Task saved, but history could not be refreshed.", "error");
      return true;
    }
    if (el.reminderDialog.open) {
      if (overdueTasksExist()) renderReminderTasks();
      else el.reminderDialog.close();
    }
    if (successMessage && !taskSyncFailed) showToast(successMessage);
    return true;
  } catch (error) {
    tasks = previousTasks;
    render();
    console.error("Could not save your task changes to the local database.", error);
    showToast("Your changes could not be saved. Please try again.", "error");
    return false;
  }
}

async function addTask(event) {
  event.preventDefault();
  const title = el.title.value.trim();
  if (!title) { el.title.focus(); return; }
  const task = {
    id: createId(),
    title,
    category: el.category.value,
    priority: el.priority.value,
    dueDate: el.dueDate.value,
    dueTime: el.dueTime.value,
    description: el.description.value.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };
  const saved = await commitTasks(
    [task, ...tasks],
    createHistoryEntry("added", "Added task", task.title, task.id),
    "Task added. You’ve got this!",
  );
  if (!saved) return;
  el.form.reset();
  el.category.value = "Personal";
  el.priority.value = "Medium";
  el.title.focus();
}

async function toggleTask(id, completed) {
  const task = tasks.find((item) => item.id === id);
  if (!task || task.completed === completed) return;
  const updated = { ...task, completed };
  await commitTasks(
    tasks.map((item) => item.id === id ? updated : item),
    createHistoryEntry(completed ? "completed" : "reopened", completed ? "Completed task" : "Reopened task", task.title, task.id),
    completed ? "Task completed. Great work!" : "Task moved back to active.",
  );
}

function openEditDialog(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  el.editId.value = task.id;
  el.editTitle.value = task.title;
  el.editCategory.value = task.category;
  el.editPriority.value = task.priority;
  el.editDate.value = task.dueDate;
  el.editDate.required = false;
  el.editDateHint.hidden = false;
  el.editTime.value = task.dueTime || "";
  el.editDescription.value = task.description || "";
  el.editForm.dataset.mode = "edit";
  el.editHeading.textContent = "Edit task";
  el.editSubmit.textContent = "Save changes";
  el.dialog.showModal();
  el.editTitle.focus();
}

function openCalendarTaskDialog() {
  el.editId.value = "";
  el.editTitle.value = "";
  el.editCategory.value = "Personal";
  el.editPriority.value = "Medium";
  el.editDate.value = selectedCalendarDate;
  el.editDate.required = true;
  el.editDateHint.hidden = true;
  el.editTime.value = "";
  el.editDescription.value = "";
  el.editForm.dataset.mode = "create";
  el.editHeading.textContent = "Add a calendar task";
  el.editSubmit.textContent = "Add task";
  el.dialog.showModal();
  el.editTitle.focus();
}

function closeEditDialog() { el.dialog.close(); }

async function saveEditedTask(event) {
  event.preventDefault();
  const title = el.editTitle.value.trim();
  if (!title) { el.editTitle.focus(); return; }
  const task = tasks.find((item) => item.id === el.editId.value);
  if (!task && el.editForm.dataset.mode !== "create") return;
  if (!task) {
    const created = {
      id: createId(),
      title,
      category: el.editCategory.value,
      priority: el.editPriority.value,
      dueDate: el.editDate.value,
      dueTime: el.editTime.value,
      description: el.editDescription.value.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const saved = await commitTasks(
      [created, ...tasks],
      createHistoryEntry("added", "Added task", created.title, created.id),
      "Task added to your calendar.",
    );
    if (saved) closeEditDialog();
    return;
  }
  const updated = {
    ...task,
    title,
    category: el.editCategory.value,
    priority: el.editPriority.value,
    dueDate: el.editDate.value,
    dueTime: el.editTime.value,
    description: el.editDescription.value.trim(),
  };
  const saved = await commitTasks(
    tasks.map((item) => item.id === task.id ? updated : item),
    createHistoryEntry("edited", "Edited task", updated.title, task.id),
    "Your task has been updated.",
  );
  if (saved) closeEditDialog();
}

async function deleteTask(id, requireConfirmation = true) {
  const task = tasks.find((item) => item.id === id);
  if (!task || (requireConfirmation && !window.confirm(`Delete “${task.title}”? This can’t be undone.`))) return;
  await commitTasks(
    tasks.filter((item) => item.id !== id),
    createHistoryEntry("deleted", "Deleted task", task.title, task.id),
    "Task deleted.",
  );
}

async function clearCompletedTasks() {
  const completedTasks = tasks.filter((task) => task.completed);
  const count = completedTasks.length;
  if (!count || !window.confirm(`Clear ${count} completed ${count === 1 ? "task" : "tasks"}? This can’t be undone.`)) return;
  await commitTasks(
    tasks.filter((task) => !task.completed),
    createHistoryEntry("cleared", "Cleared completed tasks", `${count} ${count === 1 ? "task" : "tasks"}`),
    "Completed tasks cleared.",
  );
}

async function handleReminderAction(event) {
  const button = event.target.closest("button[data-reminder-action]");
  if (!button) return;
  const task = tasks.find((item) => item.id === button.dataset.taskId);
  if (!task) return;

  if (button.dataset.reminderAction === "move") {
    await commitTasks(
      tasks.map((item) => item.id === task.id ? { ...item, dueDate: todayISO() } : item),
      createHistoryEntry("moved", "Moved task to today", task.title, task.id),
      "Task moved to today’s list.",
    );
  } else if (button.dataset.reminderAction === "remove") {
    await deleteTask(task.id);
  }
}

function setFilter(filter) {
  activeFilter = filter;
  el.filters.forEach((button) => {
    const selected = button.dataset.filter === filter;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  render(false);
}

function setTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark-mode", dark);
  el.theme.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
  document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#1d2027" : "#f5f4ef");
}

function initializeTheme() {
  let savedTheme;
  try { savedTheme = localStorage.getItem(THEME_KEY); }
  catch (error) { console.error("Could not read the saved theme.", error); }
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(savedTheme === "dark" || (!savedTheme && prefersDark) ? "dark" : "light");
}

function setFormDisabled(disabled) {
  el.form.querySelectorAll("input, select, textarea, button").forEach((control) => { control.disabled = disabled; });
}

function initializePWA() {
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/service-worker.js")
      .catch((error) => console.error("Could not register TaskMaster for offline use.", error));
  }

  const isStandalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
  if (isStandalone) el.installButton.hidden = true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    el.installButton.hidden = true;
    showToast("TaskMaster has been installed.", "success");
  });
  el.installButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
      const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      showToast(
        isAppleMobile
          ? "In Safari, tap Share, then choose Add to Home Screen."
          : "Use your browser menu to choose Install app or Add to Home screen.",
        "success",
      );
      return;
    }

    const installPrompt = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") el.installButton.hidden = true;
    } catch (error) {
      console.error("Could not open the TaskMaster install prompt.", error);
      showToast("TaskMaster could not be installed right now.", "error");
    }
  });
}

async function startApp() {
  setCurrentDate();
  initializeTheme();
  setFormDisabled(true);
  try {
    await initializeDatabase();
    databaseReady = true;
    setFormDisabled(false);
    render();
    renderHistory();
    timetable = sortTimetable(timetable);
    renderTimetable();
    el.scheduleDay.value = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date());
    showPageFromHash();
    lastReminderCheck = Date.now();
    scheduleReminder();
    const taskIdFromNotification = new URLSearchParams(window.location.search).get("taskId");
    if (taskIdFromNotification) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("taskId");
      window.history.replaceState(null, "", cleanUrl);
      window.setTimeout(() => openEditDialog(taskIdFromNotification), 0);
    } else {
      window.setTimeout(showDailyThought, 350);
    }
    initializeNotificationSettings();
  } catch (error) {
    console.error("Could not initialize TaskMaster’s local database.", error);
    el.list.replaceChildren();
    const errorMessage = document.createElement("p");
    errorMessage.className = "database-error";
    errorMessage.textContent = "Your local database could not be opened. Check your browser storage settings and reload the page.";
    el.list.append(errorMessage);
    showToast("Could not open the local database.", "error");
  }
}

el.form.addEventListener("submit", addTask);
el.enableNotifications.addEventListener("click", enableTaskNotifications);
el.disableNotifications.addEventListener("click", disableTaskNotifications);
[
  el.taskReminderSetting,
  el.deadlineReminderSetting,
  el.overdueReminderSetting,
  el.dailyReminderSetting,
].forEach((input) => input.addEventListener("change", saveNotificationSettings));
el.dailyReminderTime.addEventListener("change", saveNotificationSettings);
window.addEventListener("online", () => {
  if (!isNotificationServiceEnabled()) return;
  syncNotificationTasks().catch((error) => {
    console.error("Could not synchronize tasks after reconnecting.", error);
    showToast("Task reminders could not be synchronized after reconnecting.", "error");
  });
});
window.addEventListener("resize", setCurrentDate);
el.list.addEventListener("change", (event) => {
  const checkbox = event.target.closest('[data-action="toggle"]');
  if (checkbox) toggleTask(checkbox.dataset.taskId, checkbox.checked);
});
el.list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  if (button.dataset.action === "edit") openEditDialog(button.dataset.taskId);
  if (button.dataset.action === "delete") deleteTask(button.dataset.taskId);
});
el.filters.forEach((button) => button.addEventListener("click", () => setFilter(button.dataset.filter)));
el.search.addEventListener("input", () => {
  searchQuery = el.search.value;
  window.cancelAnimationFrame(searchRenderFrame);
  searchRenderFrame = window.requestAnimationFrame(() => render(false));
});
el.clear.addEventListener("click", clearCompletedTasks);
el.editForm.addEventListener("submit", saveEditedTask);
el.closeEdit.addEventListener("click", closeEditDialog);
el.cancelEdit.addEventListener("click", closeEditDialog);
el.dialog.addEventListener("click", (event) => { if (event.target === el.dialog) closeEditDialog(); });
el.theme.addEventListener("click", () => {
  const theme = document.body.classList.contains("dark-mode") ? "light" : "dark";
  setTheme(theme);
  try { localStorage.setItem(THEME_KEY, theme); }
  catch (error) { console.error("Could not save the selected theme.", error); showToast("Your theme preference could not be saved.", "error"); }
});
el.menuToggle.addEventListener("click", toggleMenu);
document.addEventListener("click", (event) => {
  if (!el.menu.contains(event.target) && !el.menuToggle.contains(event.target)) closeMenu();
});
[el.menuDashboard, el.menuCalendar, el.menuHistory, el.menuTimetable].forEach((link) => {
  link.addEventListener("click", () => {
    closeMenu();
    if (link.hash === window.location.hash) showPageFromHash();
  });
});
window.addEventListener("hashchange", () => showPageFromHash(true));
el.timetableForm.addEventListener("submit", addTimetableEntry);
el.timetableList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-schedule-id]");
  if (button) deleteTimetableEntry(button.dataset.scheduleId);
});
el.closeThought.addEventListener("click", closeThought);
el.thoughtDone.addEventListener("click", closeThought);
el.thoughtDialog.addEventListener("click", (event) => { if (event.target === el.thoughtDialog) closeThought(); });
el.reminderList.addEventListener("click", handleReminderAction);
el.closeReminder.addEventListener("click", () => el.reminderDialog.close());
el.snoozeReminder.addEventListener("click", () => el.reminderDialog.close());
el.reminderDialog.addEventListener("click", (event) => { if (event.target === el.reminderDialog) el.reminderDialog.close(); });
el.reminderDialog.addEventListener("close", () => {
  lastReminderCheck = Date.now();
  scheduleReminder();
});
el.calendarPrevious.addEventListener("click", () => navigateCalendar(-1));
el.calendarNext.addEventListener("click", () => navigateCalendar(1));
el.calendarToday.addEventListener("click", () => chooseCalendarDate(todayISO()));
el.calendarViews.forEach((button) => button.addEventListener("click", () => setCalendarView(button.dataset.calendarView)));
el.calendarFilters.forEach((button) => button.addEventListener("click", () => setCalendarFilter(button.dataset.calendarFilter)));
el.calendarAdd.addEventListener("click", openCalendarTaskDialog);
el.calendarSideAdd.addEventListener("click", openCalendarTaskDialog);
el.calendarGrid.addEventListener("click", (event) => {
  const dateButton = event.target.closest("[data-select-date]");
  if (dateButton) {
    chooseCalendarDate(dateButton.dataset.selectDate);
    return;
  }
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  if (button.dataset.action === "edit") openEditDialog(button.dataset.taskId);
  if (button.dataset.action === "delete") deleteTask(button.dataset.taskId);
});
el.calendarGrid.addEventListener("change", (event) => {
  const checkbox = event.target.closest('[data-action="toggle"]');
  if (checkbox) toggleTask(checkbox.dataset.taskId, checkbox.checked);
});
el.calendarSelectedTasks.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  if (button.dataset.action === "edit") openEditDialog(button.dataset.taskId);
  if (button.dataset.action === "delete") deleteTask(button.dataset.taskId);
});
el.calendarSelectedTasks.addEventListener("change", (event) => {
  const checkbox = event.target.closest('[data-action="toggle"]');
  if (checkbox) toggleTask(checkbox.dataset.taskId, checkbox.checked);
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !databaseReady) return;
  if (Date.now() - lastReminderCheck >= REMINDER_INTERVAL) {
    lastReminderCheck = Date.now();
    checkOverdueTasks();
    scheduleReminder();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
  if (event.key === "/" && !el.dashboardPage.hidden && !el.dialog.open &&
      !el.thoughtDialog.open && !el.reminderDialog.open &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    el.search.focus();
  }
});

initializePWA();
startApp();
