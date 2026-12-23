// واجهة «اقتل الأخطاء»: البداية، واللعب، ولوحة الأب. القواعد كلها في engine.js.
(function () {
  "use strict";
  const E = window.Engine;
  const S = window.Store;
  const app = document.getElementById("app");
  const modal = document.getElementById("modal");
  const modalBody = document.getElementById("modal-body");

  // أي خطأ يظهر في شريط بدل ما يعدّي في صمت (الحفظ لو فشل لازم بابا يعرف)
  function showError(msg) {
    const bar = document.createElement("div");
    bar.className = "feedback bad";
    bar.setAttribute("role", "alert");
    bar.style.cssText = "position:fixed;bottom:12px;inset-inline:12px;z-index:10";
    bar.textContent = "⚠️ حصلت مشكلة ومااتحفظش آخر تغيير: " + msg;
    document.body.append(bar);
    setTimeout(() => bar.remove(), 8000);
  }
  window.addEventListener("unhandledrejection", (e) => showError(String((e.reason && e.reason.message) || e.reason)));
  window.addEventListener("error", (e) => showError(e.message));

  const KIDS = ["rose"];
  const AVATAR = { rose: "🌹" };
  // وردة خجولة: بتلات وردي، وش مكسوف بخدود حمرا وعيون بتبص لتحت، وإيدين صغيرين قدام الخدود
  const SHY_ROSE = '<svg viewBox="0 0 100 100" width="1em" height="1em" aria-hidden="true" style="display:block;margin:0 auto">'
    + '<path d="M50 62 C50 78 48 90 46 98" stroke="#3f9b56" stroke-width="4" fill="none" stroke-linecap="round"/>'
    + '<path d="M48 84 C34 84 26 76 24 68 C36 68 46 74 48 84Z" fill="#4cb86a"/><path d="M50 90 C62 90 72 84 76 76 C64 74 52 80 50 90Z" fill="#3f9b56"/>'
    + '<circle cx="50" cy="38" r="31" fill="#e8436f"/>'
    + '<path d="M22 30 C20 16 34 8 44 12 C36 16 28 22 22 30Z" fill="#c92f5a"/><path d="M78 30 C80 16 66 8 56 12 C64 16 72 22 78 30Z" fill="#c92f5a"/>'
    + '<path d="M30 60 C36 70 64 70 70 60 C62 64 38 64 30 60Z" fill="#c92f5a"/>'
    + '<circle cx="50" cy="38" r="24" fill="#ff7a9e"/>'
    + '<path d="M36 32 Q40 36 44 32" stroke="#5a1f33" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M56 32 Q60 36 64 32" stroke="#5a1f33" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    + '<ellipse cx="34" cy="43" rx="6" ry="4" fill="#ff3d6e" opacity=".55"/><ellipse cx="66" cy="43" rx="6" ry="4" fill="#ff3d6e" opacity=".55"/>'
    + '<path d="M45 47 Q50 51 55 47" stroke="#5a1f33" stroke-width="2" fill="none" stroke-linecap="round"/>'
    + '<circle cx="36" cy="49" r="6.5" fill="#ffb3c8" stroke="#e8436f" stroke-width="1.6"/><circle cx="64" cy="49" r="6.5" fill="#ffb3c8" stroke="#e8436f" stroke-width="1.6"/>'
    + '<path d="M80 18 q4 -6 5 2" stroke="#7aa8ff" stroke-width="2" fill="none"/></svg>';
  function avatarNode(kid) {
    const s = document.createElement("span");
    const p = window.ROSE_PROFILE || {};
    if (p.avatar && p.avatar !== "rose") s.textContent = String(p.avatar).slice(0, 8); else s.innerHTML = SHY_ROSE;
    return s;
  }
  const MONSTER = { alive: ["👾", "🐙", "🦖", "👹"], zombie: "🧟", locked: "🪦" };
  const DEFAULTS = {
    pin: "1234",
    names: { rose: "وردة" },
    limitMin: { rose: 60 }, // اتزوّد تاني 28 أكتوبر: الوقت كان بيخلص قبل مذاكرة الليل، وبابا يغيّره من الإعدادات
    sessionMax: { rose: 12 },
    maxSkills: { rose: 3 },
    examMode: false,
    // تطبيق الموبايل (android/): الترفيه مقفول لحد ما دقايق المذاكرة توصل goalMin، وبعدها رصيد funMin (قرار زيت 4 نوفمبر)
    // goalMin = دقايق «حل فعلي» (Insights.activeSeconds). أسلم 3 ساعات من 12 نوفمبر (زيت: «يحل فعلاً، مش يفتح التطبيق وبس»)
    phone: { goalMin: { rose: 0 }, funMin: { weekday: 120, weekend: 240 } },
    // كل المواد مفتوحة من 28 أكتوبر (بابا قرر يبدأ مراجعة الامتحانات بدل تجربة الـ 12 يوم)
    enabled: {},
  };
  const TRIAL_OPTIONS = [["self", "فتحها لوحده"], ["one", "بعد دعوة واحدة"], ["nag", "بعد إلحاح"], ["none", "ماافتحهاش"]];

  // ── أدوات صغيرة ──
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v === true ? "" : v);
    }
    const plain = /^(option|textarea|title|style|script)$/i.test(tag);
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(...(c instanceof Node ? [c] : plain ? [String(c)] : numberStops(String(c))));
    return el;
  }
  // النقطة اللي بتقفل الجملة بعد رقم بتتقري كسر عشري («by 10. What» كأنها 10.5)،
  // فبنشيلها: آخر النص تختفي، وفي النص الجملة اللي بعدها تنزل سطر جديد. ترقيم أول السطر («1. ...») بيفضل زي ما هو.
  function numberStops(s) {
    const out = [];
    let last = 0;
    for (const m of s.matchAll(/(^|\n|[^\d٠-٩.,٫٬])([\d٠-٩][\d٠-٩.,٫٬]*?)\.(?:\s+|$)/g)) {
      if (m[1] === "" || m[1] === "\n") continue;
      out.push(s.slice(last, m.index + m[1].length + m[2].length));
      last = m.index + m[0].length;
      if (last < s.length) out.push(document.createElement("br"));
    }
    out.push(s.slice(last));
    return out;
  }
  const today = () => E.dayNumber(new Date());
  // ترتيب الاختيارات بيتلخبط كل مرة، عشان الولد مايحفظش مكان الإجابة
  function shuffle(list) {
    const a = list.slice();
    for (let k = a.length - 1; k > 0; k -= 1) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
    return a;
  }
  // تسجيلات الأب لنطق الكلمات: بتتحفظ بمفتاح audio:<رقم السؤال> وبتتبعت للابتوب لوحدها زي التقدّم
  async function recordings() {
    const keys = await S.keys();
    return new Set(keys.filter((k) => String(k).startsWith("audio:")).map((k) => String(k).slice(6)));
  }
  // الأصوات بتتحمّل متأخر شوية في بعض المتصفحات، فنستنى لحد ثانية
  function englishVoiceReady() {
    const has = () => ("speechSynthesis" in window) && speechSynthesis.getVoices().some((v) => v.lang && v.lang.startsWith("en"));
    if (has()) return Promise.resolve(true);
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) return resolve(false);
      speechSynthesis.addEventListener("voiceschanged", () => resolve(has()), { once: true });
      setTimeout(() => resolve(has()), 1000);
    });
  }
  // نطق الكلمة الإنجليزي: تسجيل بابا لو موجود، وإلا ملف الصوت (tools/word_voices.py)، وإلا صوت الجهاز
  async function sayWord(q, onDone) {
    if (q.wp && window.WordShow) return window.WordShow.say(q.wp, onDone, () => speakText(q.say, "en", onDone));
    const clip = (await S.get("audio:" + q.id)) || (window.VOICE_LINES || {})[q.say] || (window.WORD_VOICES || {})[q.say];
    if (clip) playClip(clip, () => speakText(q.say, "en", onDone), onDone);
    else speakText(q.say, "en", onDone);
  }
  // تعليمات سؤال الاستماع بالعربي («اسمعي الكلمة واختاري الصورة») من ملف، وبعدها الكلمة
  function sayInstruction(q, then) {
    const file = q.instruction && ((window.VOICE_LINES || {})[q.instruction] || (window.WORD_VOICES || {})[q.instruction]);
    if (file) return playClip(file, then, then);
    const hasArabic = "speechSynthesis" in window && speechSynthesis.getVoices().some((v) => v.lang && v.lang.startsWith("ar"));
    if (q.instruction && hasArabic) speakText(q.instruction, "ar", then); else then();
  }
  function playClip(src, fallback, onDone) {
    const a = new Audio(src);
    let settled = false;
    const fail = () => { if (!settled) { settled = true; fallback && fallback(); } };
    a.addEventListener("ended", () => { settled = true; if (onDone) onDone(); }, { once: true });
    a.addEventListener("error", fail, { once: true });
    a.play().catch(fail);
  }

  // «🔊 اسمع»: ملف بصوت ليفن لابس v4 من data/voice-lines.js (tools/voice_lines.py) لو الجملة موجودة، وإلا صوت المتصفح.
  // السبب: يقين قالت 19 نوفمبر «صوت الـAI مش أحسن حاجة»، وصوت المتصفح الآلي هو اللي كان بيقرا الشروح.
  let lineAudio = null;
  function speakText(text, lang, onEnd) {
    const file = (window.VOICE_LINES || {})[text];
    if (!file) return speakBrowser(text, lang, onEnd);
    try { if ("speechSynthesis" in window) speechSynthesis.cancel(); if (lineAudio) { lineAudio.pause(); lineAudio = null; } } catch (e) { /* مش مهم */ }
    const a = new Audio(file);
    lineAudio = a;
    let settled = false;
    const fail = () => { if (!settled) { settled = true; speakBrowser(text, lang, onEnd); } };
    a.addEventListener("ended", () => { settled = true; if (onEnd) onEnd(); }, { once: true });
    a.addEventListener("error", fail, { once: true });
    a.play().catch(fail);
  }
  function speakBrowser(text, lang, onEnd) {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text.replace(/[«»_]/g, " "));
    if (onEnd) {
      // لو النطق فشل (مفيش صوت أو مفيش نت) نكمّل برضه، عشان الكلمة الإنجليزي ماتضيعش
      let called = false;
      const once = () => { if (!called) { called = true; onEnd(); } };
      u.addEventListener("end", once);
      u.addEventListener("error", once);
    }
    // صوت متسطب على الجهاز الأول (زي Zira)، لأن أصوات النت بتقف لما النت يقطع
    const voices = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith(lang));
    const voice = voices.find((v) => v.localService) || voices[0];
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : (lang === "en" ? "en-US" : "ar-EG");
    u.rate = lang === "en" ? 0.85 : 1; // أبطأ شوية في الإنجليزي لطفلة لسه بتتعلم
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  // الاختيار ممكن يبقى نص، أو صورة {value, pic | color | shape}
  const choiceValue = (c) => (typeof c === "string" ? c : c.value);
  function choiceVisual(c) {
    if (c.pic) return h("span", { class: "pic-emoji" + ((c.pic.match(/\p{Extended_Pictographic}/gu) || []).length > 1 ? " multi" : "") }, c.pic);
    if (c.color) return h("span", { class: "swatch", style: `background:${c.color}` });
    const shapes = { circle: '<circle cx="40" cy="40" r="32"/>', square: '<rect x="10" y="10" width="60" height="60"/>',
      triangle: '<polygon points="40,8 74,70 6,70"/>' };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 80 80");
    svg.setAttribute("class", "shape");
    svg.innerHTML = shapes[c.shape] || "";
    return svg;
  }
  const dateOf = (day) => new Date(day * 86400000).toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  function render(...nodes) { app.replaceChildren(...nodes.flat(Infinity).filter((n) => n !== null && n !== false)); window.scrollTo(0, 0); }
  function showModal(...nodes) { modalBody.replaceChildren(...nodes); modal.showModal(); }
  // بعد الغلطة: الشرح بتاع الدرس نفسه تاني في نفس المكان (بابا طلب تكرار الدروس الشارحة مع الأسئلة)
  function lessonButton(bankId, skillId) {
    const bank = window.BANKS[bankId];
    const s = bank && bank.skills.find((x) => x.id === skillId);
    if (!s || !s.lesson) return null;
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const words = window.WordShow ? window.WordShow.forSkill(bank.kid, bankId, skillId) : [];
    const btn = h("button", { class: "btn ghost small", onclick: () => showModal(
      h("h3", { dir }, "📖 ", s.lesson.title || s.name),
      h("ul", { dir }, s.lesson.points.map((p) => h("li", {}, p))),
      s.lesson.example ? h("div", { class: "feedback", dir }, "✏️ ", s.lesson.example) : null,
      words.length ? h("button", { class: "btn small glow", onclick: () => { modal.close(); wordsPlay(bank.kid, bankId, words, "learn"); } }, `🎬 كلمات الدرس (${words.length})`) : null,
      h("button", { class: "btn ghost small", onclick: () => speakText([s.lesson.title || s.name].concat(s.lesson.points).join(". "), bank.lang) }, "🔊 اسمع")) }, "📖 الشرح تاني");
    return words.length ? h("span", {}, btn, " ", h("button", { class: "btn small glow", onclick: () => wordsPlay(bank.kid, bankId, words, "learn") }, `🎬 كلمات (${words.length})`)) : btn;
  }

  // 19 ديسمبر (طلب بابا): أسلم مايظهرلوش زرار «💡 تلميح» تحت أي سؤال، عشان مايعرفش الإجابة بيه
  const NO_HINT_KIDS = [];
  const noHints = (kid) => NO_HINT_KIDS.includes(kid);
  // بابا قرر 28 أكتوبر: مفيش حد يومي، الوحوش مابتنامش (الوقت لسه بيتحسب في لوحة بابا). false يرجّع الحد من الإعدادات
  const NO_SLEEP = true;
  const dailyLimit = (st, kid) => (NO_SLEEP ? Infinity : (st.limitMin[kid] + (st.examMode ? 5 : 0)) * 60);
  async function settings() {
    const saved = await S.get("settings", {});
    // الحد القديم (20 و30) اتحفظ مع أي حفظ للإعدادات، فبيتبدّل بالجديد؛ أي رقم تاني بابا اختاره بيفضل زي ما هو
    if (saved.limitMin && false) delete saved.limitMin;
    const me = window.ROSE_PROFILE || {};
    return Object.assign({}, DEFAULTS, saved, { enabled: Object.assign({}, DEFAULTS.enabled, saved.enabled) }, me.name ? { names: { rose: me.name } } : {});
  }
  const allBanks = () => Object.values(window.BANKS);
  const banksOf = (kid) => allBanks().filter((b) => b.kid === kid);
  const enabledBanks = (kid, st) => banksOf(kid).filter((b) => st.enabled[b.id] !== false);
  async function kidData(kid) {
    return Object.assign({ coins: 0, states: {}, seen: {}, seconds: {}, attempts: [] }, await S.get("kid:" + kid, {}));
  }
  // ريأكشن الميمز بيتسجّل لوحده وسط المعركة، فالحفظ بنسخة قديمة من بيانات الولد مايمسحوش
  const saveKid = async (kid, d) => {
    const cur = await S.get("kid:" + kid, {});
    const have = new Set((d.memeVotes || []).map((v) => `${v.t}|${v.k}`));
    const extra = ((cur && cur.memeVotes) || []).filter((v) => !have.has(`${v.t}|${v.k}`));
    if (extra.length) d.memeVotes = (d.memeVotes || []).concat(extra).sort((x, y) => x.t - y.t);
    return S.set("kid:" + kid, d);
  };
  const reviews = () => S.get("review", {});

  // السؤال بعد تعديلات الأب
  function effective(q, rv) {
    const r = rv[q.id];
    return r && r.edits ? Object.assign({}, q, r.edits, { version: r.version || 1 }) : Object.assign({ version: 1 }, q);
  }
  // بنوك مراجعة الامتحانات (autoApproved) أسئلتها معتمدة من الأول بطلب بابا (28 أكتوبر)، والولد يقدر يبلّغ عن سؤال فيتوقف
  // «🎬 كلمات بالصور» بتدخل كأسئلة اختيار عادية (اسمع واختار الصورة) في الوحوش والامتحان وكل مكان بيقرا من bank.questions
  if (window.WordShow) for (const b of Object.values(window.BANKS)) { const wq = window.WordShow.questions(b.id); if (wq.length) b.questions.push(...wq); }
  const bankOfQ = {};
  for (const b of Object.values(window.BANKS)) for (const q of b.questions) bankOfQ[q.id] = b;
  function statusOf(q, rv) {
    return (rv[q.id] && rv[q.id].status) || (bankOfQ[q.id] && bankOfQ[q.id].autoApproved ? "approved" : "draft");
  }

  // حالة المزامنة فوق الكروت: تحذير لو الجهاز مش متوصّل بالسحابة، وإلا آخر مرة اتزامن فيها مع البيت/السحابة
  function syncNote() {
    if (!S) return null;
    if (S.noSync) return h("p", { class: "muted", style: "font-size:13px;text-align:center;margin:4px 0" }, "💾 تقدّمك بيتحفظ على الجهاز ده باسم حسابك. لو غيّرتي الجهاز هتبدأي من الأول.");
    const t = S.lastSyncAt ? S.lastSyncAt() : 0;
    if (!S.synced || !t) return null;
    const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
    const ago = mins < 1 ? "دلوقتي" : mins < 60 ? `قبل ${mins} دقيقة` : mins < 1440 ? `قبل ${Math.round(mins / 60)} ساعة` : `قبل ${Math.round(mins / 1440)} يوم`;
    return h("p", { class: "muted", style: "font-size:13px;text-align:center;margin:4px 0" }, `${S.syncMode === "cloud" ? "☁️" : "🏠"} آخر مزامنة: ${ago}`);
  }

  // زرار «رفع التقدّم الحالي» في أول الصفحة: يرفع اللي على الموبايل للسحابة ويدمجه، والبيت بيسحبه بعدها (الدمج مابيمسحش حاجة)
  function setModal(...nodes) { modalBody.replaceChildren(...nodes); if (!modal.open) modal.showModal(); }
  function uploadCard() { return null; // مش مستخدمة في موقع الدراسة ده
  }
  function uploadCard_unused() {
    if (!S || !(S.hasCloud() || S.noSync)) return null;
    return h("button", { class: "btn big", style: "width:100%;margin:0 0 8px", onclick: () => (S.hasCloud() ? doUpload() : askLink()) }, "⬆️ رفع التقدّم الحالي");
  }
  function askLink() {
    const ta = h("textarea", { rows: "4", style: "width:100%", dir: "ltr", placeholder: "الصق الرابط الطويل هنا" });
    setModal(h("h3", {}, "الصق الرابط الطويل"),
      h("p", { class: "muted" }, "الرابط اللي بابا بعتهولك (فيه كلمة cloud وكلمة token). تقدّمك اللي على الموبايل مش هيتمسح."), ta,
      h("button", { class: "btn big", onclick: async () => {
        try {
          const u = new URL(ta.value.trim());
          const c = u.searchParams.get("cloud"), t = u.searchParams.get("token");
          if (!c || !t) throw new Error("bad");
          S.configureCloud(c, t);
          await doUpload();
        } catch (e) { ta.value = ""; ta.placeholder = "الرابط مش صح، انسخه كامل من أوله لآخره"; }
      } }, "رفع"));
  }
  async function doUpload() {
    setModal(h("h3", {}, "⬆️ بيرفع تقدّمك..."), h("p", { class: "muted" }, "استنى ثواني ومتقفلش الصفحة. ممكن ياخد لحد دقيقة لو النت ضعيف."));
    try {
      const r = await S.uploadNow();
      const st = await settings();
      const line = (kid) => h("p", {}, `${AVATAR[kid]} ${st.names[kid]}: على الموبايل ${r.before[kid].attempts} محاولة ← بعد الدمج ${r.after[kid].attempts} محاولة (🪙 ${r.after[kid].coins})`);
      const homeOn = r.homeBeatAgeSec != null && r.homeBeatAgeSec < 600;
      setModal(h("h3", {}, "✅ اترفع واتدمج"), line("rose"),
        h("p", { class: "muted" }, homeOn ? "💻 اللابتوب شغّال في البيت: هيسحب التقدّم ويدمجه خلال 3 دقايق تقريبًا." : "💻 اللابتوب مش متصل دلوقتي: التقدّم محفوظ في السحابة وهيتدمج في البيت أول ما يشتغل."),
        h("p", { class: "muted" }, "مفيش حاجة اتمسحت من الموبايل، وخدنا نسخة احتياطية قبل الرفع."));
      home();
    } catch (e) {
      setModal(h("h3", {}, "❌ ماتمّش الرفع"), h("p", {}, "النت ضعيف أو السحابة بطيئة. تقدّمك لسه محفوظ على الموبايل زي ما هو. جرّب تاني."),
        h("button", { class: "btn big", onclick: () => doUpload() }, "جرّب تاني"));
    }
  }

  // ── البداية ──
  async function home() {
    currentKid = null; activeBankLang = null; currentBankId = null;
    const st = await settings();
    const cards = [];
    for (const kid of KIDS) {
      const d = await kidData(kid);
      const alive = Object.values(d.states).filter((s) => s.status === "alive" || s.status === "zombie").length;
      const kidBanks = enabledBanks(kid, st);
      const subjects = kidBanks.map((b) => b.subject).join(" و");
      const summary = window.ProgressRings ? window.ProgressRings.compute(kid, kidBanks, d) : null;
      const strip = summary ? window.ProgressRings.renderCompactStrip(summary) : null;
      // جوه الزرار عناصر غير أزرار بس، عشان قارئ الشاشة يقرا اسمه صح
      cards.push(h("button", { class: "card kid", "aria-label": `العب يا ${st.names[kid]} — ${subjects}`, onclick: () => openKid(kid) },
        h("span", { class: "avatar" }, avatarNode(kid)),
        h("span", { class: "name block" }, st.names[kid]),
        summary ? h("span", { class: "muted block", style: "font-weight:700;color:var(--accent)" }, `إنجاز المنهج: ${summary.totalPct}% (${summary.closedCount}/${summary.totalSubjects} قفّل)`) : h("span", { class: "muted block" }, subjects),
        h("span", { class: "coins block" }, `🪙 ${d.coins}  ⭐ ${banksOf(kid).reduce((sum, b) => sum + bankStars(b, d), 0)}`),
        h("span", { class: "muted block" }, alive ? `${alive} وحش مستنيك` : "مفيش وحوش دلوقتي"),
        h("span", { class: "muted block" }, `🚪 ${kid === "rose" ? "دخلت" : "دخل"} ${Object.values(d.visits || {}).reduce((a, b) => a + b, 0)} مرة · 📅 ${kid === "rose" ? "ذاكرت" : "ذاكر"} ${Object.values(d.seconds).filter((s) => s > 0).length} يوم`),
        strip));
    }
    render(
      uploadCard(),
      h("h1", {}, "ماستر دراسات نفسية للأطفال 🌸"),
      h("p", { class: "muted" }, "كل درس مستوى: اكسبي 3 نجوم، واهزمي زعيم كل وحدة. وكل غلطة بتبقى وحش يرجعلك لحد ما تقفليه."),
      syncNote(),
      h("div", { class: "kids" }, cards),
      shareCard(),
      versionLine(),
      h("div", { class: "row", style: "justify-content:center" },
        h("button", { class: "btn ghost", onclick: parentGate }, "📊 لوحتي"), window.RoseUpload && window.RoseUpload.ready() ? h("button", { class: "btn glow", onclick: () => window.RoseUpload.open() }, "⬆️ ارفعي تقدّمي") : null, h("button", { class: "btn ghost", onclick: () => window.RoseProfileEdit && window.RoseProfileEdit(() => home()) }, "👤 حسابي"), h("button", { class: "btn ghost", onclick: () => window.roseSignOut && window.roseSignOut() }, "↪ خروج"), muteButton(), memeButton()));
  }

  // ── الجيم: أصوات صغيرة متولّدة بالكود (من غير ملفات ولا نت) ──
  let audioCtx = null;
  const isMuted = () => { try { return localStorage.getItem("mute") === "1"; } catch (e) { return false; } };
  function sfx(kind) {
    if (isMuted()) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      // مؤثرات الحلقات كمان: whoosh وboing وhorn وdrum وrecord (خربشة الأسطوانة) وding
      const notes = { hit: [660, 990], wrong: [200, 150], star: [523, 659, 784], win: [523, 659, 784, 1047, 1319], tap: [520],
        ding: [1319, 1760], boing: [300, 450, 250, 380], horn: [392, 392, 523], drum: [110, 90, 110, 140],
        whoosh: [900, 700, 500, 300], record: [700, 300, 650, 250] }[kind] || [440];
      const wave = { wrong: "sawtooth", horn: "square", record: "sawtooth", drum: "sine" }[kind] || "triangle";
      notes.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const t = audioCtx.currentTime + i * (kind === "whoosh" ? 0.04 : 0.09);
        o.type = wave;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(["wrong", "horn", "record"].includes(kind) ? 0.06 : 0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g).connect(audioCtx.destination);
        o.start(t); o.stop(t + 0.22);
      });
    } catch (e) { /* الجهاز مافيهوش صوت: نكمّل عادي */ }
  }
  function muteButton() {
    const b = h("button", { class: "btn ghost small", "aria-label": "الصوت" }, isMuted() ? "🔇" : "🔊");
    b.addEventListener("click", () => {
      try { localStorage.setItem("mute", isMuted() ? "0" : "1"); } catch (e) { /* مش مهم */ }
      b.textContent = isMuted() ? "🔇" : "🔊";
    });
    return activeBankLang === "en" ? h("span", { class: "row", style: "gap:6px" }, langButton(), b) : b;
  }
  // اللغة (طلب بابا 17 نوفمبر): في المواد الإنجليزي الولد يختار من فوق «عربي ← En» (يفهم بالعربي الأول، والأصل الإنجليزي تحته) أو «En» بس.
  // الترجمة في data/tr (docs/صيغة الترجمة.md)، والاختيارات بتفضل إنجليزي عشان الامتحان إنجليزي.
  let activeBankLang = null;
  let currentBankId = null; // المادة المفتوحة (لمكان «💬 رأيي»)
  const langMode = () => { try { return localStorage.getItem("langMode") || "ar-en"; } catch (e) { return "ar-en"; } };
  const applyLang = () => document.body.classList.toggle("lang-en", langMode() === "en");
  function langButton() {
    const label = () => (langMode() === "en" ? "🌐 En" : "🌐 عربي ← En");
    const b = h("button", { class: "btn ghost small", "aria-label": "اللغة", title: "عربي مع الإنجليزي، ولا إنجليزي بس" }, label());
    b.addEventListener("click", () => {
      try { localStorage.setItem("langMode", langMode() === "en" ? "ar-en" : "en"); } catch (e) { /* مش مهم */ }
      b.textContent = label(); applyLang();
    });
    return b;
  }
  function trLine(q) {
    const t = q && !q.say && (window.TR || {})[q.id];
    return t ? h("div", { class: "tr-line", dir: "rtl" }, t) : null;
  }
  function trLesson(s) {
    const t = (window.TR || {})[`lesson:${s.id}`];
    return t ? h("div", { class: "tr-lesson feedback", dir: "rtl" }, h("b", {}, "بالعربي: ", t.title), h("ul", {}, t.points.map((p) => h("li", {}, p))), t.example ? h("div", {}, "✏️ ", t.example) : null) : null;
  }
  // ردود الفعل (بنك الفيديوهات القصيرة): جلسة لكل معركة أو تدريب، والفيديو بيظهر في النص تحت الإجابة
  // ذاكرة المقاطع بتتحفظ في المتصفح، فالمقطع مايتكررش حتى لو الولد خرج ودخل جلسة جديدة؛ والمادة بتقدّم ميمز المادة دي
  const SUBJECT_TAG = { math: "math", arabic: "arabic", english: "english", rays: "english", treetops: "english", science: "science", social: "social", ict: "ict", islamic: "islamic", tajweed: "islamic", quest: "math" };
  // ذوق كل ولد (ريأكشن زي فيسبوك على الميم): بيتحمّل من بياناته، وبيتحدّث وهو بيلعب (js/reactions.js tasteOf)
  const liveTaste = {};
  function reactionSession(bankId, kid) {
    if (!window.Reactions || !window.REACTIONS) return { react: () => null };
    let mem;
    try { mem = JSON.parse(localStorage.getItem("memeMemory") || "null"); } catch (e) { mem = null; }
    const taste = liveTaste[kid] = liveTaste[kid] || {};
    if (kid) kidData(kid).then((d) => Object.assign(taste, window.Reactions.tasteOf(d.memeVotes)));
    const rx = window.Reactions.session(window.REACTIONS, Math.random, mem && mem.last ? mem : undefined, taste);
    const subject = SUBJECT_TAG[String(bankId || "").split("-").slice(1).join("-").replace(/-u\d+$/, "")] || null;
    let clips = [];
    settings().then((st) => { clips = ytClipsFor(kid, st).filter((c) => c.ok && !c.blocked); });
    return { react: (ev) => {
      let r = rx.react(Object.assign({ subject }, ev));
      try { localStorage.setItem("memeMemory", JSON.stringify(rx.mem)); } catch (e) { /* مش مهم */ }
      // مقطع البطل اللي بيحبه (مارفل لأسلم، أنمي ليقين) بدل الميم في الصح، تقريبًا مرة من كل 3، ولو فيه نت بس
      const available = clips.filter((c) => (c.file || navigator.onLine !== false) && (taste[c.key] || 0) > -3);
      if (r && YT_CELEBRATE.includes(r.cls) && available.length && Math.random() < 0.35) {
        const fresh = available.filter((c) => !ytRecent.includes(c.id));
        // الوزن (weight في data/yt-clips.js): رأي أسلم 18 نوفمبر «آيرون مان وثور أكتر من هالك»، والمقطع اللي عمل عليه ريأكشن حلو بيطلع أكتر
        const pool = fresh.length ? fresh : available;
        const w = (x) => (x.weight ?? 1) * ((taste[x.key] || 0) >= 2 ? 2 : 1);
        let roll = Math.random() * pool.reduce((s, x) => s + w(x), 0);
        const c = pool.find((x) => (roll -= w(x)) < 0) || pool[pool.length - 1];
        ytRecent.push(c.id); if (ytRecent.length > Math.min(3, clips.length - 1)) ytRecent.shift();
        r = c.file ? { cls: r.cls, text: c.text, file: c.file, key: c.key, heroClip: c, kid } : { cls: r.cls, text: c.text, yt: c, kid };
      }
      if (r && r.file && kid && typeof rememberMeme === "function") rememberMeme(kid, r); // «🎬 ميمزي»
      return r && Object.assign(r, { kid });
    } };
  }
  const YT_CELEBRATE = ["CORRECT_L1", "CORRECT_L2", "CORRECT_L3", "COMBO", "BOSS_WIN", "SMART_CORRECT"];
  const ytRecent = [];
  // مقاطع يوتيوب (data/yt-clips.js) بعد ضبط بابا (st.ytClips = { id: { start, end, ok } }) والمقاطع اللي زوّدها (st.ytExtra)
  function ytClipsFor(kid, st) {
    const tune = st.ytClips || {};
    return (window.YT_CLIPS || []).concat(st.ytExtra || []).filter((c) => !kid || c.kid === kid).map((c) => Object.assign({}, c, tune[c.id] || {}, c.file ? { start: c.start, end: c.end } : {}, { blocked: !!c.blocked }));
  }
  const ytSrc = (c, from, to, controls = 0) => `https://www.youtube-nocookie.com/embed/${c.yt}?start=${Math.floor(from || 0)}${to ? `&end=${Math.ceil(to)}` : ""}`
    + `&autoplay=1&playsinline=1&rel=0&modestbranding=1&controls=${controls}${isMuted() ? "&mute=1" : ""}`;
  function heroMedia(c, review = false) {
    if (!c.file) return h("iframe", { class: "yt-lesson", src: ytSrc(c, c.start, c.end, review ? 1 : 0), allow: "autoplay; encrypted-media; fullscreen", frameborder: "0", title: c.title });
    const local = window.MemeCache ? window.MemeCache.src : (p) => p;
    return h("video", { class: "yt-lesson", src: local(`assets/reactions/${c.file}`), poster: local(`assets/reactions/posters/${c.file.replace(/\.mp4$/, ".jpg")}`),
      preload: "metadata", autoplay: true, playsinline: true, controls: review, muted: isMuted(), "aria-label": c.title,
      onerror: (e) => e.currentTarget.replaceWith(h("p", { class: "muted" }, "🏠 المقطع ده متخزّن على سيرفر البيت")) });
  }
  const MEME_VOTES = [["like", "👍", "أعجبني"], ["love", "❤️", "أحببته"], ["care", "🥰", "أدعمه"], ["haha", "😂", "هاها"],
    ["wow", "😮", "واو"], ["sad", "😢", "أحزنني"], ["angry", "😡", "أغضبني"]];
  async function voteMeme(kid, key, r) {
    const taste = liveTaste[kid] = liveTaste[kid] || {};
    taste[key] = (taste[key] || 0) + window.Reactions.VOTES[r];
    const d = await kidData(kid);
    d.memeVotes = (d.memeVotes || []).concat({ t: Date.now(), k: key, r });
    await saveKid(kid, d);
  }
  // شريط الريأكشن تحت الميم: دوسة واحدة لكل عرض، ومابيقفلش الفيديو
  function voteBar(r) {
    if (!r.kid || !r.key) return null;
    const bar = h("div", { class: "meme-votes", role: "group", "aria-label": "رأيك في الميم ده" });
    for (const [id, emoji, label] of MEME_VOTES) {
      bar.append(h("button", { class: "meme-vote", title: label, "aria-label": label, onclick: (e) => {
        e.stopPropagation();
        bar.querySelectorAll("button").forEach((b) => { b.disabled = true; });
        e.currentTarget.classList.add("picked");
        voteMeme(r.kid, r.key, id);
      } }, emoji));
    }
    return bar;
  }
  const guessable = (q) => q.form === "mcq" && q.choices.length <= 2; // صح/غلط: ممكن تتخمّن، فماتاخدش احتفال كبير
  // تقرير 1 نوفمبر: أسلم بيستعجل في «صح ولا غلط» (دقته 58% مقابل 69% في الباقي). فالزرارين بيستنوا ثانية ونص لحد ما يقرا الجملة.
  // بيتنادي بعد رسم السؤال؛ والوقت المتسجّل (ms) بيشمل الثانية ونص دي
  const READ_LOCK_KIDS = [];
  function readLock(kid, q) {
    if (!READ_LOCK_KIDS.includes(kid) || !guessable(q)) return;
    const btns = [...document.querySelectorAll(".choices .choice")];
    const box = document.querySelector(".choices");
    if (!box || !btns.length) return;
    btns.forEach((b) => { b.disabled = true; });
    const tip = h("div", { class: "muted", style: "text-align:center" }, "👀 اقرا الجملة للآخر الأول…");
    box.before(tip);
    setTimeout(() => { btns.forEach((b) => { if (b.isConnected) b.disabled = false; }); tip.remove(); }, 1500);
  }

  // بابا (3 نوفمبر): الأسئلة تبدأ من المتوسط، والصح يعلّي المستوى، والغلط ينزّله درجة.
  // صعوبة السؤال 1..3 من شكله (صح/غلط أسهل، الكتابة أصعب) وطوله، وأصعب درجة لو الولد غلط فيه قبل كده.
  const baseDifficulty = (q) => (q.form === "mcq" ? (q.choices.length <= 2 ? 1 : 2) : q.tiles ? 2.5 : 3)
    + (String(q.prompt || "").length > 70 ? 0.5 : 0);
  function adaptivePicker(pool, size, d) {
    const wrongBefore = new Set(d.attempts.filter((a) => !a.correct).map((a) => a.q));
    const tierOf = (q) => {
      let s = baseDifficulty(q);
      if (wrongBefore.has(q.id)) s += 0.5;
      return s < 1.75 ? 1 : s < 2.75 ? 2 : 3;
    };
    // بنلف على المهارات بالتبادل عشان كل الدروس تتغطى، وجوه كل مهارة بناخد الأقرب للمستوى الحالي
    const lists = [...new Set(pool.map((q) => q.skill))].map((sk) => shuffle(pool.filter((q) => q.skill === sk)));
    const picked = [];
    let tier = 2;
    let k = 0;
    return {
      size: Math.min(size, pool.length),
      tier: () => tier,
      get(i) {
        while (picked.length <= i) {
          let l = lists[k % lists.length];
          while (!l.length) { k += 1; l = lists[k % lists.length]; }
          k += 1;
          const best = l.reduce((b, q, j) => (Math.abs(tierOf(q) - tier) < Math.abs(tierOf(l[b]) - tier) ? j : b), 0);
          picked.push(l.splice(best, 1)[0]);
        }
        return picked[i];
      },
      report(correct) { tier = correct ? Math.min(3, tier + 1) : Math.max(1, tier - 1); },
    };
  }

  // يقين: لما تتعثر، الاختيارات تقلّ لحد ما تتأكد من الإجابة وتحفظها.
  // غلطت في السؤال آخر مرة ← اختيارين؛ جاوبته صح مرة واحدة بس من ساعتها ← 3؛ المستوى نازل لأسهل درجة ← 3 بالكتير.
  const FEWER_CHOICES_KIDS = [];
  function fewerChoices(kid, q, d, tier) {
    if (!FEWER_CHOICES_KIDS.includes(kid) || q.form !== "mcq" || q.choices.length <= 2) return q;
    const mine = d.attempts.filter((a) => a.q === q.id);
    const lastWrong = mine.map((a) => a.correct).lastIndexOf(false);
    const sinceWrong = lastWrong < 0 ? Infinity : mine.length - 1 - lastWrong;
    const n = sinceWrong === 0 ? 2 : sinceWrong === 1 ? 3 : tier === 1 ? 3 : q.choices.length;
    if (n >= q.choices.length) return q;
    const right = q.choices.filter((c) => E.checkAnswer(q, choiceValue(c)));
    const others = shuffle(q.choices.filter((c) => !right.includes(c))).slice(0, n - right.length);
    return Object.assign({}, q, { choices: right.concat(others) });
  }
  // زرار 🎬 للعيال وخانة في إعدادات بابا بيغيّروا نفس المفتاح. المفتاح القديم "memes" متجاهَل عشان القفل القديم اللي كان لازق في إيدج مايرجعش
  const memesOff = () => { try { return localStorage.getItem("memesOffByParent") === "1"; } catch (e) { return false; } };
  function memeButton() { return null; // مش مستخدمة في موقع الدراسة ده
  }
  function memeButton_unused() {
    const b = h("button", { class: "btn ghost small", "aria-label": "الميمز", title: "الميمز" }, memesOff() ? "🚫🎬" : "🎬");
    b.addEventListener("click", () => {
      try { localStorage.setItem("memesOffByParent", memesOff() ? "0" : "1"); } catch (e) { /* مش مهم */ }
      b.textContent = memesOff() ? "🚫🎬" : "🎬";
      if (memesOff()) document.querySelectorAll(".reaction").forEach((x) => x.remove());
    });
    return b;
  }
  // أصوات الاحتفال الحقيقية (تصفيق وتشجيع وزمامير وصواريخ — Mixkit، رخصة مجانية للتعليم والألعاب).
  // كل نوع طبقة أو اتنين، وكل طبقة بتهدى وتقف بعد عدد الثواني ده. احتفال جديد بيهدّي اللي قبله.
  const CHEERS = {
    CORRECT_L1: [["applause-small", 1.8]], CORRECT_L2: [["cheer-happy", 2.2]], CORRECT_L3: [["cheer-crowd", 2.8]],
    SMART_CORRECT: [["achievement", 2.5], ["applause-small", 2.2]], COMBO: [["party-horn", 2], ["party-cheer", 3]],
    BOSS_WIN: [["victory", 4.5], ["fireworks", 3]], LEVEL: [["cheer-happy", 3], ["party-horn", 2]], LEVEL_FULL: [["victory", 4], ["fireworks", 3]],
  };
  let cheering = [];
  function fadeOut(a) {
    const step = setInterval(() => { a.volume = Math.max(0, a.volume - 0.08); if (a.volume <= 0.01) { a.pause(); clearInterval(step); } }, 40);
  }
  function cheer(kind) {
    if (isMuted() || !CHEERS[kind]) return false;
    cheering.forEach(fadeOut);
    cheering = CHEERS[kind].map(([name, secs]) => {
      const a = new Audio(`assets/sfx/${name}.mp3`);
      a.volume = 0.75;
      a.play().catch(() => {});
      setTimeout(() => fadeOut(a), secs * 1000);
      return a;
    });
    return true;
  }
  // الغلط والتلميح بيفضلوا بأصوات خفيفة
  const REACTION_SFX = { WRONG_SOFT: "boing", WRONG_FUNNY: "record", NEUTRAL_ACK: "tap", HINT: "ding" };
  // بيرجّع وعد بيخلص لما الفيديو يخلص (أو على طول لو مفيش فيديو)، عشان الصح يستنى الميم قبل السؤال الجاي.
  // الصوت بيشتغل حتى لو الميمز مقفولة (الصوت ليه زراره)؛ المقاطع اللي ليها صوتها الأصلي بتشتغل بصوتها بداله
  function showReaction(r, slot) {
    if (!r) return Promise.resolve();
    if (r.yt) {
      if (!slot || memesOff()) return Promise.resolve();
      document.querySelectorAll(".reaction video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
      const frame = h("iframe", { class: "yt-meme", src: ytSrc(r.yt, r.yt.start, r.yt.end), allow: "autoplay; encrypted-media", title: r.yt.title, frameborder: "0" });
      const box = h("div", { class: "reaction yt", role: "status", title: "دوس عشان تكمّل" }, frame, h("div", { class: "reaction-text" }, r.text));
      slot.replaceChildren(box);
      return new Promise((done) => {
        let over = false;
        const end = () => { if (over) return; over = true; frame.src = "about:blank"; done(); };
        box.addEventListener("click", end);
        setTimeout(end, ((r.yt.end - r.yt.start) || 8) * 1000 + 2500); // وقت التحميل من يوتيوب
      });
    }
    const a = r.heroClip ? { audio: true } : r.id ? (window.REACTIONS.assets || {})[r.id] || {} : {};
    const withVideo = Boolean(slot && r.file && !memesOff()); // إعداد «تقليل الحركة» في ويندوز مابقاش بيخفي الميمز من غير ما بابا يعرف
    if (!(withVideo && a.audio) && !cheer(r.cls) && REACTION_SFX[r.cls]) sfx(REACTION_SFX[r.cls]);
    if (!withVideo) return Promise.resolve();
    // الفيديوهات اللي خلصت بتتفك، عشان المتصفح مايوصلش لحد عدد الفيديوهات ويطلّع مربعات سودة في الجلسات الطويلة
    document.querySelectorAll(".reaction video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
    const local = window.MemeCache ? window.MemeCache.src : (p) => p; // من الجهاز لو اتحفظ (js/memecache.js)
    const video = h("video", { src: local(`assets/reactions/${r.file}`), poster: local(`assets/reactions/posters/${r.file.replace(/\.mp4$/, ".jpg")}`), preload: "metadata", autoplay: true, playsinline: true });
    video.muted = !a.audio || isMuted();
    // 🔁 تاني: الولد يعيد الميم براحته (طلب بابا 17 نوفمبر)، ومابيقفلش الميم ولا بيكمّل السؤال
    const replay = h("button", { class: "meme-replay", "aria-label": "شغّل الميم تاني", onclick: (e) => { e.stopPropagation(); video.currentTime = 0; video.play().catch(() => {}); } }, "🔁 تاني");
    const box = h("div", { class: "reaction", role: "status", title: "دوس عشان تكمّل" }, video, r.text ? h("div", { class: "reaction-text" }, r.text) : null, replay, voteBar(r));
    slot.replaceChildren(box);
    try { box.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { /* مش مهم */ } // الميم يبان كله على الموبايل
    return new Promise((done) => {
      let over = false;
      let timer;
      const end = () => { if (over) return; over = true; clearTimeout(timer); video.onended = video.onerror = video.onplaying = null; video.pause(); done(); };
      video.onended = end;
      video.onerror = () => { box.remove(); end(); }; // الملف مش موجود: نكمّل عادي
      video.onplaying = () => { clearTimeout(timer); timer = setTimeout(end, (Number.isFinite(video.duration) ? video.duration : 15) * 1000 + 10000); };
      box.addEventListener("click", () => { video.pause(); end(); });
      video.play().catch(() => { video.muted = true; video.play().catch(end); });
      timer = setTimeout(end, 20000); // حارس تحميل فقط؛ نهاية القصّة الفعلية من onended، حتى لو أطول من 7 ثوانٍ
    });
  }

  // فرقعة إيموجي حوالين عنصر (نجوم، ضربات)

  function burst(emoji, anchor, n = 8) {
    const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 };
    for (let k = 0; k < n; k += 1) {
      const s = h("span", { class: "burst", "aria-hidden": "true" }, emoji);
      const a = (Math.PI * 2 * k) / n;
      s.style.left = r.left + r.width / 2 + "px";
      s.style.top = r.top + r.height / 2 + "px";
      s.style.setProperty("--dx", Math.cos(a) * 110 + "px");
      s.style.setProperty("--dy", Math.sin(a) * 110 + "px");
      document.body.append(s);
      setTimeout(() => s.remove(), 900);
    }
  }
  const starText = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  const bankStars = (bank, d) => bank.skills.reduce((sum, s) => sum + ((d.stars || {})[s.id] || 0), 0);

  // منطقة الإجابة (اختيار أو بطاقات أو كتابة رقم)؛ go(value, element)
  function answerArea(q, dir, go) {
    if (q.form === "mcq") {
      const faces = ["👾", "👻", "🤖", "👽"];
      return h("div", { class: "choices" }, shuffle(q.choices).map((c, k) => h("button", { class: "choice" + (typeof c === "string" ? "" : " pic"), dir,
        "data-value": choiceValue(c), onclick: (ev) => go(choiceValue(c), ev.currentTarget) },
        typeof c === "string" ? [h("span", { class: "face" }, faces[k % faces.length]), c] : choiceVisual(c))));
    }
    if (q.tiles) {
      return h("div", { class: "tiles" }, shuffle(q.tiles).map((t) => h("button", { class: "tile", "data-value": t, onclick: (ev) => go(t, ev.currentTarget) }, t)));
    }
    const input = h("input", { class: "answer-input", dir: "auto", inputmode: "decimal", autocomplete: "off", "aria-label": "الإجابة" });
    const send = () => input.value.trim() && go(input.value, input);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
    setTimeout(() => input.focus(), 50);
    return h("div", { class: "row", style: "justify-content:center" }, input, h("button", { class: "btn", onclick: send }, "💥 اضرب"));
  }

  // ── اختيار المادة لو الولد عنده أكتر من مادة مفتوحة ──
  const visited = {}; // مرة دخول واحدة لكل ولد في كل فتحة للموقع (الرجوع للقايمة مابيتحسبش)
  async function openKid(kid) {
    currentKid = kid; activeBankLang = null; currentBankId = null;
    const st = await settings();
    const banks = enabledBanks(kid, st);
    const d = await kidData(kid);
    if (!visited[kid]) {
      visited[kid] = true;
      d.visits = Object.assign({}, d.visits, { [today()]: ((d.visits || {})[today()] || 0) + 1 });
      await saveKid(kid, d);
    }
    if (!banks.length) {
      return render(h("div", { class: "card stack" }, h("h2", {}, "مفيش مادة مفتوحة دلوقتي 🙂"),
        h("p", {}, "بابا يفتح المادة من لوحته ← الإعدادات."), h("button", { class: "btn", onclick: home }, "رجوع")));
    }
    const pick = (b) => (b.quest ? play(kid, b.id) : subjectMenu(kid, b.id));
    if (banks.length === 1) return pick(banks[0]);
    const summary = window.ProgressRings ? window.ProgressRings.compute(kid, banks, d) : null;
    render(h("div", { class: "card stack", style: "text-align:center" },
      h("div", { class: "monster" }, avatarNode(kid)), h("h2", {}, `هنذاكر إيه يا ${st.names[kid]}؟`),
      summary ? h("div", { class: "stack" },
        h("div", { class: "muted", style: "font-weight:700" }, `تقدّم المنهج: ${summary.totalPct}% (${summary.closedCount}/${summary.totalSubjects} مادة مقفولة)`),
        window.ProgressRings.renderCompactStrip(summary, (id) => { const b = banks.find((x) => x.id === id); if (b) pick(b); })) : null,
      false && window.LongDivisionMotion ? h("div", { class: "row", style: "justify-content:center" },
        h("button", { class: "btn glow", onclick: () => longDivisionPage(() => openKid(kid)) }, "🎬 افهم القسمة المطولة بالحركة!")) : null,
      h("div", { class: "kids" }, banks.map((b) => h("button", { class: "card kid", "aria-label": b.subject, onclick: () => pick(b) },
        h("span", { class: "avatar" }, b.icon || "📘"), h("span", { class: "name block" }, b.subject),
        b.quest ? h("span", { class: "muted block" }, "عالم مغامرة") : h("span", { class: "stars block" }, `⭐ ${bankStars(b, d)} من ${b.skills.length * 3}`)))),
      suggestCard(kid, d, banks),
      h("button", { class: "btn ghost", onclick: home }, "رجوع")));
  }

  // ── خريطة المادة: كل وحدة منطقة، وكل درس مستوى بنجوم، وفي آخر كل منطقة زعيم ──
  const ZONES = ["🌴", "🏜️", "🌊", "🏔️", "🌋", "🌌", "🏰", "🌳", "🛸"];
  // الإنجليزي العادي (كونكت، الوزارة) وتري توبس وRays (إنجليزي الأزهر) مواد منفصلة بامتحانات منفصلة، فاسم الامتحان بيقول ده أنهي واحد
  const MONSTER_SAMPLE_SKILL = "rs-sample"; // درس النموذج الاسترشادي اللي بيدخل «وحش الوحوش» دايمًا
  const REAL_EXAM_BANKS = ["rose-social"]; // المواد اللي فيها امتحان آخر السنة وعلى الوقت (بتتوسّع بإضافة اسم البنك)
  const EXAM_NAME = { english: "امتحان الإنجليزي العادي (كتاب الوزارة)", connect: "امتحان كونكت بلس (المعاصر)",treetops: "امتحان تري توبس (الأزهر)", rays: "امتحان Rays of Wisdom (الأزهر)" };
  async function subjectMenu(kid, bankId) {
    const st = await settings();
    const bank = window.BANKS[bankId];
    currentKid = kid; activeBankLang = bank.lang; currentBankId = bankId;
    const d = await kidData(kid);
    const stars = d.stars || {};
    const bosses = d.bosses || {};
    const last = (d.exams || []).filter((x) => x.bank === bankId && !x.skill && !x.weak && !x.real).slice(-1)[0];
    const lastReal = (m) => (d.exams || []).filter((x) => x.bank === bankId && x.real === m).slice(-1)[0];
    const realOn = REAL_EXAM_BANKS.includes(bankId);
    const lastWeak = (d.exams || []).filter((x) => x.bank === bankId && x.weak).slice(-1)[0];
    const SR = window.Siren, SK = SR ? SR.skillMap(bank, d) : {};
    // سرينة الامتحان على قدّ الباقي: ماتعملش = متوسطة، وكل ما الدرجة بعيدة عن الكمال بتكبر، والكامل بيطفيها
    const examW = (e, base) => (!e ? base : Math.ceil((1 - e.score / Math.max(1, e.total)) * 6));
    const ex = (w, why) => (SR && w > 0 ? SR.badge(w, why) : null);
    const due = bank.skills.filter((s) => d.states[s.id] && E.isDue(d.states[s.id], today())).length;
    const units = [...new Set(bank.skills.map((s) => s.unit || ""))];
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    render(h("div", { class: "topbar" },
        h("button", { class: "btn ghost small", onclick: () => openKid(kid) }, "↩ المواد"),
        h("span", {}, `${bank.icon || "📘"} ${bank.subject}`),
        h("span", { class: "stars" }, `⭐ ${bankStars(bank, d)}/${bank.skills.length * 3}`),
        h("span", { class: "coins" }, `🪙 ${d.coins}`), muteButton()),
      h("div", { class: "row", style: "justify-content:center" },
        h("button", { class: "btn" + (due ? " glow" : " ghost"), onclick: () => play(kid, bankId) }, `👾 وحوش المراجعة${due ? ` (${due})` : ""}`, ex(due, `${due} وحش مستحق مراجعة`)),
        h("button", { class: "btn ghost", onclick: () => exam(kid, bankId) }, `🏆 ${EXAM_NAME[bankId.split("-")[1]] || "الامتحان الكبير"}${last ? ` — آخر مرة ${last.score}/${last.total}` : ""}`, ex(examW(last, 3), last ? "لسه مجبتش الدرجة الكاملة" : "لسه ماتعملش")),
        h("button", { class: "btn glow", onclick: () => exam(kid, bankId, { weak: true }) },
          `🎯 امتحان نقاط الضعف${lastWeak ? ` — آخر مرة ${lastWeak.score}/${lastWeak.total}` : ""}`, ex(examW(lastWeak, 3), lastWeak ? "لسه مجبتش الدرجة الكاملة" : "لسه ماتعملش")),
        realOn ? h("button", { class: "btn btn-final", onclick: () => realExam(kid, bankId, { mode: "final", n: 40, minutes: 45, title: "🏁 امتحان آخر السنة" }) },
          `🏁 امتحان آخر السنة (45 دقيقة)${lastReal("final") ? ` — آخر مرة ${lastReal("final").score}/${lastReal("final").total}` : ""}`, ex(examW(lastReal("final"), 3), "لسه مجبتش الدرجة الكاملة")) : null,
        realOn ? h("button", { class: "btn btn-timed", onclick: () => realExam(kid, bankId, { mode: "timed", n: 20, minutes: 10, title: "⏱️ امتحان على الوقت" }) },
          `⏱️ امتحان على الوقت (10 دقايق)${lastReal("timed") ? ` — آخر مرة ${lastReal("timed").score}/${lastReal("timed").total}` : ""}`, ex(examW(lastReal("timed"), 3), "لسه مجبتش الدرجة الكاملة")) : null,
        realOn ? h("button", { class: "btn btn-monster", onclick: () => realExam(kid, bankId, { mode: "monster", n: 100, minutes: 75, title: "👹 وحش الوحوش" }) },
          `👹 وحش الوحوش — أخطاءك القديمة بس${lastReal("monster") ? ` (آخر مرة ${lastReal("monster").score}/${lastReal("monster").total})` : ""}`, ex(examW(lastReal("monster"), 3), "لسه مجبتش الدرجة الكاملة")) : null,
        h("button", { class: "btn ghost", onclick: () => ladder(kid, bankId) }, "🧗 اعرف مستواك"),
        
        window.WordShow && window.WordShow.forBank(kid, bankId).length ? h("button", { class: "btn glow", onclick: () => wordsMenu(kid, bankId) },
          `🎬 كلمات بالصور${window.WordShow.dueWords(d, kid, bankId, today()).length ? ` (⏰ ${window.WordShow.dueWords(d, kid, bankId, today()).length})` : ""}`) : null,
        window.Gold && goldDefs(bankId).length ? h("button", { class: "btn glow", onclick: () => goldMenu(kid, bankId) },
          `🧩 فكّ وافهم${goldDue(d, bankId) ? ` (⏰ ${goldDue(d, bankId)})` : ""}`) : null,
        kid === "rose" && bank.lang === "en" && (window.YT_CLIPS || []).some((c) => c.kid === kid && c.lesson)
          ? h("button", { class: "btn glow", onclick: () => heroEnglish(kid, bankId) }, "🦸 إنجليزي الأبطال") : null,
        bankId === "aslam-math" && window.DecimalJourney ? h("button", { class: "btn glow", onclick: () => decimalJourney(kid, bankId) },
          `🐸 رحلة العلامة العشرية${(d.journeys || {}).decimal ? ` (${d.journeys.decimal.best}/${window.DecimalJourney.STATIONS.length})` : ""}`) : null,
        bankId === "aslam-math" && window.LongDivisionMotion ? h("button", { class: "btn glow", onclick: () => longDivisionPage(() => subjectMenu(kid, bankId)) },
          "🎬 القسمة المطولة بالحركة") : null,
        bank.skills.some((s) => s.lesson) ? h("button", { class: "btn ghost", onclick: () => lessons(kid, bankId) }, "📖 كل الشرح") : null),
      units.map((u, ui) => {
        const skills = bank.skills.filter((s) => (s.unit || "") === u);
        const key = `${bankId}|${u}`;
        const ep = ((window.EPISODES || {})[bankId] || []).find((e) => e.unit === u);
        const watched = ep && (d.episodes || {})[ep.id];
        const film = ((window.MAPFILMS || {})[bankId] || []).find((f) => f.unit === u);
        const filmSeen = film && (d.episodes || {})[film.id];
        return h("div", { class: "card zone stack" },
          h("h2", { dir }, `${ZONES[ui % ZONES.length]} ${u || bank.subject}`, SR ? SR.badge(SR.sum(SK, skills.map((s) => s.id)).weight, SR.describeSum(SR.sum(SK, skills.map((s) => s.id)))) : null),
          SR && SR.sum(SK, skills.map((s) => s.id)).weight ? h("div", { class: "siren-line muted", dir: "rtl" }, "🚨 فاضل في الوحدة: ", SR.describeSum(SR.sum(SK, skills.map((s) => s.id)))) : null,
          film ? h("button", { class: "btn episode-btn" + (filmSeen ? " ghost" : " glow"), onclick: () => mapFilm(kid, bankId, film) },
            `🗺️ فيلم الخريطة: ${film.title}${filmSeen ? " ✓" : ""}`) : null,
          ep ? h("button", { class: "btn episode-btn" + (watched ? " ghost" : " glow"), onclick: () => episode(kid, bankId, ep) },
            `🎬 حلقة الوحدة: ${ep.title}${watched ? " ✓" : ""}`) : null,
          h("div", { class: "path", dir }, skills.map((s, k) => h("button", { class: "level" + (stars[s.id] ? " done" : ""),
            "aria-label": `${s.name}، ${stars[s.id] || 0} نجوم${SK[s.id] && SK[s.id].weight ? "، " + SR.describe(SK[s.id]) : ""}`, onclick: () => level(kid, bankId, s.id) },
            SR && SK[s.id] ? SR.badge(SK[s.id].weight, SR.describe(SK[s.id])) : null,
            h("span", { class: "level-num" }, k + 1), h("span", { class: "level-name", dir }, s.lesson && s.lesson.title ? s.lesson.title : s.name),
            h("span", { class: "stars" }, starText(stars[s.id] || 0)))),
            skills.length > 1 ? h("button", { class: "level boss" + (bosses[key] ? " won" : ""), "aria-label": `زعيم ${u || bank.subject}`,
              onclick: () => battle(kid, bankId, { unit: u }) },
              SR && !bosses[key] ? SR.badge(3, "الزعيم لسه واقف") : null,
              h("span", { class: "level-num" }, bosses[key] ? "👑" : "🐉"), h("span", { class: "level-name" }, bosses[key] ? "اتهزم!" : "الزعيم")) : null));
      }));
  }

  // إنجليزي الأبطال: يتفرج على لقطة البطل من يوتيوب (القناة الرسمية)، وبعدين 3 أسئلة على الجملة:
  // الكلمة الناقصة، ومعنى الجملة، وكلمة جديدة. نفس حدود القصّة في الميم والدرس، من غير عرض أجزاء إضافية.
  async function heroEnglish(kid, bankId) {
    const st = await settings();
    const back = () => subjectMenu(kid, bankId);
    const list = ytClipsFor(kid, st).filter((c) => c.lesson);
    // رقم المحطة من القائمة الأصلية عشان إيقاف مقطع ماينسبش تقدّم قديم لدرس تاني.
    const playable = list.map((c, i) => ({ c, i })).filter(({ c }) => c.ok && !c.blocked);
    const d = await kidData(kid);
    const done = new Set(((d.journeys || {}).heroes || { runs: [] }).runs.filter((r) => r.right >= 2).map((r) => r.station));
    const rx = reactionSession(bankId, kid);
    const pick = () => render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: back }, "↩ رجوع"), h("span", {}, "🦸 إنجليزي الأبطال")),
      h("div", { class: "card stack", style: "text-align:center" }, h("h2", {}, "اختار بطلك وانت تتعلم جملته بالإنجليزي"),
        navigator.onLine === false && playable.some(({ c }) => !c.file) ? h("p", { class: "feedback bad" }, "📴 المقاطع المحلية شغالة؛ مقاطع يوتيوب الإضافية محتاجة نت.") : null,
        h("div", { class: "jr-map hero-map" }, playable.map(({ c, i }) => h("button", { class: "level" + (done.has(i + 1) ? " done" : ""), onclick: () => watch(c, i) },
          h("span", { class: "level-num" }, done.has(i + 1) ? "✓" : c.hero), h("span", { class: "level-name", dir: "ltr" }, c.lesson.line))))));
    const watch = (c, i) => {
      render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: pick }, "↩ الأبطال"), h("span", {}, `${c.hero} ${c.title}`)),
        h("div", { class: "card stack", style: "text-align:center" },
          heroMedia(c),
          h("p", { class: "deep-say" }, "اسمع البطل كويس… هيقول جملة مهمة 👂"),
          h("div", { class: "jr-eq", dir: "ltr" }, `“${c.lesson.line}”`),
          h("div", {}, h("button", { class: "btn ghost small", onclick: () => speakText(c.lesson.line, "en") }, "🔊 الجملة بصوت واضح")),
          h("button", { class: "btn ghost small", onclick: () => watch(c, i) }, "🔁 اسمع المقطع تاني"),
          h("button", { class: "btn big", onclick: () => quiz(c, i) }, "يلا الأسئلة ▶")));
    };
    const quiz = (c, i) => {
      const L = c.lesson;
      const qs = [
        { text: L.line.replace(new RegExp(`\\b${L.blank}\\b`), "____"), choices: L.choices, answer: L.blank, dir: "ltr", say: "كمّل الجملة:" },
        { text: L.line, choices: [L.ar].concat(L.arWrong), answer: L.ar, dir: "rtl", say: "يعني إيه الجملة دي؟" },
        { text: L.word.en, choices: [L.word.ar].concat(L.word.wrong), answer: L.word.ar, dir: "rtl", say: "الكلمة دي معناها إيه؟" },
      ];
      let k = 0;
      let right = 0;
      const ask = () => {
        if (k >= qs.length) return finish();
        const q = qs[k];
        const slot = h("div", { class: "reaction-slot" });
        const fb = h("div");
        let answered = false;
        render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: pick }, "↩ الأبطال"), h("span", {}, `${c.hero} سؤال ${k + 1} من 3`)),
          h("div", { class: "card stack", style: "text-align:center" }, h("p", { class: "muted" }, q.say),
            h("div", { class: "prompt", dir: "ltr" }, q.text),
            h("div", { class: "choices" }, shuffle(q.choices).map((ch) => h("button", { class: "choice", dir: q.dir, onclick: (e) => {
              if (answered) return;
              answered = true;
              const ok = ch === q.answer;
              if (ok) right += 1;
              e.currentTarget.classList.add(ok ? "right" : "wrong");
              sfx(ok ? "hit" : "wrong");
              showReaction(rx.react({ event: ok ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: `hero-${c.id}`, response_ms: 4000, guessable: false }), slot);
              fb.replaceChildren(h("div", { class: "feedback " + (ok ? "good" : "bad") }, ok ? "✅ صح!" : "❌ الصح: ", ok ? null : h("b", {}, q.answer)),
                h("button", { class: "btn", onclick: () => { k += 1; ask(); } }, "كمّل ▶"));
            } }, ch))), slot, fb));
      };
      const finish = async () => {
        const dd = await kidData(kid);
        dd.journeys = dd.journeys || {};
        const cur = dd.journeys.heroes || { best: 0, runs: [] };
        cur.runs = cur.runs.concat({ t: Date.now(), day: today(), station: i + 1, right });
        if (right >= 2) done.add(i + 1);
        cur.best = Math.max(cur.best, done.size);
        dd.journeys.heroes = cur;
        await saveKid(kid, dd);
        render(h("div", { class: "card stack", style: "text-align:center" }, h("div", { class: "monster" }, right === 3 ? "🏆" : c.hero),
          h("h2", {}, `${right} من 3`), h("div", { class: "jr-eq", dir: "ltr" }, `“${c.lesson.line}”`), h("p", {}, c.lesson.ar),
          h("div", { class: "row", style: "justify-content:center" }, h("button", { class: "btn big", onclick: pick }, "🦸 بطل تاني"), h("button", { class: "btn ghost", onclick: () => watch(c, i) }, "🔁 اتفرّج تاني"))));
        sfx(right >= 2 ? "win" : "tap");
      };
      ask();
    };
    pick();
  }

  // رحلة العلامة العشرية (js/journey.js): 12 محطة، والمحطات اللي خلّصها والوقت بيتحفظوا في d.journeys.decimal
  async function decimalJourney(kid, bankId) {
    const d = await kidData(kid);
    d.journeys = d.journeys || {};
    const j = d.journeys.decimal || { best: 0, runs: [] };
    const rx = reactionSession(bankId, kid);
    let started = Date.now();
    window.DecimalJourney.play({ h, render, sfx, speak: speakText, best: j.best,
      react: (ok, slot) => showReaction(rx.react({ event: ok ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: "decimal-journey", response_ms: 5000, guessable: false }), slot),
      onProgress: async (best, station, right) => {
        const dd = await kidData(kid);
        const day = today();
        const spent = Math.round((Date.now() - started) / 1000);
        started = Date.now();
        dd.seconds[day] = (dd.seconds[day] || 0) + spent;
        dd.journeys = dd.journeys || {};
        const cur = dd.journeys.decimal || { best: 0, runs: [] };
        cur.best = Math.max(cur.best, best);
        cur.runs = cur.runs.concat({ t: Date.now(), day, station: station + 1, right });
        dd.journeys.decimal = cur;
        await saveKid(kid, dd);
      },
      onExit: () => subjectMenu(kid, bankId) });
  }

  // «🧩 فكّ وافهم» (js/gold.js + data/gold): رحلة فكّ وتحليل وبناء واسترجاع لكل مهارة ليها قالب.
  // اسمها في الكود gold لأنها اتبنت من برومبت «البوابة الذهبية»، لكن بابا قال 17 نوفمبر إن الاسم ده مش للولاد، فاسمها في الموقع «فكّ وافهم».
  // الحالة في d.gold[المهارة]، وكل محاولة في d.goldAttempts (منفصلة عن d.attempts، فمابتغيّرش الوحوش ولا العملات ولا حساب «الحل الفعلي»).
  const goldDefs = (bankId) => Object.values(window.GOLD || {}).filter((g) => g.bank === bankId);
  const goldDue = (d, bankId) => goldDefs(bankId).filter((g) => window.Gold.modeFor((d.gold || {})[g.skill], today()) === "review").length;
  async function goldMenu(kid, bankId) {
    const bank = window.BANKS[bankId];
    const d = await kidData(kid);
    const back = () => subjectMenu(kid, bankId);
    render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: back }, "↩ رجوع"), h("span", {}, "🧩 فكّ وافهم"), muteButton()),
      h("div", { class: "card stack", style: "text-align:center" },
        h("h2", {}, "فُكّ السؤال، وافهمه، وركّب حلّه، وافتكره بعدين"),
        h("p", { class: "muted" }, "كل مهارة: تحدّي، وخطوات لو احتجتها، وسؤال لوحدك، وسؤال بشكل تاني، ومراجعة في يوم تاني."),
        suggestCard(kid, d, [bank]),
        window.WordShow && window.WordShow.forBank(kid, bankId).length ? h("button", { class: "btn glow", onclick: () => wordsMenu(kid, bankId) }, "🎬 كلمات الدروس بالصور") : null,
        h("div", { class: "jr-map" }, goldDefs(bankId).map((g) => {
          const s = (d.gold || {})[g.skill];
          const lv = window.Gold.level(s);
          const due = window.Gold.modeFor(s, today()) === "review";
          return h("button", { class: "level" + (lv >= 3 ? " done" : "") + (due ? " glow" : ""), onclick: () => goldPlay(kid, bankId, g.skill) },
            h("span", { class: "level-num" }, due ? "⏰" : g.icon || "🧩"),
            h("span", { class: "level-name" }, g.title),
            h("span", { class: "muted" }, due ? "وقت المراجعة!" : window.Gold.LEVELS[lv]));
        })),
        h("p", { class: "muted" }, `📄 من كتاب ${bank.subject}: تدريب مولّد على مهارات الكتاب، بأرقام وجمل جديدة كل مرة.`)));
  }
  // «🎬 كلمات بالصور» (js/wordshow.js + data/words): كل كلمة صعبة بمشهد متحرك وصوت أمريكي من غير ترجمة.
  // الحالة في d.words[id] (صندوق ومراجعة بعد 0،1،3،7،14 يوم)، ومابتلمسش الوحوش ولا العملات ولا d.attempts.
  // أي إجابة على سؤال كلمة (wp-) في الوحوش أو الامتحان بتتحسب كمان في جدول الاسترجاع بتاع الكلمة
  const wordNote = (d, q, ok) => { if (q.wp && window.WordShow) d.words = Object.assign({}, d.words, { [q.wp]: window.WordShow.schedule((d.words || {})[q.wp], ok, today()) }); };
  async function wordsPlay(kid, bankId, list, mode) {
    const d = await kidData(kid);
    const WS = window.WordShow;
    const pool = WS.forBank(kid, bankId);
    WS.session({ words: list, pool, mode, day: today(), sfx,
      onResult: async (w, ok) => { d.words = Object.assign({}, d.words, { [w.id]: WS.schedule((d.words || {})[w.id], ok, today()) }); await saveKid(kid, d); },
      onDone: () => wordsMenu(kid, bankId), onExit: () => wordsMenu(kid, bankId) });
  }
  async function wordsMenu(kid, bankId) {
    const bank = window.BANKS[bankId], WS = window.WordShow;
    const d = await kidData(kid);
    const all = WS.forBank(kid, bankId), due = WS.dueWords(d, kid, bankId, today()), fresh = WS.newWords(d, kid, bankId);
    const units = [...new Set(all.map((w) => (bank.skills.find((s) => s.id === w.skill) || {}).unit || ""))];
    render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: () => subjectMenu(kid, bankId) }, "↩ رجوع"), h("span", {}, "🎬 كلمات بالصور"), muteButton()),
      h("div", { class: "card stack", style: "text-align:center" },
        h("h2", {}, "كل كلمة صعبة بمشهد بيتحرّك وصوت وحروف نيون"),
        h("p", { class: "muted" }, `${all.length} كلمة · اللي حفظتها ${all.filter((w) => WS.level((d.words || {})[w.id]) >= 3).length}`),
        due.length ? h("button", { class: "btn glow", onclick: () => wordsPlay(kid, bankId, due.slice(0, 8), "review") }, `⏰ راجع ${Math.min(8, due.length)} كلمة (استرجاع)`) : null,
        fresh.length ? h("button", { class: "btn glow", onclick: () => wordsPlay(kid, bankId, fresh.slice(0, 6), "learn") }, `🎬 كلمات جديدة (${Math.min(6, fresh.length)})`) : null,
        h("div", { class: "jr-map" }, all.map((w) => {
          const st = (d.words || {})[w.id]; const lv = WS.level(st); const isd = WS.isDue(st, today());
          return h("button", { class: "level" + (lv >= 3 ? " done" : "") + (isd ? " glow" : ""), onclick: () => wordsPlay(kid, bankId, [w], "learn") },
            h("span", { class: "level-num" }, w.emoji || (w.icon || "🎬").slice(0, 2)), h("span", { class: "level-name", dir: "ltr" }, w.word),
            h("span", { class: "muted" }, isd ? "⏰ راجعها" : st ? `${lv}/${WS.INTERVALS.length - 1}` : "جديدة"));
        }))));
  }
  // «✨ مقترح ليك» (js/router.js): أهم خطوتين للولد من أداءه الحقيقي، وهو اللي يختار. السبب التقني لبابا بس (في التقرير)
  const KID_REASON = { review: "⏰ وقت تفتكرها لوحدك", guided: "🔎 نفكّها سوا بطريقة جديدة", "check-prerequisite": "🧱 نبدأ من الأساس", independent: "🎯 تحدّي سريع", transfer: "🔁 بشكل تاني" };
  function suggestCard(kid, d, banks) {
    if (!window.Router || !window.Gold) return null;
    const list = window.Router.suggest({ kid, banks, d, gold: window.GOLD, Gold: window.Gold, today: today() }).slice(0, 2);
    // كلمات بالصور اللي جه ميعاد مراجعتها (أول بنك فيه كلمات مستحقة)
    const wb = window.WordShow ? banks.find((b) => window.WordShow.dueWords(d, kid, b.id, today()).length) : null;
    if (!list.length && !wb) return null;
    return h("div", { class: "card stack suggest" }, h("b", {}, "✨ مقترح ليك دلوقتي (اختار واحد)"),
      h("div", { class: "row", style: "justify-content:center" }, list.map((s) => h("button", { class: "btn" + (s.priority <= 2 ? " glow" : " ghost"), onclick: () => goldPlay(kid, s.bank, s.skill) },
        `${KID_REASON[s.action] || "🧩"}: ${s.title}`)).concat(wb ? [h("button", { class: "btn glow", onclick: () => wordsMenu(kid, wb.id) },
        `⏰ راجع كلمات بالصور (${window.WordShow.dueWords(d, kid, wb.id, today()).length})`)] : [])));
  }
  async function goldPlay(kid, bankId, skill) {
    const def = window.GOLD[skill];
    const d = await kidData(kid);
    const s = window.BANKS[bankId].skills.find((x) => x.id === skill);
    const rx = reactionSession(bankId, kid);
    let last = Date.now();
    const spend = (dd) => { // وقت الشاشة في الرحلة بيتحسب زي رحلة العلامة العشرية
      const day = today(); const sec = Math.min(300, Math.round((Date.now() - last) / 1000)); last = Date.now();
      dd.seconds[day] = (dd.seconds[day] || 0) + sec;
      dd.bankSeconds = dd.bankSeconds || {};
      dd.bankSeconds[day] = Object.assign({}, dd.bankSeconds[day], { [bankId]: ((dd.bankSeconds[day] || {})[bankId] || 0) + sec });
    };
    window.Gold.play({ h, render, sfx, speak: speakText, def, day: today(), state: (d.gold || {})[skill], noHints: noHints(kid),
      react: (ok, slot) => showReaction(rx.react({ event: ok ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: skill, response_ms: 5000, guessable: false }), slot),
      onAttempt: async (a) => { d.goldAttempts = (d.goldAttempts || []).concat(a); spend(d); await saveKid(kid, d); },
      onState: async (st) => { d.gold = Object.assign({}, d.gold, { [skill]: st }); spend(d); await saveKid(kid, d); },
      deep: (window.DEEP || {})[skill] && s && s.lesson ? (ret) => deepLesson(kid, bankId, s, ret, ret) : null,
      onExit: () => goldMenu(kid, bankId) });
  }

  // فيلم الخريطة (js/mapfilm.js): نفس حساب الحلقة، الوقت بيتحسب واللي خلّصه بيتعلّم ✓
  async function mapFilm(kid, bankId, film) {
    const start = Date.now();
    const day = today();
    const save = async (finished) => {
      const dd = await kidData(kid);
      dd.seconds[day] = (dd.seconds[day] || 0) + Math.round((Date.now() - start) / 1000);
      if (finished) dd.episodes = Object.assign({}, dd.episodes, { [film.id]: true });
      await saveKid(kid, dd);
    };
    const rx = reactionSession(bankId, kid);
    window.MapFilm.play(film, { h, render, sfx, muted: isMuted, speak: (text, done) => speakText(text, "ar", done),
      meme: (ev, slot) => showReaction(rx.react(ev), slot),
      onExit: async () => { await save(false); subjectMenu(kid, bankId); },
      onDone: async () => { await save(true); subjectMenu(kid, bankId); } });
  }

  // الحلقة: فيديو شرح الوحدة (js/episodes.js). لما تخلص بتتعلّم ✓ على الخريطة. وقتها بيتحسب من الوقت اليومي.
  async function episode(kid, bankId, ep) {
    const d = await kidData(kid);
    const start = Date.now();
    const day = today();
    const save = async (finished) => {
      const dd = await kidData(kid);
      dd.seconds[day] = (dd.seconds[day] || 0) + Math.round((Date.now() - start) / 1000);
      if (finished) dd.episodes = Object.assign({}, dd.episodes, { [ep.id]: true });
      await saveKid(kid, dd);
    };
    const rxEp = reactionSession(bankId, kid);
    window.Episodes.play(ep, { h, render, sfx, answerArea, sayWord, bank: window.BANKS[bankId], meme: (ev, slot) => showReaction(rxEp.react(ev), slot),
      onExit: async () => { await save(false); subjectMenu(kid, bankId); },
      onDone: async () => {
        await save(true);
        render(h("div", { class: "card stack", style: "text-align:center" },
          h("div", { class: "big-stars" }, "🎬✅"), h("h2", {}, "خلصت الحلقة!"),
          h("p", {}, "دلوقتي وريني: العب مستويات الوحدة واهزم الزعيم."),
          h("div", { class: "row", style: "justify-content:center" },
            h("button", { class: "btn big", onclick: () => subjectMenu(kid, bankId) }, "⚔️ على المستويات"),
            h("button", { class: "btn ghost", onclick: () => episode(kid, bankId, ep) }, "🔁 شوفها تاني"))));
      } });
    return d;
  }

  // المستوى: الشرح السريع الأول، وبعدين المعركة
  function longDivisionPage(back) {
    const stage = h("div");
    const ctrl = window.LongDivisionMotion.render(stage, 7371, 29);
    const goBack = () => { if (ctrl && ctrl.destroy) ctrl.destroy(); back(); };
    render(
      h("div", { class: "topbar" },
        h("button", { class: "btn ghost small", onclick: goBack }, "↩ رجوع"),
        h("span", {}, "🎬 القسمة المطولة بالحركة")),
      h("div", { class: "card" }, stage)
    );
  }

  async function level(kid, bankId, skillId) {
    const bank = window.BANKS[bankId];
    const dd = await kidData(kid);
    const sbox = window.Siren ? window.Siren.lessonBox(window.Siren.skillMap(bank, dd)[skillId]) : null;
    const s = bank.skills.find((x) => x.id === skillId);
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    if (!s.lesson) return battle(kid, bankId, { skill: skillId });
    if ((window.DEEP || {})[skillId]) return deepLesson(kid, bankId, s, () => battle(kid, bankId, { skill: skillId }), () => subjectMenu(kid, bankId));
    render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: () => subjectMenu(kid, bankId) }, "↩ الخريطة"),
        h("span", {}, `${bank.icon || "📘"} ${bank.subject}`), muteButton()),
      h("div", { class: "card stack lesson-card", dir },
        h("h2", {}, "📖 ", s.lesson.title || s.name), sbox,
        trLesson(s), window.Full && window.Full.has(skillId) ? window.Full.render(skillId) : h("ul", {}, s.lesson.points.map((p) => h("li", {}, p))),
        s.lesson.example && !(window.Full && window.Full.has(skillId)) ? h("div", { class: "feedback" }, "✏️ ", s.lesson.example) : null,
        h("div", { class: "row" },
          s.lesson.page ? pageButton(bankId, s.lesson.pageBook || "sb", s.lesson.page, "صفحة الكتاب") : null,
          skillId.startsWith("m5-u4-") && window.LongDivisionMotion ? h("button", { class: "btn glow small", onclick: () => longDivisionPage(() => level(kid, bankId, skillId)) }, "🎬 شوف القسمة المطولة بالحركة") : null,
          h("button", { class: "btn ghost small", onclick: () => speakText((window.Full && window.Full.speech(skillId)) || [s.lesson.title || s.name].concat(s.lesson.points).join(". "), bank.lang) }, "🔊 اسمع"))),
      h("div", { class: "row", style: "justify-content:center" },
        h("button", { class: "btn big", onclick: () => { sfx("tap"); battle(kid, bankId, { skill: skillId }); } }, "⚔️ ابدأ المستوى")));
  }

  // الشرح العميق (data/deep): شاشة لكل فكرة — لغز، والفكرة الغلط، ومشاهد بحركة يعملها بجسمه، وسؤال، والقاعدة والفخ
  function deepLesson(kid, bankId, s, play, back) {
    const bank = window.BANKS[bankId];
    const d = window.DEEP[s.id];
    const screens = [{ icon: "🤔", img: d.hookImg, say: d.hook, sub: d.before }].concat(d.beats, [{ check: d.check }, { final: true }]);
    // صورة الشرح لو موجودة، ولو الملف مش موجود أو ماتحمّلش يرجع الإيموجي
    const pic = (sc) => {
      const emoji = h("div", { class: "deep-icon" }, sc.icon);
      if (sc.pv) return pvBoard(sc.pv);
      return sc.img ? h("img", { class: "explain-img", src: sc.img, alt: "", onerror: (e) => e.currentTarget.replaceWith(emoji) }) : emoji;
    };
    // جدول الخانات للرياضة: pv = { head: [أسماء الخانات], rows: [[الأرقام]], ops: [علامة قبل كل صف] }، والرقم اللي قبله * بيتلوّن
    function pvBoard(pv) {
      const cell = (c, tag) => h(tag, { class: String(c).startsWith("*") ? "hl" : "" }, String(c).replace(/^\*/, ""));
      return h("table", { class: "pv", dir: "ltr" },
        h("thead", {}, h("tr", {}, h("th", {}, ""), pv.head.map((c) => cell(c, "th")))),
        h("tbody", {}, pv.rows.map((r, j) => h("tr", { class: (pv.ops || [])[j] === "=" ? "sum" : "" },
          h("td", { class: "op" }, (pv.ops || [])[j] || ""), r.map((c) => cell(c, "td"))))));
    }
    let k = 0;
    function show() {
      const sc = screens[k];
      const dots = h("div", { class: "deep-dots" }, screens.map((_, j) => h("span", { class: j <= k ? "on" : "" })));
      const nav = h("div", { class: "row", style: "justify-content:center" },
        k > 0 ? h("button", { class: "btn ghost", onclick: () => { k -= 1; show(); } }, "◀ رجوع") : null,
        sc.final ? null : h("button", { class: "btn big", onclick: () => { sfx("tap"); k += 1; show(); } }, k === 0 ? "يلا نكتشف ▶" : "التالي ▶"));
      let body;
      if (sc.check) {
        const fb = h("div", { class: "reaction-slot" });
        body = [h("div", { class: "deep-icon" }, "🎯"), h("p", { class: "deep-say" }, sc.check.q),
          h("div", { class: "choices" }, shuffle(sc.check.choices).map((c) => h("button", { class: "choice", onclick: (e) => {
            const ok = c === sc.check.answer;
            sfx(ok ? "hit" : "wrong");
            e.currentTarget.classList.add(ok ? "right" : "wrong");
            fb.replaceChildren(h("div", { class: "feedback" }, ok ? "✅ صح! " : "❌ لأ، ", sc.check.why));
          } }, c))), fb];
      } else if (sc.final) {
        body = [h("div", { class: "deep-icon" }, "🏆"), h("p", { class: "deep-say" }, "القاعدة: ", h("b", {}, d.rule)),
          h("div", { class: "feedback" }, "⚠️ فخ الامتحان: ", d.trap),
          h("div", { class: "row", style: "justify-content:center" },
            h("button", { class: "btn big", onclick: () => { sfx("tap"); play(); } }, "⚔️ ابدأ المستوى"),
            window.WordShow && window.WordShow.forSkill(kid, bankId, s.id).length
              ? h("button", { class: "btn glow", onclick: () => wordsPlay(kid, bankId, window.WordShow.forSkill(kid, bankId, s.id), "learn") }, `🎬 كلمات الدرس (${window.WordShow.forSkill(kid, bankId, s.id).length})`) : null,
            s.lesson.page ? pageButton(bankId, s.lesson.pageBook || "sb", s.lesson.page, "صفحة الكتاب") : null)];
      } else {
        body = [pic(sc), h("p", { class: "deep-say" }, sc.say),
          sc.sub ? h("p", { class: "muted" }, sc.sub) : null,
          sc.do ? h("div", { class: "feedback deep-do" }, "🤸 جرّب دلوقتي: ", sc.do) : null,
          h("button", { class: "btn ghost small", onclick: () => speakText([sc.say, sc.sub, sc.do].filter(Boolean).join(". "), "ar") }, "🔊 اسمع")];
      }
      render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: back }, "↩ الخريطة"),
          h("span", {}, `📖 ${s.lesson.title || s.name}`), muteButton()),
        h("div", { class: "card stack lesson-card deep", dir: "rtl" }, dots, ...body), nav);
    }
    show();
  }

  // المعركة: الوحش ليه شريط طاقة، وكل إجابة صح بتضربه. الغلط بيوقف لحظة تعليم (الإجابة والسبب)، وبعدين نكمّل.
  // النجوم: 3 للكل صح، 2 لـ 80%، 1 لـ 60%. الزعيم بيتهزم بـ 70%. مفيش مكافأة عشوائية (قرار المجلس).
  async function battle(kid, bankId, opts) {
    const st = await settings();
    const bank = window.BANKS[bankId];
    const rv = await reviews();
    const d = await kidData(kid);
    d.stars = d.stars || {};
    d.bosses = d.bosses || {};
    d.bankSeconds = d.bankSeconds || {};
    const day = today();
    const limit = dailyLimit(st, kid);
    if ((d.seconds[day] || 0) >= limit) return sleeping(kid);
    const recorded = await recordings();
    const hasEnglishVoice = await englishVoiceReady();
    const inScope = opts.skill ? (q) => q.skill === opts.skill
      : (q) => (bank.skills.find((s) => s.id === q.skill).unit || "") === opts.unit;
    const pool = bank.questions.map((q) => effective(q, rv)).filter((q) => statusOf(q, rv) === "approved"
      && window.Session.playable(q, { hasEnglishVoice, recorded, files: window.WORD_VOICES }) && inScope(q));
    const back = () => subjectMenu(kid, bankId);
    if (!pool.length) return render(h("div", { class: "card stack" }, h("h2", {}, "المستوى ده مافيهوش أسئلة جاهزة لسه"), h("button", { class: "btn", onclick: back }, "رجوع")));
    const isBoss = !opts.skill;
    // سدّ ثغرة «اخرج وادخل تاني عشان تبدأ من الأول»: المحاولة المفتوحة بتتحفظ، ولما ترجع تكمّل نفس الأسئلة بالظبط
    // (والإجابات اللي جاوبتها بتفضل محسوبة)، ومفيش بداية جديدة غير لما تخلّص المحاولة. الغلطة نفسها بتتسجّل فورًا في «قاتل الأخطاء».
    const runKey = `${bankId}|${opts.skill || "boss:" + opts.unit}`;
    const runsKey = "runs:" + kid;
    const runs = (await S.get(runsKey, {})) || {};
    const saveRun = () => S.set(runsKey, runs);
    const byId = Object.fromEntries(pool.map((q) => [q.id, q]));
    const size0 = isBoss ? 6 : 5;
    let run = runs[runKey];
    if (run && (!Array.isArray(run.ids) || !Array.isArray(run.res) || run.ids.length > size0 || run.ids.length < run.res.length || !run.ids.every((id) => byId[id]))) { delete runs[runKey]; run = null; }
    const ids = run ? run.ids.slice() : [], res = run ? run.res.slice() : [];
    const resumed = res.length > 0 || ids.length > 0;
    const restPicker = adaptivePicker(pool.filter((q) => !ids.includes(q.id)), size0, d);
    res.forEach((c) => restPicker.report(c));
    const total = Math.min(size0, pool.length);
    const base = ids.length; // عدد الأسئلة المحفوظة من المحاولة المفتوحة (ثابت)
    const pick = { size: total, tier: () => restPicker.tier(), report: (c) => restPicker.report(c),
      get: (i) => (i < base ? byId[ids[i]] : restPicker.get(i - base)) };
    const picked = { length: pick.size }; // الأسئلة بتتختار واحد واحد على حسب الإجابة اللي قبلها
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const face = isBoss ? "🐉" : MONSTER.alive[Math.floor(Math.random() * MONSTER.alive.length)];
    let right = res.filter(Boolean).length;
    let hp = picked.length - right;
    let combo = 0;
    for (let j = res.length - 1; j >= 0 && res[j]; j--) combo += 1;
    let resumeNote = resumed;
    let sessionStart = Date.now();
    const rx = reactionSession(bankId, kid);

    async function flushTime() {
      const spent = Math.round((Date.now() - sessionStart) / 1000);
      d.seconds[day] = (d.seconds[day] || 0) + spent;
      d.bankSeconds[day] = Object.assign({}, d.bankSeconds[day], { [bankId]: ((d.bankSeconds[day] || {})[bankId] || 0) + spent });
      sessionStart = Date.now();
      await saveKid(kid, d);
    }

    function ask(i) {
      if (i >= picked.length) return finish();
      const q0 = pick.get(i);
      ids[i] = q0.id; ids.length = i + 1; res.length = Math.min(res.length, i);
      runs[runKey] = { ids: ids.slice(), res: res.slice(), t: Date.now() };
      saveRun(); // السؤال المعروض متسجّل من أول ما يظهر، فالخروج مابيغيّرش اللي هيجي
      const q = fewerChoices(kid, q0, d, pick.tier());
      const shownAt = Date.now();
      const bar = h("div", { class: "hp" }, h("div", { style: `width:${(hp / picked.length) * 100}%` }));
      const monster = h("div", { class: "monster" + (isBoss ? " boss-face" : "") }, face);
      const feedback = h("div");
      let done = false;
      const go = async (given, el) => {
        if (done) return;
        done = true;
        const correct = E.checkAnswer(q, given);
        pick.report(correct);
        res[i] = correct; runs[runKey] = { ids: ids.slice(), res: res.slice(), t: Date.now() }; saveRun();
        const first = !d.seen[q.id];
        d.seen[q.id] = (d.seen[q.id] || 0) + 1;
        const r = E.applyAnswer(d.states[q.skill] || E.newSkillState(q.skill),
          { questionId: q.id, form: q.form, correct, hinted: false, day, firstTime: first, evidence: q.evidence, rules: bank.rules });
        wordNote(d, q, correct);
        d.states[q.skill] = r.state;
        d.coins += r.coins;
        // ms = وقت التفكير في السؤال (من ظهوره لحد الإجابة)
        d.attempts.push({ t: Date.now(), day, q: q.id, v: q.version, bank: bankId, level: opts.skill || `boss:${opts.unit}`, given: String(given), correct, hinted: false, events: r.events, ms: Date.now() - shownAt });
        document.querySelectorAll(".choice, .tile").forEach((b) => { b.disabled = true; if (E.checkAnswer(q, b.dataset.value)) b.classList.add("right"); });
        if (el && el.classList) el.classList.add(correct ? "right" : "wrong");
        const reaction = rx.react({ event: correct ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: q.skill, response_ms: Date.now() - shownAt, guessable: guessable(q) });
        const slot = h("div", { class: "reaction-slot" });
        if (correct) {
          right += 1; combo += 1; hp -= 1;
          sfx("hit");
          bar.firstChild.style.width = (hp / picked.length) * 100 + "%";
          monster.classList.add("shake");
          burst("💥", monster, 6);
          feedback.replaceChildren(slot, h("div", { class: "feedback good" }, combo >= 3 ? `🔥 ${combo} ورا بعض!` : "💥 ضربة!", r.coins ? `  +${r.coins} 🪙` : ""));
          const shown = showReaction(reaction, slot);
          await flushTime();
          // إيقاع سريع: الصح مايستناش دوسة، بس بيستنى الميم يخلص (ولو داس عليه بيكمّل على طول)
          await Promise.all([shown, new Promise((ok) => setTimeout(ok, 750))]);
          if (slot.isConnected) ask(i + 1); // لو خرج من المعركة وهو مستني، مانرجعهاش
        } else {
          combo = 0;
          sfx("wrong");
          monster.classList.add("laugh");
          feedback.replaceChildren(slot, h("div", { class: "feedback bad stack" },
            h("div", {}, "😅 الإجابة الصح: ", h("b", { dir }, q.answer)),
            h("div", { dir }, q.explain),
            h("div", { class: "row" }, q.page ? pageButton(bankId, q.pageBook || "ass", q.page, "صفحة الكتاب") : null, lessonButton(bankId, q.skill)),
            h("div", { class: "muted" }, "الغلطة دي بقت وحش هيرجعلك في «وحوش المراجعة».")),
            h("div", { class: "row", style: "justify-content:center;margin-top:12px" }, h("button", { class: "btn", onclick: () => ask(i + 1) }, "كمّل ←")));
          showReaction(reaction, slot);
          await flushTime();
        }
      };
      render(h("div", { class: "topbar" },
          h("button", { class: "btn ghost small", onclick: async () => { await flushTime(); back(); } }, "↩ خروج"),
          h("span", { class: "dots" }, Array.from({ length: picked.length }, (_, k) => (k < i ? "●" : k === i ? "◉" : "○")).join(" ")),
          combo >= 2 ? h("span", { class: "combo" }, `🔥${combo}`) : null,
          h("span", { class: "coins" }, `🪙 ${d.coins}`), muteButton(), memeButton()),
        h("div", { class: "card stack" }, monster, bar,
          resumeNote ? h("div", { class: "siren-box", role: "alert", style: "text-align:center" }, window.Siren ? window.Siren.badge(3, "كمّل من مكانك") : null, " كمّلنا من مكانك: نفس الأسئلة، والإجابات اللي جاوبتها محسوبة. مفيش بداية من الأول.") : null,
          q.instruction ? h("div", { class: "muted", style: "text-align:center" }, q.instruction) : null,
          q.picture ? h("div", { class: "picture", "aria-hidden": "true" }, q.picture) : null,
          q.swatch ? h("div", { class: "row", style: "justify-content:center" }, h("span", { class: "swatch big", style: `background:${q.swatch}` })) : null,
          trLine(q), h("div", { class: "prompt", dir: q.say ? "ltr" : dir }, q.prompt),
          answerArea(q, dir, go), feedback,
          q.say ? h("div", { class: "tools" }, h("button", { class: "btn small", onclick: () => sayWord(q) }, "🔊 اسمع تاني")) : null));
      resumeNote = false;
      readLock(kid, q);
      if (q.say) setTimeout(() => sayWord(q), 250);
    }

    async function finish() {
      delete runs[runKey]; await saveRun(); // المحاولة اتقفلت: اللي بعدها محاولة جديدة بجد
      const pct = right / picked.length;
      let title;
      let got = 0;
      let next = null;
      let bossReaction = null;
      if (isBoss) {
        const won = pct >= 0.7;
        if (won) { d.bosses[`${bankId}|${opts.unit}`] = true; bossReaction = rx.react({ event: "ANSWER_CORRECT", boss_cleared: true }); }
        title = won ? "👑 هزمت الزعيم!" : "🐉 الزعيم لسه واقف";
        got = won ? 3 : 0;
      } else {
        got = pct === 1 ? 3 : pct >= 0.8 ? 2 : pct >= 0.6 ? 1 : 0;
        d.stars[opts.skill] = Math.max(d.stars[opts.skill] || 0, got);
        title = got === 3 ? "🌟 مستوى كامل!" : got ? "👏 عدّيت المستوى" : "💪 قربت، جرّب تاني";
        const idx = bank.skills.findIndex((s) => s.id === opts.skill);
        next = bank.skills[idx + 1] || null;
      }
      await flushTime();
      const starsEl = h("div", { class: "big-stars" }, isBoss ? (got ? "👑" : "🐉") : starText(got));
      const slot = h("div", { class: "reaction-slot" });
      render(h("div", { class: "card stack", style: "text-align:center" },
        starsEl, h("h2", {}, title), slot, h("p", {}, `${right} من ${picked.length} صح`),
        isBoss && got ? h("div", { class: "feedback good" }, "🤸 استراحة حركة لو حابب: 10 نطّات وارجع!") : null,
        !isBoss && got < 3 ? h("div", { class: "siren-box", role: "alert" }, window.Siren ? window.Siren.badge(3 - got + 1, "الدرس لسه ماتقفلش") : null, ` فاضل ${3 - got === 1 ? "نجمة" : (3 - got) + " نجوم"} عشان الدرس يقفل. الأسئلة اللي غلطتي فيها اتسجّلت في «وحوش المراجعة».`) : null,
        h("div", { class: "row", style: "justify-content:center" },
          next && got ? h("button", { class: "btn big", onclick: () => level(kid, bankId, next.id) }, "▶ المستوى الجاي") : null,
          h("button", { class: "btn" + (next && got ? " ghost" : ""), onclick: () => battle(kid, bankId, opts) }, "🔁 العب تاني"),
          h("button", { class: "btn ghost", onclick: back }, "🗺️ الخريطة"))));
      // الزعيم صوته مع ميم الزعيم؛ المستوى ليه تشجيع حقيقي على قد النجوم
      if (got) { if (!isBoss && !cheer(got === 3 ? "LEVEL_FULL" : "LEVEL")) sfx(got === 3 ? "win" : "star"); burst(isBoss ? "👑" : kid === "rose" ? "🦋" : "⭐", starsEl, 10); } else sfx("tap");
      showReaction(bossReaction, slot);
    }
    ask(res.length);
  }

  // الشرح: لكل مهارة نقط قصيرة ومثال وصفحة الكتاب اللي جاي منها
  function lessons(kid, bankId) {
    const bank = window.BANKS[bankId];
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const units = [...new Set(bank.skills.filter((s) => s.lesson).map((s) => s.unit || ""))];
    activeBankLang = bank.lang;
    render(h("div", { class: "row" }, h("button", { class: "btn ghost small", onclick: () => subjectMenu(kid, bankId) }, "↩ رجوع"),
        h("h1", {}, `📖 ${bank.subject}`), bank.lang === "en" ? langButton() : null),
      units.map((u) => h("div", { class: "stack" }, u ? h("h2", { dir }, u) : null,
        bank.skills.filter((s) => s.lesson && (s.unit || "") === u).map((s) => h("details", { class: "card lesson", dir },
          h("summary", {}, s.lesson.title || s.name),
          trLesson(s), window.Full && window.Full.has(s.id) ? window.Full.render(s.id) : h("ul", { dir }, s.lesson.points.map((p) => h("li", {}, p))),
          s.lesson.example && !(window.Full && window.Full.has(s.id)) ? h("div", { class: "feedback", dir }, "✏️ ", s.lesson.example) : null,
          h("div", { class: "row" },
            (window.DEEP || {})[s.id] ? h("button", { class: "btn small", onclick: () => deepLesson(kid, bankId, s, () => battle(kid, bankId, { skill: s.id }), () => lessons(kid, bankId)) }, "🎬 الشرح خطوة بخطوة") : null,
            s.lesson.page ? pageButton(bankId, s.lesson.pageBook || "sb", s.lesson.page, "صفحة الكتاب") : null,
            h("button", { class: "btn ghost small", onclick: () => speakText((window.Full && window.Full.speech(s.id)) || [s.lesson.title || s.name].concat(s.lesson.points).join(". "), bank.lang) }, "🔊 اسمع"),
            h("button", { class: "btn small", onclick: () => battle(kid, bankId, { skill: s.id }) }, "⚔️ العب المستوى ده")))))));
  }

  // الامتحان التجريبي: أسئلة من كل الدروس من غير تصحيح وسط الامتحان، والنتيجة والأخطاء في الآخر.
  // الغلط بيولّد وحوش عادي، فيرجع في التدريب لحد ما يتقفل. مابيتقفلش بحد الوقت اليومي (بيتحسب بس).
  // دروس نقاط الضعف في مادة: دقة أقل من 75% (بعد محاولتين على الأقل) أو وحش مستحق. من غير بيانات: الدروس اللي لسه ماتقاسش
  function weakSkillIds(bank, d) {
    const ids = new Set();
    const bySkill = {};
    const qSkill = {};
    bank.questions.forEach((q) => { qSkill[q.id] = q.skill; });
    (d.attempts || []).filter((a) => !a.flagged && qSkill[a.q]).forEach((a) => { (bySkill[qSkill[a.q]] = bySkill[qSkill[a.q]] || []).push(a); });
    bank.skills.forEach((s) => {
      const l = bySkill[s.id] || [];
      const acc = l.length ? l.filter((a) => a.correct).length / l.length : null;
      if ((acc !== null && l.length >= 2 && acc < 0.75) || (d.states[s.id] && E.isDue(d.states[s.id], today()))) ids.add(s.id);
    });
    if (ids.size < 2) bank.skills.filter((s) => !(bySkill[s.id] || []).length).slice(0, 4).forEach((s) => ids.add(s.id));
    if (!ids.size) bank.skills.forEach((s) => ids.add(s.id)); // كله قوي: امتحان عادي على كل الدروس
    return ids;
  }
  async function exam(kid, bankId, opts = {}) {
    const st = await settings();
    const bank = window.BANKS[bankId];
    const rv = await reviews();
    const d = await kidData(kid);
    d.exams = d.exams || [];
    const day = today();
    const recorded = await recordings();
    const hasEnglishVoice = await englishVoiceReady();
    // امتحان نقاط الضعف (19 ديسمبر، طلب بابا لأسلم): أسئلة من الدروس اللي دقته فيها أقل من 75% أو وحشها مستنيه، ولو مفيش فمن الدروس اللي لسه ماتقاسش
    const weakIds = opts.weak ? weakSkillIds(bank, d) : null;
    const pool = bank.questions.map((q) => effective(q, rv)).filter((q) => statusOf(q, rv) === "approved"
      && window.Session.playable(q, { hasEnglishVoice, recorded, files: window.WORD_VOICES }) && (!opts.skill || q.skill === opts.skill)
      && (!weakIds || weakIds.has(q.skill)));
    const back = () => (opts.skill ? lessons(kid, bankId) : subjectMenu(kid, bankId));
    if (!pool.length) return render(h("div", { class: "card stack" }, h("h2", {}, "مفيش أسئلة جاهزة للامتحان ده لسه"), h("button", { class: "btn", onclick: back }, "رجوع")));
    // نوزّع على المهارات بالتبادل عشان الامتحان يغطي كل الدروس، والمستوى بيبدأ متوسط ويعلى مع الصح
    const pick = adaptivePicker(pool, opts.skill ? 5 : kid === "rose" ? 10 : 15, d);
    const picked = { length: pick.size };
    const answers = [];
    const start = Date.now();
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const rx = reactionSession(bankId, kid);

    function ask(i) {
      if (i >= picked.length) return finish();
      const q = fewerChoices(kid, pick.get(i), d, pick.tier());
      const shownAt = Date.now();
      // بابا طلب ميم مع كل إجابة حتى في الامتحان: الميم بيقول صح ولا غلط، والإجابة الصح نفسها بتستنى لآخر الامتحان
      const go = (v) => {
        if (answers.length > i) return;
        const correct = E.checkAnswer(q, v);
        pick.report(correct);
        answers.push({ q, given: String(v), correct, ms: Date.now() - shownAt });
        document.querySelectorAll(".choice, .tile, .answer-input").forEach((b) => { b.disabled = true; });
        const r = rx.react({ event: correct ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: q.skill, response_ms: Date.now() - shownAt, guessable: guessable(q) });
        const slot = document.getElementById("exam-slot");
        Promise.all([showReaction(r, slot), new Promise((ok) => setTimeout(ok, 600))]).then(() => { if (slot && slot.isConnected) ask(i + 1); });
      };
      let body;
      if (q.form === "mcq") {
        body = h("div", { class: "choices" }, shuffle(q.choices).map((c) => h("button", { class: "choice" + (typeof c === "string" ? "" : " pic"), dir,
          onclick: () => go(choiceValue(c)) }, typeof c === "string" ? c : choiceVisual(c))));
      } else if (q.tiles) {
        body = h("div", { class: "tiles" }, shuffle(q.tiles).map((t) => h("button", { class: "tile", onclick: () => go(t) }, t)));
      } else {
        const input = h("input", { class: "answer-input", dir: "auto", autocomplete: "off", "aria-label": "الإجابة" });
        const send = () => input.value.trim() && go(input.value);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
        body = h("div", { class: "row", style: "justify-content:center" }, input, h("button", { class: "btn", onclick: send }, "التالي"));
        setTimeout(() => input.focus(), 50);
      }
      render(h("div", { class: "topbar" }, h("span", {}, `📝 ${EXAM_NAME[bankId.split("-")[1]] || bank.subject}`), h("span", { class: "muted" }, `سؤال ${i + 1} من ${picked.length}`), muteButton(), memeButton()),
        h("div", { class: "card stack" },
          q.instruction ? h("div", { class: "muted", style: "text-align:center" }, q.instruction) : null,
          q.picture ? h("div", { class: "picture", "aria-hidden": "true" }, q.picture) : null,
          trLine(q), h("div", { class: "prompt", dir: q.say ? "ltr" : dir }, q.prompt), body, h("div", { class: "reaction-slot", id: "exam-slot" }),
          q.say ? h("div", { class: "tools" }, h("button", { class: "btn small", onclick: () => sayWord(q) }, "🔊 اسمع تاني")) : null));
      readLock(kid, q);
      if (q.say) setTimeout(() => sayWord(q), 250);
    }

    async function finish() {
      // الإجابات بتدخل محرك الوحوش زي التدريب: الغلط بيولّد وحش، والصح بيضرب الوحش المستحق
      for (const a of answers) {
        const first = !d.seen[a.q.id];
        d.seen[a.q.id] = (d.seen[a.q.id] || 0) + 1;
        const r = E.applyAnswer(d.states[a.q.skill] || E.newSkillState(a.q.skill),
          { questionId: a.q.id, form: a.q.form, correct: a.correct, hinted: false, day, firstTime: first, evidence: a.q.evidence, rules: bank.rules });
        wordNote(d, a.q, a.correct);
        d.states[a.q.skill] = r.state;
        d.coins += r.coins;
        d.attempts.push({ t: Date.now(), day, q: a.q.id, v: a.q.version, bank: bankId, exam: true, given: a.given, correct: a.correct, hinted: false, events: r.events, ms: a.ms });
      }
      const score = answers.filter((a) => a.correct).length;
      const spent = Math.round((Date.now() - start) / 1000);
      d.seconds[day] = (d.seconds[day] || 0) + spent;
      d.exams.push({ t: Date.now(), day, bank: bankId, skill: opts.skill || null, weak: !!opts.weak, score, total: answers.length, seconds: spent,
        wrong: answers.filter((a) => !a.correct).map((a) => a.q.id) });
      await saveKid(kid, d);
      const pct = Math.round((score / answers.length) * 100);
      const wrong = answers.filter((a) => !a.correct);
      render(h("div", { class: "card stack", style: "text-align:center" },
          h("div", { class: "monster" }, pct >= 90 ? "🏆" : pct >= 70 ? "🌟" : "💪"),
          h("h2", {}, `${score} من ${answers.length}`),
          h("p", {}, pct >= 90 ? "ممتاز! جاهز للامتحان." : pct >= 70 ? "كويس جدًا. راجع الغلطات تحت." : "محتاج مراجعة. الغلطات بقت وحوش في التدريب."),
          h("div", { class: "reaction-slot", id: "exam-end" }),
          h("div", { class: "row", style: "justify-content:center" },
            h("button", { class: "btn", onclick: () => exam(kid, bankId, opts) }, "امتحان تاني"),
            h("button", { class: "btn ghost", onclick: back }, "رجوع"))),
        wrong.length ? h("h3", {}, "الغلطات") : null,
        wrong.map((a) => h("div", { class: "card stack" },
          h("div", { dir, style: "font-weight:600" }, a.q.prompt),
          h("div", {}, "إجابتك: ", h("b", { dir }, a.given), " — الصح: ", h("b", { dir }, a.q.answer)),
          h("div", { class: "muted", dir }, a.q.explain),
          a.q.wp ? h("button", { class: "btn small glow", onclick: () => wordsPlay(kid, bankId, [window.WORDLIB[a.q.wp]], "learn") }, "🎬 شوف الكلمة تاني") : null,
          a.q.page ? pageButton(bankId, a.q.pageBook || "ass", a.q.page, "صفحة الكتاب") : null, lessonButton(bankId, a.q.skill))));
      // ميم النهاية: احتفال الزعيم لو 70% أو أكتر، وإلا ميم «يلا نكمّل»
      showReaction(rx.react(pct >= 70 ? { event: "ANSWER_CORRECT", boss_cleared: true } : { event: "HINT" }), document.getElementById("exam-end"));
    }
    ask(0);
  }

  // امتحانات حقيقية (20 ديسمبر، طلب بابا لدراسات أسلم): «آخر السنة» و«على الوقت».
  // تايمر بيعدّ تنازلي، تخطّي، علامة 🔖 للمراجعة، والإجابة بتتحفظ وتتغيّر، ومفيش تصحيح غير بعد التسليم زي الورقة بالظبط.
  async function realExam(kid, bankId, opts = {}) {
    const bank = window.BANKS[bankId];
    const rv = await reviews();
    const d = await kidData(kid);
    d.exams = d.exams || [];
    const day = today();
    const recorded = await recordings();
    const hasEnglishVoice = await englishVoiceReady();
    const back = () => subjectMenu(kid, bankId);
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const pool = bank.questions.map((q) => effective(q, rv)).filter((q) => statusOf(q, rv) === "approved" && !q.wp
      && window.Session.playable(q, { hasEnglishVoice, recorded, files: window.WORD_VOICES }));
    // «وحش الوحوش»: كل سؤال أسلم غلط فيه قبل كده (من سجل المحاولات) + أسئلة النموذج الاسترشادي، الغلطان دلوقتي الأول
    if (opts.mode === "monster") {
      const wrongCount = {}, lastOk = {};
      (d.attempts || []).forEach((a) => { if (a.bank !== bankId || !a.q) return; lastOk[a.q] = a.correct !== false; if (a.correct === false) wrongCount[a.q] = (wrongCount[a.q] || 0) + 1; });
      const mine = pool.filter((q) => wrongCount[q.id] && q.skill !== MONSTER_SAMPLE_SKILL);
      mine.sort((a, b) => (Number(lastOk[a.id] !== false) - Number(lastOk[b.id] !== false)) || ((wrongCount[b.id] || 0) - (wrongCount[a.id] || 0)));
      pool.length = 0; mine.forEach((q) => pool.push(q));
    }
    // «النموذج الجديد»: أسئلة النموذج الاسترشادي بس، بترتيبها زي الورقة
    if (opts.mode === "sample") { const mine = pool.filter((q) => q.skill === MONSTER_SAMPLE_SKILL); pool.length = 0; mine.forEach((q) => pool.push(q)); }
    const n = Math.min(opts.n || 30, pool.length);
    if (n < 5) return render(h("div", { class: "card stack" }, h("h2", {}, "أسئلة المادة دي قليلة على الامتحان ده"), h("button", { class: "btn", onclick: back }, "رجوع")));
    const order = Object.fromEntries(bank.skills.map((s, k) => [s.id, k]));
    const unitOf = Object.fromEntries(bank.skills.map((s) => [s.id, s.unit || ""]));
    // توزيع بالتبادل على كل الدروس عشان الامتحان يغطي المنهج كله
    const bySkill = {};
    shuffle(pool).forEach((q) => { (bySkill[q.skill] = bySkill[q.skill] || []).push(q); });
    const lists = bank.skills.map((s) => bySkill[s.id] || []).filter((l) => l.length);
    const chosen = [];
    if (opts.mode === "monster" || opts.mode === "sample") pool.slice(0, n).forEach((q) => chosen.push(q));
    else for (let r = 0; chosen.length < n; r++) {
      let any = false;
      for (const l of lists) { if (l[r]) { any = true; chosen.push(l[r]); if (chosen.length >= n) break; } }
      if (!any) break;
    }
    const sorted = opts.mode === "final" ? chosen.sort((a, b) => order[a.skill] - order[b.skill]) : opts.mode === "sample" ? chosen : shuffle(chosen);
    const items = sorted.map((q) => ({ q, ans: null, skipped: false, marked: false }));
    const total = (opts.minutes || 45) * 60;
    const startAt = Date.now();
    let finished = false;
    let cur = 0;
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    const left = () => Math.max(0, total - Math.round((Date.now() - startAt) / 1000));
    const tick = setInterval(() => {
      const live = document.getElementById("rx-live");
      if (finished || !live) { clearInterval(tick); return; }
      const l = left();
      const el = document.getElementById("rx-time");
      if (el) { el.textContent = `⏱️ ${fmt(l)}`; el.style.color = l <= 60 ? "#dc2626" : ""; }
      if (l <= 0) { clearInterval(tick); submit(true); }
    }, 1000);
    const state = (it) => (it.ans !== null ? "ans" : it.skipped ? "skip" : "none");
    const topbar = (extra) => h("div", { class: "topbar", id: "rx-live" },
      h("span", {}, opts.title), extra || null, h("span", { id: "rx-time", style: "font-weight:800" }, `⏱️ ${fmt(left())}`));

    function navigator(active) {
      const bg = { ans: "#d1fae5", skip: "#fecaca", none: "#f3f4f6" };
      return h("div", { class: "row", style: "justify-content:center;gap:4px;flex-wrap:wrap" }, items.map((it, i) =>
        h("button", { class: "btn small ghost", title: it.marked ? "عليه علامة مراجعة" : "",
          style: `min-width:38px;padding:4px 6px;background:${bg[state(it)]};${i === active ? "outline:3px solid #6c4ce0;" : ""}`,
          onclick: () => draw(i) }, `${it.marked ? "🔖" : ""}${i + 1}`)));
    }

    function draw(i) {
      if (finished) return;
      cur = i;
      const it = items[i];
      const q = it.q;
      const pick = (v) => { it.ans = String(v); it.skipped = false; draw(i); };
      let body;
      if (q.form === "mcq") {
        body = h("div", { class: "choices" }, q.choices.map((c) => {
          const v = choiceValue(c);
          return h("button", { class: "choice" + (typeof c === "string" ? "" : " pic"), dir,
            style: it.ans === String(v) ? "outline:4px solid #6c4ce0;background:#ede9fe" : "", onclick: () => pick(v) }, typeof c === "string" ? c : choiceVisual(c));
        }));
      } else if (q.tiles) {
        body = h("div", { class: "tiles" }, q.tiles.map((t) => h("button", { class: "tile", style: it.ans === String(t) ? "outline:4px solid #6c4ce0;background:#ede9fe" : "", onclick: () => pick(t) }, t)));
      } else {
        const input = h("input", { class: "answer-input", dir: "auto", autocomplete: "off", "aria-label": "الإجابة", value: it.ans || "" });
        const save = () => { if (input.value.trim()) pick(input.value); };
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
        body = h("div", { class: "row", style: "justify-content:center" }, input, h("button", { class: "btn", onclick: save }, "💾 احفظ الإجابة"));
      }
      const next = () => { if (i < items.length - 1) draw(i + 1); else review(); };
      render(topbar(h("span", { class: "muted" }, `سؤال ${i + 1} من ${items.length}`)),
        h("div", { class: "card stack" }, navigator(i),
          q.picture ? h("div", { class: "picture", "aria-hidden": "true" }, q.picture) : null,
          h("div", { class: "prompt", dir }, q.prompt), body,
          it.ans !== null ? h("div", { class: "muted", style: "text-align:center" }, "✅ إجابتك اتحفظت، تقدر تغيّرها لحد التسليم") : null,
          h("div", { class: "row", style: "justify-content:center" },
            i > 0 ? h("button", { class: "btn ghost", onclick: () => draw(i - 1) }, "◀ اللي قبله") : null,
            h("button", { class: "btn ghost", onclick: () => { if (it.ans === null) it.skipped = true; next(); } }, it.ans === null ? "⏭ تخطّي" : "التالي ▶"),
            h("button", { class: "btn ghost", onclick: () => { it.marked = !it.marked; draw(i); } }, it.marked ? "🔖 شيل العلامة" : "🔖 علّم للمراجعة")),
          h("button", { class: "btn", style: "width:100%", onclick: review }, "✅ خلّصت، راجع وسلّم")));
    }

    function review() {
      if (finished) return;
      const none = items.filter((it) => it.ans === null).length;
      const marked = items.filter((it) => it.marked).length;
      render(topbar(),
        h("div", { class: "card stack", style: "text-align:center" },
          h("h2", {}, "📋 مراجعة قبل التسليم"),
          h("p", {}, `جاوبت ${items.length - none} من ${items.length}`),
          none ? h("p", { style: "color:#dc2626;font-weight:700" }, `⚠️ لسه ${none} سؤال من غير إجابة (الأحمر)`) : h("p", {}, "🎉 جاوبت على كل الأسئلة"),
          marked ? h("p", {}, `🔖 ${marked} سؤال عليهم علامة مراجعة`) : null,
          navigator(-1),
          h("div", { class: "row", style: "justify-content:center" },
            h("button", { class: "btn ghost", onclick: () => draw(Math.max(0, items.findIndex((it) => it.ans === null))) }, none ? "ارجع للأسئلة الناقصة" : "ارجع أراجع"),
            h("button", { class: "btn glow", onclick: () => submit(false) }, "📨 سلّم الامتحان"))));
    }

    async function submit(timeUp) {
      if (finished) return;
      finished = true;
      clearInterval(tick);
      const spent = Math.min(total, Math.round((Date.now() - startAt) / 1000));
      const rows = items.map((it) => ({ q: it.q, given: it.ans, correct: it.ans !== null && E.checkAnswer(it.q, it.ans) }));
      for (const a of rows.filter((r) => r.given !== null)) {
        const first = !d.seen[a.q.id];
        d.seen[a.q.id] = (d.seen[a.q.id] || 0) + 1;
        const r = E.applyAnswer(d.states[a.q.skill] || E.newSkillState(a.q.skill),
          { questionId: a.q.id, form: a.q.form, correct: a.correct, hinted: false, day, firstTime: first, evidence: a.q.evidence, rules: bank.rules });
        d.states[a.q.skill] = r.state;
        d.coins += r.coins;
        d.attempts.push({ t: Date.now(), day, q: a.q.id, v: a.q.version, bank: bankId, exam: true, given: a.given, correct: a.correct, hinted: false, events: r.events, ms: null });
      }
      const score = rows.filter((r) => r.correct).length;
      d.seconds[day] = (d.seconds[day] || 0) + spent;
      d.exams.push({ t: Date.now(), day, bank: bankId, real: opts.mode, score, total: rows.length, seconds: spent, wrong: rows.filter((r) => !r.correct).map((r) => r.q.id) });
      await saveKid(kid, d);
      const pct = Math.round((score / rows.length) * 100);
      const units = {};
      rows.forEach((r) => { const u = unitOf[r.q.skill] || "—"; const x = units[u] || (units[u] = { r: 0, t: 0 }); x.t += 1; if (r.correct) x.r += 1; });
      const wrong = rows.filter((r) => !r.correct);
      render(h("div", { class: "card stack", style: "text-align:center" },
          h("div", { class: "monster" }, pct >= 90 ? "🏆" : pct >= 70 ? "🌟" : "💪"),
          h("h2", {}, `${score} من ${rows.length} — ${pct}%`),
          h("p", { class: "muted" }, `${timeUp ? "⏰ الوقت خلص وسلّمنا لك. " : ""}الوقت اللي خدته: ${fmt(spent)} من ${fmt(total)}`),
          h("p", {}, pct >= 90 ? "ممتاز! جاهز للامتحان الحقيقي." : pct >= 70 ? "كويس جدًا. راجع الغلطات تحت." : "محتاج مراجعة. الغلطات اتحوّلت لوحوش في التدريب."),
          h("ul", { style: "text-align:start" }, Object.entries(units).map(([u, x]) => h("li", {}, `${u}: ${x.r}/${x.t} (${Math.round((x.r / x.t) * 100)}%)`))),
          h("div", { class: "row", style: "justify-content:center" },
            h("button", { class: "btn", onclick: () => realExam(kid, bankId, opts) }, "امتحان تاني"),
            h("button", { class: "btn ghost", onclick: back }, "رجوع"))),
        wrong.length ? h("h3", {}, "الغلطات والأسئلة اللي ماتجاوبتش") : null,
        wrong.map((a) => h("div", { class: "card stack" },
          h("div", { dir, style: "font-weight:600" }, a.q.prompt),
          h("div", {}, a.given === null ? "ماجاوبتش — " : "إجابتك: ", a.given === null ? null : h("b", { dir }, a.given), a.given === null ? null : " — ", "الصح: ", h("b", { dir }, a.q.answer)),
          h("div", { class: "muted", dir }, a.q.explain),
          a.q.page ? pageButton(bankId, a.q.pageBook || "ass", a.q.page, "صفحة الكتاب") : null, lessonButton(bankId, a.q.skill))));
    }
    draw(0);
  }

  // «اعرف مستواك» (بابا، 11 نوفمبر): سلّم من 6 درجات بيبدأ من أسهل حاجة ويطلع لحد ما يعرف الولد آخره فين.
  // الدرجة = صعوبة السؤال (شكله وطوله) + مكانه في المنهج (الدروس الأولانية أسهل)، ومقسومة 6 أجزاء متساوية.
  // كل درجة: صحّين يطلّعوه، وغلطتين يوقّفوا السلّم، وآخر درجة عدّاها هي مستواه. الغلط بيولّد وحوش زي الامتحان.
  const LADDER = 6;
  async function ladder(kid, bankId) {
    const st = await settings();
    const bank = window.BANKS[bankId];
    const rv = await reviews();
    const d = await kidData(kid);
    d.ladders = d.ladders || [];
    const day = today();
    const recorded = await recordings();
    const hasEnglishVoice = await englishVoiceReady();
    const back = () => subjectMenu(kid, bankId);
    const pool = bank.questions.map((q) => effective(q, rv)).filter((q) => statusOf(q, rv) === "approved" && !q.wp // سلّم المستوى بيقيس الصعوبة بطول السؤال، فمابيدخلوش أسئلة الكلمات
      && window.Session.playable(q, { hasEnglishVoice, recorded, files: window.WORD_VOICES }));
    if (pool.length < LADDER * 3) return render(h("div", { class: "card stack" }, h("h2", {}, "المادة دي لسه أسئلتها قليلة على السلّم"), h("button", { class: "btn", onclick: back }, "رجوع")));
    const order = Object.fromEntries(bank.skills.map((s, k) => [s.id, k / Math.max(1, bank.skills.length - 1)]));
    const sorted = shuffle(pool).sort((a, b) => baseDifficulty(a) + order[a.skill] - (baseDifficulty(b) + order[b.skill]));
    const rungs = Array.from({ length: LADDER }, (_, r) => shuffle(sorted.slice(Math.floor((r * sorted.length) / LADDER), Math.floor(((r + 1) * sorted.length) / LADDER))));
    const answers = [];
    const start = Date.now();
    const dir = bank.lang === "en" ? "ltr" : "rtl";
    const rx = reactionSession(bankId, kid);
    let rung = 0;
    let ok = 0;
    let bad = 0;
    let top = 0; // عدد الدرجات اللي عدّاها

    // سؤال من الدرجة، ونحاول مانكررش نفس الدرس ورا بعض
    function nextQ() {
      const l = rungs[rung];
      const last = answers.length ? answers[answers.length - 1].q.skill : null;
      const k = Math.max(0, l.findIndex((q) => q.skill !== last));
      return l.splice(k, 1)[0];
    }
    function ask() {
      const q = nextQ();
      const shownAt = Date.now();
      let done = false;
      const go = (v) => {
        if (done) return;
        done = true;
        const correct = E.checkAnswer(q, v);
        answers.push({ q, given: String(v), correct, ms: Date.now() - shownAt, rung: rung + 1 });
        if (correct) ok += 1; else bad += 1;
        document.querySelectorAll(".choice, .tile, .answer-input").forEach((b) => { b.disabled = true; });
        let finished = false;
        if (ok >= 2) { top = rung + 1; rung += 1; ok = 0; bad = 0; finished = rung >= LADDER; }
        else if (bad >= 2) finished = true;
        else if (!rungs[rung].length) finished = true; // الدرجة خلصت أسئلتها من غير حكم: نوقف عند اللي عدّاه
        const r = rx.react({ event: correct ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: q.skill, response_ms: Date.now() - shownAt, guessable: guessable(q) });
        const slot = document.getElementById("ladder-slot");
        Promise.all([showReaction(r, slot), new Promise((res) => setTimeout(res, 600))]).then(() => { if (slot && slot.isConnected) (finished ? finish() : ask()); });
      };
      const steps = h("div", { class: "ladder", "aria-label": `درجة ${rung + 1} من ${LADDER}` },
        Array.from({ length: LADDER }, (_, k) => h("span", { class: k < rung ? "done" : k === rung ? "now" : "" }, k < rung ? "✓" : String(k + 1))).reverse());
      render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: back }, "↩ خروج"),
          h("span", {}, `🧗 اعرف مستواك — ${bank.subject}`), h("span", { class: "muted" }, `درجة ${rung + 1} من ${LADDER}`), muteButton(), memeButton()),
        h("div", { class: "card stack" }, steps,
          q.instruction ? h("div", { class: "muted", style: "text-align:center" }, q.instruction) : null,
          q.picture ? h("div", { class: "picture", "aria-hidden": "true" }, q.picture) : null,
          trLine(q), h("div", { class: "prompt", dir: q.say ? "ltr" : dir }, q.prompt), answerArea(q, dir, go), h("div", { class: "reaction-slot", id: "ladder-slot" }),
          q.say ? h("div", { class: "tools" }, h("button", { class: "btn small", onclick: () => sayWord(q) }, "🔊 اسمع تاني")) : null));
      readLock(kid, q);
      if (q.say) setTimeout(() => sayWord(q), 250);
    }

    async function finish() {
      for (const a of answers) {
        const first = !d.seen[a.q.id];
        d.seen[a.q.id] = (d.seen[a.q.id] || 0) + 1;
        const r = E.applyAnswer(d.states[a.q.skill] || E.newSkillState(a.q.skill),
          { questionId: a.q.id, form: a.q.form, correct: a.correct, hinted: false, day, firstTime: first, evidence: a.q.evidence, rules: bank.rules });
        d.states[a.q.skill] = r.state;
        d.coins += r.coins;
        d.attempts.push({ t: Date.now(), day, q: a.q.id, v: a.q.version, bank: bankId, ladder: a.rung, given: a.given, correct: a.correct, hinted: false, events: r.events, ms: a.ms });
      }
      const wrong = answers.filter((a) => !a.correct);
      const weakSkills = [...new Set(wrong.map((a) => a.q.skill))];
      const spent = Math.round((Date.now() - start) / 1000);
      d.seconds[day] = (d.seconds[day] || 0) + spent;
      d.ladders.push({ t: Date.now(), day, bank: bankId, top, of: LADDER, asked: answers.length, weak: weakSkills });
      await saveKid(kid, d);
      const skillName = (id) => (bank.skills.find((s) => s.id === id) || {}).name || id;
      const prev = d.ladders.filter((l) => l.bank === bankId).slice(-2, -1)[0];
      render(h("div", { class: "card stack", style: "text-align:center" },
          h("div", { class: "monster" }, top === LADDER ? "🏔️" : top >= 4 ? "🧗" : "🌱"),
          h("h2", {}, top === LADDER ? "وصلت لقمة السلّم! 🏆" : `وصلت لدرجة ${top} من ${LADDER}`),
          h("div", { class: "ladder big" }, Array.from({ length: LADDER }, (_, k) => h("span", { class: k < top ? "done" : "" }, k < top ? "✓" : String(k + 1))).reverse()),
          prev ? h("p", { class: "muted" }, prev.top < top ? `⬆️ طلعت ${top - prev.top} درجة عن آخر مرة!` : prev.top === top ? "نفس مستوى آخر مرة. كمّل تدريب وهتطلع." : `آخر مرة كنت درجة ${prev.top}. خد الشرح وجرّب تاني.`) : null,
          weakSkills.length ? h("p", {}, "💪 اللي محتاج تقوّيه: ", weakSkills.map(skillName).join("، ")) : null,
          h("div", { class: "reaction-slot", id: "ladder-end" }),
          h("div", { class: "row", style: "justify-content:center" },
            weakSkills[0] ? h("button", { class: "btn", onclick: () => level(kid, bankId, weakSkills[0]) }, "📖 اشرحلي وتدرّب") : null,
            h("button", { class: "btn ghost", onclick: () => ladder(kid, bankId) }, "🧗 السلّم تاني"),
            h("button", { class: "btn ghost", onclick: back }, "رجوع"))),
        wrong.length ? h("h3", {}, "الغلطات") : null,
        wrong.map((a) => h("div", { class: "card stack" },
          h("div", { dir, style: "font-weight:600" }, a.q.prompt),
          h("div", {}, "إجابتك: ", h("b", { dir }, a.given), " — الصح: ", h("b", { dir }, a.q.answer)),
          h("div", { class: "muted", dir }, a.q.explain), lessonButton(bankId, a.q.skill))));
      showReaction(rx.react(top >= 4 ? { event: "ANSWER_CORRECT", boss_cleared: true } : { event: "HINT" }), document.getElementById("ladder-end"));
    }
    ask();
  }

  // ── اللعب ──
  // preview = بابا بيجرّب الأسئلة بنفسه: المسودات بتظهر، ومفيش حاجة بتتحفظ ولا بتتحسب على الولد
  async function play(kid, bankId, opts = {}) {
    if (window.BANKS[bankId].quest) return questWorld(kid, bankId, opts);
    const preview = Boolean(opts.preview);
    const st = await settings();
    const bank = window.BANKS[bankId];
    const rv = await reviews();
    const d = preview ? Object.assign({ coins: 0, states: {}, seen: {}, seconds: {}, bankSeconds: {}, attempts: [] }) : await kidData(kid);
    d.bankSeconds = d.bankSeconds || {};
    const day = today();
    const back = preview ? () => parent("review", bankId) : home;
    const recorded = await recordings();
    const hasEnglishVoice = await englishVoiceReady();
    const usable = (q) => window.Session.playable(q, { hasEnglishVoice, recorded, files: window.WORD_VOICES });
    const okStatus = preview ? (s) => s !== "rejected" : (s) => s === "approved";
    const approved = new Set(bank.questions.filter((q) => okStatus(statusOf(q, rv)) && usable(q)).map((q) => q.id));
    const suspended = new Set(preview ? [] : bank.questions.filter((q) => ["suspended", "rejected"].includes(statusOf(q, rv))).map((q) => q.id));
    const byId = Object.fromEntries(bank.questions.map((q) => [q.id, effective(q, rv)]));
    let limit = preview ? Infinity : dailyLimit(st, kid);
    const notice = (title, text) => render(h("div", { class: "card stack" }, h("h2", {}, title), h("p", {}, text),
      h("button", { class: "btn", onclick: back }, "رجوع")));

    if (!approved.size) {
      if (bank.questions.some((q) => q.say) && !hasEnglishVoice && !recorded.size) {
        return notice("مفيش صوت إنجليزي على الجهاز ده 🔇", "بابا يسجّل نطق الكلمات بصوته من لوحة الاعتماد، أو يسطّب صوت إنجليزي في ويندوز.");
      }
      return notice("لسه بابا ماعتمدش الأسئلة 🙂", "أول ما بابا يراجع الأسئلة من لوحته، الوحوش هتصحى.");
    }
    if (!preview && (d.seconds[day] || 0) >= limit) return sleeping(kid);

    // قاعدة وقت الإنجليزي (قرار المجلس): وحوش المادة الأساسية المستحقة الأول، وبعدين من الباقي بحد أقصى
    if (!preview && bank.timeRule && st.enabled[bank.timeRule.after] !== false) {
      const main = window.BANKS[bank.timeRule.after];
      const arabicDue = main.skills.filter((sk) => d.states[sk.id] && E.isDue(d.states[sk.id], day)).length;
      const rule = window.Session.englishAllowed({ arabicDue, secondsToday: d.seconds[day] || 0,
        englishSecondsToday: (d.bankSeconds[day] || {})[bankId] || 0, limitSeconds: limit, cap: NO_SLEEP ? Infinity : bank.timeRule.capMinutes * 60 });
      if (!rule.ok) {
        return rule.reason === "arabic-first"
          ? notice(`خلّصي وحوش ${main.subject} الأول 🙂`, "فيه وحوش مستنياكي هناك. بعدها تعالي هنا.")
          : notice("وقت الإنجليزي خلص النهارده 😴", "الوحوش نامت، تعالي بكرة.");
      }
      limit = (d.seconds[day] || 0) + rule.remaining; // الجلسة دي تقف عند نصيب الإنجليزي
    }

    const queue = E.pickSession({ questions: Object.values(byId), skills: bank.skills.map((s) => s.id), states: d.states,
      approved, suspended, seen: d.seen, day, max: preview ? approved.size : st.sessionMax[kid], maxSkills: preview ? 99 : st.maxSkills[kid] });
    if (!queue.length) return notice("خلّصت كل اللي عندك النهارده 🎉", "الوحوش هتصحى في ميعادها. تعالى بكرة.");

    let i = 0;
    let sessionStart = Date.now();
    const rx = reactionSession(bankId, kid);
    const timer = setInterval(() => {
      const bar = document.getElementById("timebar");
      if (bar && limit !== Infinity) bar.style.width = Math.min(100, (((d.seconds[day] || 0) + (Date.now() - sessionStart) / 1000) / limit) * 100) + "%";
    }, 1000);

    async function flushTime() {
      const spent = Math.round((Date.now() - sessionStart) / 1000);
      d.seconds[day] = (d.seconds[day] || 0) + spent;
      d.bankSeconds[day] = Object.assign({}, d.bankSeconds[day], { [bankId]: ((d.bankSeconds[day] || {})[bankId] || 0) + spent });
      sessionStart = Date.now();
      if (!preview) await saveKid(kid, d);
    }
    async function leave() { clearInterval(timer); await flushTime(); back(); }

    function header() {
      return h("div", { class: "topbar" },
        h("button", { class: "btn ghost small", onclick: leave }, "↩ خروج"),
        h("span", {}, `${AVATAR[kid]} ${st.names[kid]}`),
        h("div", { class: "timebar", title: "وقت النهارده" }, h("div", { id: "timebar" })),
        h("span", { class: "coins" }, `🪙 ${d.coins}`), memeButton());
    }

    const speak = (text, lang = bank.lang) => speakText(text, lang);

    function monsterFace(q) {
      const s = d.states[q.skill];
      if (!s || s.status === "none") return "🥚";
      if (s.status === "zombie") return MONSTER.zombie;
      if (s.status === "locked") return MONSTER.locked;
      const faces = MONSTER.alive;
      return faces[bank.skills.findIndex((k) => k.id === q.skill) % faces.length];
    }

    function showQuestion() {
      if (i >= queue.length) return finish();
      const q = byId[queue[i]];
      let hinted = false;
      const shownAt = Date.now();
      const lang = bank.lang === "en" ? "ltr" : "rtl";
      const monster = h("div", { class: "monster", id: "monster" }, monsterFace(q));
      const s = d.states[q.skill];
      const size = s && s.status !== "locked" ? s.size : 0;
      if (size > 1) monster.style.transform = `scale(${Math.min(1 + size * 0.15, 1.8)})`;
      const area = h("div", { class: "stack" });
      const feedback = h("div");

      if (q.picture) area.append(h("div", { class: "picture", "aria-hidden": "true" }, q.picture));
      if (q.swatch) area.append(h("div", { class: "row", style: "justify-content:center" }, h("span", { class: "swatch big", style: `background:${q.swatch}` })));
      if (q.form === "mcq") {
        const faces = ["👾", "👻", "🤖", "👽"];
        area.append(h("div", { class: "choices" }, shuffle(q.choices).map((c, k) => {
          const value = choiceValue(c);
          // اختيار بصورة: الكلمة مش مكتوبة، عشان الطفلة تسمع وتختار
          const body = typeof c === "string" ? [h("span", { class: "face" }, faces[k % faces.length]), c] : [choiceVisual(c)];
          return h("button", { class: "choice" + (typeof c === "string" ? "" : " pic"), dir: lang, "data-value": value,
            "aria-label": typeof c === "string" ? null : `اختيار ${k + 1}`, onclick: (ev) => answer(value, ev.currentTarget) }, body);
        })));
      } else if (q.tiles) {
        area.append(h("div", { class: "tiles" }, shuffle(q.tiles).map((t) =>
          h("button", { class: "tile", "data-value": t, onclick: (ev) => answer(t, ev.currentTarget) }, t))));
      } else {
        const input = h("input", { class: "answer-input", dir: "ltr", inputmode: "decimal", autocomplete: "off", "aria-label": "الإجابة" });
        const go = () => input.value.trim() && answer(input.value, input);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
        area.append(h("div", { class: "row", style: "justify-content:center" }, input, h("button", { class: "btn", onclick: go }, "💥 اضرب")));
        setTimeout(() => input.focus(), 50);
      }

      // إعادة سماع الكلمة مش تلميح (قرار المجلس)
      const tools = h("div", { class: "tools" },
        q.say ? h("button", { class: "btn small", onclick: () => sayWord(q) }, "🔊 اسمعي تاني")
          : bank.lang === "ar" ? h("button", { class: "btn ghost small", onclick: () => speak(q.prompt) }, "🔊 اسمع السؤال") : null,
        noHints(kid) ? null : h("button", { class: "btn ghost small", onclick: (ev) => {
          hinted = true; ev.currentTarget.disabled = true;
          const slot = h("div", { class: "reaction-slot" });
          feedback.replaceChildren(h("div", { class: "feedback", dir: lang }, "💡 ", q.explain), slot);
          showReaction(rx.react({ event: "HINT", ku: q.skill }), slot);
        } }, "💡 تلميح"),
        h("button", { class: "btn ghost small", onclick: () => flag(q) }, "🚩 السؤال ده فيه مشكلة"));

      render(header(), h("div", { class: "card stack" },
        h("div", { class: "muted" }, `${i + 1} من ${queue.length} — ${bank.skills.find((k) => k.id === q.skill).name}`),
        monster, q.instruction ? h("div", { class: "muted", style: "text-align:center" }, q.instruction) : null,
        trLine(q), h("div", { class: "prompt", dir: q.say ? "ltr" : lang }, q.prompt), area, feedback, tools));
      readLock(kid, q);
      // التعليمات بصوت عربي، وبعدها الكلمة بالإنجليزي (قرار المجلس)
      if (q.say) setTimeout(() => sayInstruction(q, () => sayWord(q)), 250);
      else if (bank.lang === "ar") speak(q.prompt);

      let done = false;
      async function answer(given, el) {
        if (done) return;
        done = true;
        const correct = E.checkAnswer(q, given);
        const first = !d.seen[q.id];
        d.seen[q.id] = (d.seen[q.id] || 0) + 1;
        const before = d.states[q.skill] || E.newSkillState(q.skill);
        const r = E.applyAnswer(before, { questionId: q.id, form: q.form, correct, hinted, day, firstTime: first });
        wordNote(d, q, correct);
        d.states[q.skill] = r.state;
        d.coins += r.coins;
        d.attempts.push({ t: Date.now(), day, q: q.id, v: q.version, given: String(given), correct, hinted, events: r.events, ms: Date.now() - shownAt });
        if (el && el.classList) el.classList.add(correct ? "right" : "wrong");
        document.querySelectorAll(".choice, .tile").forEach((b) => { b.disabled = true; if (E.checkAnswer(q, b.dataset.value)) b.classList.add("right"); });
        const reaction = rx.react({ event: correct ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: q.skill, response_ms: Date.now() - shownAt, hint_used: hinted, guessable: guessable(q) });
        const m = document.getElementById("monster");
        if (correct) { m.classList.add("hit"); if (r.events.includes("killed")) m.textContent = MONSTER.locked; }
        else m.textContent = r.state.status === "zombie" ? MONSTER.zombie : MONSTER.alive[0];

        // غلطة: سؤال تاني من نفس المهارة بعد سؤالين، عشان الرجوع في نفس الجلسة
        if (!correct && !r.state.needsParent) {
          const other = Object.values(byId).find((x) => x.skill === q.skill && x.id !== q.id && approved.has(x.id)
            && !suspended.has(x.id) && !queue.slice(i + 1).includes(x.id));
          if (other) queue.splice(Math.min(i + 3, queue.length), 0, other.id);
        }
        const msg = correct
          ? h("div", { class: "feedback good" }, "💥 ", messageFor(r.events, true), r.coins ? `  +${r.coins} 🪙` : "")
          : h("div", { class: "feedback bad stack" },
              h("div", {}, r.events.includes("born") ? "اتولد وحش جديد 😅" : r.events.includes("zombie") ? "الوحش رجع زومبي 🧟" : "الوحش كبر شوية 😅",
                " الإجابة الصح: ", h("b", { dir: lang }, q.answer)),
              h("div", { dir: lang }, q.explain),
              lessonButton(bankId, q.skill),
              r.state.needsParent ? h("div", {}, "🙋 الوحش ده هيستنى بابا يشرحه معاك.") : null);
        const slot = h("div", { class: "reaction-slot" });
        feedback.replaceChildren(slot, msg, h("div", { class: "row", style: "justify-content:center;margin-top:12px" },
          h("button", { class: "btn", onclick: next }, "التالي ←")));
        showReaction(reaction, slot);
        await flushTime();
      }
      async function next() {
        i += 1;
        if ((d.seconds[day] || 0) >= limit) { clearInterval(timer); return sleeping(kid); }
        showQuestion();
      }
      async function flag(qq) {
        const rvNow = await reviews();
        rvNow[qq.id] = Object.assign({}, rvNow[qq.id], { status: "suspended", flaggedByKid: true, flaggedAt: Date.now() });
        await S.set("review", rvNow);
        suspended.add(qq.id);
        d.attempts.push({ t: Date.now(), day, q: qq.id, v: qq.version, flagged: true });
        await flushTime();
        feedback.replaceChildren(h("div", { class: "feedback" }, "🚩 شكرًا! بابا هيراجع السؤال ده. مش هيتحسب عليك ولا ليك."),
          h("div", { class: "row", style: "justify-content:center;margin-top:12px" }, h("button", { class: "btn", onclick: next }, "التالي ←")));
        done = true;
      }
    }

    function messageFor(events, ok) {
      if (events.includes("killed")) return "قفلت الوحش! 🪦 هنطمن عليه بعد شهر.";
      if (events.includes("patrol-ok")) return "الوحش لسه مقفول 💪";
      if (events.includes("hit")) return "ضربة! الوحش بيضعف.";
      if (events.includes("hinted-no-progress")) return "صح، بس بالتلميح، فالوحش ماضعفش المرة دي.";
      return ok ? "صح!" : "";
    }

    async function finish() {
      clearInterval(timer);
      await flushTime();
      const alive = Object.values(d.states).filter((s) => s.status === "alive" || s.status === "zombie").length;
      render(h("div", { class: "card stack" }, h("h2", {}, preview ? "خلصت التجربة 👍 (ماتحسبش حاجة)" : "خلصت جلسة النهارده 👏"),
        h("p", {}, `معاك 🪙 ${d.coins}. ${alive ? `فيه ${alive} وحش هيرجعلك في ميعاده.` : "مفيش وحوش دلوقتي!"}`),
        h("button", { class: "btn", onclick: back }, "رجوع")));
    }

    showQuestion();
  }

  function sleeping(kid) {
    render(h("div", { class: "card stack", style: "text-align:center" },
      h("div", { class: "monster" }, "😴"), h("h2", {}, "الوحوش نامت، تعالى بكرة"),
      h("p", { class: "muted" }, "وقت النهارده خلص. المذاكرة شوية كل يوم أحسن من كتير مرة واحدة."),
      h("button", { class: "btn", onclick: home }, "رجوع")));
  }

  // ── عالم المهام (قرار مجلس الدمج + SCHOOLBOOK QUEST ENGINE) ──
  // المهمة الجاية بتتفتح لما اللي قبلها «تتعدّى» (¾ مراحل الإنتاج صح من غير تلميح)، مش بحالة الوحش:
  // الوحش بيتولد من الغلط بس، فالطفل اللي بيجاوب كله صح كان هيفضل العالم مقفول عليه.
  const MOVES = ["اعمل 10 نطّات زي البلشون 🪶", "جدّف بإيديك 10 مرات زي المراكب ⛵", "اقف على رجل واحدة وعدّ لـ 10 زي البشاروش 🦩"];
  const FORM_LABEL = { mcq: "اختيار", build: "ابني العدد", pay: "ادفع بالظبط", order: "رتّب" };

  async function questWorld(kid, bankId, opts = {}) {
    const preview = Boolean(opts.preview);
    const M = window.Mechanics;
    const st = await settings();
    const bank = window.BANKS[bankId];
    const rv = await reviews();
    // في التجربة التقدّم بيتحفظ في الذاكرة بس، عشان بابا يقدر يلف العالم كله
    const d = preview ? { coins: 0, states: {}, seen: {}, seconds: {}, bankSeconds: {}, attempts: [] } : await kidData(kid);
    d.bankSeconds = d.bankSeconds || {};
    d.quest = d.quest || {};
    const qs = d.quest[bankId] = d.quest[bankId] || { cleared: {}, bossWon: false };
    const day = today();
    const rx = reactionSession(bankId, kid);
    const back = preview ? () => parent("review", bankId) : home;
    const okStatus = preview ? (s) => s !== "rejected" : (s) => s === "approved";
    const byId = Object.fromEntries(bank.questions.map((q) => [q.id, effective(q, rv)]));
    const approved = new Set(bank.questions.filter((q) => okStatus(statusOf(q, rv))).map((q) => q.id));
    const limit = preview ? Infinity : dailyLimit(st, kid);
    const skillOf = (id) => bank.skills.find((s) => s.id === id);
    let sessionStart = Date.now();
    let consecutiveWrong = 0;

    async function flushTime() {
      const spent = Math.round((Date.now() - sessionStart) / 1000);
      d.seconds[day] = (d.seconds[day] || 0) + spent;
      d.bankSeconds[day] = Object.assign({}, d.bankSeconds[day], { [bankId]: ((d.bankSeconds[day] || {})[bankId] || 0) + spent });
      sessionStart = Date.now();
      if (!preview) await saveKid(kid, d);
    }
    const timeUp = () => (d.seconds[day] || 0) + (Date.now() - sessionStart) / 1000 >= limit;
    async function sleepNow() { await flushTime(); sleeping(kid); }

    function header(onExit) {
      return h("div", { class: "topbar" },
        h("button", { class: "btn ghost small", onclick: async () => { await flushTime(); onExit(); } }, "↩ خروج"),
        h("span", {}, `${AVATAR[kid]} ${st.names[kid]}${preview ? " (تجربة بابا)" : ""}`),
        h("span", { class: "coins" }, `🪙 ${d.coins}`));
    }

    if (!approved.size) {
      return render(h("div", { class: "card stack" }, h("h2", {}, "لسه بابا ماعتمدش مهمات العالم ده 🙂"),
        h("button", { class: "btn", onclick: back }, "رجوع")));
    }
    if (!preview && (d.seconds[day] || 0) >= limit) return sleeping(kid);

    function map() {
      if (timeUp()) return sleepNow();
      const playable = (ids) => ids.filter((id) => approved.has(id));
      const due = bank.skills.filter((s) => d.states[s.id] && E.isDue(d.states[s.id], day)).map((s) => s.id);
      const birds = bank.skills.filter((s) => d.states[s.id] && d.states[s.id].status === "locked");
      const node = (icon, title, state, onclick) => h("button", {
        class: "card kid quest-node " + state, disabled: state === "fog" || state === "wait", onclick,
        "aria-label": state === "fog" ? "مهمة لسه في الضباب" : title },
        h("span", { class: "avatar" }, state === "fog" ? "🌫️" : icon),
        h("span", { class: "name block" }, state === "fog" ? "؟؟؟" : title),
        h("span", { class: "muted block" }, { fog: "لسه في الضباب", wait: "مستنية بابا يعتمدها", open: "يلا! ▶", done: "✓ اتعدّت (تقدر تلعبها تاني)" }[state]));
      const mastery = Object.fromEntries(bank.skills.map((s) => [s.id, E.masteryOf(d.states[s.id])]));
      const gates = M.questOpen(bank, qs.cleared, mastery);
      const nodes = bank.missions.map((m) => {
        const state = !gates.open.has(m.id) ? "fog" : !playable(m.rounds).length ? "wait" : qs.cleared[m.id] ? "done" : "open";
        return node(m.icon, m.title, state, () => runRounds(playable(m.rounds), { mission: m }));
      });
      const bossState = !gates.boss ? "fog" : playable(bank.boss.stages).length < bank.boss.stages.length ? "wait" : qs.bossWon ? "done" : "open";
      nodes.push(node(bank.boss.icon, "الزعيم: " + bank.boss.title, bossState, () => runRounds(bank.boss.stages, { boss: true })));
      render(header(back),
        h("h1", {}, `${bank.icon} ${bank.subject}`),
        due.length ? h("button", { class: "btn", onclick: () => memory(due) }, `🧭 بعثة ذاكرة: ${due.length} وحش رجعلك`) : null,
        h("div", { class: "kids quest-map" }, nodes),
        h("div", { class: "card stack" }, h("h3", {}, "🦩 محمية الطيور"),
          birds.length ? birds.map((s) => h("div", {}, "🦩 ", s.name))
            : h("p", { class: "muted" }, "كل وحش تقفله بيتحول لطائر ويعيش هنا.")));
    }

    function memory(due) {
      const ids = E.pickSession({ questions: Object.values(byId), skills: due, states: d.states, approved, suspended: new Set(),
        seen: d.seen, day, max: due.length, maxSkills: due.length });
      runRounds(ids, { memory: true });
    }

    function runRounds(ids, ctx) {
      let k = 0;
      let prodRight = 0;
      let allRight = true;
      const prodTotal = ids.filter((id) => byId[id].evidence === "production").length;
      const icon = ctx.mission ? ctx.mission.icon : ctx.boss ? bank.boss.icon : "🧭";
      const story = ctx.mission ? ctx.mission.story : ctx.boss ? bank.boss.story : "الوحوش اللي غلطت فيها قبل كده رجعت. لسه فاكر؟";
      render(header(map), h("div", { class: "card stack", style: "text-align:center" },
        h("div", { class: "monster" }, icon), h("p", { class: "prompt" }, story),
        h("button", { class: "btn", onclick: step }, "يلا نبدأ ▶")));

      function step() {
        if (k >= ids.length) return end();
        if (timeUp()) return sleepNow();
        round(byId[ids[k]], `${k + 1} من ${ids.length}`, icon, (correct, hinted) => {
          if (!correct || hinted) allRight = false;
          else if (byId[ids[k]].evidence === "production") prodRight += 1;
          k += 1;
          step();
        });
      }
      async function end() {
        let title = "خلصت البعثة 👏";
        let text = "الوحوش هترجعلك في ميعادها.";
        let move = null;
        if (ctx.mission) {
          const need = Math.ceil(prodTotal * 0.75);
          if (prodTotal && prodRight >= need) {
            qs.cleared[ctx.mission.id] = true;
            title = `🎉 عدّيت «${ctx.mission.title}»!`;
            text = ctx.mission === bank.missions[0] ? "اتفتح مكانين على الخريطة، اختار إنت هتروح فين." : "ارجع للخريطة وشوف إيه اللي اتفتح.";
            move = MOVES[bank.missions.indexOf(ctx.mission) % MOVES.length];
          } else {
            title = "قربت! 💪";
            text = `محتاج ${need} صح من ${prodTotal} عشان تعدّي، وإنت جبت ${prodRight}. جرّب تاني.`;
          }
        } else if (ctx.boss) {
          if (allRight) { qs.bossWon = true; title = "🌉 عبرت البحيرة! كسبت الزعيم"; text = "الوحدة الأولى خلصت. الوحوش هتطمّن عليك في ميعادها."; }
          else { title = "الجسر لسه محتاج مفتاح 🔑"; text = "الزعيم محتاج التلات مفاتيح صح من غير تلميح. جرّب تاني."; }
        }
        await flushTime();
        render(header(map), h("div", { class: "card stack", style: "text-align:center" },
          h("h2", {}, title), h("p", {}, text),
          move ? h("div", { class: "feedback good" }, "🤸 استراحة حركة لو حابب: ", move) : null,
          h("button", { class: "btn", onclick: map }, move ? "خلصت! ارجع للخريطة 🗺️" : "الخريطة 🗺️")));
      }
    }

    function answerText(q) {
      if (q.form === "order") return q.answer.split(",").join("  <  ");
      if (q.form === "pay") return q.price + " pounds";
      return q.answer;
    }

    function round(q, progress, icon, done) {
      let hinted = false;
      let answered = false;
      const area = h("div", { class: "stack" });
      const feedback = h("div");
      let response = null;
      const submit = h("button", { class: "btn", disabled: true, onclick: () => finishRound(response()) }, "💥 اضرب");

      if (q.form === "mcq") {
        area.append(h("div", { class: "choices" }, shuffle(q.choices).map((c) =>
          h("button", { class: "choice", dir: "ltr", "data-value": c, onclick: (ev) => finishRound(c, ev.currentTarget) }, c))));
      } else if (q.form === "build") {
        // دوسة على بلاطة = تنزل في أول خانة فاضية، ودوسة على خانة = البلاطة ترجع
        const placed = q.slots.map(() => null);
        const tiles = shuffle(q.tiles.map((t, idx) => ({ t, idx })));
        const slotsRow = h("div", { class: "slots", dir: "ltr" });
        const pool = h("div", { class: "tiles", dir: "ltr" });
        const draw = () => {
          slotsRow.replaceChildren(...q.slots.flatMap((label, s) => {
            const cell = h("button", { class: "slot" + (placed[s] ? " filled" : ""), "aria-label": `${label}: ${placed[s] ? placed[s].t : "فاضية"}`,
              onclick: () => { if (!answered && placed[s]) { placed[s] = null; draw(); } } },
              h("span", { class: "slot-digit" }, placed[s] ? placed[s].t : " "), h("span", { class: "slot-label" }, label));
            return s === q.pointAfter - 1 ? [cell, h("span", { class: "point", "aria-label": "العلامة العشرية" }, ".")] : [cell];
          }));
          pool.replaceChildren(...tiles.map((tile) => h("button", { class: "tile", disabled: placed.includes(tile),
            onclick: () => { const s = placed.indexOf(null); if (!answered && s >= 0) { placed[s] = tile; draw(); } } }, tile.t)));
          submit.disabled = placed.includes(null);
        };
        response = () => placed.map((p) => p.t);
        draw();
        area.append(slotsRow, pool);
      } else if (q.form === "pay") {
        // مفيش مجموع بيظهر وهو بيدفع، عشان مايزوّدش لحد ما الرقم يطابق من غير ما يحلّل
        const counts = {};
        const coins = M.COINS.filter((c) => q.coins.includes(c.id));
        const rows = h("div", { class: "stack" });
        const draw = () => {
          rows.replaceChildren(...coins.map((c) => h("div", { class: "coin-row" },
            h("span", { class: "coin-icon", "aria-hidden": "true" }, c.icon), h("span", { class: "coin-name" }, c.label),
            h("button", { class: "btn ghost small", "aria-label": `شيل ${c.label}`, onclick: () => { if (!answered && counts[c.id]) { counts[c.id] -= 1; draw(); } } }, "−"),
            h("b", { class: "coin-count" }, counts[c.id] || 0),
            h("button", { class: "btn ghost small", "aria-label": `زوّد ${c.label}`, onclick: () => { if (!answered && (counts[c.id] || 0) < M.MAX_PER_COIN) { counts[c.id] = (counts[c.id] || 0) + 1; draw(); } } }, "+"))));
          submit.disabled = !Object.values(counts).some(Boolean);
        };
        response = () => Object.assign({}, counts);
        draw();
        area.append(h("p", { class: "muted" }, `من كل عملة لحد ${M.MAX_PER_COIN} بس (العشرة منها = واحدة من اللي أكبر).`), rows);
      } else if (q.form === "order") {
        const seq = [];
        const items = shuffle(q.items);
        const seqRow = h("div", { class: "tiles seq", dir: "ltr" });
        const pool = h("div", { class: "tiles", dir: "ltr" });
        const draw = () => {
          seqRow.replaceChildren(...(seq.length ? seq.map((v, s) => h("button", { class: "tile placed", "aria-label": `${v}، دوس عشان ترجّعه`,
            onclick: () => { if (!answered) { seq.splice(s, 1); draw(); } } }, v)) : [h("span", { class: "muted" }, "دوس على الأرقام بالترتيب ↓")]));
          pool.replaceChildren(...items.filter((v) => !seq.includes(v)).map((v) => h("button", { class: "tile",
            onclick: () => { if (!answered) { seq.push(v); draw(); } } }, v)));
          submit.disabled = seq.length !== items.length;
        };
        response = () => seq.slice();
        draw();
        area.append(seqRow, pool);
      }
      if (q.form !== "mcq") area.append(h("div", { class: "row", style: "justify-content:center" }, submit));

      // التلميح بيظهر بعد غلطتين ورا بعض بس (البرومبت)، وبيقول القاعدة وصفحة الكتاب مش الإجابة
      const tools = h("div", { class: "tools" },
        consecutiveWrong >= 2 && !noHints(kid) ? h("button", { class: "btn ghost small", onclick: (ev) => {
          hinted = true; ev.currentTarget.disabled = true;
          feedback.replaceChildren(h("div", { class: "feedback stack" }, h("div", { dir: "ltr" }, "💡 ", skillOf(q.skill).ku),
            pageButton(bankId, q.pageBook, q.page, "صفحة الكتاب")));
        } }, "💡 تلميح") : null,
        h("button", { class: "btn ghost small", onclick: flag }, "🚩 السؤال ده فيه مشكلة"));

      const shownAt = Date.now(); // وقت السؤال: منه بيتحسب «الحل الفعلي» (js/insights.js activeSeconds)
      render(header(map), h("div", { class: "card stack" },
        h("div", { class: "muted" }, `${icon} ${progress} — ${FORM_LABEL[q.form]} — ${skillOf(q.skill).name}`),
        trLine(q), h("div", { class: "prompt", dir: "ltr" }, q.prompt), area, feedback, tools));

      async function finishRound(given, el) {
        if (answered) return;
        answered = true;
        const correct = q.form === "mcq" ? E.checkAnswer(q, given) : M.check(q, given);
        const first = !d.seen[q.id];
        d.seen[q.id] = (d.seen[q.id] || 0) + 1;
        const before = d.states[q.skill] || E.newSkillState(q.skill);
        const r = E.applyAnswer(before, { questionId: q.id, form: q.form, correct, hinted, day, firstTime: first,
          evidence: q.evidence, rules: bank.rules });
        d.states[q.skill] = r.state;
        d.coins += r.coins;
        consecutiveWrong = correct ? 0 : consecutiveWrong + 1;
        d.attempts.push({ t: Date.now(), day, q: q.id, v: q.version, bank: bankId, form: q.form, evidence: q.evidence,
          given: JSON.stringify(given), correct, hinted, events: r.events, ms: Date.now() - shownAt });
        area.querySelectorAll("button").forEach((b) => { b.disabled = true; });
        if (el) el.classList.add(correct ? "right" : "wrong");
        const nextBtn = h("div", { class: "row", style: "justify-content:center;margin-top:12px" },
          h("button", { class: "btn", onclick: () => done(correct, hinted) }, "التالي ←"));
        const slot = h("div", { class: "reaction-slot" });
        // لحظة التعليم: الميم الأول، وبعدين الإجابة والقاعدة وصفحة الكتاب اللي جاية منها
        feedback.replaceChildren(slot, correct
          ? h("div", { class: "feedback good" }, "💥 ", r.events.includes("killed") ? "قفلت الوحش! اتحوّل لطائر في المحمية 🦩"
            : r.events.includes("hit") ? "ضربة! الوحش بيضعف." : hinted ? "صح، بس بالتلميح." : "صح!", r.coins ? `  +${r.coins} 🪙` : "")
          : h("div", { class: "feedback bad stack" },
              h("div", {}, r.events.includes("born") ? "اتولد وحش جديد 😅" : r.events.includes("zombie") ? "الوحش رجع زومبي 🧟" : "الوحش كبر شوية 😅",
                " الإجابة الصح: ", h("b", { dir: "ltr" }, answerText(q))),
              h("div", { dir: "ltr" }, q.explain),
              pageButton(bankId, q.pageBook, q.page, "شوف صفحة الكتاب"),
              r.state.needsParent ? h("div", {}, "🙋 الوحش ده هيستنى بابا يشرحه معاك.") : null), nextBtn);
        showReaction(rx.react({ event: correct ? "ANSWER_CORRECT" : "ANSWER_WRONG", ku: q.skill, response_ms: 4000, hint_used: hinted }), slot);
        await flushTime();
      }
      async function flag() {
        if (answered) return;
        answered = true;
        const rvNow = await reviews();
        rvNow[q.id] = Object.assign({}, rvNow[q.id], { status: "suspended", flaggedByKid: true, flaggedAt: Date.now() });
        await S.set("review", rvNow);
        approved.delete(q.id);
        d.attempts.push({ t: Date.now(), day, q: q.id, v: q.version, flagged: true });
        await flushTime();
        feedback.replaceChildren(h("div", { class: "feedback" }, "🚩 شكرًا! بابا هيراجع السؤال ده. مش هيتحسب عليك ولا ليك."),
          h("div", { class: "row", style: "justify-content:center;margin-top:12px" }, h("button", { class: "btn", onclick: () => done(true, true) }, "التالي ←")));
      }
    }

    map();
  }

  // ── لوحة الأب ──
  const PARENT_PIN_HASH = "2c7f1d19418dab1b719b365bc28853dc98e4bc2acd197becf7bf92fc5e5b3d62";
  // SHA-256 صغيرة بدون crypto.subtle (مش موجودة على http جوه الشبكة)
  function sha256Hex(msg) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes = Array.from(new TextEncoder().encode(msg));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 255);
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      const w = new Array(64);
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d2, e, f, g, hh] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d2 + t1) | 0; d2 = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d2, e, f, g, hh].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
  }
  async function parentGate() { return parent("report");
  }
  async function parentGateOld() {
    const st = await settings();
    const input = h("input", { type: "password", inputmode: "numeric", "aria-label": "الرقم السري" });
    const err = h("p", { class: "muted" });
    // 19 ديسمبر (طلب بابا): رقم واحد على كل الأجهزة. بصمته جوه الكود (مش الرقم نفسه)، ولو اتغيّر رقم محلي من الإعدادات بيشتغل كمان على الجهاز ده.
    const go = () => ((sha256Hex("ktm|" + input.value.trim()) === PARENT_PIN_HASH || (st.pin !== "1234" && input.value === st.pin)) ? parent("report") : (err.textContent = "الرقم غلط"));
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    render(h("div", { class: "card stack" }, h("h2", {}, "📊 لوحتي"),
      h("p", { class: "muted" }, "قفل بسيط عشان محدش يعدّل بالغلط، مش حماية حقيقية. نفس الرقم على كل الأجهزة."),
      input, err, h("div", { class: "row" }, h("button", { class: "btn", onclick: go }, "دخول"), h("button", { class: "btn ghost", onclick: home }, "رجوع"))));
    input.focus();
  }

  async function parent(tab, kid = "rose-social") { // في تاب الاعتماد ده رقم البنك
    const tabs = [["report", "📊 محتاجين يتطوروا في إيه"], ["review", "اعتماد الأسئلة"], ["monsters", "الوحوش"], ["yt", "🦸 مقاطع يوتيوب"], ["feedback", "💬 آراء الولاد"], ["trial", "سجل التجربة"], ["settings", "الإعدادات والحفظ"]];
    const body = h("div");
    render(h("div", { class: "row" }, h("h1", {}, "لوحتي"), h("span", { class: "spacer" }),
        h("button", { class: "btn ghost", onclick: home }, "↩ الصفحة الرئيسية")),
      h("div", { class: "tabs", role: "tablist" }, tabs.map(([id, label]) =>
        h("button", { class: "btn small", role: "tab", "aria-selected": String(id === tab), onclick: () => parent(id, kid) }, label))),
      body);
    if (tab === "report") body.append(await reportTab());
    if (tab === "yt") body.append(await ytTab());
    if (tab === "feedback") body.append(await feedbackTab());
    if (tab === "review") body.append(await reviewTab(kid));
    if (tab === "monsters") body.append(await monstersTab());
    if (tab === "trial") body.append(await trialTab());
    if (tab === "settings") body.append(await settingsTab());
  }

  function bankSwitch(bankId, onPick, st) {
    return h("div", { class: "row" }, allBanks().map((b) =>
      h("button", { class: "btn small" + (b.id === bankId ? "" : " ghost"), onclick: () => onPick(b.id) },
        `${AVATAR[b.kid]} ${st.names[b.kid]} — ${b.subject}${st.enabled[b.id] === false ? " (مقفولة)" : ""}`)));
  }

  function pageButton(bankId, kind, page, label) {
    if (/\.github\.io$/.test(location.hostname)) return null; // صور صفحات المنهج مش بتتنشر (حقوق)
    return h("button", { class: "btn ghost small", onclick: () => showModal(
      h("p", {}, `${label} — صفحة PDF ${page}`), h("img", { src: `assets/pages/${bankId}-${kind}-p${page}.jpg`, alt: `${label} صفحة ${page}` })) }, `📄 ${label} ص ${page}`);
  }

  async function reviewTab(bankId) {
    const st = await settings();
    const bank = window.BANKS[bankId] || window.BANKS["rose-social"];
    const kid = bank.id;
    const rv = await reviews();
    const counts = { draft: 0, approved: 0, rejected: 0, suspended: 0 };
    bank.questions.forEach((q) => { counts[statusOf(q, rv)] += 1; });
    const recorded = await recordings();
    const wrap = h("div", { class: "stack" },
      bankSwitch(bank.id, (b) => parent("review", b), st),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: () => play(bank.kid, bank.id, { preview: true }) }, "▶ جرّب المادة دي بنفسك"),
        h("span", { class: "muted" }, "بتعرض المسودات كمان، ومابتتحسبش على الولد.")),
      h("p", { class: "muted" }, `كل سؤال لازم تعتمده لوحده قبل ما يظهر للولد. معتمد ${counts.approved}، مسودة ${counts.draft}، مرفوض ${counts.rejected}، موقوف ${counts.suspended}. المصدر: «`,
        h("bdi", {}, bank.sourceFile), "»."));
    if (bank.excluded && bank.excluded.length) {
      wrap.append(h("details", { class: "card" }, h("summary", {}, `أسئلة اتشالت عن قصد (${bank.excluded.length})`),
        h("ul", {}, bank.excluded.map((x) => h("li", {}, `ص ${x.page}: ${x.reason}`)))));
    }
    for (const skill of bank.skills) {
      wrap.append(h("h3", {}, skill.name));
      for (const raw of bank.questions.filter((q) => q.skill === skill.id)) {
        const q = effective(raw, rv);
        const status = statusOf(raw, rv);
        const r = rv[raw.id] || {};
        const lang = bank.lang === "en" ? "ltr" : "rtl";
        const setStatus = async (s) => {
          const all = await reviews();
          all[raw.id] = Object.assign({}, all[raw.id], { status: s, at: Date.now() });
          if (s === "approved") delete all[raw.id].flaggedByKid;
          await S.set("review", all);
          parent("review", kid);
        };
        // صفحة حل السؤال لو معروفة، وإلا صفحات حل الأسبوع كله لو البنك محددها
        const answerRef = q.answerPage ? pageButton(kid, q.answerBook || "sol", q.answerPage, "الحل")
          : bank.answerPages && !q.answerNote ? h("span", { class: "row" }, bank.answerPages.map((p) => pageButton(kid, "sol", p, "الحل")))
          : h("span", { class: "muted" }, q.answerNote || bank.answerNote || "مفيش صفحة حل ليه؛ الإجابة مقترحة");
        const mechanic = ["build", "pay", "order"].includes(q.form);
        wrap.append(h("div", { class: "q stack" },
          h("div", { class: "row" }, h("span", { class: "badge " + status }, { draft: "مسودة", approved: "معتمد", rejected: "مرفوض", suspended: "موقوف" }[status]),
            r.flaggedByKid ? h("span", { class: "badge suspended" }, "🚩 الولد قال فيه مشكلة") : null,
            h("span", { class: "muted" }, `${q.id} · ${bank.quest ? FORM_LABEL[q.form] : q.form === "mcq" ? "اضرب الوحش الصح" : "كمّل"} · نسخة ${q.version}`)),
          h("div", { dir: lang, style: "font-weight:600" }, q.prompt),
          q.say ? h("div", { class: "row" }, h("span", {}, "الصوت بيقول: ", h("b", { dir: "ltr" }, q.say)),
            h("span", { class: "badge " + (recorded.has(raw.id) ? "approved" : "draft") }, recorded.has(raw.id) ? "🎙 متسجّل بصوتك" : "🤖 صوت آلي"),
            h("button", { class: "btn ghost small", onclick: () => sayWord(q) }, "🔊 اسمع النطق"),
            recordButton(raw.id, () => parent("review", kid)),
            recorded.has(raw.id) ? h("button", { class: "btn ghost small", onclick: async () => { await S.remove("audio:" + raw.id); parent("review", kid); } }, "🗑 ارجع للصوت الآلي") : null) : null,
          q.instruction ? h("div", { class: "muted" }, "التعليمات للطفلة: ", q.instruction) : null,
          q.sourceNote ? h("div", { class: "muted" }, "ملاحظة المصدر: ", q.sourceNote) : null,
          q.picture ? h("div", { class: "muted" }, "الصورة: ", q.picture) : null,
          q.choices ? h("div", { dir: lang, class: "muted" }, "الاختيارات: ",
            q.choices.map((c) => (typeof c === "string" ? c : `${c.pic || (c.color ? "🎨" : "◻")} ${c.value}`)).join("  |  ")) : null,
          q.tiles ? h("div", { class: "muted" }, "البطاقات: ", q.tiles.join("  |  ")) : null,
          q.slots ? h("div", { class: "muted", dir: "ltr" }, "Slots: ", q.slots.map((s, k) => s + (k === q.pointAfter - 1 ? " ." : "")).join(" | ")) : null,
          q.coins ? h("div", { class: "muted" }, "العملات: ", window.Mechanics.COINS.filter((c) => q.coins.includes(c.id)).map((c) => `${c.icon} ${c.label}`).join("  |  ")) : null,
          q.items ? h("div", { class: "muted", dir: "ltr" }, "Items: ", q.items.join("  |  ")) : null,
          h("div", { dir: lang }, "الإجابة: ", h("b", {}, q.answer)),
          h("div", { dir: lang, class: "muted" }, "الشرح: ", q.explain),
          q.teachOrigin ? h("div", { class: "muted", dir: "ltr" }, "Origin: ", q.teachOrigin) : null,
          h("div", { class: "row" }, pageButton(kid, q.pageBook || "ass", q.page, q.pageBook === "sb" ? "كتاب المدرسة" : "السؤال"), answerRef),
          h("div", { class: "row" },
            h("button", { class: "btn good small", onclick: () => setStatus("approved") }, "✓ اعتماد"),
            h("button", { class: "btn bad small", onclick: () => setStatus("rejected") }, "✗ رفض"),
            // البناء والدفع والترتيب بيتعدلوا من ملف البنك، عشان الاختبار الآلي يتأكد إن ليهم حل
            mechanic ? h("span", { class: "muted" }, "التعديل من ملف البنك") : h("button", { class: "btn ghost small", onclick: () => editQuestion(kid, raw, q) }, "✎ تعديل"),
            status !== "draft" ? h("button", { class: "btn ghost small", onclick: () => setStatus("draft") }, "رجّعه مسودة") : null)));
      }
    }
    return wrap;
  }

  // تسجيل نطق الكلمة بصوت بابا (قرار المجلس): دوسة تبدأ، ودوسة توقف، وبيقف لوحده بعد 4 ثواني
  function recordButton(qid, onSaved) {
    const btn = h("button", { class: "btn ghost small" }, "🎙 سجّل بصوتك");
    let rec = null;
    btn.addEventListener("click", async () => {
      if (rec) { rec.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { alert("التسجيل محتاج تفتح الموقع من الكمبيوتر نفسه (localhost)، مش من التابلت."); return; }
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { alert("مقدرتش أوصل للميكروفون: " + e.message); return; }
      const chunks = [];
      rec = new MediaRecorder(stream);
      rec.addEventListener("dataavailable", (e) => chunks.push(e.data));
      rec.addEventListener("stop", () => {
        stream.getTracks().forEach((t) => t.stop());
        const reader = new FileReader();
        reader.onload = async () => { await S.set("audio:" + qid, reader.result); onSaved(); };
        reader.readAsDataURL(new Blob(chunks, { type: rec.mimeType }));
      });
      rec.start();
      btn.textContent = "⏹ وقّف التسجيل";
      setTimeout(() => rec && rec.state === "recording" && rec.stop(), 4000);
    });
    return btn;
  }

  function editQuestion(kid, raw, q) {
    // اختيارات الصور بتتعدل من ملف البنك بس، مش كنص
    const textOptions = q.tiles || (q.choices && q.choices.every((c) => typeof c === "string") ? q.choices : null);
    const f = {
      prompt: h("textarea", { rows: 2 }, q.prompt),
      answer: h("input", { type: "text", value: q.answer }),
      options: h("input", { type: "text", value: (textOptions || []).join(" | ") }),
      explain: h("textarea", { rows: 2 }, q.explain),
    };
    const save = async () => {
      const opts = f.options.value.split("|").map((x) => x.trim()).filter(Boolean);
      const edits = { prompt: f.prompt.value.trim(), answer: f.answer.value.trim(), explain: f.explain.value.trim() };
      if (textOptions && raw.choices) edits.choices = opts;
      if (raw.tiles) edits.tiles = opts;
      const allowed = textOptions ? opts : (q.choices || []).map(choiceValue);
      if (allowed.length && !allowed.includes(edits.answer)) { alert("الإجابة لازم تبقى واحدة من الاختيارات: " + allowed.join("، ")); return; }
      const all = await reviews();
      const prev = all[raw.id] || {};
      all[raw.id] = Object.assign({}, prev, { edits, version: (prev.version || 1) + 1, status: "approved", at: Date.now() });
      await S.set("review", all);
      modal.close();
      parent("review", kid);
    };
    showModal(h("h3", {}, `تعديل ${raw.id}`), h("p", { class: "muted" }, "التعديل بيعمل نسخة جديدة من السؤال، وتاريخ إجابات الولد القديم بيفضل زي ما هو."),
      h("label", {}, "السؤال", f.prompt), h("label", {}, "الإجابة", f.answer),
      textOptions ? h("label", {}, "الاختيارات (افصل بينها بـ |)", f.options) : null,
      h("label", {}, "الشرح", f.explain), h("div", { class: "row", style: "margin-top:12px" }, h("button", { class: "btn", onclick: save }, "حفظ واعتماد")));
  }

  // استخدام الولد (js/insights.js): دقايق آخر 14 يوم، والانتظام، والمواد، ونصايح على قد بياناته
  // وقت الشاشة من تطبيق الموبايل (لو متركّب)، من السيرفر بس
  const screenOf = (kid) => (S.remote ? S.remote(`${kid}screen`) : Promise.resolve(null));
  function usageBox(kid, d, banks, screenData, goalMin) {
    const u = window.Insights.usage(d, { today: today(), girl: kid === "rose", subjects: Object.fromEntries(banks.map((b) => [b.id, b.subject])) });
    const sc = window.Insights.screen(screenData, { today: today() });
    const KIND = { video: "🎬 فيديو", game: "🎮 ألعاب", social: "💬 سوشيال", web: "🌐 مواقع", study: "📚 مذاكرة", other: "📱 تاني" };
    const kinds = (x) => Object.keys(KIND).filter((k) => x[k]).map((k) => `${KIND[k]} ${x[k]} د`).join(" · ") || "مفيش";
    const top = Math.max(30, ...u.days.map((x) => x.minutes));
    const diff = (a, b) => (b === null || a === null ? "" : ` (${a >= b ? "+" : ""}${a - b})`);
    const solved = Math.round(window.Insights.activeSeconds(d, today()) / 60);
    return h("div", { class: "stack" },
      h("h3", {}, "⏱️ الاستخدام"),
      h("p", {}, `🧠 حل فعلي النهارده: ${solved} دقيقة من هدف ${goalMin} دقيقة (ده اللي بيفتح الترفيه على الموبايل؛ الموقع المفتوح من غير حل مابيتحسبش).`),
      h("div", { class: "usage-bars", "aria-label": "دقايق المذاكرة في آخر 14 يوم" }, u.days.map((x) =>
        h("span", { class: "usage-bar" + (x.day === today() ? " today" : ""), title: `${dateOf(x.day)}: ${x.minutes} دقيقة، ${x.visits} دخول، ${x.answers} إجابة` },
          h("i", { style: `height:${Math.round((x.minutes / top) * 100)}%` }), h("small", {}, x.minutes || "")))),
      h("p", {}, `🔥 ${u.streak} يوم ورا بعض · الأسبوع ده ${u.week.minutes} دقيقة${diff(u.week.minutes, u.week.prevMinutes)}`
        + (u.week.pct === null ? "" : ` · صح ${u.week.pct}%${diff(u.week.pct, u.week.prevPct)}`)),
      u.subjects7.some((s) => s.minutes) ? h("p", { class: "muted" }, "آخر 7 أيام: " + u.subjects7.filter((s) => s.minutes).map((s) => `${s.subject} ${s.minutes} د`).join(" · ")) : null,
      sc ? h("div", { class: "stack" },
        h("h3", {}, "📱 وقت الشاشة على الموبايل"),
        h("p", {}, `النهارده (${sc.today.total} د): ${kinds(sc.today)}`),
        sc.top.length ? h("p", { class: "muted" }, "أكتر تطبيقات النهارده: " + sc.top.slice(0, 5).map(([name, m]) => `${name} ${m} د`).join(" · ")) : null,
        h("p", { class: "muted" }, `متوسط آخر 7 أيام (${sc.avg7.total} د في اليوم): ${kinds(sc.avg7)}`),
        sc.updatedAt ? h("p", { class: "muted" }, `آخر تحديث من الموبايل: ${new Date(sc.updatedAt).toLocaleString("ar-EG")}`) : null)
        : h("p", { class: "muted" }, "📱 وقت الشاشة هيظهر هنا لما تطبيق الموبايل يتركّب."),
      u.tips.concat(sc ? sc.tips : []).length ? h("ul", { class: "stack" }, u.tips.concat(sc ? sc.tips : []).map((t) => h("li", {}, "💡 " + t))) : null);
  }

  // تقرير بابا الدايم: لكل ولد إيه اللي محتاج يتطور فيه، محسوب من إجاباته الحقيقية (نفس منطق tools/analyze_progress.js)
  async function reportTab() {
    const st = await settings();
    const wrap = h("div", { class: "stack" });
    // جهاز من غير مفتاح مزامنة مش هيشوف تقدّم الولدين: زرار يلصق الرابط الطويل مرة واحدة ويسحب كل حاجة من السحابة
    if (S.noSync) wrap.append(h("div", { class: "card", style: "border:2px solid #f59e0b" },
      h("p", {}, "⚠️ الموبايل ده مش متوصّل بالسحابة، عشان كده مش شايف تقدّم أسلم ويقين."),
      h("button", { class: "btn big", style: "width:100%", onclick: () => askLink() }, "🔗 الصق الرابط الطويل مرة واحدة")));
    const pctOf = (l) => Math.round((l.filter((a) => a.correct).length / l.length) * 100);
    const median = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    const whenOf = (t) => new Date(t).toLocaleString("ar-EG", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
    const agoOf = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? "دلوقتي" : m < 60 ? `قبل ${m} دقيقة` : m < 1440 ? `قبل ${Math.round(m / 60)} ساعة` : `قبل ${Math.round(m / 1440)} يوم`; };
    // سجل الأجهزة من السحابة (بيقول مين رفع ومتى). لو مفيش مفتاح سحابة أو النت وقع: null والسطر ده بيختفي
    let cloudDev = null;
    try { cloudDev = S.cloudDevices ? await S.cloudDevices() : null; } catch (e) { cloudDev = null; }
    for (const kid of KIDS) {
      const d = await kidData(kid);
      const at = d.attempts.filter((a) => !a.flagged);
      const banks = enabledBanks(kid, st);
      const skillName = {};
      const qById = {};
      banks.forEach((b) => { b.skills.forEach((s) => { skillName[s.id] = { bank: b, name: s.name }; }); b.questions.forEach((q) => { qById[q.id] = q; }); });
      const needs = [];
      // 1) أضعف الدروس: 4 محاولات على الأقل ودقة أقل من 70%
      const bySkill = {};
      at.forEach((a) => { const q = qById[a.q]; if (q) (bySkill[q.skill] = bySkill[q.skill] || []).push(a); });
      Object.entries(bySkill).filter(([, l]) => l.length >= 4 && pctOf(l) < 70).sort((x, y) => pctOf(x[1]) - pctOf(y[1])).slice(0, 6)
        .forEach(([sk, l]) => needs.push(h("li", {}, h("b", {}, `${skillName[sk].bank.subject}: ${skillName[sk].name}`), ` — صح ${pctOf(l)}% في ${l.length} محاولة. `,
          h("button", { class: "btn small", onclick: () => lessons(kid, skillName[sk].bank.id) }, "📖 الشرح"), " ",
          h("button", { class: "btn small ghost", onclick: () => battle(kid, skillName[sk].bank.id, { skill: sk }) }, "⚔️ يلعبه"))));
      // 2) أسئلة غلط فيها أكتر من مرة
      const wrongCount = {};
      at.filter((a) => !a.correct).forEach((a) => { wrongCount[a.q] = (wrongCount[a.q] || 0) + 1; });
      const repeated = Object.entries(wrongCount).filter(([id, n]) => n >= 2 && qById[id]).sort((x, y) => y[1] - x[1]).slice(0, 5);
      if (repeated.length) needs.push(h("li", {}, h("b", {}, "غلطات بتتكرر: "), h("ul", {}, repeated.map(([id, n]) =>
        h("li", { dir: "auto" }, `${qById[id].prompt} ← الصح: ${qById[id].answer} (غلط ${n} مرات)`)))));
      // 3) الاستعجال: صح/غلط أقل بكتير من باقي الأسئلة
      const tf = at.filter((a) => qById[a.q] && guessable(qById[a.q]));
      const rest = at.filter((a) => qById[a.q] && !guessable(qById[a.q]));
      if (tf.length >= 8 && rest.length >= 8 && pctOf(tf) + 8 < pctOf(rest))
        needs.push(h("li", {}, h("b", {}, "بيستعجل في «صح ولا غلط»: "), `${pctOf(tf)}% مقابل ${pctOf(rest)}% في الباقي. خليه يقرا الجملة بصوت عالي قبل ما يدوس.`));
      // 4) دروس بياخد فيها وقت ضعف وقته العادي
      const timed = at.filter((a) => a.ms && !a.exam && qById[a.q]);
      const base = median(timed.map((a) => a.ms));
      const slowSkills = Object.entries(timed.reduce((m, a) => { (m[qById[a.q].skill] = m[qById[a.q].skill] || []).push(a.ms); return m; }, {}))
        .filter(([, l]) => l.length >= 3 && median(l) > 2 * base).map(([sk, l]) => `${skillName[sk].name} (${Math.round(median(l) / 1000)} ث)`);
      if (base && slowSkills.length) needs.push(h("li", {}, h("b", {}, "بيتأخر في: "), slowSkills.join("، "), ` — وقته العادي ${Math.round(base / 1000)} ث. محتاج يفهم الفكرة تاني مش يحفظ.`));
      // 5) وحوش مستنية بابا يشرح
      const stuck = Object.entries(d.states).filter(([sk, s]) => s.needsParent && skillName[sk]).map(([sk]) => skillName[sk].name);
      if (stuck.length) needs.push(h("li", {}, h("b", {}, "محتاج تشرحله بنفسك: "), stuck.join("، "), " ", h("button", { class: "btn small ghost", onclick: () => parent("monsters") }, "🙋 الوحوش")));
      // 6) مواد مفتوحة لسه ماابتداش فيها
      const untouched = banks.filter((b) => !at.some((a) => a.bank === b.id)).map((b) => b.subject);
      if (untouched.length) needs.push(h("li", {}, h("b", {}, "لسه ماابتداش: "), untouched.join("، ")));
      // 7) آخر «اعرف مستواك» في كل مادة: وصل لأنهي درجة، والدروس اللي وقّفته
      const lastLadder = {};
      (d.ladders || []).forEach((l) => { lastLadder[l.bank] = l; });
      const ladderRows = banks.filter((b) => lastLadder[b.id]).map((b) => {
        const l = lastLadder[b.id];
        const weak = (l.weak || []).map((id) => (skillName[id] || {}).name).filter(Boolean);
        return h("li", {}, `${b.subject}: درجة ${l.top} من ${l.of} (${dateOf(l.day)})`, weak.length ? ` — وقّفه: ${weak.join("، ")}` : "");
      });
      const dj = (d.journeys || {}).decimal;
      if (dj && window.DecimalJourney) {
        const tries = dj.runs.filter((r) => r.station === dj.best + 1).length;
        needs.push(h("li", {}, h("b", {}, "🐸 رحلة العلامة العشرية: "), `خلّص ${dj.best} من ${window.DecimalJourney.STATIONS.length} محطة`,
          dj.best < window.DecimalJourney.STATIONS.length && tries >= 2 ? ` — واقف في محطة «${window.DecimalJourney.STATIONS[dj.best].title}» بعد ${tries} محاولات، محتاج تقعد معاه فيها.` : "."));
      }
      if (ladderRows.length) needs.push(h("li", {}, h("b", {}, "🧗 آخر «اعرف مستواك»: "), h("ul", {}, ladderRows)));
      // 7ب) القرآن والتجويد: التحفيظ لوحده والتجويد لوحده، بدقة كل درس (من محاولتين) وإيه اللي لسه ماجرّبهوش
      {
        const isTaj = (b, s) => /تجويد/.test(b.subject) || /^(fq-u2-|fq-s-exam)/.test(s.id) || /تجويد|المد|النون الساكنة/.test(s.name);
        const rows = { tahfeez: [], tajweed: [] };
        banks.filter((b) => b.kid === kid && /قرآن|تجويد/.test(b.subject)).forEach((b) => b.skills.forEach((s) => {
          const l = at.filter((a) => qById[a.q] && qById[a.q].skill === s.id);
          rows[isTaj(b, s) ? "tajweed" : "tahfeez"].push({ name: s.name, n: l.length, pct: l.length ? pctOf(l) : null });
        }));
        const part = (title, l) => {
          if (!l.length) return null;
          const done = l.filter((r) => r.n >= 2);
          const weak = done.filter((r) => r.pct < 75).sort((x, y) => x.pct - y.pct).slice(0, 4);
          const fresh = l.filter((r) => r.n < 2);
          const all = l.reduce((m, r) => m + r.n, 0);
          return h("li", {}, h("b", {}, title + ": "),
            all ? `${done.length} من ${l.length} درس اتجرّب` : `لسه ماجرّبش أي درس (${l.length} درس)`,
            weak.length ? ` — ضعيف في: ${weak.map((r) => `${r.name} (${r.pct}%)`).join("، ")}.` : (done.length ? " — مفيش ضعف واضح." : "."),
            fresh.length && all ? ` لسه ماجرّبش: ${fresh.slice(0, 4).map((r) => r.name).join("، ")}${fresh.length > 4 ? "…" : ""}.` : "");
        };
        const q1 = part("📖 تحفيظ القرآن (الفرقان والشعراء والنمل والقصص)", rows.tahfeez);
        const q2 = part("📿 التجويد", rows.tajweed);
        if (q1 || q2) needs.push(h("li", {}, h("b", {}, "القرآن والتجويد: "), h("ul", {}, [q1, q2].filter(Boolean))));
      }
      // 8) البوابة الذهبية: فين اتعطّل (فهم المطلوب ولا القاعدة ولا التنفيذ)، ولوحده ولا بمساعدة، واسترجع بعد يوم ولا لأ
      const goldRows = window.Gold ? banks.flatMap((b) => goldDefs(b.id)).filter((g) => (d.goldAttempts || []).some((a) => a.skill === g.skill)).map((g) => {
        const sm = window.Gold.summary((d.gold || {})[g.skill], d.goldAttempts.filter((a) => a.skill === g.skill));
        const advice = sm.level >= 4 ? "ثابتة. مراجعة بعيدة بس."
          : sm.level === 3 ? "افتكرها بعد يوم. المراجعة الجاية هتثبّتها."
          : sm.level === 2 ? "حلّ لوحده النهارده. لسه محتاج يفتكرها بكرة عشان نقول فاهمها."
          : sm.stuck ? `بيتعطّل في «${sm.stuck}». ${sm.stuck === "فهم المطلوب" ? "اقرا معاه السؤال وخليه يقولك المطلوب بكلامه." : sm.stuck === "اختيار القاعدة" || sm.stuck === "معنى الظرف" ? "راجع معاه القاعدة بمثال واحد." : sm.stuck === "طلب الشرح" ? "بيطلب الشرح قبل ما يحاول؛ شجّعه يجرّب الأول." : "الفكرة واضحة، التنفيذ محتاج تمرين."}`
          : "لسه في الأول.";
        return h("li", {}, h("b", {}, `${g.title}: ${sm.label}`),
          ` — لوحده: ${sm.indepRight} صح من ${sm.indepTotal} محاولة${sm.helped ? `، وبمساعدة تلميح: ${sm.helped}` : ""}${sm.shown ? `، وشاف الحل: ${sm.shown}` : ""}. `,
          sm.indepTotal < 3 ? h("span", { class: "muted" }, "(محاولات قليلة، النسبة لسه مش معبّرة) ") : null, advice,
          sm.due !== null && sm.due !== undefined ? h("span", { class: "muted" }, ` المراجعة: ${sm.due <= today() ? "النهارده" : dateOf(sm.due)}.`) : null);
      }) : [];
      if (goldRows.length) needs.push(h("li", {}, h("b", {}, "🧩 فكّ وافهم: "), h("ul", {}, goldRows)));
      // 9) الموجّه: الخطوة الجاية لكل مادة وسببها وعدد المحاولات اللي اتبنى عليها (قليل = محتاجين فحص قصير، مش ضعف)
      if (window.Router && window.Gold) {
        const CONF = { "needs-check": "محتاجين فحص قصير", likely: "غالبًا", established: "واضح" };
        const ACT = { review: "مراجعة", guided: "شرح موجّه", "check-prerequisite": "فحص المتطلب السابق", independent: "تحدّي تشخيص", transfer: "سؤال نقل" };
        const sug = window.Router.suggest({ kid, banks, d, gold: window.GOLD, Gold: window.Gold, today: today() }).slice(0, 6);
        if (sug.length) needs.push(h("li", {}, h("b", {}, "🧭 الموجّه بيقترح: "), h("ul", {}, sug.map((s) => h("li", {},
          `${s.bank && window.BANKS[s.bank] ? window.BANKS[s.bank].subject : ""} ← ${s.name}: ${ACT[s.action] || s.action}${s.recipeId ? ` (طريقة: ${s.recipeId})` : ""} — ${s.reason}. `,
          h("span", { class: "muted" }, `${CONF[s.confidence] || s.confidence}، ${s.evidence.attempts} محاولة لوحده`))))));
        const unmeasured = banks.filter((b) => window.Router.bankStatus(b, d) === "لم تُقَس").map((b) => b.subject);
        if (unmeasured.length) needs.push(h("li", {}, h("b", {}, "لم تُقَس لسه (مش صفر): "), unmeasured.join("، ")));
      }
      const last7 = at.filter((a) => a.day > today() - 7);
      const prPanel = window.ProgressRings
        ? window.ProgressRings.renderParentPanel(window.ProgressRings.compute(kid, banks, d), st.names[kid])
        : null;
      // آخر تحديث لبيانات الولد (10 ديسمبر، طلب بابا): آخر محاولة اتسجلت + آخر رفع وصل السحابة من أي جهاز
      const lastT = d.attempts.reduce((m, a) => Math.max(m, a.t || 0), 0);
      const cloudAt = (cloudDev || []).filter((x) => x.profile === kid).reduce((m, x) => Math.max(m, x.at || 0), 0);
      const fresh = h("div", { class: "card", style: "background:#f0f9ff" },
        h("div", {}, "🕒 آخر نشاط اتسجّل: ", h("b", {}, lastT ? `${whenOf(lastT)} (${agoOf(lastT)})` : "لسه ماحصلش نشاط")),
        cloudDev === null ? null : h("div", {}, "☁️ آخر رفع وصل السحابة: ", h("b", {}, cloudAt ? `${whenOf(cloudAt)} (${agoOf(cloudAt)})` : "ماوصلش حاجة")),
        lastT && Date.now() - lastT > 36 * 3600000 ? h("div", { style: "color:#b45309" }, "⚠️ بقاله أكتر من يوم ونص من غير نشاط. لو بيذاكر، اضغط «⬆️ رفع التقدّم الحالي» من موبايله.") : null);
      wrap.append(h("div", { class: "card stack" },
        h("h2", {}, `${AVATAR[kid]} ${st.names[kid]}`),
        fresh,
        prPanel,
        h("p", { class: "muted" }, at.length ? `كل الإجابات: ${at.length} (${pctOf(at)}% صح). آخر 7 أيام: ${last7.length} إجابة${last7.length ? ` (${pctOf(last7)}% صح)` : ""}.` : "لسه مافيش إجابات."),
        usageBox(kid, d, banks, await screenOf(kid), st.phone.goalMin[kid]),
        h("h3", {}, "📚 محتاج يتطور في إيه"),
        needs.length ? h("ol", { class: "stack" }, needs) : h("p", {}, "👌 مفيش نقطة ضعف واضحة لسه. كمّلوا.")));
    }
    return wrap;
  }

  // ضبط مقاطع يوتيوب: بابا بيتفرج على المقطع ويحط ثانية البداية والنهاية، ويعلّم «اتأكدت» عشان يدخل الميمز.
  // وممكن يزوّد مقطع جديد بلينك يوتيوب. الضبط في الإعدادات (st.ytClips و st.ytExtra) فبيتزامن على كل الأجهزة.
  async function ytTab() {
    const st = await settings();
    const wrap = h("div", { class: "stack" },
      h("p", { class: "muted" }, "مقاطع الأبطال المحلية مقصوصة وبتشتغل من غير واجهة يوتيوب. الثواني مرجع للمصدر؛ تغييرها لا يعيد قص الملف المحلي. المقاطع الإضافية من يوتيوب تحتاج نت. الموقوف للمراجعة لا يظهر للأطفال."),
      h("a", { class: "btn ghost small", href: "yt-review.html", target: "_blank", rel: "noopener" }, "🎬 افتح بنك المقاطع للمراجعة"));
    const rows = [];
    for (const kid of KIDS) {
      const list = ytClipsFor(kid, st);
      wrap.append(h("h2", {}, `${AVATAR[kid]} ${st.names[kid]}`));
      for (const c of list) {
        const s = h("input", { type: "number", min: 0, step: 0.5, value: c.start ?? "", disabled: !!c.file, style: "width:80px", "aria-label": "ثانية البداية" });
        const e = h("input", { type: "number", min: 0, step: 0.5, value: c.end ?? "", disabled: !!c.file, style: "width:80px", "aria-label": "ثانية النهاية" });
        const ok = h("input", { type: "checkbox", checked: !!c.ok && !c.blocked, disabled: !!c.blocked });
        const prev = h("div");
        rows.push({ c, s, e, ok });
        wrap.append(h("div", { class: "card stack" },
          h("div", {}, h("b", {}, `${c.hero || "🎬"} ${c.title}`), h("span", { class: "muted" }, ` — ${c.ch || ""}`), c.ok ? " ✅" : " ⚠️ لسه مش متضبط"),
          c.lesson ? h("div", { class: "muted", dir: "ltr" }, `«${c.lesson.line}»`) : null,
          c.blocked ? h("p", { class: "feedback bad" }, c.reviewNote || "موقوف للمراجعة") : null,
          h("div", { class: "row" }, "من ", s, " لـ ", e, " ثانية ", h("label", {}, ok, " اتأكدت"),
            h("button", { class: "btn small", onclick: () => { document.querySelectorAll(".yt-lesson").forEach((v) => { if (v.pause) v.pause(); }); prev.replaceChildren(heroMedia(Object.assign({}, c, { start: +s.value || 0, end: +e.value || 0 }), true)); } }, "▶ جرّب"),
            h("a", { class: "btn ghost small", href: `https://www.youtube.com/watch?v=${c.yt}&t=${Math.floor(+s.value || 0)}s`, target: "_blank", rel: "noopener" }, "يوتيوب ↗")),
          prev));
      }
    }
    const link = h("input", { placeholder: "لينك يوتيوب", dir: "ltr", style: "width:100%" });
    const who = h("select", {}, KIDS.map((k) => h("option", { value: k }, st.names[k])));
    const ns = h("input", { type: "number", min: 0, placeholder: "من", style: "width:80px" });
    const ne = h("input", { type: "number", min: 0, placeholder: "لـ", style: "width:80px" });
    const nt = h("input", { placeholder: "الكلام اللي يظهر تحته (اختياري)" });
    const msg = h("p", { class: "muted" });
    const save = async () => {
      const cur = await S.get("settings", {});
      const tune = Object.assign({}, cur.ytClips);
      for (const r of rows) {
        const start = r.s.value === "" ? null : +r.s.value; const end = r.e.value === "" ? null : +r.e.value;
        tune[r.c.id] = { start, end, ok: r.ok.checked && start !== null && end > start };
      }
      const extra = (cur.ytExtra || []).slice();
      const id = (link.value.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
      if (link.value.trim() && !id) { msg.textContent = "اللينك ده مش لينك يوتيوب."; return; }
      if (id) extra.push({ id: `extra-${Date.now()}`, kid: who.value, yt: id, title: nt.value.trim() || "مقطع زوّده بابا", ch: "", hero: "🎬",
        text: nt.value.trim() || "برافو! 🎉", start: +ns.value || 0, end: +ne.value || (+ns.value || 0) + 8, ok: true });
      await S.set("settings", Object.assign({}, cur, { ytClips: tune, ytExtra: extra }));
      parent("yt");
    };
    wrap.append(h("div", { class: "card stack" }, h("h3", {}, "➕ مقطع جديد"), link, h("div", { class: "row" }, "لـ ", who, " من ", ns, " لـ ", ne, " ثانية"), nt),
      msg, h("button", { class: "btn big", onclick: save }, "💾 حفظ"));
    return wrap;
  }

  async function monstersTab() {
    const st = await settings();
    const day = today();
    const wrap = h("div", { class: "stack" });
    for (const kid of KIDS) {
      const banks = banksOf(kid);
      const d = await kidData(kid);
      const rows = banks.flatMap((bank) => bank.skills.map((sk) => {
        const s = d.states[sk.id] || E.newSkillState(sk.id);
        const label = { none: "مفيش وحش", learning: "بيتعلمها (من غير وحش)", alive: "عايش", zombie: "زومبي", locked: "مقفول" }[s.status];
        return h("tr", {}, h("td", {}, banks.length > 1 ? `${bank.subject}: ${sk.name}` : sk.name), h("td", {}, label + (s.size > 1 && s.status !== "locked" ? ` (حجم ${s.size})` : "")),
          h("td", {}, s.due === null ? "—" : (s.due <= day ? "النهارده" : dateOf(s.due))),
          h("td", {}, `${s.hits.length} ضربة`),
          h("td", {}, s.needsParent ? h("button", { class: "btn small", onclick: async () => {
            const dd = await kidData(kid); dd.states[sk.id].needsParent = false; await saveKid(kid, dd); parent("monsters");
          } }, "🙋 شرحتله، كمّل") : "—"));
      }));
      const todayAttempts = d.attempts.filter((a) => a.day === day && !a.flagged);
      wrap.append(h("div", { class: "card stack" },
        h("h2", {}, `${AVATAR[kid]} ${st.names[kid]} — ${banks.map((b) => b.subject + (st.enabled[b.id] === false ? " (مقفولة)" : "")).join(" و")}`),
        h("p", { class: "muted" }, `النهارده: ${Math.round((d.seconds[day] || 0) / 60)} دقيقة، ${todayAttempts.length} إجابة (${todayAttempts.filter((a) => a.correct).length} صح). 🪙 ${d.coins}.`),
        h("table", {}, h("thead", {}, h("tr", {}, ["المهارة", "الوحش", "الميعاد الجاي", "التقدم", "محتاج بابا"].map((t) => h("th", {}, t)))), h("tbody", {}, rows))));
    }
    return wrap;
  }

  async function trialTab() {
    const st = await settings();
    const trial = await S.get("trial", {});
    const day = today();
    const days = Object.keys(trial).map(Number).sort((a, b) => a - b);
    const start = days.length ? days[0] : day;
    const wrap = h("div", { class: "stack" },
      h("p", { class: "muted" }, `يوم ${day - start + 1} من تجربة الـ 12 يوم. سجّل كل يوم: الولد فتح اللعبة إزاي؟ (القرار يوم 12، وقراءة القفل الكامل يوم 18 تقريبًا)`));
    for (const kid of KIDS) {
      const current = (trial[day] || {})[kid];
      wrap.append(h("div", { class: "card stack" }, h("h3", {}, `${AVATAR[kid]} ${st.names[kid]} — النهارده`),
        h("div", { class: "row" }, TRIAL_OPTIONS.map(([v, label]) => h("button", {
          class: "btn small" + (current === v ? "" : " ghost"),
          onclick: async () => { const t = await S.get("trial", {}); t[day] = Object.assign({}, t[day], { [kid]: v }); await S.set("trial", t); parent("trial"); },
        }, label)))));
    }
    const label = Object.fromEntries(TRIAL_OPTIONS);
    wrap.append(h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "اليوم"), KIDS.map((k) => h("th", {}, st.names[k])))),
      h("tbody", {}, days.slice().reverse().map((dd) => h("tr", {}, h("td", {}, dateOf(dd)), KIDS.map((k) => h("td", {}, label[(trial[dd] || {})[k]] || "—")))))));
    return wrap;
  }

  async function settingsTab() {
    const st = await settings();
    const f = {
      pin: h("input", { type: "text", value: st.pin !== "1234" ? st.pin : "", placeholder: "سيبه فاضي: الرقم الموحد على كل الأجهزة", inputmode: "numeric" }),
      nameY: h("input", { type: "text", value: st.names.rose }),
      limY: h("input", { type: "number", min: 5, max: 600, value: st.limitMin.rose }),
      exam: h("input", { type: "checkbox", checked: st.examMode }),
      memes: h("input", { type: "checkbox", checked: !memesOff() }),
      goalY: h("input", { type: "number", min: 0, max: 240, value: st.phone.goalMin.rose }),
      funWd: h("input", { type: "number", min: 0, max: 720, value: st.phone.funMin.weekday }), funWe: h("input", { type: "number", min: 0, max: 720, value: st.phone.funMin.weekend }),
    };
    const enabledBoxes = Object.fromEntries(allBanks().map((b) => [b.id, h("input", { type: "checkbox", checked: st.enabled[b.id] !== false })]));
    const save = async () => {
      // بنحافظ على أي حاجة تانية متحفظة في الإعدادات (زي ضبط مقاطع يوتيوب ytClips)
      await S.set("settings", { ...(await S.get("settings", {})), pin: f.pin.value.trim() || "1234", names: { rose: f.nameY.value.trim() || "وردة" },
        limitMin: { rose: +f.limY.value || 60 }, examMode: f.exam.checked,
        phone: { goalMin: { rose: +f.goalY.value || 0 }, funMin: { weekday: +f.funWd.value || 0, weekend: +f.funWe.value || 0 } },
        enabled: Object.fromEntries(Object.entries(enabledBoxes).map(([id, box]) => [id, box.checked])) });
      try { localStorage.setItem("memesOffByParent", f.memes.checked ? "0" : "1"); } catch (e) { /* مش مهم */ }
      parent("settings");
    };
    const cloudCur = S.getCloudConfig ? S.getCloudConfig() : null;
    const cUrl = h("input", { type: "text", dir: "ltr", placeholder: "رابط Web App (/macros/s/.../exec)", value: (cloudCur && cloudCur.url) || "" });
    const cTok = h("input", { type: "password", dir: "ltr", placeholder: "SYNC_TOKEN", value: (cloudCur && cloudCur.token) || "" });
    const cMsg = h("p", { class: "muted" }, cloudCur ? "✅ الجهاز ده مربوط بسحابة جوجل." : "لسه مش مربوط بسحابة جوجل (شغال على سيرفر البيت / أوفلاين بس).");
    const syncMsg = !S.synced ? "⚠ الصفحة دي مش متوصلة بسيرفر البيت ولا بسحابة، فالتقدّم متسجل على الجهاز ده بس."
      : S.online === false ? "📴 مفيش اتصال دلوقتي. التقدّم متسجل في طابور الجهاز، وهيتبعت لوحده أول ما النت يرجع."
      : S.syncMode === "cloud" ? "☁️ متزامن مع سحابة جوجل (التسجيلات الصوتية بتفضل في البيت)."
      : "✅ متزامن مع سيرفر البيت (E:\\ZEIT_WORK\\kids_progress ونسخ احتياطية على E: وD:).";
    return h("div", { class: "stack" },
      h("div", { class: "card stack" }, h("h3", {}, "الإعدادات"),
        h("label", {}, "رقم سري (اختياري، مش بيتطلب)", f.pin), h("label", {}, "اسمك", f.nameY),
        h("label", {}, "دقايق المذاكرة في اليوم", f.limY),
        h("label", {}, f.exam, " وضع ما قبل الامتحان (+5 دقايق في اليوم)"),
        h("label", {}, f.memes, " 🎬 الميمز شغالة مع الإجابات"),
        h("h3", {}, "📱 تطبيق الموبايل"),
        h("p", { class: "muted" }, "يوتيوب والألعاب والسوشيال وكروم بيفضلوا مقفولين لحد ما الولد يوصل هدف الحل الفعلي النهارده (وقت حل الأسئلة نفسه، والسؤال بيتحسب دقيقتين بالكتير؛ الموقع المفتوح من غير حل مابيتحسبش)، وبعدها بيتفتحوا برصيد الترفيه. تيك توك وأي VPN مقفولين على طول."),
        
        h("label", {}, "رصيد الترفيه في أيام الدراسة (دقيقة)", f.funWd), h("label", {}, "رصيد الترفيه الجمعة والسبت (دقيقة)", f.funWe),
        h("h3", {}, "المواد المفتوحة"),
        h("p", { class: "muted" }, "الوقت اليومي مشترك بين مواد الولد الواحد. افتح المادة الجديدة بعد يوم 12 من التجربة، عشان قياس التجربة مايتلخبطش."),
        allBanks().map((b) => h("label", {}, enabledBoxes[b.id], ` ${st.names[b.kid]} — ${b.subject} ${b.icon || ""}`)),
        h("button", { class: "btn", onclick: save }, "حفظ")),
      h("div", { class: "card stack" }, h("h3", {}, "☁️ الحفظ والمزامنة السحابية"), h("p", { class: "muted" }, syncMsg),
        h("label", {}, "رابط Google Apps Script (Web App)", cUrl),
        h("label", {}, "توكن المزامنة (SYNC_TOKEN)", cTok),
        cMsg,
        h("div", { class: "row" },
          h("button", { class: "btn small", onclick: () => {
            if (S.configureCloud) S.configureCloud(cUrl.value.trim(), cTok.value.trim());
            cMsg.textContent = cUrl.value.trim() && cTok.value.trim() ? "✅ اتحفظ الربط واتبعت طلب مزامنة!" : "اتلغى ربط السحابة على الجهاز ده.";
          } }, "💾 احفظ ربط السحابة"),
          S.forceSync ? h("button", { class: "btn small ghost", onclick: () => { cMsg.textContent = "⏳ جاري المزامنة…"; S.forceSync().then(() => { cMsg.textContent = "✅ تمّت المزامنة بنجاح!"; }, () => { cMsg.textContent = "⚠ ماوصلش للسيرفر أو السحابة دلوقتي."; }); } }, "🔄 زامن دلوقتي") : null)));
  }

  // رقم النسخة تحت الصفحة الأولى (js/version.js)، والدوس عليه بيوري الجديد في كل نسخة
  function versionLine() {
    const v = window.SITE_VERSION;
    if (!v) return null;
    return h("button", { class: "version-line", onclick: () => showModal(h("h3", {}, `📜 النسخة ${v.current} — ${v.date}`),
      ...Object.keys(v.notes).sort((a, b) => b - a).map((n) => h("div", { class: "stack" }, h("b", {}, `النسخة ${n}${Number(n) === v.current ? " (دلوقتي)" : ""}`),
        h("ul", {}, v.notes[n].map((x) => h("li", {}, x))))),
      h("p", { class: "muted" }, "النسخة الجاية بتتبني من آرائكم في «💬 رأيي».")) }, `النسخة ${v.current} · ${v.date}`);
  }
  // ── رابط الموقع للواتساب (طلب بابا 17 نوفمبر): لما الكيو آر مايشتغلش، بابا ينسخ اللينك ويبعته.
  // الرقم لوحده (192.168.0.195:8800) الواتساب مابيعرضوش لينك حي، فبنعمل اسم زي المواقع: 192-168-0-195.nip.io
  // (خدمة DNS مجانية بترجّع نفس الرقم، من غير حساب). محتاجة نت للبحث عن الاسم بس، والرقم موجود تحته احتياطي.
  // العنوان بييجي من السيرفر نفسه (/api/health ← lan)، فبيتغيّر لوحده لو عنوان اللابتوب اتغيّر.
  function shareCard() { return null; // مش مستخدمة في موقع الدراسة ده
  }
  function shareCard_unused() {
    const box = h("div", { class: "card share stack" }, h("div", { class: "muted" }, "🔗 بيجهّز رابط الموقع…"));
    const copy = (text, btn) => {
      const done = () => { const old = btn.textContent; btn.textContent = "✅ اتنسخ"; setTimeout(() => { btn.textContent = old; }, 1800); };
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(done, () => {});
      const ta = h("textarea", { style: "position:fixed;opacity:0" }); ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* مش مهم */ } ta.remove();
    };
    // البدايل من share-links.json (tools/share_links.js، والحارس بيحدّثه لما العنوان يتغيّر)؛ لو مش موجود نعمل البدايل من /api/health
    const fromHealth = () => fetch("/api/health", { cache: "no-store" }).then((r) => r.json()).then((j) => {
      const m = String(j.lan || "").match(/(\d+)\.(\d+)\.(\d+)\.(\d+):(\d+)/);
      if (!m) return [];
      const d = `${m[1]}-${m[2]}-${m[3]}-${m[4]}`;
      return [["nip.io", "بديل 1"], ["sslip.io", "بديل 2"], ["traefik.me", "بديل 3"]].map(([z, label]) => ({ url: `${location.protocol}//${d}.${z}:${m[5]}/`, label }))
        .concat({ url: `${location.protocol}//${m[1]}.${m[2]}.${m[3]}.${m[4]}:${m[5]}/`, label: "الرقم نفسه" });
    });
    fetch("/share-links.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => (j && j.links && j.links.length ? j.links : fromHealth())).then((links) => {
      if (!links.length) return box.remove();
      const show = (u) => u.replace(/^\w+:\/\//, "").replace(/\/$/, "");
      const msg = `تدريب أسلم ويقين 🦁🦋\nجرّب اللينكات بالترتيب لحد ما واحد يفتح (لازم الموبايل على واي فاي البيت):\n${links.map((l, i) => `${i + 1}) ${l.url}`).join("\n")}`;
      box.replaceChildren(h("b", {}, "🔗 رابط الموقع (للواتساب)"),
        h("p", { class: "muted" }, "لو لينك مافتحش على موبايل، جرّب اللي بعده. الأول بيشتغل على أغلب الموبايلات."),
        h("div", { class: "stack" }, links.map((l, i) => h("div", { class: "share-row" },
          h("span", { class: "muted" }, `${i + 1}) ${l.label}`),
          h("a", { class: "share-link", href: l.url, dir: "ltr" }, show(l.url)),
          h("button", { class: "btn small ghost", onclick: (e) => copy(l.url, e.currentTarget) }, "📋 انسخ")))),
        h("div", { class: "row", style: "justify-content:center" },
          h("button", { class: "btn", onclick: (e) => copy(msg, e.currentTarget) }, "📋 انسخ كل البدايل"),
          h("a", { class: "btn ghost", href: `https://wa.me/?text=${encodeURIComponent(msg)}`, target: "_blank", rel: "noopener" }, "📤 ابعتهم واتساب")));    }).catch(() => box.remove());
    return box;
  }

  // ── «🎬 ميمزي» (طلب بابا 17 نوفمبر): الولد يعيد أي ميم شافه زي ما هو عايز. اللي بيحبه فوق ❤️، والباقي بالأحدث.
  // القايمة على الجهاز (localStorage)، وبتتملي من الميمز اللي ظهرتله وهو بيذاكر.
  const SEEN_MAX = 150;
  const seenOf = (kid) => { try { return JSON.parse(localStorage.getItem(`memeSeen:${kid}`) || "[]"); } catch (e) { return []; } };
  function rememberMeme(kid, r) {
    const list = seenOf(kid).filter((m) => m.key !== r.key);
    list.unshift({ key: r.key, file: r.file, text: r.text || "", t: Date.now() });
    try { localStorage.setItem(`memeSeen:${kid}`, JSON.stringify(list.slice(0, SEEN_MAX))); } catch (e) { /* مش مهم */ }
  }
  async function memeLibrary(kid, back) {
    const d = await kidData(kid);
    const taste = window.Reactions ? window.Reactions.tasteOf(d.memeVotes) : {};
    const list = seenOf(kid).filter((m) => (taste[m.key] || 0) > -3).sort((a, b) => ((taste[b.key] || 0) >= 2) - ((taste[a.key] || 0) >= 2) || b.t - a.t);
    const local = window.MemeCache ? window.MemeCache.src : (p) => p;
    const stage = h("div", { class: "reaction-slot" });
    const play = (m) => {
      document.querySelectorAll(".reaction video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
      const video = h("video", { src: local(`assets/reactions/${m.file}`), preload: "metadata", autoplay: true, playsinline: true, controls: true,
        onerror: (e) => e.currentTarget.replaceWith(h("p", { class: "muted" }, "🏠 الفيديو ده على سيرفر البيت بس")) });
      video.muted = isMuted();
      stage.replaceChildren(h("div", { class: "reaction" }, video, m.text ? h("div", { class: "reaction-text" }, m.text) : null,
        h("button", { class: "meme-replay", onclick: () => { video.currentTime = 0; video.play().catch(() => {}); } }, "🔁 تاني"),
        voteBar({ kid, key: m.key })));
      stage.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    render(h("div", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: back }, "↩ رجوع"), h("span", {}, "🎬 ميمزي"), muteButton()),
      h("div", { class: "card stack", style: "text-align:center" },
        h("p", { class: "muted" }, list.length ? "دوس على أي ميم يشتغل تاني. اللي بتحبه فوق ❤️." : "لسه مفيش ميمز. ذاكر شوية وهتتجمع هنا 😄"),
        stage,
        h("div", { class: "meme-grid" }, list.map((m) => h("button", { class: "meme-thumb", "aria-label": m.text || "ميم", onclick: () => play(m) },
          h("img", { src: local(`assets/reactions/posters/${m.file.replace(/\.mp4$/, ".jpg")}`), alt: "", loading: "lazy", onerror: (e) => { e.currentTarget.replaceWith(h("span", {}, "🎬")); } }),
          (taste[m.key] || 0) >= 2 ? h("span", { class: "meme-heart" }, "❤️") : null)))));
  }

  // ── «💬 رأيي» (طلب بابا 17 نوفمبر): زرار ثابت في كل الشاشات، الولد يكتب أو يسجّل بصوته رأيه في الموقع.
  // بيتحفظ في d.feedback (بيتزامن مع اللابتوب)، وبابا يشوفه في «💬 آراء الولاد»، وكلود بيجمعه بـ tools/kids_feedback.js للتطوير.
  let currentKid = null;
  const FB_MAX_SEC = 45;
  // مكان التعليق بالظبط (طلب بابا 17 نوفمبر): الشاشة والمادة والدرس والسؤال اللي ظاهر دلوقتي، عشان كل رأي يتربط بمكانه
  function feedbackSpot() {
    const txt = (sel) => ((document.querySelector(sel) || {}).textContent || "").replace(/\s+/g, " ").trim();
    const prompt = txt("#app .prompt");
    const bank = currentBankId ? window.BANKS[currentBankId] : null;
    const q = bank && prompt ? bank.questions.find((x) => String(x.prompt).replace(/\s+/g, " ").trim() === prompt) : null;
    const lesson = txt("#app .lesson-card h2") || txt("#app details[open] summary");
    // أول عنوان فيه كلام (مش نقط التقدّم ●○ اللي في شريط المعركة)
    const title = [...document.querySelectorAll("#app .topbar > span")].filter((s) => !s.querySelector("button")).map((s) => s.textContent.replace(/\s+/g, " ").trim()).find((s) => /[\u0600-\u06FFA-Za-z]{2}/.test(s));
    return { screen: title || txt("#app h1") || txt("#app h2"), bank: currentBankId || null,
      skill: q ? q.skill : null, q: q ? q.id : null, prompt: prompt.slice(0, 200) || null, lesson: lesson.slice(0, 120) || null };
  }
  const spotText = (s) => (typeof s === "string" ? s : !s ? "" : [s.bank && window.BANKS[s.bank] ? window.BANKS[s.bank].subject : null,
    s.screen, s.lesson ? `الدرس: ${s.lesson}` : s.skill && s.bank && window.BANKS[s.bank] ? `الدرس: ${(window.BANKS[s.bank].skills.find((k) => k.id === s.skill) || {}).name || s.skill}` : null, s.prompt ? `السؤال${s.q ? ` (${s.q})` : ""}: ${s.prompt}` : null].filter(Boolean).join(" ← "));
  async function feedbackBox(pick, mode) {
    const st = await settings();
    const kid = pick || currentKid;
    if (!kid) {
      return showModal(h("h3", {}, "💬 مين عايز يقول رأيه؟"), h("div", { class: "row", style: "justify-content:center" },
        KIDS.map((k) => h("button", { class: "btn big", onclick: () => { modal.close(); feedbackBox(k); } }, `${AVATAR[k]} ${st.names[k]}`))));
    }
    const spot = feedbackBox.spot || feedbackSpot(); // المكان بيتاخد لحظة الدوس على الزرار، قبل ما الشاشة تتغير
    feedbackBox.spot = spot;
    const head = [h("h3", {}, `💬 رأيك يا ${st.names[kid]}`), h("p", { class: "muted", dir: "auto" }, "📍 ", spotText(spot) || "الصفحة الرئيسية")];
    // يا كتابة يا صوت: اختيار واحد
    if (!mode) {
      return showModal(...head, h("div", { class: "row", style: "justify-content:center" },
        h("button", { class: "btn big", onclick: () => feedbackBox(kid, "text") }, "✍️ أكتب"),
        h("button", { class: "btn big", onclick: () => feedbackBox(kid, "voice") }, "🎙 أسجّل بصوتي")));
    }
    const status = h("div", { class: "muted" });
    let body; let value = () => null;
    if (mode === "text") {
      const text = h("textarea", { class: "fb-text", rows: 4, dir: "auto", placeholder: "اكتب: إيه اللي عجبك؟ إيه اللي ضايقك؟ عايز إيه يتغيّر هنا؟" });
      setTimeout(() => text.focus(), 50);
      body = text; value = () => (text.value.trim() ? { text: text.value.trim() } : null);
    } else {
      const preview = h("div");
      let audio = null;
      const setAudio = (url) => { audio = url; preview.replaceChildren(h("audio", { src: url, controls: true })); status.textContent = "✅ صوتك اتسجّل"; };
      let voice;
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
        let mr = null; let timer = null;
        voice = h("button", { class: "btn", onclick: async () => {
          if (mr) { mr.stop(); return; }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const chunks = [];
            mr = new MediaRecorder(stream);
            mr.ondataavailable = (e) => chunks.push(e.data);
            mr.onstop = () => { clearTimeout(timer); stream.getTracks().forEach((x) => x.stop()); mr = null; voice.textContent = "🎙 سجّل تاني";
              const fr = new FileReader(); fr.onload = () => setAudio(fr.result); fr.readAsDataURL(new Blob(chunks, { type: chunks[0] ? chunks[0].type : "audio/webm" })); };
            mr.start(); voice.textContent = "⏹ وقّف التسجيل"; status.textContent = `🔴 بيسجّل… (${FB_MAX_SEC} ثانية بالكتير)`;
            timer = setTimeout(() => mr && mr.stop(), FB_MAX_SEC * 1000);
          } catch (e) { status.textContent = "الميكروفون مش متاح هنا. ارجع واختار «✍️ أكتب» 🙂"; }
        } }, "🎙 ابدأ التسجيل");
      } else {
        // المتصفح على شبكة البيت (http) مابيدّيش الميكروفون للصفحة، فبنفتح مسجّل الموبايل نفسه
        const file = h("input", { type: "file", accept: "audio/*", capture: "user", hidden: true, onchange: () => {
          const f = file.files[0];
          if (!f) return;
          if (f.size > 3 * 1024 * 1024) { status.textContent = "التسجيل طويل أوي. سجّل أقل من دقيقة."; return; }
          const fr = new FileReader(); fr.onload = () => setAudio(fr.result); fr.readAsDataURL(f);
        } });
        voice = h("span", {}, file, h("button", { class: "btn", onclick: () => file.click() }, "🎙 افتح المسجّل"));
      }
      body = h("div", { class: "stack" }, h("div", { class: "row", style: "justify-content:center" }, voice), preview);
      value = () => (audio ? { audio } : null);
    }
    const send = async () => {
      const v = value();
      if (!v) { status.textContent = mode === "text" ? "اكتب كلمة الأول 🙂" : "سجّل بصوتك الأول 🙂"; return; }
      const d = await kidData(kid);
      d.feedback = (d.feedback || []).concat(Object.assign({ t: Date.now(), day: today(), mode, where: spotText(spot), spot }, v));
      await saveKid(kid, d);
      feedbackBox.spot = null;
      modal.close();
      sfx("star");
    };
    showModal(...head, body, status, h("div", { class: "row", style: "justify-content:center" },
      h("button", { class: "btn big", onclick: send }, "📨 ابعت"), h("button", { class: "btn ghost", onclick: () => feedbackBox(kid) }, "↩ غيّر")));
  }
  async function feedbackTab() {
    const st = await settings();
    const wrap = h("div", { class: "stack" }, h("p", { class: "muted" }, "اللي الولاد كتبوه أو سجّلوه من زرار «💬 رأيي»، ومكان كل رأي بالظبط. الأحدث فوق. التسجيلات بتتحوّل لكلام مكتوب بـ tools\\kids_feedback.js."));
    for (const kid of KIDS) {
      const list = ((await kidData(kid)).feedback || []).slice().reverse();
      wrap.append(h("div", { class: "card stack" }, h("h3", {}, `${AVATAR[kid]} ${st.names[kid]} (${list.length})`),
        list.length ? list.map((f) => h("div", { class: "fb-item" }, h("div", { class: "muted", dir: "auto" }, `${dateOf(f.day)} — 📍 ${spotText(f.spot) || f.where || ""}`),
          f.text ? h("p", { dir: "auto" }, f.text) : null, f.audio ? h("audio", { src: f.audio, controls: true }) : null,
          f.transcript ? h("p", { class: "muted", dir: "auto" }, "📝 ", f.transcript) : null)) : h("p", { class: "muted" }, "لسه مفيش.")));
    }
    return wrap;
  }
  document.body.append(h("button", { class: "fb-float", "aria-label": "قول رأيك", onclick: () => { feedbackBox.spot = feedbackSpot(); feedbackBox(); } }, "💬 رأيي"));
  applyLang();

  // ── تنسيق الموبايل (طلب أسلم 19 نوفمبر): زرار «كمّل / التالي / يلا» بيتثبّت تحت الشاشة (.dock في css/style.css)،
  //    فالولد مايسكرولش عشان يكمّل. بيشتغل على كل الشاشات من غير ما نعدّل كل واحدة. على اللابتوب الـ CSS مابيعملش حاجة.
  const NEXT_BTN = /^(كمّل|التالي|فهمت|يلا)(?!.*:)/;
  let dockQueued = false;
  function updateDock() {
    dockQueued = false;
    const app = document.getElementById("app");
    if (!app) return;
    app.querySelectorAll(".dock-btn").forEach((x) => x.classList.remove("dock-btn"));
    const btns = [...app.querySelectorAll("button.btn")].filter((x) => !x.disabled && x.offsetParent !== null && NEXT_BTN.test(x.textContent.trim()));
    const b = btns[btns.length - 1]; // الزرار نفسه هو اللي بيتثبّت (مش الصف ولا الكارت اللي جواه)
    if (b) b.classList.add("dock-btn");
    document.body.classList.toggle("has-dock", !!b);
  }  new MutationObserver(() => { if (!dockQueued) { dockQueued = true; requestAnimationFrame(updateDock); } }).observe(document.getElementById("app"), { childList: true, subtree: true });
  home();
  // السحابة بطيئة أحيانًا: لو التقدّم وصل بعد ما الرئيسية اترسمت وماحدش دخل درس، نرسمها تاني
  if (S && S.pulled && S.raceLost) S.pulled.then(() => { if (S.raceLost() && currentKid === null) home(); }).catch(() => {});
})();
