// على نسخة جيت هاب بس: لو اللابتوب شغّال في البيت ونفقه شغّال، الميمز وفيديوهات الأبطال بتيجي من البيت (الكود والأسئلة والأفلام تفضل من جيت هاب السريع).
// لو اللابتوب مقفول أو النفق واقع: الموقع يكمّل عادي من غير ميمز. ?stay=1 يمنع الاتصال بالبيت.
(function () {
  "use strict";
  try {
    if (!/\.github\.io$/.test(location.hostname)) return;
    const sp = new URLSearchParams(location.search);
    if (sp.has("stay")) return;
    let cfg = null;
    if (sp.get("cloud") && sp.get("token")) cfg = { url: sp.get("cloud"), token: sp.get("token") };
    else { const s = localStorage.getItem("cloudConfig"); if (s) cfg = JSON.parse(s); }
    if (!cfg || !cfg.url || !cfg.token) return;

    const timed = (url, opt, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(url, Object.assign({ signal: c.signal, cache: "no-store" }, opt)).finally(() => clearTimeout(t)); };
    const alive = (base) => timed(base + "/__ping", {}, 8000).then((r) => (r.ok ? r.text() : "")).then((x) => x === "ok").catch(() => false);
    const loadScript = (src) => new Promise((ok) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ok; document.head.append(s); });

    // النفق شغّال: نحمّل بيانات الميمز والأبطال الحقيقية من البيت ونقول للباقي (memecache.js وapp.js) إن الميمز متاحة
    const enable = (base) => {
      window.HOME_MEDIA = { base, token: cfg.token };
      const q = "?token=" + encodeURIComponent(cfg.token);
      return Promise.all([loadScript(base + "/data/reactions.js" + q), loadScript(base + "/data/yt-clips.js" + q)])
        .then(() => window.dispatchEvent(new Event("home-media")));
    };

    const last = localStorage.getItem("homeTunnel");
    const ask = () => timed(cfg.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ token: cfg.token, action: "tunnel_get" }) }, 15000)
      .then((r) => r.json()).then((j) => {
        if (!j || !j.ok || !j.url || j.homeBeatAgeSec == null || j.homeBeatAgeSec > 600) { localStorage.removeItem("homeTunnel"); return; }
        localStorage.setItem("homeTunnel", j.url);
        return alive(j.url).then((ok) => { if (ok) return enable(j.url); });
      }).catch(() => {});
    if (last) alive(last).then((ok) => { if (ok) enable(last); else ask(); });
    else ask();
  } catch (e) { /* مش مهم: نكمّل على نسخة جيت هاب من غير ميمز */ }
})();
