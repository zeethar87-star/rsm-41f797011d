// ميكانيكيات المهام كدوال صافية: التصحيح، و«لاعب عشوائي» لاختبار إن الدوس العشوائي مابيكسبش (البرومبت [14]).
// الواجهة في app.js بتستخدم نفس دوال التصحيح دي، فاللي بيتختبر هو اللي بيشتغل.
(function (root) {
  "use strict";

  // الفلوس بالمليم كأرقام صحيحة عشان مفيش أخطاء تقريب (0.1 + 0.2)
  const COINS = [
    { id: "p10", milli: 10000, label: "10 جنيه", icon: "💵" },
    { id: "p1", milli: 1000, label: "جنيه", icon: "🪙" },
    { id: "pt10", milli: 100, label: "10 قروش", icon: "🟡" },
    { id: "pt1", milli: 10, label: "قرش", icon: "🟠" },
    { id: "m1", milli: 1, label: "مليم", icon: "🟤" },
  ];
  const MAX_PER_COIN = 9; // زي خانة القيمة المكانية: 10 من حاجة = واحدة من اللي أكبر منها

  const toMilli = (text) => {
    const [whole, frac = ""] = String(text).split(".");
    return Number(whole) * 1000 + Number((frac + "000").slice(0, 3));
  };

  // البناء: placed = البلاطات في الخانات بالترتيب؛ pointAfter = عدد الخانات قبل العلامة العشرية
  function buildValue(placed, pointAfter) {
    if (placed.some((t) => t === null || t === undefined)) return null;
    const s = placed.slice(0, pointAfter).join("") + "." + placed.slice(pointAfter).join("");
    return s;
  }
  function checkBuild(item, placed) {
    return buildValue(placed, item.pointAfter) === item.answer;
  }

  // الدفع: counts = {coinId: عدد}
  function paySum(counts) {
    return COINS.reduce((sum, c) => sum + (counts[c.id] || 0) * c.milli, 0);
  }
  function checkPay(item, counts) {
    if (Object.values(counts).some((n) => n > MAX_PER_COIN)) return false;
    return paySum(counts) === toMilli(item.price);
  }

  // الترتيب: sequence = القيم بالترتيب اللي الطفل داس بيه
  const byValue = (a, b) => toMilli(a) - toMilli(b);
  function sortedAnswer(item) {
    const s = item.items.slice().sort(byValue);
    return item.direction === "desc" ? s.reverse() : s;
  }
  function checkOrder(item, sequence) {
    return JSON.stringify(sequence) === JSON.stringify(sortedAnswer(item));
  }

  function check(item, response) {
    if (item.form === "build") return checkBuild(item, response);
    if (item.form === "pay") return checkPay(item, response);
    if (item.form === "order") return checkOrder(item, response);
    throw new Error("ميكانيكية مش معروفة: " + item.form);
  }

  // لاعب عشوائي: بيعمل اللي طفل بيدوس من غير ما يفهم ممكن يعمله
  function randomResponse(item, rand = Math.random) {
    const pick = (list) => list[Math.floor(rand() * list.length)];
    if (item.form === "build") {
      const pool = item.tiles.slice();
      return item.slots.map(() => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    }
    if (item.form === "pay") {
      const counts = {};
      for (const c of COINS.filter((x) => item.coins.includes(x.id))) counts[c.id] = Math.floor(rand() * (MAX_PER_COIN + 1));
      return counts;
    }
    if (item.form === "order") {
      const pool = item.items.slice();
      const seq = [];
      while (pool.length) seq.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
      return seq;
    }
    return pick([]);
  }

  // نسبة كسب اللاعب العشوائي في عنصر (أو مجموعة مراحل لازم يكسبهم كلهم زي الزعيم)
  function randomWinRate(items, rounds = 10000, rand = Math.random) {
    let wins = 0;
    for (let r = 0; r < rounds; r += 1) {
      if (items.every((it) => check(it, randomResponse(it, rand)))) wins += 1;
    }
    return wins / rounds;
  }

  // العنصر لازم يبقى قابل للحل: البلاطات فيها أرقام الإجابة، والسعر ينفع يندفع بالعملات المتاحة
  function solvable(item) {
    if (item.form === "build") {
      const digits = item.answer.replace(".", "").split("");
      const pool = item.tiles.slice();
      const ok = digits.every((d) => { const i = pool.indexOf(d); if (i < 0) return false; pool.splice(i, 1); return true; });
      return ok && digits.length === item.slots.length && item.answer.indexOf(".") === item.pointAfter;
    }
    if (item.form === "pay") {
      let left = toMilli(item.price);
      for (const c of COINS.filter((x) => item.coins.includes(x.id))) {
        const n = Math.min(MAX_PER_COIN, Math.floor(left / c.milli));
        left -= n * c.milli;
      }
      return left === 0;
    }
    if (item.form === "order") return new Set(item.items.map(toMilli)).size === item.items.length; // مفيش قيم متساوية
    return false;
  }

  // فتح الخريطة (قرار مجلس الدمج): أول مهمة مفتوحة، وبعد ما تتعدّى الباقيين يتفتحوا مع بعض عشان أسلم يختار بنفسه.
  // الزعيم: كل المهام اتعدّت وكل مهارة وصلت «نجح» على الأقل. mastery = {skillId: حالة من Engine.masteryOf}
  const PASSED = ["passed", "retrieved", "stable"];
  function questOpen(bank, cleared, mastery) {
    const first = bank.missions[0].id;
    const open = new Set(bank.missions.filter((m) => m.id === first || cleared[first]).map((m) => m.id));
    const boss = bank.missions.every((m) => cleared[m.id]) && bank.skills.every((s) => PASSED.includes(mastery[s.id]));
    return { open, boss };
  }

  const api = { COINS, MAX_PER_COIN, toMilli, buildValue, paySum, sortedAnswer, check, randomResponse, randomWinRate, solvable, questOpen };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Mechanics = api;
})(typeof window !== "undefined" ? window : globalThis);
