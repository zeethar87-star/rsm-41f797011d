// موجّه التعلّم (18 نوفمبر، برومبت «فكّ وافهم في كل المواد»): بيقرا أداء الولد الحقيقي ويقترح الخطوة الجاية، ويقول ليه.
// دوال صافية بس (من غير واجهة ولا تخزين) عشان تتختبر لوحدها. الأولويات قابلة للضبط ومش نسب علمية ثابتة:
//   1) مراجعة «فكّ وافهم» ميعادها جه.
//   2) غلطة متكررة بدليل (من الأسئلة العادية أو فكّ وافهم) ← شرح موجّه بوصفة نوع الغلطة، أو فحص المتطلب السابق.
//   3) مادة لسه ماتقاستش ← تجربة تشخيص خفيفة.
//   4) الباقي: الولد يختار بين مهمتين.
// قلة الدليل (أقل من 3 محاولات) = «محتاجين فحص قصير»، مش «ضعيف». ومفيش محاولات = «لم تُقَس»، مش صفر.
(function (root) {
  "use strict";
  const MIN_EVIDENCE = 3;

  // كل الأدلة لمهارة من النظامين من غير ما الإجابة الواحدة تتحسب مرتين (نفس t ونفس السؤال من جهازين)
  function evidence(d, qById, skill) {
    const seen = new Set();
    const old = (d.attempts || []).filter((a) => !a.flagged && qById[a.q] && (a.skill || qById[a.q].skill) === skill)
      .filter((a) => { const k = `${a.t}|${a.q}`; if (seen.has(k)) return false; seen.add(k); return true; });
    const gold = (d.goldAttempts || []).filter((a) => a.skill === skill && a.step !== "reason")
      .filter((a) => { const k = `${a.t}|${a.step}|${a.seed}`; if (seen.has(k)) return false; seen.add(k); return true; });
    const indep = old.filter((a) => !a.hinted).map((a) => ({ correct: a.correct, day: a.day, err: null }))
      .concat(gold.filter((a) => a.independent).map((a) => ({ correct: a.correct, day: a.day, err: a.err })));
    const wrong = indep.filter((x) => !x.correct);
    const errs = {};
    for (const a of gold) { const e = a.firstErr || (!a.correct && a.err); if (e && e !== "طلب الشرح") errs[e] = (errs[e] || 0) + 1; }
    const topErr = Object.entries(errs).sort((x, y) => y[1] - x[1])[0];
    const days = indep.map((x) => x.day).filter((x) => x != null);
    return { attempts: indep.length, independentRight: indep.filter((x) => x.correct).length, wrong: wrong.length,
      recentWrong: indep.slice(-4).filter((x) => !x.correct).length, topErr: topErr ? topErr[0] : null,
      lastSeen: days.length ? Math.max(...days) : null };
  }

  // ctx = { kid, banks: [bank], d: بيانات الولد, gold: window.GOLD, Gold: محرك gold, today }
  function suggest(ctx) {
    const { banks, d, gold, Gold, today } = ctx;
    const qById = {};
    for (const b of banks) for (const q of b.questions) qById[q.id] = q;
    const out = [];
    const defs = Object.values(gold || {}).filter((g) => banks.some((b) => b.id === g.bank));
    for (const g of defs) {
      const ev = evidence(d, qById, g.skill);
      const st = (d.gold || {})[g.skill];
      const name = (banks.find((b) => b.id === g.bank).skills.find((s) => s.id === g.skill) || {}).name || g.title;
      const base = { bank: g.bank, skill: g.skill, title: g.title, name, evidence: ev };
      if (Gold && Gold.modeFor(st, today) === "review") {
        out.push(Object.assign(base, { priority: 1, action: "review", recipeId: null, confidence: "established",
          reason: "ميعاد مراجعتها جه: نفتكرها لوحدنا من غير شرح.", nextOnSuccess: "مراجعة أبعد (3 ثم 7 أيام)", nextOnFailure: "خطوة لورا وشرح بالطريقة المناسبة" }));
        continue;
      }
      if (ev.recentWrong >= 2) {
        const recipe = ev.topErr && g.recipeFor ? g.recipeFor[ev.topErr] || null : null;
        const pre = g.prereq && ev.topErr && (g.prereq.when || []).includes(ev.topErr);
        out.push(Object.assign(base, { priority: 2, action: pre ? "check-prerequisite" : "guided", recipeId: recipe,
          confidence: ev.attempts < MIN_EVIDENCE ? "needs-check" : "likely",
          reason: ev.attempts < MIN_EVIDENCE ? `غلط ${ev.recentWrong} من آخر ${Math.min(4, ev.attempts)}، والمحاولات قليلة: نحتاج فحص قصير`
            : `غلط ${ev.recentWrong} من آخر 4 محاولات${ev.topErr ? ` (أغلبها: ${ev.topErr})` : ""}`,
          nextOnSuccess: "تقليل المساعدة وبعدين سؤال لوحده", nextOnFailure: pre ? "نشرح المتطلب السابق الأول" : "طريقة شرح تانية بدل تكرار نفس الاختيار" }));
        continue;
      }
      if (!ev.attempts && !(st && (st.runs || []).length)) {
        out.push(Object.assign(base, { priority: 3, action: "independent", recipeId: null, confidence: "needs-check",
          reason: "لم تُقَس لسه: تحدّي واحد يعرّفنا مكانه", nextOnSuccess: "سؤال نقل", nextOnFailure: "شرح موجّه" }));
        continue;
      }
      out.push(Object.assign(base, { priority: 4, action: Gold && Gold.level(st) >= 2 ? "transfer" : "independent", recipeId: null,
        confidence: ev.attempts >= MIN_EVIDENCE ? "likely" : "needs-check", reason: "تمرين حر يقوّي المهارة",
        nextOnSuccess: "سؤال بشكل تاني", nextOnFailure: "شرح موجّه" }));
    }
    // ترتيب: الأولوية، وبعدها الأقدم في آخر مرة اتشافت (عشان مانحبسش الولد في مادة واحدة)، وكل مادة مرة واحدة في أول الاقتراحات
    out.sort((a, b) => a.priority - b.priority || (a.evidence.lastSeen ?? -1) - (b.evidence.lastSeen ?? -1));
    const firstPerBank = []; const rest = []; const used = new Set();
    for (const s of out) { if (!used.has(s.bank) && firstPerBank.length < 4) { used.add(s.bank); firstPerBank.push(s); } else rest.push(s); }
    return firstPerBank.concat(rest);
  }

  // لتقرير بابا: حالة كل مادة (مقاسة ولا لأ) من غير ما عدم القياس يبقى صفر
  function bankStatus(bank, d) {
    const ids = new Set(bank.questions.map((q) => q.id));
    const n = (d.attempts || []).filter((a) => !a.flagged && ids.has(a.q)).length
      + (d.goldAttempts || []).filter((a) => a.bank === bank.id).length;
    return n ? `${n} محاولة` : "لم تُقَس";
  }

  const api = { MIN_EVIDENCE, evidence, suggest, bankStatus };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Router = api;
})(typeof window !== "undefined" ? window : globalThis);
