// التخزين والمزامنة الهجينة (IndexedDB محلي + سيرفر البيت + سحابة Google Apps Script):
//   - أوفلاين أولًا: كل حاجة بتتحفظ فورًا في IndexedDB مع طابور مزامنة دائم (sync:queue) مايضيعش بقفل الصفحة.
//   - mergeSave: يمنع اللقطة القديمة في الذاكرة من مسح تقدّم جهاز تاني.
//   - السحابة: بتبعت نسخة خفيفة (من غير صوتيات feedback ومن غير PIN الأب) بمعرّفات k1/k2/fam.
(function (root) {
  "use strict";
  const DB = "rose-study:" + ((typeof localStorage !== "undefined" && localStorage.getItem("rose:uid")) || "guest");
  const STORE = "kv";
  const QUEUE_KEY = "sync:queue";
  const BACKOFF_MS = [2000, 5000, 15000, 30000, 60000];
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

  function tx(mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(req && req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error("اتلغى الحفظ"));
    }));
  }

  function update(keys, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, "readwrite");
      const s = t.objectStore(STORE);
      const cur = {};
      let left = keys.length;
      let resVal;
      keys.forEach((k) => {
        const r = s.get(k);
        r.onsuccess = () => {
          cur[k] = r.result;
          left -= 1;
          if (!left) {
            const next = fn(cur);
            resVal = next;
            for (const [nk, v] of Object.entries(next)) if (v !== undefined) s.put(v, nk);
          }
        };
      });
      t.oncomplete = () => resolve(resVal);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error("اتلغى الحفظ"));
    }));
  }
  const rawGet = (key) => tx("readonly", (s) => s.get(key));

  // ── المزامنة ──
  const Sync = root.Sync;
  const PROFILES = ["rose", "family", "audio"];
  const CLOUD_IDS = { rose: "k1", family: "fam", audio: "aud" };
  const FAMILY_KEYS = ["settings", "review", "trial", "sync:family"];
  const lastSnapshots = {};

  const profileOf = (key) => {
    const k = String(key);
    if (k.startsWith("kid:")) return PROFILES.includes(k.slice(4)) ? k.slice(4) : null;
    if (k.startsWith("audio:") || k === "sync:audio") return "audio";
    return FAMILY_KEYS.includes(k) ? "family" : null;
  };

  function deviceId() {
    try {
      let id = localStorage.getItem("deviceId");
      if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem("deviceId", id); }
      return id;
    } catch (e) { return "dev"; }
  }

  function readCloudConfig() {
    try {
      if (typeof location !== "undefined" && location.search) {
        const sp = new URLSearchParams(location.search);
        const cu = sp.get("cloud");
        const ct = sp.get("token");
        if (cu && ct) {
          const cfg = { url: cu.trim(), token: ct.trim() };
          localStorage.setItem("cloudConfig", JSON.stringify(cfg));
          sp.delete("cloud"); sp.delete("token");
          const clean = location.pathname + (sp.toString() ? "?" + sp.toString() : "") + location.hash;
          if (typeof history !== "undefined" && history.replaceState) history.replaceState(null, "", clean);
          return cfg;
        }
      }
      if (root.CLOUD_CONFIG && root.CLOUD_CONFIG.url && root.CLOUD_CONFIG.token) return root.CLOUD_CONFIG;
      const saved = localStorage.getItem("cloudConfig");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.url && parsed.token) return parsed;
      }
    } catch (e) { /* مش مهم */ }
    return null;
  }

  let cloudCfg = readCloudConfig();

  function audioTx(fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, fn ? "readwrite" : "readonly");
      const s = t.objectStore(STORE);
      let state;
      s.getAllKeys().onsuccess = (e) => {
        const ids = e.target.result.map(String).filter((k) => k.startsWith("audio:")).map((k) => k.slice(6));
        const vals = {};
        let left = ids.length + 1;
        const done = () => {
          left -= 1;
          if (left) return;
          const stamps = vals["sync:audio"] || {};
          const items = {};
          for (const id of ids) items[id] = { t: (stamps[id] && stamps[id].t) || 1, data: vals[id] };
          for (const [id, st] of Object.entries(stamps)) if (st && st.del && !(id in items)) items[id] = { t: st.t, del: true };
          state = ids.length || Object.keys(stamps).length ? { items } : undefined;
          if (!fn) return;
          const next = fn(state);
          if (!next) return;
          const out = {};
          for (const [id, it] of Object.entries(next.items || {})) {
            out[id] = it.del ? { t: it.t, del: true } : { t: it.t };
            if (it.del) { if (id in vals) s.delete("audio:" + id); } else if (vals[id] !== it.data) s.put(it.data, "audio:" + id);
          }
          s.put(out, "sync:audio");
        };
        ids.forEach((id) => { s.get("audio:" + id).onsuccess = (ev) => { vals[id] = ev.target.result; done(); }; });
        s.get("sync:audio").onsuccess = (ev) => { vals["sync:audio"] = ev.target.result; done(); };
      };
      t.oncomplete = () => resolve(state);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error("اتلغى الحفظ"));
    }));
  }

  async function stampAudio(key, del) {
    const id = String(key).slice(6);
    const stamps = Object.assign({}, await rawGet("sync:audio"), { [id]: del ? { t: Date.now(), del: true } : { t: Date.now() } });
    await tx("readwrite", (s) => s.put(stamps, "sync:audio"));
  }

  const API = (() => {
    try {
      if (!Sync || !/^https?:$/.test(location.protocol) || !location.hostname) return null;
      const isPrivate = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
      if (location.port === "8800" || location.port === "8811") return "/api";
      return isPrivate ? `${location.protocol}//${location.hostname}:8800/api` : null;
    } catch (e) { return null; }
  })();

  async function readLocal(p) {
    if (p === "audio") return audioTx(null);
    if (p !== "family") return rawGet("kid:" + p);
    const [settings, review, trial, stamps] = await Promise.all(FAMILY_KEYS.map(rawGet));
    if (settings === undefined && review === undefined && trial === undefined) return undefined;
    return { settings, review, trial, _stamps: stamps || {} };
  }

  const merge = (p, a, b) => (p === "family" ? Sync.mergeFamily(a, b) : p === "audio" ? Sync.mergeAudio(a, b) : Sync.mergeKid(a, b));

  function writeLocal(p, remote) {
    if (!remote) return Promise.resolve();
    if (p === "audio") return audioTx((local) => Sync.mergeAudio(local, remote));
    if (p !== "family") {
      return update(["kid:" + p], (cur) => {
        const merged = Sync.mergeKid(cur["kid:" + p], remote);
        if (merged) lastSnapshots[p] = JSON.parse(JSON.stringify(merged));
        return { ["kid:" + p]: merged };
      });
    }
    return update(FAMILY_KEYS, (cur) => {
      const local = cur.settings === undefined && cur.review === undefined && cur.trial === undefined ? undefined
        : { settings: cur.settings, review: cur.review, trial: cur.trial, _stamps: cur["sync:family"] || {} };
      const m = Sync.mergeFamily(local, remote) || {};
      // حافظ على PIN المحلي لو النسخة الراجعة من السحابة منزوعة الـ PIN
      if (m.settings && !m.settings.pin && cur.settings && cur.settings.pin) {
        m.settings = Object.assign({}, m.settings, { pin: cur.settings.pin });
      }
      return { settings: m.settings, review: m.review, trial: m.trial, "sync:family": m._stamps };
    });
  }

  function fetchT(url, opts, ms) {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), ms || 6000);
    return fetch(url, Object.assign({ cache: "no-store", signal: ctl && ctl.signal }, opts)).finally(() => clearTimeout(timer));
  }

  // تجهيز نسخة خفيفة وآمنة للسحابة (من غير صوتيات feedback ومن غير PIN الأب)
  function prepareCloudPayload(p, data) {
    if (!data) return data;
    if (p === "rose") return Sync.stripHeavyFeedback(data);
    if (p === "family") {
      const copy = JSON.parse(JSON.stringify(data));
      if (copy.settings && "pin" in copy.settings) delete copy.settings.pin;
      return copy;
    }
    return data;
  }

  // سجل الانقطاع (18 نوفمبر)
  const NETLOG = "netlog";
  const readLog = () => { try { return JSON.parse(localStorage.getItem(NETLOG) || "[]"); } catch (e) { return []; } };
  const writeLog = (log) => { try { localStorage.setItem(NETLOG, JSON.stringify(log.slice(-50))); } catch (e) {} };
  function netNote(ok) {
    const c = (typeof navigator !== "undefined" && navigator.connection) || {};
    const log = readLog();
    const last = log[log.length - 1];
    if (!ok && (!last || last.end)) log.push({ start: Date.now(), type: c.type || null, eff: c.effectiveType || null, onLine: navigator.onLine, host: location.host });
    else if (ok && last && !last.end) { last.end = Date.now(); last.typeBack = c.type || null; }
    writeLog(log);
    const done = log.filter((x) => x.end && !x.sent);
    if (ok && done.length && API) {
      fetchT(`${API}/netlog`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device: deviceId(), ua: navigator.userAgent, items: done }) }, 8000)
        .then((r) => { if (r.ok) { const now = readLog(); now.forEach((x) => { if (done.some((d) => d.start === x.start)) x.sent = true; }); writeLog(now); } }).catch(() => {});
    }
  }

  let badge = null;
  let badgeHideTimer = null;
  function setOnline(ok, mode) {
    Store.online = ok;
    Store.syncMode = mode || (ok ? "lan" : "offline");
    try { netNote(ok); } catch (e) {}
    try {
      if (!document.body) return;
      if (badgeHideTimer) { clearTimeout(badgeHideTimer); badgeHideTimer = null; }
      if (ok) {
        try { localStorage.setItem("lastSyncAt", String(Date.now())); } catch (e) { /* مش مهم */ }
        if (!badge) return;
        badge.style.background = "#d1fae5";
        badge.style.color = "#065f46";
        badge.textContent = mode === "cloud" ? "☁️ اتزامن مع السحابة" : "🏠 اتزامن مع البيت";
        badgeHideTimer = setTimeout(() => { if (badge) { badge.remove(); badge = null; } }, 2500);
        return;
      }
      if (!badge) {
        badge = document.createElement("div");
        badge.setAttribute("role", "status");
        badge.style.cssText = "position:fixed;bottom:8px;left:8px;z-index:9;font-size:13px;padding:5px 12px;border-radius:14px;box-shadow:0 4px 12px rgba(0,0,0,.12);transition:all .2s";
        document.body.append(badge);
      }
      badge.style.background = "#fff3cd";
      badge.style.color = "#664d03";
      badge.textContent = "📴 أوفلاين — تقدّمك محفوظ على الجهاز وهيتبعت أول ما النت يرجع";
    } catch (e) {}
  }

  async function syncViaLan(p) {
    const res = await fetchT(`${API}/progress/${p}`, {}, 6000);
    if (!res.ok) throw new Error("السيرفر رد بـ " + res.status);
    const remote = await res.json();
    await writeLocal(p, remote);
    const merged = await readLocal(p);
    if (merged !== undefined && !Sync.same(merge(p, merged, remote), remote)) {
      // لو في صوتيات ثقيلة في feedback نبعتها منفصلة عشان نحمي سرعة المزامنة
      if (p === "rose" && Array.isArray(merged.feedback)) {
        for (const fb of merged.feedback) {
          if (fb && typeof fb.audio === "string" && fb.audio.length > 4096 && !fb._audioUploaded) {
            fetchT(`${API}/feedback-audio`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ kid: p, id: String(fb.t || Date.now()), data: fb.audio, text: fb.text || "" }),
            }, 12000).then((r) => { if (r.ok) fb._audioUploaded = true; }).catch(() => {});
          }
        }
      }
      const bodyStr = JSON.stringify(merged);
      const put = await fetchT(`${API}/progress/${p}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: bodyStr,
        keepalive: bodyStr.length < 60000,
      }, 20000);
      if (!put.ok && put.status !== 409) throw new Error("السيرفر رفض الحفظ: " + put.status);
    }
  }

  async function syncViaCloud(p) {
    if (!cloudCfg || p === "audio") return false; // التسجيلات الصوتية للبيت بس زي ما بابا اختار
    const local = await readLocal(p);
    const body = JSON.stringify({
      token: cloudCfg.token,
      action: "sync",
      profile: CLOUD_IDS[p] || p,
      data: local ? prepareCloudPayload(p, local) : null,
      device: deviceId(),
    });
    const res = await fetchT(cloudCfg.url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
      keepalive: body.length < 60000,
    }, 45000); // جوجل سكريبت أبطأ من سيرفر البيت: طلبات الولدين والعيلة بتتصفّ ورا بعض
    if (!res.ok) throw new Error("السحابة ردت بـ " + res.status);
    const ans = await res.json();
    if (!ans || !ans.ok) throw new Error((ans && ans.error) || "خطأ سحابي");
    if (ans.data) await writeLocal(p, ans.data);
    return true;
  }

  const chain = {};
  function syncProfile(p) {
    const run = async () => {
      // التسجيلات الصوتية للبيت بس: على نسخة السحابة مالهاش مسار، وده مش فشل (كان بيوقّع المزامنة كلها «أوفلاين»)
      if (p === "audio" && !API) return "skip";
      let okMode = null;
      let lastErr = null;
      if (API) {
        try { await syncViaLan(p); okMode = "lan"; }
        catch (e) { lastErr = e; }
      }
      if (cloudCfg && p !== "audio") {
        try {
          const did = await syncViaCloud(p);
          if (did) okMode = okMode || "cloud";
        } catch (e) { lastErr = lastErr || e; }
      }
      if (!okMode) throw (lastErr || new Error("مفيش مسار مزامنة"));
      return okMode;
    };
    chain[p] = (chain[p] || Promise.resolve()).catch(() => {}).then(run);
    return chain[p];
  }

  // طابور دائم في IndexedDB
  const dirty = new Set();
  let timer = null;
  let retryAttempt = 0;

  async function persistQueue() {
    try { await tx("readwrite", (s) => s.put([...dirty], QUEUE_KEY)); } catch (e) {}
  }

  async function restoreQueue() {
    try {
      const saved = await rawGet(QUEUE_KEY);
      if (Array.isArray(saved)) saved.forEach((p) => { if (PROFILES.includes(p)) dirty.add(p); });
    } catch (e) {}
  }

  function scheduleRetry() {
    if (timer) return;
    const delay = BACKOFF_MS[Math.min(retryAttempt, BACKOFF_MS.length - 1)];
    retryAttempt += 1;
    timer = setTimeout(flush, delay);
  }

  function flush() {
    timer = null;
    if (!dirty.size) return Promise.resolve();
    const list = [...dirty];
    dirty.clear();
    return Promise.all(list.map((p) => syncProfile(p).catch(() => { dirty.add(p); throw new Error("sync"); })))
      .then((modes) => {
        retryAttempt = 0;
        persistQueue();
        const mode = modes.includes("lan") ? "lan" : "cloud";
        setOnline(true, mode);
      }, () => {
        persistQueue();
        setOnline(false);
        scheduleRetry();
      });
  }

  function schedule(p) {
    if ((!API && !cloudCfg) || !p) return;
    dirty.add(p);
    persistQueue();
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 1500);
  }

  function pullAll() {
    if (!API && !cloudCfg) return Promise.resolve();
    return restoreQueue().then(() =>
      Promise.all(PROFILES.map((p) => syncProfile(p)))
    ).then((modes) => {
      retryAttempt = 0;
      dirty.clear();
      persistQueue();
      setOnline(true, modes.includes("lan") ? "lan" : "cloud");
    }, () => {
      PROFILES.forEach((p) => dirty.add(p));
      persistQueue();
      setOnline(false);
      scheduleRetry();
    });
  }

  // لو السحابة أبطأ من 4.5 ثانية الشاشة الأولى بتترسم قبل التقدّم؛ pulled + raceLost بيخلّوا التطبيق يرسم الرئيسية تاني لما التقدّم يوصل
  let raceLost = false;
  const pulled = (API || cloudCfg) ? pullAll() : Promise.resolve();
  const ready = (API || cloudCfg) ? Promise.race([pulled, new Promise((ok) => setTimeout(() => { raceLost = true; ok(); }, 4500))]) : Promise.resolve();
  if ((API || cloudCfg) && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && dirty.size) { if (timer) clearTimeout(timer); flush(); }
      if (document.visibilityState === "visible") pullAll();
    });
  }
  if (typeof window !== "undefined") {
    window.addEventListener("online", () => { retryAttempt = 0; flush(); });
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  const Store = {
    online: null,
    syncMode: null,
    synced: !!(API || cloudCfg),
    ready,
    // نسخة جيت هاب من غير مفتاح المزامنة: التقدّم بيتحفظ على الجهاز ده بس ومش هيوصل للبيت ولا للسحابة أبدًا
    noSync: typeof location !== "undefined" && /\.github\.io$/.test(location.hostname) && !API && !cloudCfg,
    lastSyncAt: () => { try { return Number(localStorage.getItem("lastSyncAt") || "0"); } catch (e) { return 0; } },
    pulled,
    raceLost: () => raceLost,
    hasCloud: () => !!cloudCfg,
    getCloudConfig: () => cloudCfg,
    configureCloud(url, token) {
      if (!url || !token) { localStorage.removeItem("cloudConfig"); cloudCfg = null; }
      else { cloudCfg = { url: url.trim(), token: token.trim() }; localStorage.setItem("cloudConfig", JSON.stringify(cloudCfg)); }
      Store.synced = !!(API || cloudCfg);
      if (cloudCfg) pullAll();
    },
    forceSync: () => { PROFILES.forEach((p) => dirty.add(p)); return flush(); },
    // سجل الأجهزة من السحابة (مين رفع ومتى) للوحة بابا. من غير مفتاح سحابة أو لو النت وقع بيرجّع null
    async cloudDevices() {
      if (!cloudCfg) return null;
      try {
        const r = await fetchT(cloudCfg.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ token: cloudCfg.token, action: "devices" }) }, 8000);
        const j = await r.json();
        return j && j.ok ? Object.entries(j.devices || {}).map(([k, v]) => Object.assign({ profile: k.split(":")[1] }, v)) : null;
      } catch (e) { return null; }
    },
    // زرار «رفع التقدّم الحالي»: يرفع اللي على الجهاز للسحابة ويدمجه (الدمج بياخد الأكبر والأحدث ومابيمسحش حاجة)، وبعدها البيت بيسحبه من السحابة.
    // قبل الرفع بنحفظ نسخة احتياطية على الجهاز (uploadBackup) من غير تسجيلات الصوت التقيلة.
    async uploadNow() {
      if (!cloudCfg) throw new Error("no-cloud");
      const names = ["rose", "family"];
      const sum = (o) => (o ? { attempts: (o.attempts || []).length, coins: o.coins || 0, states: Object.keys(o.states || {}).length } : { attempts: 0, coins: 0, states: 0 });
      const before = {}; const snap = {};
      for (const p of names) {
        const l = await readLocal(p);
        before[p] = sum(l);
        if (l) { const c = JSON.parse(JSON.stringify(l)); if (Array.isArray(c.feedback)) c.feedback.forEach((f) => { if (f && f.audio) f.audio = ""; }); snap[p] = c; }
      }
      try { localStorage.setItem("uploadBackup", JSON.stringify({ t: Date.now(), data: snap })); } catch (e) { /* المساحة خلصت: نكمّل، الرفع نفسه مابيمسحش حاجة */ }
      const modes = [];
      for (const p of names) modes.push(await syncProfile(p)); // لو فشل أي واحد بيرمي خطأ والتقدّم يفضل على الجهاز
      retryAttempt = 0; dirty.clear(); persistQueue(); setOnline(true, modes.includes("lan") ? "lan" : "cloud");
      const after = {};
      for (const p of names) after[p] = sum(await readLocal(p));
      let homeBeatAgeSec = null;
      try {
        const r = await fetchT(cloudCfg.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ token: cloudCfg.token, action: "tunnel_get" }) }, 15000);
        const j = await r.json();
        if (j && j.ok) homeBeatAgeSec = j.homeBeatAgeSec;
      } catch (e) { /* مش مهم: بس عشان نقول لو اللابتوب شغّال */ }
      return { before, after, homeBeatAgeSec };
    },
    async get(key, fallback) {
      if (profileOf(key)) await ready;
      const v = await rawGet(key);
      if (String(key).startsWith("kid:") && v && typeof v === "object") {
        lastSnapshots[String(key).slice(4)] = JSON.parse(JSON.stringify(v));
      }
      return v === undefined ? fallback : v;
    },
    async set(key, value) {
      const p = profileOf(key);
      if (p && p !== "family" && p !== "audio" && Sync && value && typeof value === "object") {
        const res = await update([key], (cur) => {
          const saved = Sync.mergeSave(cur[key], value, Date.now(), deviceId(), lastSnapshots[p]);
          return { [key]: saved };
        });
        if (res && res[key]) lastSnapshots[p] = JSON.parse(JSON.stringify(res[key]));
        schedule(p);
        return;
      }
      await tx("readwrite", (s) => s.put(value, key));
      if (p === "audio" && key !== "sync:audio") await stampAudio(key, false);
      if (p === "family" && key !== "sync:family" && key !== "review") {
        const stamps = Object.assign({}, await rawGet("sync:family"), { [key]: Date.now() });
        await tx("readwrite", (s) => s.put(stamps, "sync:family"));
      }
      schedule(p);
    },
    async remove(key) {
      await tx("readwrite", (s) => s.delete(key));
      if (String(key).startsWith("audio:")) await stampAudio(key, true);
      schedule(profileOf(key));
    },
    keys: () => tx("readonly", (s) => s.getAllKeys()),
    async remote(name) {
      if (!API) return null;
      try { const r = await fetchT(`${API}/progress/${name}`); return r.ok ? await r.json() : null; } catch (e) { return null; }
    },
    async exportAll() {
      const keys = await Store.keys();
      const data = {};
      for (const k of keys) data[k] = await Store.get(k);
      return { app: "kill-the-mistakes", version: 1, exportedAt: new Date().toISOString(), data };
    },
    async importAll(backup) {
      if (!backup || backup.app !== "kill-the-mistakes" || typeof backup.data !== "object") {
        throw new Error("الملف ده مش نسخة احتياطية من الموقع");
      }
      for (const [k, v] of Object.entries(backup.data)) await Store.set(k, v);
    },
  };
  root.Store = Store;
})(window);
