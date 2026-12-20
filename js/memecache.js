// فيديوهات الميمز جوه الجهاز نفسه: أول مرة الموقع يتفتح بنحمّلها كلها في الخلفية (حوالي 40 ميجا، واحد ورا التاني)
// ونحفظها في قاعدة بيانات المتصفح، وبعد كده الميم بيشتغل من الجهاز على طول من غير ما يستنى الواي فاي.
// (التخزين ده شغال على http عادي، عكس Cache وService Worker اللي محتاجين https.)
(function (root) {
  "use strict";
  const DB = "ktm-memes";
  const STORE = "v";
  const urls = new Map(); // اسم الملف ← رابط من جوه الجهاز
  let dbPromise = null;

  function open() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }
  function req(mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const r = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(r && r.result);
      t.onerror = () => reject(t.error);
    }));
  }

  // مسار الفيديو: من الجهاز لو اتحفظ، وإلا من اللابتوب زي الأول
  // على نسخة جيت هاب: لو نفق البيت شغّال (homehop.js حط HOME_MEDIA) الميمز بتيجي من اللابتوب، ولو اتحفظت قبل كده بتشتغل من الجهاز حتى والنفق مقفول
  const remote = (p) => (root.HOME_MEDIA ? `${root.HOME_MEDIA.base}/${p}?token=${encodeURIComponent(root.HOME_MEDIA.token)}` : p);
  const src = (path) => urls.get(path) || (/^assets\/reactions\//.test(path) ? remote(path) : path);
  let warming = false;

  async function warm() {
    if (warming) return;
    warming = true;
    try { await warmAll(); } finally { warming = false; }
  }

  async function warmAll() {
    const assets = (root.REACTIONS && root.REACTIONS.assets) || {};
    const heroes = (root.YT_CLIPS || []).filter((c) => c.ok && !c.blocked && c.file);
    const files = [...new Set(Object.values(assets).concat(heroes).map((a) => a.file).filter(Boolean))];
    const paths = files.flatMap((f) => [`assets/reactions/${f}`, `assets/reactions/posters/${f.replace(/\.mp4$/, ".jpg")}`]);
    const have = new Set((await req("readonly", (s) => s.getAllKeys())).map(String));
    for (const p of paths) {
      if (!have.has(p)) continue;
      const blob = await req("readonly", (s) => s.get(p));
      if (blob) urls.set(p, URL.createObjectURL(blob));
    }
    for (const p of paths) {
      if (urls.has(p)) continue;
      try {
        const res = await fetch(remote(p));
        if (!res.ok) continue;
        const blob = await res.blob();
        await req("readwrite", (s) => s.put(blob, p));
        urls.set(p, URL.createObjectURL(blob));
      } catch (e) { return; } // مفيش اتصال أو المساحة خلصت: نكمّل من اللابتوب، ونجرب تاني الفتحة الجاية
    }
  }

  const ready = (/^https?:$/.test(location.protocol) && "indexedDB" in root)
    ? new Promise((ok) => setTimeout(ok, 2000)).then(warm).catch(() => {}) // بعد ما الصفحة تفتح، عشان مانبطّأش أول شاشة
    : Promise.resolve();
  if (typeof root.addEventListener === "function") root.addEventListener("home-media", () => { warm().catch(() => {}); });
  root.MemeCache = { src, ready, count: () => urls.size };
})(window);
