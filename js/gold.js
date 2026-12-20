// البوابة الذهبية (17 نوفمبر، طلب بابا): رحلة تعلّم لكل مهارة بالتفكيك والتحليل وإعادة البناء والاسترجاع.
// الرحلة: تحدّي تشخيص ← (لو غلط أو طلب الفكرة) فكّ السؤال ← اختار القاعدة ← ركّب الحل ← اشرح قرارك
//         ← جرّب لوحدك بسؤال جديد ← سؤال نقل بسياق تاني ← مراجعة في يوم تاني (0، 1، 3، 7 زي محرك الوحوش).
// الأسئلة بتتولّد من بذرة (seed) بقوالب مدقّقة في data/gold/*.js، فأي سؤال غلط فيه الولد يتعاد زي ما هو.
// مشاهدة الشرح أو الحل مابترفعش الإتقان؛ الإتقان من الإجابة المستقلة بس، والاسترجاع في يوم تاني بصيغة مختلفة.
// الجزء الصافي (فوق) بيتختبر لوحده في node، والواجهة (play) بتاخد h و render من app.js.
(function (root) {
  "use strict";

  const STEPS = [0, 1, 3, 7]; // نفس جدول محرك الوحوش
  const IDEA = "ورّيني الفكرة";
  const LEVELS = ["لسه", "بيتعلم", "عدّى لوحده", "استرجع بعد يوم", "ثابت"];

  // ── عشوائية ثابتة من بذرة ──
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    const pick = (l) => l[int(0, l.length - 1)];
    const shuffle = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i -= 1) { const j = int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
    return { next, int, pick, shuffle };
  }
  const newSeed = () => Math.floor(Math.random() * 2147483646) + 1;

  // ── التصحيح ──
  // الأرقام: عربي أو إنجليزي، والفاصلة العربي، وفاصلة الآلاف، والأصفار الزيادة في الآخر
  function cleanNum(v) {
    let s = String(v).trim().replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[٫]/g, ".").replace(/[,،\s]/g, "");
    if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return null;
    if (s.startsWith(".")) s = "0" + s;
    s = s.replace(/\.$/, "");
    let [i, f = ""] = s.split(".");
    i = i.replace(/^0+(?=\d)/, "");
    f = f.replace(/0+$/, "");
    return f ? `${i}.${f}` : i;
  }
  const normText = (v) => String(v).trim().replace(/\s+/g, " ").replace(/[.!?]$/, "").toLowerCase();
  // ask = { form: mcq|num|build, answer, accept? }؛ given = نص، أو مصفوفة في البناء
  function check(ask, given) {
    if (ask.form === "build") return Array.isArray(given) && given.length === ask.answer.length && given.every((g, i) => g === ask.answer[i]);
    if (ask.form === "num") { const g = cleanNum(given); return g !== null && [ask.answer].concat(ask.accept || []).some((a) => cleanNum(a) === g); }
    return [ask.answer].concat(ask.accept || []).some((a) => normText(a) === normText(given));
  }
  // سبب الغلط من الاختيار نفسه لو القالب حدده، وإلا «غير محدد» (من غير ما نتهمه بالسرحان)
  function errorOf(ask, given) {
    if (ask.form === "mcq") { const c = (ask.choices || []).find((x) => normText(x.text) === normText(given)); return (c && c.err) || "غير محدد"; }
    if (ask.errOf) return ask.errOf(given) || "غير محدد";
    return "غير محدد";
  }

  // ── السؤال من البذرة ──
  // def.make(r, role) بيرجّع سؤال؛ role = diag | solo | transfer | review
  function item(def, seed, role) {
    const it = def.make(rng(seed), role);
    return Object.assign({ seed, role, tpl: def.version || 1 }, it);
  }

  // ── الجدولة والإتقان ──
  // state = { stage, due, passedDay, retrievedDay, runs: [{t, day, mode, result}], run (الجلسة المفتوحة), t }
  const fresh = () => ({ stage: 0, due: null, passedDay: null, retrievedDay: null, runs: [], run: null, t: 0 });
  function modeFor(s, day) {
    if (!s || !s.stage) return "learn";
    if (s.due !== null && day >= s.due && day > (s.passedDay ?? -1)) return "review";
    return "practice"; // عدّى ومش وقت مراجعته: تمرين حر مابيغيّرش المرحلة
  }
  // result: pass (لوحده) | assisted | fail
  function after(s, mode, result, day, t) {
    const o = Object.assign(fresh(), s || {});
    o.runs = (o.runs || []).concat({ t, day, mode, result });
    o.run = null;
    o.t = t;
    if (mode === "learn") {
      if (result === "pass") { o.stage = 1; o.passedDay = day; o.due = day + STEPS[1]; }
      else { o.stage = 0; o.due = day; }
    } else if (mode === "review") {
      if (result === "pass") {
        o.stage = Math.min(o.stage + 1, STEPS.length);
        if (o.retrievedDay == null) o.retrievedDay = day;
        o.due = day + STEPS[Math.min(o.stage, STEPS.length - 1)];
      } else {
        o.stage = Math.max(0, o.stage - 1); // خطوة لورا بس، زي الوحوش
        o.due = o.stage ? day + 1 : day;
      }
    }
    return o;
  }
  // 0 لسه، 1 بيتعلم، 2 عدّى لوحده (نفس اليوم)، 3 استرجع بعد يوم، 4 ثابت (استرجع تاني بعد 3 أيام أو أكتر)
  function level(s) {
    if (!s || !(s.runs || []).length) return 0;
    if (s.stage >= 3) return 4;
    if (s.stage === 2) return 3;
    if (s.stage === 1) return 2;
    return 1;
  }

  // ── وصفات الشرح (18 نوفمبر): الفهم ثابت وطريقة الوصول بتتغيّر حسب نوع الغلطة ──
  // item.paths = { main: [...خطوات], concrete: [...], contrast: [...] } (main = item.steps لو مش موجودة)
  // def.recipeFor = { "نوع الغلطة": "اسم الطريقة" }، و def.recipes = { "اسم الطريقة": { title } } للعرض
  // لو الطريقة الأساسية اتعرضت آخر مرتين ومفيش غلطة بتحدد، بنجرّب طريقة تانية مدقّقة عشان الشرح مايبقاش نفس الشكل
  function pathFor(def, it, err, lastPaths) {
    const paths = Object.assign({ main: it.steps || [] }, it.paths || {});
    const ids = Object.keys(paths).filter((k) => (paths[k] || []).length);
    const byErr = err && def.recipeFor && def.recipeFor[err];
    if (byErr && paths[byErr] && paths[byErr].length) return { id: byErr, steps: paths[byErr], why: "err" };
    const last = (lastPaths || []).slice(-2);
    if (last.length === 2 && last.every((p) => p === "main") && ids.length > 1) {
      const alt = ids.find((k) => k !== "main");
      return { id: alt, steps: paths[alt], why: "variety" };
    }
    return { id: "main", steps: paths.main, why: "default" };
  }

  // ── الدمج بين الأجهزة: الحالة الأحدث (t)، والجلسات والمحاولات من الاتنين ──
  function unionBy(a, b, key) {
    const m = new Map();
    for (const x of (a || []).concat(b || [])) if (!m.has(key(x))) m.set(key(x), x);
    return [...m.values()].sort((x, y) => (x.t || 0) - (y.t || 0));
  }
  function merge(a, b) {
    const out = {};
    for (const k of [...new Set(Object.keys(a || {}).concat(Object.keys(b || {})))].sort()) {
      const x = (a || {})[k]; const y = (b || {})[k];
      const base = y && (!x || (y.t || 0) > (x.t || 0)) ? y : x;
      out[k] = Object.assign({}, base, { runs: unionBy(x && x.runs, y && y.runs, (r) => `${r.t}|${r.mode}`) });
    }
    return out;
  }
  const attemptKey = (x) => `${x.t}|${x.skill}|${x.step}|${x.seed}`;

  // ── ملخص لتقرير بابا ──
  // atts = محاولات المهارة دي بس
  function summary(s, atts) {
    const indep = atts.filter((x) => x.independent);
    const helped = atts.filter((x) => !x.independent && x.help > 0 && x.help < 3);
    const shown = atts.filter((x) => x.help === 3);
    const errs = {};
    for (const x of atts) { const e = x.firstErr || (!x.correct && x.err); if (e) errs[e] = (errs[e] || 0) + 1; }
    const worst = Object.entries(errs).sort((p, q) => q[1] - p[1])[0];
    return {
      level: level(s), label: LEVELS[level(s)],
      indepRight: indep.filter((x) => x.correct).length, indepTotal: indep.length,
      helped: helped.length, shown: shown.length,
      stuck: worst ? worst[0] : null, due: s ? s.due : null,
    };
  }

  // ═════════════ الواجهة ═════════════
  // opts = { h, render, sfx, speak, react(ok, slot), def, state, day, kidName, onAttempt(a), onState(s), onExit, deep() }
  function play(opts) {
    const { h, render, sfx, speak, def, onExit } = opts;
    const day = opts.day;
    let state = Object.assign(fresh(), opts.state || {});
    const dir = def.lang === "en" ? "ltr" : "rtl";
    const say = (t) => speak(t, "ar");
    // الأرقام والكسور جوه جملة عربي تتعزل LTR، عشان «7/100» و«0.07» مايتقلبوش
    const mix = (text) => String(text).split(/(\d[\d.,/%]*\d%?|\d%?)/).map((p, i) => (i % 2 ? h("bdi", { dir: "ltr" }, p) : p));
    let shownAt = Date.now();
    let tick = 0;
    const stamp = () => Date.now() * 10 + ((tick += 1) % 10); // t فريد حتى لو محاولتين في نفس الملّي ثانية

    // الجلسة المفتوحة بتتحفظ، فلو الصفحة اتقفلت يكمّل من نفس السؤال
    let run = state.run && state.run.day === day ? state.run : null;
    const mode = run ? run.mode : modeFor(state, day);
    if (!run) run = { day, mode, seeds: [newSeed(), newSeed(), newSeed(), newSeed()], phase: mode === "review" ? "review1" : "diag", log: [] };
    const saveRun = () => { state = Object.assign({}, state, { run, t: Date.now() }); opts.onState(state); };

    const record = (it, step, ask, given, correct, help, independent, firstErr) => {
      const a = { t: stamp(), at: Date.now(), day, skill: def.skill, bank: def.bank, tpl: it.tpl, seed: it.seed, role: it.role, step,
        given: Array.isArray(given) ? given.join(" ") : String(given), correct, help, independent,
        err: correct ? null : given === IDEA ? "طلب الشرح" : errorOf(ask, given), ms: Date.now() - shownAt };
      if (firstErr) a.firstErr = firstErr; // في الخطوات الموجّهة: نوع أول غلطة حتى لو وصل للصح بعد التلميح
      run.log.push({ step, correct, help, independent });
      opts.onAttempt(a);
      return a;
    };

    // ── أجزاء الشاشة ──
    const top = (label) => h("div", { class: "topbar" },
      h("button", { class: "btn ghost small", onclick: () => { saveRun(); onExit(); } }, "↩ خروج"),
      h("span", {}, `🧩 ${def.title}`), h("span", { class: "muted" }, label));
    const promptBox = (it) => {
      // it.listen = { text, lang }: سؤال استماع؛ الكلمة بتتقال ومابتتكتبش في السؤال (زي «اسمعي واختاري»)
      if (it.listen) setTimeout(() => speak(it.listen.text, it.listen.lang || "en"), 300);
      return [it.pic ? h("div", { class: "gold-pic", "aria-hidden": "true" }, it.pic) : null,
        it.listen ? h("div", { class: "row", style: "justify-content:center" }, h("button", { class: "btn", onclick: () => speak(it.listen.text, it.listen.lang || "en") }, "🔊 اسمع تاني")) : null,
        h("div", { class: "prompt", dir: it.dir || dir }, it.prompt)];
    };

    // منطقة الإجابة: اختيار، أو رقم، أو بناء بالدوس (من غير سحب)
    function answerBox(ask, adir, go) {
      if (ask.form === "mcq") {
        // الترتيب بيتلخبط كل مرة (إلا لو الاختيارات ليها ترتيب طبيعي زي 10، 100، 1,000) عشان الولد مايحفظش مكان الإجابة
        const list = ask.keepOrder ? ask.choices : ask.choices.map((c) => [Math.random(), c]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
        return h("div", { class: "choices" }, list.map((c) => h("button", { class: "choice", dir: c.dir || adir, "data-v": c.text,
          onclick: (e) => go(c.text, e.currentTarget) }, (c.dir || adir) === "rtl" ? mix(c.text) : c.text)));
      }
      if (ask.form === "num") {
        const input = h("input", { class: "answer-input", dir: "ltr", inputmode: "decimal", autocomplete: "off", "aria-label": "الإجابة" });
        const send = () => input.value.trim() && go(input.value, input);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
        setTimeout(() => input.focus(), 50);
        return h("div", { class: "row", style: "justify-content:center" }, input, h("button", { class: "btn", onclick: send }, "✔ تأكيد"));
      }
      // build: خانات فاضية، والدوس على بطاقة يحطها في أول خانة فاضية، والدوس على خانة يرجّعها
      const placed = Array(ask.answer.length).fill(null);
      const slots = h("div", { class: "gold-slots", dir: ask.dir || adir });
      const pool = h("div", { class: "gold-tiles", dir: ask.dir || adir });
      const preview = h("div", { class: "gold-preview", dir: ask.dir || adir });
      const ok = h("button", { class: "btn", disabled: true, onclick: () => go(placed.map((p) => ask.tiles[p])) }, "✔ تأكيد");
      const draw = () => {
        slots.replaceChildren(...placed.map((p, i) => h("button", { class: "gold-slot" + (p === null ? "" : " full"), "aria-label": `خانة ${i + 1}`,
          onclick: () => { if (p !== null) { placed[i] = null; draw(); } } }, p === null ? "" : ask.tiles[p])));
        pool.replaceChildren(...ask.tiles.map((t, j) => h("button", { class: "tile", disabled: placed.includes(j),
          onclick: () => { const k = placed.indexOf(null); if (k >= 0) { placed[k] = j; sfx("tap"); draw(); } } }, t)));
        ok.disabled = placed.includes(null);
        // الكلمة اللي بتتركّب بتبان متجمعة (المثنى مثلًا: نَجْمَ + تَان = نَجْمَتَان)
        if (ask.joiner === "") preview.textContent = placed.every((p) => p === null) ? "" : placed.map((p) => (p === null ? "" : ask.tiles[p])).join("");
      };
      draw();
      return h("div", { class: "stack" }, slots, ask.joiner === "" ? preview : null, pool, h("div", { class: "row", style: "justify-content:center" }, ok));
    }
    const showRight = (ask) => (ask.form === "build" ? ask.answer.join(ask.joiner ?? " ") : ask.answer);

    // سؤال مستقل (تشخيص، لوحدك، نقل، مراجعة): من غير تلميح إلا لو طلبه، والتلميح بيخلّيها «بمساعدة»
    function independent(it, label, onDone, allowIdea) {
      shownAt = Date.now();
      const ask = it.ask;
      const slot = h("div", { class: "reaction-slot" });
      const fb = h("div");
      let hinted = 0;
      let done = false;
      const hintBox = h("div");
      const tools = toolsRow(it, ask, () => done, () => { done = true; }, () => {
        hinted = Math.min(hinted + 1, it.hints.length);
        hintBox.replaceChildren(h("div", { class: "feedback" }, "💡 ", mix(it.hints[hinted - 1])));
        if (hinted >= it.hints.length) tools.querySelector("button").dataset.last = "1";
      }, allowIdea);
      const go = (given, el) => {
        if (done) return;
        done = true;
        const ok = check(ask, given);
        const help = hinted;
        const att = record(it, it.role, ask, given, ok, help, help === 0);
        document.querySelectorAll(".choice, .tile, .gold-slot").forEach((b) => { b.disabled = true; });
        tools.remove(); hintBox.remove(); // بعد الإجابة التلميح والفكرة مالهمش لازمة
        if (el && el.classList) el.classList.add(ok ? "right" : "wrong");
        sfx(ok ? "hit" : "wrong");
        if (help === 0) opts.react(ok, slot);
        fb.replaceChildren(slot, ok
          ? h("div", { class: "feedback good" }, help ? "✅ صح بمساعدة التلميح" : "✅ صح لوحدك!")
          : h("div", { class: "feedback bad stack" }, h("div", {}, "الصح: ", h("b", { dir: it.dir || dir }, showRight(ask))), it.solution ? h("div", { dir: "auto" }, mix(it.solution)) : null),
          h("div", { class: "row", style: "justify-content:center;margin-top:10px" }, h("button", { class: "btn", onclick: () => onDone(ok, help, att) }, "كمّل ▶")));
      };
      render(top(label), h("div", { class: "card stack gold" }, ...promptBox(it),
        it.say ? h("div", { class: "muted", style: "text-align:center" }, mix(it.say)) : null,
        answerBox(ask, it.dir || dir, go), hintBox, fb, tools));
    }
    function toolsRow(it, ask, getDone, setDone, hint, idea) {
      return h("div", { class: "row", style: "justify-content:center" },
          (it.hints || []).length && !opts.noHints ? h("button", { class: "btn ghost small", onclick: (e) => {
            if (getDone()) return;
            hint();
            if (e.currentTarget.dataset.last === "1") e.currentTarget.disabled = true;
          } }, "💡 تلميح") : null,
          idea && !opts.noHints ? h("button", { class: "btn ghost small", onclick: () => { if (getDone()) return; setDone();
            record(it, it.role, ask, IDEA, false, 0, false); guided(it, "طلب الشرح"); } }, "🔎 ورّيني الفكرة") : null);
    }

    // خطوة موجّهة: محاولة، وبعد الغلط تلميح 1 ثم تلميح 2، والتالتة الحل بسببه، وبعدين كمّل
    function guidedStep(it, st, n, total, onDone) {
      shownAt = Date.now();
      const fb = h("div");
      let tries = 0;
      let done = false;
      let firstErr = null;
      const go = (given, el) => {
        if (done) return;
        const ok = check(st, given);
        if (!ok && !firstErr) firstErr = errorOf(st, given);
        if (ok) {
          done = true;
          record(it, st.step, st, given, true, tries, false, firstErr);
          if (el && el.classList) el.classList.add("right");
          sfx("hit");
          fb.replaceChildren(h("div", { class: "feedback good" }, "✅ ", mix(st.why || "تمام")),
            h("div", { class: "row", style: "justify-content:center;margin-top:10px" }, h("button", { class: "btn", onclick: onDone }, "التالي ▶")));
          return;
        }
        tries += 1;
        sfx("wrong");
        if (el && el.classList) { el.classList.add("wrong"); if (st.form === "mcq") el.disabled = true; }
        if (tries < 3) {
          const hint = (st.hints || [])[tries - 1] || st.why;
          fb.replaceChildren(h("div", { class: "feedback" }, tries === 1 ? "🤔 فكّر تاني: " : "💡 ", mix(hint)));
          if (st.form !== "mcq") step(); // البناء والرقم يتعادوا فاضيين، والتلميح فاضل ظاهر
          return;
        }
        done = true;
        record(it, st.step, st, given, false, 3, false, firstErr);
        document.querySelectorAll(".choice, .tile, .gold-slot").forEach((b) => { b.disabled = true; });
        fb.replaceChildren(h("div", { class: "feedback bad stack" }, h("div", {}, "الحل: ", h("b", { dir: st.dir || it.dir || dir }, showRight(st))), st.why ? h("div", {}, mix(st.why)) : null),
          h("div", { class: "row", style: "justify-content:center;margin-top:10px" }, h("button", { class: "btn", onclick: onDone }, "فهمت، كمّل ▶")));
      };
      const step = () => {
        render(top(`خطوة ${n} من ${total}`),
          h("div", { class: "card stack gold" }, h("div", { class: "gold-step" }, st.icon || "🧩", " ", st.title),
            ...promptBox(it),
            h("p", { class: "deep-say" }, mix(st.q)),
            answerBox(st, st.dir || (st.form === "build" ? it.dir || dir : "rtl"), go), fb));
      };
      step();
    }

    // الشرح الموجّه على نفس السؤال: الفكرة، وبعدين الخطوات (فكّ، حلّل، ركّب، اشرح)
    function guided(it, err) {
      // المتطلب السابق (def.prereq = { skill, when: [أنواع غلط] }): فحص قصير للمتطلب الأول، ولو غلط فيه نشرحه هو وبعدين نرجع
      const pre = def.prereq && root.GOLD && root.GOLD[def.prereq.skill];
      if (pre && err && (def.prereq.when || []).includes(err) && !run.preDone) { run.preDone = true; return prereqCheck(pre, it, err); }
      const path = pathFor(def, it, err, state.lastPaths);
      run.phase = "guided"; run.path = path.id; run.err = err || null;
      state.lastPaths = (state.lastPaths || []).concat(path.id).slice(-3);
      saveRun();
      const recipe = (def.recipes || {})[path.id];
      const idea = ((it.pathIdea || {})[path.id] || (recipe && recipe.idea) || it.idea || def.idea || []);
      const steps = path.steps || [];
      const showIdea = () => {
        render(top("الفكرة"), h("div", { class: "card stack gold lesson-card", dir: "rtl" },
          h("div", { class: "deep-icon" }, def.icon || "🧩"), h("h2", {}, recipe && recipe.title ? recipe.title : "يلا نفكّها سوا خطوة خطوة"),
          ...idea.map((line) => h("p", { class: "deep-say" }, mix(line))),
          h("div", { class: "row", style: "justify-content:center" },
            h("button", { class: "btn ghost small", onclick: () => say(idea.join(". ")) }, "🔊 اسمع"),
            opts.deep ? h("button", { class: "btn ghost small", onclick: () => opts.deep(() => play(Object.assign({}, opts, { state }))) }, "📖 الشرح الكامل") : null),
          h("button", { class: "btn big", onclick: () => next(0) }, "يلا ▶")));
      };
      const next = (k) => (k >= steps.length ? solo() : guidedStep(it, steps[k], k + 1, steps.length, () => next(k + 1)));
      showIdea();
    }

    // فحص المتطلب السابق: سؤال واحد مستقل من مهارة المتطلب؛ الصح يكمّل على المهارة، والغلط يشرح المتطلب بخطواته الأول
    function prereqCheck(pre, mainIt, err) {
      const pit = item(pre, run.seeds[0] + 7, "diag");
      shownAt = Date.now();
      independent(Object.assign({}, pit, { hints: [] }), `قبلها: ${pre.title}`, (ok) => {
        if (ok) return guided(mainIt, err);
        const steps = pit.steps || [];
        const next = (k) => (k >= steps.length ? guided(mainIt, err) : guidedStep(pit, steps[k], k + 1, steps.length, () => next(k + 1)));
        next(0);
      }, false);
    }

    // اشرح قرارك: بعد الصح المستقل. الصح بسبب غلط مايتحسبش إتقان كامل
    let reasonOk = true;
    function reason(it, then) {
      const st = it.reason;
      if (!st) return then();
      shownAt = Date.now();
      const fb = h("div");
      let done = false;
      render(top("ليه؟"), h("div", { class: "card stack gold" }, ...promptBox(it),
        h("div", { class: "feedback good" }, "الإجابة: ", h("b", { dir: it.dir || dir }, showRight(it.ask))),
        h("p", { class: "deep-say" }, mix(st.q || "إيه اللي خلّاك تختار كده؟")),
        answerBox(st, "rtl", (given, el) => {
          if (done) return;
          done = true;
          const ok = check(st, given);
          if (!ok) reasonOk = false;
          record(it, "reason", st, given, ok, 0, true);
          document.querySelectorAll(".choice").forEach((b) => { b.disabled = true; if (b.dataset.v && check(st, b.dataset.v)) b.classList.add("right"); });
          if (el) el.classList.add(ok ? "right" : "wrong");
          sfx(ok ? "hit" : "wrong");
          fb.replaceChildren(h("div", { class: "feedback " + (ok ? "good" : "bad") }, ok ? "✅ بالظبط! " : "🤔 السبب الصح: ", mix(st.why)),
            h("div", { class: "row", style: "justify-content:center;margin-top:10px" }, h("button", { class: "btn", onclick: then }, "كمّل ▶")));
        }), fb));
    }

    // ── مراحل الجلسة ──
    let soloOk = false;
    let transferOk = false;
    let anyRight = false;
    function diag() {
      run.phase = "diag"; saveRun();
      const it = item(def, run.seeds[0], "diag");
      // من غير صوت هنا: بابا قال صوت «تحدّي صغير» مالوش لازمة (17 نوفمبر)
      independent(it, "تحدّي", (ok, help, att) => {
        anyRight = anyRight || ok;
        // اللي حلّ لوحده مابيتجبرش على خطوات الشرح. يقين (skipReason): أي إجابة صح، حتى بتلميح، تعدّي من غير شرح (رأيها 21 نوفمبر)
        if (ok && (!help || opts.skipReason)) return reason(it, solo);
        guided(it, att && att.err);
      }, true);
    }
    function solo(retry = false) {
      run.phase = retry ? "solo2" : "solo"; saveRun();
      const it = item(def, run.seeds[retry ? 3 : 1], "solo");
      independent(it, retry ? "محاولة كمان لوحدك" : "جرّب لوحدك", (ok, help) => {
        anyRight = anyRight || ok;
        if (ok && !help) { soloOk = true; return transfer(); }
        if (!retry) return solo(true);
        transfer();
      }, false);
    }
    function transfer() {
      run.phase = "transfer"; saveRun();
      const it = item(def, run.seeds[2], "transfer");
      independent(it, "سؤال بشكل تاني", (ok, help) => { anyRight = anyRight || ok; transferOk = ok && !help; end(); }, false);
    }
    function review(k) {
      run.phase = `review${k}`; saveRun();
      const it = item(def, run.seeds[k - 1], k === 1 ? "review" : "transfer");
      independent(it, `مراجعة ${k} من 2`, (ok, help) => {
        if (k === 1) { soloOk = ok && !help; return ok && !help ? reason(it, () => review(2)) : review(2); }
        transferOk = ok && !help;
        end();
      }, false);
    }

    function end() {
      const result = soloOk && transferOk && reasonOk ? "pass" : soloOk || transferOk || anyRight ? "assisted" : "fail";
      const before = level(state);
      state = after(state, run.mode === "practice" ? "practice" : run.mode, result, day, Date.now());
      opts.onState(state);
      const lv = level(state);
      const msg = {
        pass: run.mode === "review" ? "🧠 افتكرتها لوحدك بعد أيام! دي اسمها فاهم بجد." : "🌟 حلّيت لوحدك سؤال جديد وسؤال بشكل تاني!",
        assisted: "👏 اتعلمت الخطوات. نجرّب لوحدك تاني قريب.",
        fail: "💪 الخطوة دي محتاجة تكرار. هنرجعلها تاني النهارده.",
      }[result];
      const when = state.due === null ? "" : state.due <= day ? "المراجعة الجاية: النهارده" : state.due === day + 1 ? "المراجعة الجاية: بكرة" : `المراجعة الجاية: بعد ${state.due - day} أيام`;
      render(h("div", { class: "card stack gold", style: "text-align:center" },
        h("div", { class: "monster" }, result === "pass" ? "🏆" : result === "assisted" ? "🧩" : "💪"),
        h("h2", {}, msg),
        h("div", { class: "gold-ladder", "aria-label": "مستوى المهارة" }, LEVELS.slice(1).map((name, i) => h("span", { class: i + 1 <= lv ? "on" : "" }, name))),
        lv > before ? h("div", { class: "feedback good" }, "⬆️ طلعت درجة: ", LEVELS[lv]) : null,
        h("p", { class: "muted" }, when),
        h("div", { class: "row", style: "justify-content:center" },
          h("button", { class: "btn big", onclick: () => play(Object.assign({}, opts, { state })) }, "🔁 جولة كمان"),
          h("button", { class: "btn ghost", onclick: onExit }, "رجوع"))));
      sfx(result === "pass" ? "win" : "tap");
    }

    // ── البداية أو الاستكمال ──
    const ph = run.phase;
    if (ph === "review1" || ph === "review2") return review(ph === "review2" ? 2 : 1);
    if (ph === "solo" || ph === "solo2") return solo(ph === "solo2");
    if (ph === "transfer") return transfer();
    if (ph === "guided") return guided(item(def, run.seeds[0], "diag"), run.err);
    return diag();
  }

  const api = { pathFor, STEPS, LEVELS, rng, cleanNum, check, errorOf, item, fresh, modeFor, after, level, merge, attemptKey, unionBy, summary, play };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Gold = api;
})(typeof window !== "undefined" ? window : globalThis);
