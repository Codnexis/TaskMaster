"use strict";

const CACHE_NAME = "taskmaster-app-v7";
const APP_SHELL = [
  "/",
  "/index.html",
  "/style.css",
  "/script.js",
  "/manifest.json",
  "/manifest.webmanifest",
  "/assets/task-logo.webp",
  "/assets/app-icon-180.webp",
  "/assets/app-icon-192.webp",
  "/assets/app-icon-512.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(APP_SHELL.map(async (url) => {
        const response = await fetch(url, { cache: "reload" });
        if (!response.ok) throw new Error(`Could not cache ${url}.`);
        await cache.put(url, response);
      })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("taskmaster-app-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;
  if (requestUrl.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedPage = await caches.match("/index.html");
          if (cachedPage) return cachedPage;
          throw new Error("The TaskMaster app shell is not available offline.");
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => cachedResponse || fetch(request).then((response) => {
      if (!response.ok) return response;
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      return response;
    })),
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const notificationUrl = new URL(payload.url || "/", self.location.origin);
  if (notificationUrl.origin !== self.location.origin) {
    notificationUrl.href = self.location.origin;
  }

  event.waitUntil(self.registration.showNotification(payload.title || "TaskMaster", {
    body: payload.body || "You have an update about your tasks.",
    icon: "/assets/task-logo.webp",
    badge: "/assets/app-icon-192.webp",
    tag: typeof payload.tag === "string" ? payload.tag : undefined,
    renotify: false,
    data: { url: `${notificationUrl.pathname}${notificationUrl.search}${notificationUrl.hash}` },
    actions: [{ action: "open", title: "View" }],
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requestedUrl = new URL(event.notification.data?.url || "/", self.location.origin);
  const targetUrl = requestedUrl.origin === self.location.origin
    ? requestedUrl.href
    : self.location.origin;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      await client.navigate(targetUrl);
      await client.focus();
      return;
    }
    await self.clients.openWindow(targetUrl);
  })());
});
