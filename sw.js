// Lexicalc — service worker
// © 2026 Lexicalc – All rights reserved
//
// Makes the game installable and shows the notifications.
// Nothing is kept for offline play: without a network, a short message is shown.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);   // no old cache
  await self.clients.claim();
})()));

const OFF = `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lexicalc</title><body style="margin:0;background:#060b1a radial-gradient(120% 620px at 50% 0,#1b4274,#0f1e48 48%,#060b1a) no-repeat;color-scheme:dark;color:#fff;font:18px system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px;box-sizing:border-box">
<div><div style="font-size:64px">📴</div><h2 style="color:#fbbf24">Lexicalc</h2>
<p id="p">Lexicalc needs an internet connection to work.</p>
<button id="b" onclick="location.reload()" style="font:inherit;font-weight:700;padding:12px 22px;border:0;border-radius:12px;background:linear-gradient(100deg,#fbc94b,#f59e0b);color:#10141f;margin-top:12px">🔄 Try again</button></div>
<script>try{if(localStorage.getItem("lxlang")==="fr"){document.getElementById("p").textContent="Lexicalc a besoin d'une connexion internet pour fonctionner.";document.getElementById("b").textContent="🔄 Réessayer"}}catch(e){}</script>`;

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.mode !== "navigate") return;            // everything else: normal network
  e.respondWith(fetch(r).catch(() => new Response(OFF, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});

// ----- notifications -----
// Encrypted message: {t: title, b: text, u: link, g: group}.
// If the game is open on screen, it gets the message directly (no duplicate notification), except for the test one.
const SCOPE = self.registration.scope;
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const vis = cl.filter(c => c.visibilityState === "visible" && c.url.startsWith(SCOPE));
    vis.forEach(c => c.postMessage({ t: "nfin", d }));
    if (vis.length && d.g !== "test") return;
    await self.registration.showNotification(d.t || "Lexicalc", {
      body: d.b || "",
      tag: d.g || "lexicalc",
      renotify: true,
      icon: SCOPE + "assets/icone-192.png",
      data: { u: d.u || "./" }
    });
  })());
});

// notification tapped: open the game on the right screen (or bring it to the front if it is already open)
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.u) || "./", SCOPE).href;
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = cl.find(x => x.url.startsWith(SCOPE));
    if (c) {
      try { await c.focus(); } catch (err) {}
      c.postMessage({ t: "nfopen", u: url });
      return;
    }
    await self.clients.openWindow(url);
  })());
});
