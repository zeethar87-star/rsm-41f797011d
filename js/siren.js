// سرينة البوليس (أحمر وأزرق) جوه كل تفصيلة: الدرس، والوحدة، والامتحان، وقدّ الباقي بالظبط.
// الحجم بيكبر مع الباقي: نجوم ناقصة + غلطات حيّة (سؤال غلط فيه ولسه ماتجاوبش صح عدد المرات المطلوب).
// مستقلة بذاتها (من غير اعتماد على باقي الموقع) عشان تتنسخ لأي موقع تاني: Siren.skillMap(bank, d) وSiren.badge(weight, title).
(function (root) {
  "use strict";

  // الغلطة العادية بتتقتل بعد صحّتين ورا بعض، والمكررة (غلط فيها مرتين أو أكتر) بعد 3
  function aliveMap(bank, d) {
    const hist = {};
    (d.attempts || []).filter((a) => !a.flagged && a.bank === bank.id && a.q)
      .slice().sort((a, b) => (a.t || 0) - (b.t || 0))
      .forEach((a) => { (hist[a.q] = hist[a.q] || []).push(a.correct !== false); });
    const alive = {};
    Object.keys(hist).forEach((id) => {
      const wrong = hist[id].filter((x) => !x).length;
      if (!wrong) return;
      const need = wrong >= 2 ? 3 : 2;
      if (hist[id].length >= need && hist[id].slice(-need).every(Boolean)) return;
      alive[id] = { wrong, tries: hist[id].length };
    });
    return { alive, hist };
  }

  function skillMap(bank, d) {
    const stars = d.stars || {}, states = d.states || {};
    const { alive, hist } = aliveMap(bank, d);
    const out = {};
    (bank.skills || []).forEach((s) => {
      const locked = (states[s.id] || {}).status === "locked";
      out[s.id] = { id: s.id, name: s.name, restStars: locked ? 0 : 3 - Math.min(3, Number(stars[s.id]) || 0), alive: 0, aliveQs: [], total: 0, unseen: 0, weight: 0 };
    });
    (bank.questions || []).forEach((q) => {
      const o = out[q.skill];
      if (!o || q.wp) return;
      o.total += 1;
      if (!hist[q.id]) o.unseen += 1;
      if (alive[q.id]) { o.alive += 1; o.aliveQs.push({ id: q.id, prompt: q.prompt, wrong: alive[q.id].wrong }); }
    });
    Object.keys(out).forEach((k) => {
      out[k].aliveQs.sort((a, b) => b.wrong - a.wrong);
      out[k].weight = out[k].restStars + Math.min(3, out[k].alive);
    });
    return out;
  }

  function sum(map, ids) {
    const r = { restStars: 0, alive: 0, lessons: 0, weight: 0 };
    (ids || Object.keys(map)).forEach((id) => {
      const o = map[id]; if (!o) return;
      r.restStars += o.restStars; r.alive += o.alive;
      if (o.restStars > 0 || o.alive > 0) r.lessons += 1;
    });
    r.weight = r.restStars + r.alive;
    return r;
  }

  // حجم السرينة على قدّ الباقي: 1 صغيرة جدًا ... 4 كبيرة ومولّعة
  function levelOf(w) { return w <= 0 ? 0 : w <= 1 ? 1 : w <= 3 ? 2 : w <= 7 ? 3 : 4; }

  function badge(weight, title, numberText) {
    const lv = levelOf(weight);
    if (!lv || typeof document === "undefined") return null;
    const el = document.createElement("span");
    el.className = "siren s" + lv;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", title || "فاضل شغل هنا");
    el.title = title || "";
    el.append("🚨");
    if (lv >= 2) { const b = document.createElement("b"); b.textContent = numberText || String(Math.round(weight)); el.append(b); }
    return el;
  }

  const AR = { 1: "نجمة", 2: "نجمتين" };
  function starsAr(n) { return n === 0 ? "" : n <= 2 ? AR[n] : n + " نجوم"; }
  function describe(o) {
    const p = [];
    if (o.restStars) p.push(`ناقص ${starsAr(o.restStars)}`);
    if (o.alive) p.push(`${o.alive} غلطة حيّة`);
    return p.join(" · ") || "مقفول";
  }
  function describeSum(r) {
    const p = [];
    if (r.restStars) p.push(`⭐ ${r.restStars} نجوم ناقصة`);
    if (r.alive) p.push(`${r.alive} غلطة حيّة`);
    if (r.lessons) p.push(`في ${r.lessons} درس`);
    return p.join(" · ");
  }

  // صندوق جوه صفحة الدرس: فين نقطة الضعف بالظبط، حتى لو الناقص نجمة واحدة
  function lessonBox(o) {
    if (!o || (!o.restStars && !o.alive) || typeof document === "undefined") return null;
    const box = document.createElement("div");
    box.className = "siren-box";
    box.setAttribute("role", "alert");
    const head = document.createElement("div");
    head.className = "siren-head";
    const sb = badge(Math.max(1, o.weight), describe(o)); if (sb) head.append(sb);
    const t = document.createElement("b");
    t.textContent = ` فاضل في الدرس ده: ${describe(o)}`;
    head.append(t);
    box.append(head);
    if (o.aliveQs.length) {
      const ul = document.createElement("ul");
      o.aliveQs.slice(0, 6).forEach((q) => {
        const li = document.createElement("li");
        const txt = String(q.prompt).replace(/\s+/g, " ");
        li.textContent = `${txt.length > 80 ? txt.slice(0, 80) + "…" : txt} — غلطت فيها ${q.wrong === 1 ? "مرة" : q.wrong === 2 ? "مرتين" : q.wrong + " مرات"}`;
        ul.append(li);
      });
      box.append(ul);
    }
    if (o.restStars && !o.alive) {
      const p = document.createElement("div");
      p.className = "muted";
      p.textContent = o.unseen ? `لسه فيه ${o.unseen} سؤال ماجرّبتهوش من الدرس.` : "العب المستوى كله صح ورا بعض عشان تاخد النجوم.";
      box.append(p);
    }
    return box;
  }

  const CSS = `
.siren{display:inline-flex;align-items:center;gap:2px;line-height:1;font-weight:800;border-radius:999px;padding:1px 4px;animation:sirenPolice .7s steps(1) infinite;vertical-align:middle;margin-inline:3px}
.siren b{font-size:.62em;background:#111;color:#fff;border-radius:999px;padding:0 5px;animation:none}
.siren.s1{font-size:13px}.siren.s2{font-size:18px;animation-duration:.55s}.siren.s3{font-size:25px;animation-duration:.42s}.siren.s4{font-size:34px;animation-duration:.3s}
.level,.btn,.zone h2{position:relative}
.level>.siren,.btn>.siren{position:absolute;top:-10px;inset-inline-end:-6px;z-index:2;background:#fff8}
@keyframes sirenPolice{0%{filter:drop-shadow(0 0 6px #ef4444) hue-rotate(0deg);background:#ef444433}50%{filter:drop-shadow(0 0 6px #3b82f6) hue-rotate(200deg);background:#3b82f633}}
.siren-box{border:2px solid #ef4444;border-radius:12px;padding:10px 12px;margin:10px 0;animation:sirenBorder .8s steps(1) infinite;text-align:start}
.siren-box ul{margin:6px 0 0;padding-inline-start:20px;font-size:14px}
.siren-line{font-size:13px;margin:2px 0}
@keyframes sirenBorder{0%{border-color:#ef4444}50%{border-color:#3b82f6}}
@media (prefers-reduced-motion:reduce){.siren,.siren-box{animation:none}}
`;
  if (typeof document !== "undefined" && !document.getElementById("siren-css")) {
    const st = document.createElement("style"); st.id = "siren-css"; st.textContent = CSS; (document.head || document.documentElement).append(st);
  }

  const api = { aliveMap, skillMap, sum, levelOf, badge, describe, describeSum, lessonBox };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Siren = api;
})(typeof window !== "undefined" ? window : globalThis);
