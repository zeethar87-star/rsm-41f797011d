// ردود الفعل: فيديو قصير بعد الإجابة من «بنك ردود الفعل»، بخريطة الأماكن بتاعته (أول قاعدة تنطبق من فوق لتحت).
// بيتنادى بعد ما التقدّم والشرح يتسجلوا؛ عمره ما بيغيّر نقط ولا إتقان ولا بيأخر الشرح.
// لو مفيش فيديو ينفع (حدود أو مفيش ملف) بيرجّع الكلام البديل بس.
(function (root) {
  "use strict";

  // الشرط «اسم_gte/eq/lt/mod» بيتقارن بقيمة الاسم في السياق، وأي شرط تاني لازم يساوي القيمة. شرط مش معروف = مش متحقق.
  function holds(ctx, key, want) {
    const m = key.match(/^(.*)_(gte|eq|lt|mod)$/);
    if (!m) return key in ctx && ctx[key] === want;
    const v = ctx[m[1]];
    if (typeof v !== "number") return false;
    return m[2] === "gte" ? v >= want : m[2] === "eq" ? v === want : m[2] === "lt" ? v < want : v % want === 0;
  }

  // بديل كل نوع لما حوضه يخلص أو يتقفل: الصح ياخد من أنواع الصح، والغلط من أنواع الغلط، عشان كل إجابة يبقى ليها ميم
  const BACKUP = {
    CORRECT_L1: ["CORRECT_L2", "CORRECT_L3"], CORRECT_L2: ["CORRECT_L1", "CORRECT_L3"], CORRECT_L3: ["CORRECT_L2", "COMBO"],
    COMBO: ["CORRECT_L3", "CORRECT_L2"], SMART_CORRECT: ["CORRECT_L3", "CORRECT_L2"], BOSS_WIN: ["COMBO", "CORRECT_L3"],
    WRONG_FUNNY: ["WRONG_SOFT", "NEUTRAL_ACK"], WRONG_SOFT: ["NEUTRAL_ACK", "HINT"], NEUTRAL_ACK: ["WRONG_SOFT", "HINT"],
    HINT: ["NEUTRAL_ACK", "WRONG_SOFT"], NEAR_MISS: ["WRONG_SOFT"], RETRY: ["WRONG_SOFT"],
  };

  // لو النوع وبدايله خلصوا: أي ميم من نفس العيلة (صح بصح، وغلط بغلط) قبل ما نسمح بتكرار قريب
  const FAMILY_OK = ["CORRECT_L1", "CORRECT_L2", "CORRECT_L3", "COMBO", "SMART_CORRECT", "BOSS_WIN"];
  const FAMILY_BAD = ["WRONG_SOFT", "WRONG_FUNNY", "NEUTRAL_ACK", "HINT", "NEAR_MISS", "RETRY"];
  const familyOf = (cls) => (FAMILY_OK.includes(cls) ? FAMILY_OK : FAMILY_BAD.includes(cls) ? FAMILY_BAD : []);

  // ذوق الولد (طلب بابا 3 نوفمبر): ريأكشن زي فيسبوك على كل ميم. votes = [{t, k: بصمة المقطع, r: نوع الريأكشن}]
  // المعجب بيرجع أكتر وأسرع، والمرفوض بيقل، واللي اترفض بشكل متكرر (مجموعه HIDE_AT أو أقل) مابيظهرش تاني للولد ده.
  const VOTES = { like: 1, love: 2, care: 1, haha: 2, wow: 1, sad: -1, angry: -2 };
  const HIDE_AT = -3;
  function tasteOf(votes) {
    const out = {};
    for (const v of votes || []) if (VOTES[v.r] !== undefined) out[v.k] = (out[v.k] || 0) + VOTES[v.r];
    return out;
  }

  // جلسة واحدة (معركة أو تدريب). ev: {event, ku, response_ms, hint_used, guessable, boss_cleared, subject}
  // mem: ذاكرة بتعيش بين الجلسات {n, last: {بصمة: رقم العرض}, nilo}: نفس المقطع مايرجعش قبل ما كذا مقطع تاني يعدّي،
  // ومقاطع نيلو (قطرة المية، من غير صوت) مرة واحدة بالكتير كل NILO_EVERY عرض
  // taste: {بصمة: مجموع الريأكشن} من tasteOf، وبيتحدّث وهو شغال لما الولد يدوس ريأكشن
  function session(data, rand = Math.random, mem = { n: 0, last: {}, nilo: -Infinity }, taste = {}) {
    const s = { q: 0, wrong: 0, kuErr: {}, recover: {}, streak: 0, rapid: 0, funnyOff: 0, classPlays: {}, plays: {}, lastKey: {} };
    const classCap = { WRONG_FUNNY: data.cooldowns.wrong_funny_max_session, BOSS_WIN: data.cooldowns.boss_win_max_session };
    const total = new Set(Object.values(data.assets).map((a) => a.key)).size;
    // طلب بابا 17 نوفمبر: «بلاش تكرار أوي». المقطع مايرجعش قبل ما معظم البنك يعدّي، والمعجب بيرجع بعد 50 ميم بالظبط
    const gap = Math.max(data.cooldowns.same_clip_questions || 10, 60, Math.floor(total * 0.75));
    const LIKED_GAP = 50;
    const NILO_EVERY = data.nilo_every || 10;
    let subject = null;

    function eligible(pool, strict) {
      const byKey = {};
      for (const id of pool) {
        const a = data.assets[id];
        if (!a || (s.plays[id] || 0) >= a.max) continue;
        const liking = taste[a.key] || 0;
        if (liking <= HIDE_AT) continue;
        const seen = mem.last[a.key];
        const wait = liking >= 2 ? Math.min(gap, LIKED_GAP) : gap; // اللي عجبه بيرجعله أسرع شوية
        // strict: 2 = البعد الكامل، 1 = نص المسافة (لو نوع الميم خلص)، 0 = آخر حل عشان كل إجابة ليها ميم
        if (seen !== undefined && mem.n - seen < (strict === 2 || strict === true ? wait : strict === 1 ? Math.ceil(wait / 2) : Math.min(wait, 15))) continue;
        if (!a.audio && mem.n - mem.nilo < NILO_EVERY) continue;
        // المقطع اللي بيخص نفس المادة واخد فرصة أكبر (تلاتة في تلاتة للرياضيات، سكول يعني مدرسة للإنجليزي)
        const weight = a.weight * (subject && (a.subjects || []).includes(subject) ? 4 : 1)
          * (liking > 0 ? 1 + Math.min(liking, 6) / 2 : liking < 0 ? 0.3 : 1);
        if (!byKey[a.key] || weight > byKey[a.key].weight) byKey[a.key] = { id, weight };
      }
      return Object.values(byKey);
    }
    const poolOf = (cls) => Object.keys(data.assets).filter((id) => data.assets[id].cls === cls);

    function choose(rule) {
      const text = rule.fallback_text || (data.fallbacks || {})[rule.pool_class] || "";
      const cls = rule.pool_class || "HINT";
      const cap = Math.min(rule.max_per_session ?? Infinity, classCap[cls] ?? Infinity);
      const open = rule.action === "PLAY" && (s.classPlays[cls] || 0) < cap;
      let options = open ? eligible(rule.pool, 2) : [];
      // حوض القاعدة خلص أو اتقفل: نجرب أنواع قريبة، وبعدين نسمح بتكرار أقرب، عشان مفيش إجابة من غير ميم
      for (const strict of [2, 1, 0]) {
        if (options.length) break;
        for (const b of [...new Set([cls].concat(BACKUP[cls] || [], familyOf(cls)))]) {
          if (b === cls && !open) continue;
          options = eligible(poolOf(b), strict);
          if (options.length) break;
        }
      }
      // الميم اللي الولد بيحبه (من نفس العيلة) بيدخل الاختيار في أي نوع، أول ما الـ 50 ميم بتوعه يعدّوا
      const fam = familyOf(cls);
      if (fam.length) {
        const have = new Set(options.map((o) => data.assets[o.id].key));
        const loved = eligible(Object.keys(data.assets).filter((id) => fam.includes(data.assets[id].cls) && (taste[data.assets[id].key] || 0) >= 2), 2);
        options = options.concat(loved.filter((o) => !have.has(data.assets[o.id].key)));
      }
      if (!options.length) return { id: null, text, cls };
      let r = rand() * options.reduce((t, o) => t + o.weight, 0);
      const pick = options.find((o) => (r -= o.weight) < 0) || options[options.length - 1];
      const a = data.assets[pick.id];
      s.plays[pick.id] = (s.plays[pick.id] || 0) + 1;
      s.lastKey[a.key] = s.q;
      mem.last[a.key] = mem.n;
      if (!a.audio) mem.nilo = mem.n;
      mem.n += 1;
      if (open) s.classPlays[cls] = (s.classPlays[cls] || 0) + 1;
      return { id: pick.id, key: a.key, file: a.file, text: a.text || text, cls };
    }

    function react(ev) {
      subject = ev.subject || null;
      const answered = (ev.event === "ANSWER_CORRECT" || ev.event === "ANSWER_WRONG") && !ev.boss_cleared;
      const assisted = Boolean(ev.hint_used || ev.guessable);
      let recovered = false;
      if (answered && ev.event === "ANSWER_WRONG") {
        s.wrong += 1;
        s.kuErr[ev.ku] = (s.kuErr[ev.ku] || 0) + 1;
        s.recover[ev.ku] = true;
        s.streak = 0;
        s.rapid = ev.response_ms < data.RAPID_MS ? s.rapid + 1 : 0;
      } else if (answered) {
        s.rapid = 0;
        // «ذكية» = أول صح لوحده بعد غلطة في نفس المهارة، مش كل صح بعدها
        recovered = !assisted && Boolean(s.recover[ev.ku]);
        if (!assisted) delete s.recover[ev.ku];
        if (!assisted) s.streak += 1; // الإجابة بمساعدة أو بالتخمين ماتزوّدش الكومبو
      }
      const ctx = {
        same_ku_errors: s.kuErr[ev.ku] || 0, rapid_wrong_streak: s.rapid, session_wrong_count: s.wrong,
        response_ms: ev.response_ms ?? 0, wrong_funny_played_session: s.classPlays.WRONG_FUNNY || 0,
        wrong_funny_disabled_questions_remaining: s.funnyOff, streak: s.streak,
        hint_used_or_guessable: assisted, boss_cleared: Boolean(ev.boss_cleared), independent_recovery_or_transfer: recovered,
      };
      const rule = data.rules.find((r) => r.event === ev.event && Object.entries(r.when).every(([k, v]) => holds(ctx, k, v)));
      const result = rule ? choose(rule) : null;
      if (answered) {
        // العدّاد بيتختار بيه الأول وبعدين ينقص؛ الغلط السريع المتكرر بيرجّعه 10
        s.funnyOff = rule && rule.disable_wrong_funny_questions ? rule.disable_wrong_funny_questions : Math.max(0, s.funnyOff - 1);
        s.q += 1;
      }
      return result;
    }

    return { react, state: s, mem };
  }

  root.Reactions = { session, holds, tasteOf, VOTES, HIDE_AT };
  if (typeof module !== "undefined") module.exports = root.Reactions;
})(typeof window !== "undefined" ? window : globalThis);
