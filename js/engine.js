// محرك الوحوش: دوال صافية بس (مفيش واجهة ولا تخزين هنا) عشان تتختبر لوحدها.
// القواعد من قرار مجلس مجمّع الأفكار (ideas/kill-the-mistakes/final.md).
(function (root) {
  "use strict";

  const STEPS = [0, 1, 3, 7];   // نفس الجلسة، بكرة، بعد 3 أيام، بعد 7 أيام
  const PATROL_DAYS = 30;       // دورية المقبرة بعد القفل
  const KILL = { hits: 3, days: 2, forms: 2, gapFromWrong: 7 };
  const COINS = { firstTry: 2, again: 1, hit: 1, kill: 2, patrol: 1 }; // القفل مايزيدش عن الصح من أول مرة

  function dayNumber(date) {
    // التاريخ المحلي كرقم يوم ثابت، من غير ما فرق التوقيت يزحزحه
    const d = date instanceof Date ? date : new Date(date);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  }

  function newSkillState(skill) {
    return { skill, status: "none", size: 0, stage: 0, due: null, lastWrongDay: null, lastWrongQ: null,
             hits: [], needsParent: false, wrongsByDay: {}, lockedOn: null, kills: 0, firstDay: null };
  }

  function clone(s) {
    return JSON.parse(JSON.stringify(s));
  }

  // الضربات القديمة مالهاش evidence: «كمّل» كانت إنتاج والاختيار تعرّف
  const evidenceOf = (h) => h.evidence || (h.form === "fill" ? "production" : "recognition");

  // rules.requireProduction (قرار مجلس الدمج): ضربة إنتاج واحدة على الأقل؛ بتتفعل للبنوك الجديدة بس
  // المسافة بتتحسب من آخر غلطة، أو من أول نجاح لو المهارة ماتغلطش فيها خالص («بتتعلم»)
  const anchorOf = (s) => (s.lastWrongDay !== null ? s.lastWrongDay : s.firstDay == null ? null : s.firstDay);
  function canKill(s, rules = {}) {
    const anchor = anchorOf(s);
    if (s.hits.length < KILL.hits || anchor === null) return false;
    const days = new Set(s.hits.map((h) => h.day)).size;
    const forms = new Set(s.hits.map((h) => h.form)).size;
    const last = s.hits[s.hits.length - 1].day;
    if (rules.requireProduction && !s.hits.some((h) => evidenceOf(h) === "production")) return false;
    return days >= KILL.days && forms >= KILL.forms && last - anchor >= KILL.gapFromWrong;
  }

  // a = { questionId, form, correct, hinted, day, firstTime, evidence, practiceOnly, rules }
  // practiceOnly: سؤال بخيارين (التخمين 50%) — الغلط فيه بيتحسب، والصح تمرين مابيقدّمش الوحش
  function applyAnswer(state, a) {
    const s = clone(state);
    const events = [];
    let coins = 0;

    if (!a.correct) {
      const wasLocked = s.status === "locked";
      if (s.status === "none" || s.status === "learning") { s.status = "alive"; s.size = 1; events.push("born"); }
      else if (wasLocked) { s.status = "zombie"; s.size = 1; s.hits = []; events.push("zombie"); }
      else { s.size += 1; events.push("grew"); }
      if (!wasLocked && s.hits.length) s.hits.pop(); // خطوة واحدة لورا، مش من الأول
      s.stage = wasLocked ? 0 : Math.max(0, s.stage - 1);
      s.due = a.day;                                  // يرجعله في نفس الجلسة
      s.lastWrongDay = a.day;
      s.lastWrongQ = a.questionId;
      s.wrongsByDay[a.day] = (s.wrongsByDay[a.day] || 0) + 1;
      if (s.wrongsByDay[a.day] >= 2 && !s.needsParent) { s.needsParent = true; events.push("needs-parent"); }
      return { state: s, events, coins };
    }

    if (a.hinted) { events.push("hinted-no-progress"); return { state: s, events, coins }; }

    if (a.practiceOnly && s.status !== "none") { events.push("practice-only"); return { state: s, events, coins }; }

    if (s.status === "none") {
      // rules.noReplayCoins: الإعادة ماتجمّعش عملات (البرومبت [33])
      coins += a.firstTime ? COINS.firstTry : (a.rules && a.rules.noReplayCoins ? 0 : COINS.again);
      events.push(a.firstTime ? "first-try" : "correct");
      // rules.trackPassed (قرار مجلس الدمج): أول إنتاج صح من غير وحش = «بتتعلم» ومراجعة متجدولة،
      // عشان المهارة اللي اتجاوبت صح ماتفضلش من غير حالة ولا مراجعة
      if (a.rules && a.rules.trackPassed && (a.evidence || evidenceOf({ form: a.form })) === "production") {
        s.status = "learning"; s.firstDay = a.day;
        s.hits.push({ day: a.day, form: a.form, evidence: "production" });
        s.stage = 1; s.due = a.day + STEPS[1];
        events.push("learning");
      }
    } else if (s.status === "alive" || s.status === "zombie" || s.status === "learning") {
      if (s.due !== null && a.day >= s.due) {
        s.hits.push({ day: a.day, form: a.form, evidence: a.evidence || evidenceOf({ form: a.form }) });
        s.stage = Math.min(s.stage + 1, STEPS.length - 1);
        s.due = a.day + STEPS[s.stage];
        coins += COINS.hit;
        events.push("hit");
        if (canKill(s, a.rules)) {
          s.status = "locked"; s.size = 0; s.lockedOn = a.day; s.due = a.day + PATROL_DAYS;
          s.kills += 1; s.needsParent = false; coins += COINS.kill;
          events.push("killed");
        }
      } else {
        events.push("early"); // قبل ميعاده: تمرين من غير تقدّم
      }
    } else if (s.status === "locked") {
      if (a.day >= s.due) { s.due = a.day + PATROL_DAYS; coins += COINS.patrol; events.push("patrol-ok"); }
      else events.push("early");
    }
    return { state: s, events, coins };
  }

  // حالات الإتقان بتاعة البرومبت متشافة من حالة الوحش (العرض والعملات والوقت مابيغيّروهاش)
  function masteryOf(s) {
    if (!s || s.status === "none") return "unseen";
    if (s.status === "locked") return "stable";
    if (!s.hits.length) return "tried";
    const anchor = anchorOf(s);
    const retrieved = s.hits.some((h) => evidenceOf(h) === "production" && anchor !== null && h.day - anchor >= 1);
    return retrieved ? "retrieved" : "passed";
  }

  function isDue(s, day) {
    return s.status !== "none" && !s.needsParent && s.due !== null && day >= s.due;
  }

  // يختار سؤال من مهارة: معتمد ومش موقوف، ومختلف عن آخر سؤال غلط فيه، والأحسن بشكل غير آخر شكل نجح فيه
  function pickForSkill(skill, ctx, s, used) {
    const pool = ctx.questions.filter((q) => q.skill === skill && ctx.approved.has(q.id)
      && !ctx.suspended.has(q.id) && !used.has(q.id));
    if (!pool.length) return null;
    const lastForm = s && s.hits.length ? s.hits[s.hits.length - 1].form : null;
    const score = (q) => (s && q.id === s.lastWrongQ ? 2 : 0) + (lastForm && q.form === lastForm ? 1 : 0)
      + (ctx.seen[q.id] || 0) * 0.01;
    return pool.slice().sort((x, y) => score(x) - score(y))[0];
  }

  // ctx = { questions, skills, states, approved:Set, suspended:Set, seen:{id:count}, day, max, maxSkills }
  function pickSession(ctx) {
    const used = new Set();
    const out = [];
    const states = ctx.states || {};
    // 1) الوحوش اللي ميعادها جه
    for (const skill of ctx.skills) {
      const s = states[skill];
      if (s && isDue(s, ctx.day) && out.length < ctx.max) {
        const q = pickForSkill(skill, ctx, s, used);
        if (q) { used.add(q.id); out.push(q.id); }
      }
    }
    // 2) أسئلة جديدة، بالتبادل بين عدد محدود من المهارات (يقين: مهارتين بس)
    const fresh = ctx.skills.filter((sk) => !(states[sk] && states[sk].needsParent))
      .map((sk) => ctx.questions.filter((q) => q.skill === sk && ctx.approved.has(q.id)
        && !ctx.suspended.has(q.id) && !ctx.seen[q.id] && !used.has(q.id)))
      .filter((list) => list.length)
      .slice(0, ctx.maxSkills || ctx.skills.length);
    let i = 0;
    while (out.length < ctx.max && fresh.some((l) => l.length)) {
      const list = fresh[i % fresh.length];
      if (list.length) { const q = list.shift(); used.add(q.id); out.push(q.id); }
      i += 1;
    }
    return out;
  }

  function checkAnswer(q, given) {
    const norm = (v) => String(v).trim().replace(/\s+/g, " ").replace(/,/g, "");
    const accepted = [q.answer].concat(q.accept || []).map(norm);
    return accepted.includes(norm(given));
  }

  const api = { STEPS, PATROL_DAYS, KILL, COINS, dayNumber, newSkillState, applyAnswer, isDue, pickSession, checkAnswer, canKill, masteryOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== "undefined" ? window : globalThis);
