// تحليل استخدام كل ولد للوحة بابا: الوقت كل يوم، والانتظام، وكل مادة خدت قد إيه، وأحسن وقت في اليوم، والتعب جوه القعدة.
// دوال صافية بس على بيانات الولد (نفس شكل kidData)، عشان تتختبر لوحدها. نقاط الضعف في الدروس نفسها في تقرير بابا (reportTab).
(function (root) {
  "use strict";

  const SLOTS = [[0, "السهر"], [6, "الصبح"], [12, "الضهر"], [15, "العصر"], [18, "المغرب"], [21, "الليل"]];
  const slotOf = (t) => { const hr = new Date(t).getHours(); return SLOTS.filter(([from]) => hr >= from).pop()[1]; };
  const pctOf = (l) => (l.length ? Math.round((l.filter((a) => a.correct).length / l.length) * 100) : null);
  const sum = (l) => l.reduce((x, y) => x + y, 0);
  const MIN_SLOT = 10;      // أقل عدد إجابات عشان الفترة تتحسب
  const SESSION_GAP = 20 * 60000; // فاصل أكتر من كده = قعدة جديدة
  const EARLY = 10, LATE = 15;   // أول 10 إجابات في القعدة قصاد اللي بعد السؤال 15

  // opts: { today: رقم اليوم، subjects: { رقم البنك: اسم المادة } للمواد المفتوحة، girl: true ليقين }
  function usage(d, opts) {
    const T = opts.today;
    const subjects = opts.subjects || {};
    const at = (d.attempts || []).filter((a) => !a.flagged);
    const secs = d.seconds || {};
    const visits = d.visits || {};
    const byDay = {};
    at.forEach((a) => { (byDay[a.day] = byDay[a.day] || []).push(a); });

    const days = [];
    for (let k = 13; k >= 0; k--) {
      const day = T - k; const l = byDay[day] || [];
      days.push({ day, minutes: Math.round((secs[day] || 0) / 60), visits: visits[day] || 0, answers: l.length, pct: pctOf(l) });
    }

    const studied = (day) => (secs[day] || 0) >= 60; // ثواني قليلة (فتح وقفل) مش يوم مذاكرة
    let streak = 0;
    for (let day = studied(T) ? T : T - 1; studied(day); day--) streak++;
    let missed7 = 0;
    for (let day = T - 7; day < T; day++) if (!studied(day)) missed7++;

    const range = (from, to) => ({ mins: Math.round(sum(Object.keys(secs).filter((x) => x > from && x <= to).map((x) => secs[x])) / 60),
      l: at.filter((a) => a.day > from && a.day <= to) });
    const cur = range(T - 7, T); const prev = range(T - 14, T - 7);
    const week = { minutes: cur.mins, prevMinutes: prev.mins, pct: pctOf(cur.l), prevPct: pctOf(prev.l) };

    const perBank = {};
    Object.entries(d.bankSeconds || {}).filter(([day]) => day > T - 7).forEach(([, m]) => {
      Object.entries(m || {}).forEach(([bank, s]) => { perBank[bank] = (perBank[bank] || 0) + s; });
    });
    const subjects7 = Object.entries(perBank).filter(([bank]) => subjects[bank]).sort((x, y) => y[1] - x[1])
      .map(([bank, s]) => ({ bank, subject: subjects[bank], minutes: Math.round(s / 60) }));
    const untouched7 = Object.keys(subjects).filter((bank) => !perBank[bank]).map((bank) => subjects[bank]);

    const bySlot = {};
    at.forEach((a) => { if (a.t) (bySlot[slotOf(a.t)] = bySlot[slotOf(a.t)] || []).push(a); });
    const slots = SLOTS.map(([, name]) => ({ name, n: (bySlot[name] || []).length, pct: pctOf(bySlot[name] || []) }));
    const counted = slots.filter((s) => s.n >= MIN_SLOT).sort((x, y) => y.pct - x.pct);
    const best = counted.length >= 2 ? counted[0] : null;
    const worst = counted.length >= 2 ? counted[counted.length - 1] : null;

    const early = [], late = [];
    let pos = 0, last = 0;
    at.filter((a) => a.t).sort((x, y) => x.t - y.t).forEach((a) => {
      pos = a.t - last > SESSION_GAP ? 0 : pos + 1; last = a.t;
      if (pos < EARLY) early.push(a); else if (pos >= LATE) late.push(a);
    });
    const fatigue = early.length >= 10 && late.length >= 10 && pctOf(early) - pctOf(late) >= 15
      ? { after: LATE, early: pctOf(early), late: pctOf(late) } : null;

    const g = opts.girl;
    const tips = [];
    if (best && worst && best.pct - worst.pct >= 15)
      tips.push(`أحسن وقت ${g ? "ليها" : "ليه"}: ${best.name} (${best.pct}% صح)، وأضعف وقت: ${worst.name} (${worst.pct}%). خلّي المذاكرة الصعبة ${best.name}.`);
    if (fatigue)
      tips.push(`${g ? "بتتعب" : "بيتعب"} بعد حوالي ${fatigue.after} سؤال في القعدة (من ${fatigue.early}% لـ ${fatigue.late}% صح): خلّي القعدة أقصر وكتّر عددها.`);
    if (untouched7.length) tips.push(`مواد ${g ? "ماقربتلهاش" : "ماقربلهاش"} الأسبوع ده: ${untouched7.join("، ")}.`);
    if (missed7 >= 3) tips.push(`${g ? "فاتها" : "فاته"} ${missed7} أيام من آخر 7.`);
    if (prev.mins >= 30 && cur.mins < prev.mins * 0.7)
      tips.push(`وقت المذاكرة قلّ عن الأسبوع اللي فات: ${cur.mins} دقيقة بدل ${prev.mins}.`);

    return { days, streak, missed7, week, subjects7, untouched7, slots, best, worst, fatigue, tips };
  }

  // وقت الشاشة اللي بيبعته تطبيق الموبايل (android/) لـ /api/progress/<الولد>screen:
  // { days: { رقم اليوم: { video, game, social, study, other, total (دقايق), top: [[اسم التطبيق، دقايق، النوع]] } } }
  const KINDS = ["video", "game", "social", "web", "study", "other", "total"]; // web = كروم والمتصفحات
  function screen(data, opts) {
    if (!data || !data.days) return null;
    const T = opts.today;
    const days = [];
    for (let k = 6; k >= 0; k--) days.push(Object.assign({ day: T - k }, ...KINDS.map((x) => ({ [x]: ((data.days[T - k] || {})[x]) || 0 }))));
    const avg7 = Object.fromEntries(KINDS.map((x) => [x, Math.round(sum(days.map((dd) => dd[x])) / 7)]));
    const fun = avg7.video + avg7.game + avg7.social + avg7.web;
    const tips = [];
    if (fun >= 30 && fun > 3 * avg7.study)
      tips.push(`فيديو وألعاب وسوشيال ${fun} دقيقة في اليوم، قصاد ${avg7.study} دقيقة مذاكرة على الموبايل.`);
    return { today: days[6], top: (data.days[T] || {}).top || [], days, avg7, tips, updatedAt: data._updatedAt || null };
  }

  // وقت الحل الفعلي في يوم: مجموع وقت كل إجابة (ms)، والسؤال اللي اتساب مفتوح بيتحسب دقيقتين بالكتير.
  // التطبيق مفتوح من غير حل = صفر، والدوس العشوائي = ثواني. نفس الحساب في تطبيق الموبايل (Rules.activeSec).
  const MAX_Q_MS = 120000;
  function activeSeconds(d, day) {
    const ms = ((d && d.attempts) || []).filter((a) => a.day === day && !a.flagged).map((a) => Math.min(Number(a.ms) || 0, MAX_Q_MS));
    return Math.round(sum(ms) / 1000);
  }

  const api = { usage, screen, activeSeconds };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Insights = api;
})(typeof window !== "undefined" ? window : globalThis);
