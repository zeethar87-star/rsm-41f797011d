// قواعد تركيب الجلسة (برة محرك الوحوش، قرار مجلس الإنجليزي): وقت الإنجليزي، والسؤال الصوتي ينفع يتلعب ولا لأ.
(function (root) {
  "use strict";

  const ENGLISH_CAP_SECONDS = 4 * 60; // الإنجليزي بياخد من الوقت اللي فاضل، بحد أقصى 4 دقايق في اليوم

  // سؤال فيه صوت (say) محتاج يا صوت إنجليزي على الجهاز يا تسجيل الأب. من غيرهم مايظهرش:
  // لو كتبنا الكلمة بدل الصوت يبقى تلميح، والسؤال يخسر معناه.
  function playable(q, ctx) {
    if (!q.say || q.wp) return true; // أسئلة «كلمات بالصور» (wp) ليها صوتها الخاص من ملفات words/audio
    return Boolean(ctx.hasEnglishVoice || (ctx.recorded && ctx.recorded.has(q.id)) || (ctx.files && ctx.files[q.say]));
  }

  // وحوش العربي المستحقة تخلص الأول، وبعدين الإنجليزي ياخد من الباقي في الحد اليومي، بحد أقصى 4 دقايق.
  // ctx = { arabicDue, secondsToday, englishSecondsToday, limitSeconds, cap }
  function englishAllowed(ctx) {
    const cap = ctx.cap === undefined ? ENGLISH_CAP_SECONDS : ctx.cap;
    if (ctx.arabicDue > 0) return { ok: false, reason: "arabic-first", remaining: 0 };
    const left = Math.min(ctx.limitSeconds - ctx.secondsToday, cap - ctx.englishSecondsToday);
    if (left <= 0) return { ok: false, reason: "time", remaining: 0 };
    return { ok: true, reason: null, remaining: left };
  }

  const api = { ENGLISH_CAP_SECONDS, playable, englishAllowed };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Session = api;
})(typeof window !== "undefined" ? window : globalThis);
