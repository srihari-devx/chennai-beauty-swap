// Swaptics Service Worker for Cross-Device Browser Notifications (Phone & Laptop)

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const rawUrl = event.notification.data && event.notification.data.url;
  const targetPath =
    typeof rawUrl === "string" && rawUrl.startsWith("/") ? rawUrl : "/chats";
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin)) {
            if ("focus" in client) {
              return client.focus().then((focusedClient) => {
                const active = focusedClient || client;
                if ("navigate" in active && typeof active.navigate === "function") {
                  return active.navigate(targetUrl).catch(() => {
                    active.postMessage({ type: "NAVIGATE_TO_CHAT", url: targetPath });
                  });
                }
                active.postMessage({ type: "NAVIGATE_TO_CHAT", url: targetPath });
                return active;
              });
            }
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
