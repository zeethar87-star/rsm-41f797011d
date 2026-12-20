// دمج التقدّم بين الأجهزة (اللابتوب والتابلت والسيرفر والسحابة): دوال صافية قابلة للاختبار الرياضي.
// قاعدة الدمج: مفيش تقدّم يضيع أبدًا، والترتيب مايغيّرش النتيجة (تبادلي، تجميعي، وثابت).
//   - الساعة المنطقية الهجينة (HLC): تحل تعارض الساعات المتقدمة/المتأخرة بين الأجهزة.
//   - عدادات لكل جهاز (_devCoins, _devSeconds): تحفظ مكاسب العملات والوقت في اللعب المتوازي.
//   - mergeSave: يمنع اللقطة القديمة في الذاكرة من مسح تقدّم جهاز تاني.
(function (root) {
  "use strict";

  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const keysOf = (a, b) => [...new Set(Object.keys(a || {}).concat(Object.keys(b || {})))].sort();
  const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const canon = (v) => JSON.stringify(v, (k, x) => (isObj(x) ? Object.fromEntries(Object.keys(x).sort().map((kk) => [kk, x[kk]])) : x));

  // ── الساعة المنطقية الهجينة (HLC) ──
  function hlcTick(prev, nowMs, deviceId) {
    const wall = Math.floor(Number(nowMs) || Date.now());
    const pMs = prev && Number.isFinite(prev.ms) ? prev.ms : 0;
    const pC = prev && Number.isFinite(prev.c) ? prev.c : 0;
    const ms = Math.max(wall, pMs);
    const c = ms === pMs ? pC + 1 : 0;
    return { ms, c, d: String(deviceId || (prev && prev.d) || "dev") };
  }

  function hlcReceive(local, remote, nowMs, deviceId) {
    const wall = Math.floor(Number(nowMs) || Date.now());
    const lMs = local && Number.isFinite(local.ms) ? local.ms : 0;
    const rMs = remote && Number.isFinite(remote.ms) ? remote.ms : 0;
    const lC = local && Number.isFinite(local.c) ? local.c : 0;
    const rC = remote && Number.isFinite(remote.c) ? remote.c : 0;
    const ms = Math.max(wall, lMs, rMs);
    let c = 0;
    if (ms === lMs && ms === rMs) c = Math.max(lC, rC) + 1;
    else if (ms === lMs) c = lC + 1;
    else if (ms === rMs) c = rC + 1;
    return { ms, c, d: String(deviceId || (local && local.d) || "dev") };
  }

  function hlcCmp(a, b) {
    const am = isObj(a) ? (a.ms || 0) : (Number(a) || 0);
    const bm = isObj(b) ? (b.ms || 0) : (Number(b) || 0);
    if (am !== bm) return am - bm;
    const ac = isObj(a) ? (a.c || 0) : 0;
    const bc = isObj(b) ? (b.c || 0) : 0;
    if (ac !== bc) return ac - bc;
    const ad = isObj(a) ? String(a.d || "") : "";
    const bd = isObj(b) ? String(b.d || "") : "";
    return cmpStr(ad, bd);
  }

  function maxMap(a, b) {
    const out = {};
    for (const k of keysOf(a, b)) out[k] = Math.max(Number((a || {})[k]) || 0, Number((b || {})[k]) || 0);
    return out;
  }

  function unionTrue(a, b) {
    const out = {};
    for (const k of keysOf(a, b)) {
      const x = (a || {})[k]; const y = (b || {})[k];
      out[k] = x || y || (x !== undefined ? x : y);
    }
    return out;
  }

  const sortTop = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));

  function unionList(a, b, keyFn) {
    const seen = new Map();
    const listA = Array.isArray(a) ? a : [];
    const listB = Array.isArray(b) ? b : [];
    for (const x of listA.concat(listB)) {
      if (!isObj(x)) continue;
      const k = keyFn(x);
      if (!seen.has(k)) seen.set(k, x);
      else if (cmpStr(canon(x), canon(seen.get(k))) > 0) seen.set(k, x);
    }
    return [...seen.values()].sort((x, y) => ((x.t || 0) - (y.t || 0)) || cmpStr(keyFn(x), keyFn(y)));
  }

  function pickByStamp(x, sx, y, sy) {
    if (!y) return { val: x, takeB: false };
    if (!x) return { val: y, takeB: true };
    const cmp = hlcCmp(sy, sx);
    if (cmp > 0) return { val: y, takeB: true };
    if (cmp < 0) return { val: x, takeB: false };
    const tie = cmpStr(canon(y), canon(x)) > 0;
    return { val: tie ? y : x, takeB: tie };
  }

  function mergeKid(a, b) {
    if (!isObj(b)) return a;
    if (!isObj(a)) return b;
    const ua = a._updatedAt || 0;
    const ub = b._updatedAt || 0;
    const pickBTop = ub > ua || (ub === ua && cmpStr(canon(b), canon(a)) > 0);
    const newer = pickBTop ? b : a;
    const older = pickBTop ? a : b;
    const out = Object.assign({}, older, newer);

    // G-Counter للعملات لو موجود، مع التوافق العكسي مع الرقم المفرد
    if (isObj(a._devCoins) || isObj(b._devCoins)) {
      const dc = maxMap(a._devCoins, b._devCoins);
      out._devCoins = dc;
      const sumDev = Object.values(dc).reduce((s, n) => s + (Number(n) || 0), 0);
      out.coins = Math.max(a.coins || 0, b.coins || 0, sumDev);
    } else {
      out.coins = Math.max(a.coins || 0, b.coins || 0);
    }

    out.stars = maxMap(a.stars, b.stars);
    out.seen = maxMap(a.seen, b.seen);
    out.seconds = maxMap(a.seconds, b.seconds);
    out.visits = maxMap(a.visits, b.visits);

    if (isObj(a._devSeconds) || isObj(b._devSeconds)) {
      const ds = {};
      for (const dev of keysOf(a._devSeconds, b._devSeconds)) {
        ds[dev] = maxMap((a._devSeconds || {})[dev], (b._devSeconds || {})[dev]);
      }
      out._devSeconds = ds;
      const days = new Set(Object.keys(out.seconds));
      for (const m of Object.values(ds)) for (const day of Object.keys(m)) days.add(day);
      for (const day of days) {
        const sumDay = Object.values(ds).reduce((s, m) => s + (Number(m[day]) || 0), 0);
        out.seconds[day] = Math.max(out.seconds[day] || 0, sumDay);
      }
    }

    out.bankSeconds = {};
    for (const day of keysOf(a.bankSeconds, b.bankSeconds)) {
      out.bankSeconds[day] = maxMap((a.bankSeconds || {})[day], (b.bankSeconds || {})[day]);
    }
    out.bosses = unionTrue(a.bosses, b.bosses);
    out.episodes = unionTrue(a.episodes, b.episodes);

    out.quest = {};
    const questExtra = (q) => {
      const c = Object.assign({}, q);
      delete c.cleared; delete c.bossWon;
      return canon(c);
    };
    for (const bank of keysOf(a.quest, b.quest)) {
      const x = (a.quest || {})[bank] || {};
      const y = (b.quest || {})[bank] || {};
      const yWins = cmpStr(questExtra(y), questExtra(x)) > 0;
      const base = yWins ? y : x;
      const other = yWins ? x : y;
      out.quest[bank] = sortTop(Object.assign({}, other, base, {
        cleared: unionTrue(x.cleared, y.cleared),
        bossWon: !!(x.bossWon || y.bossWon),
      }));
    }

    out.attempts = unionList(a.attempts, b.attempts, (x) => `${x.t}|${x.q}|${x.flagged ? 1 : 0}`);
    out.exams = unionList(a.exams, b.exams, (x) => `${x.t}|${x.bank}|${x.skill}`);
    out.memeVotes = unionList(a.memeVotes, b.memeVotes, (x) => `${x.t}|${x.k}`);
    out.ladders = unionList(a.ladders, b.ladders, (x) => `${x.t}|${x.bank}`);
    out.journeys = {};
    for (const name of keysOf(a.journeys, b.journeys)) {
      const x = (a.journeys || {})[name] || {};
      const y = (b.journeys || {})[name] || {};
      out.journeys[name] = {
        best: Math.max(x.best || 0, y.best || 0),
        runs: unionList(x.runs, y.runs, (r) => `${r.t}|${r.station}`),
      };
    }
    out.feedback = unionList(a.feedback, b.feedback, (x) => `${x.t}`);
    out.goldAttempts = unionList(a.goldAttempts, b.goldAttempts, (x) => `${x.t}|${x.skill}|${x.step}|${x.seed}`);

    out.words = {};
    for (const id of keysOf(a.words, b.words)) {
      const x = (a.words || {})[id];
      const y = (b.words || {})[id];
      const sx = x && (x._hlc || x.t || 0);
      const sy = y && (y._hlc || y.t || 0);
      out.words[id] = pickByStamp(x, sx, y, sy).val;
    }

    out.gold = {};
    for (const sk of keysOf(a.gold, b.gold)) {
      const x = (a.gold || {})[sk];
      const y = (b.gold || {})[sk];
      const sx = x && (x._hlc || x.t || 0);
      const sy = y && (y._hlc || y.t || 0);
      const base = pickByStamp(x, sx, y, sy).val;
      out.gold[sk] = Object.assign({}, base, {
        runs: unionList(x && x.runs, y && y.runs, (r) => `${r.t}|${r.mode}`),
      });
    }

    const sa = a._stamps || {};
    const sb = b._stamps || {};
    const ha = a._hlcStamps || {};
    const hb = b._hlcStamps || {};
    const hasHlc = isObj(a._hlcStamps) || isObj(b._hlcStamps);
    out.states = {};
    out._stamps = {};
    if (hasHlc) out._hlcStamps = {};
    for (const sk of keysOf(a.states, b.states)) {
      const x = (a.states || {})[sk];
      const y = (b.states || {})[sk];
      const sx = sk in ha ? ha[sk] : (sa[sk] || 0);
      const sy = sk in hb ? hb[sk] : (sb[sk] || 0);
      const picked = pickByStamp(x, sx, y, sy);
      out.states[sk] = picked.val;
      out._stamps[sk] = Math.max(sa[sk] || 0, sb[sk] || 0);
      if (hasHlc) {
        const chosenHlc = picked.takeB ? hb[sk] : ha[sk];
        if (chosenHlc) out._hlcStamps[sk] = chosenHlc;
      }
    }

    out._updatedAt = Math.max(ua, ub);
    if (isObj(a._hlc) || isObj(b._hlc)) {
      out._hlc = hlcCmp(b._hlc, a._hlc) > 0 ? b._hlc : a._hlc;
    }
    for (const k of ["stars", "seen", "seconds", "visits", "bankSeconds", "bosses", "episodes", "quest", "exams", "memeVotes", "ladders", "journeys", "gold", "goldAttempts", "feedback", "words"]) {
      if (!(k in a) && !(k in b)) delete out[k];
    }
    return sortTop(out);
  }

  // ختم المهارات اللي حالتها اتغيرت عن النسخة اللي قبلها
  function stampKid(next, prev, now, deviceId) {
    const stamps = Object.assign({}, (prev && prev._stamps) || {}, next._stamps || {});
    const old = (prev && prev.states) || {};
    const useHlc = Boolean(deviceId || (prev && prev._hlcStamps) || next._hlcStamps);
    const hlcStamps = useHlc ? Object.assign({}, (prev && prev._hlcStamps) || {}, next._hlcStamps || {}) : null;
    let hlc = next._hlc || (prev && prev._hlc) || null;
    for (const [sk, s] of Object.entries(next.states || {})) {
      if (canon(s) !== canon(old[sk])) {
        stamps[sk] = now;
        if (useHlc) {
          hlc = hlcTick(hlc, now, deviceId || "local");
          hlcStamps[sk] = hlc;
        }
      }
    }
    next._stamps = stamps;
    if (useHlc) {
      next._hlcStamps = hlcStamps;
      next._hlc = hlc || hlcTick(prev && prev._hlc, now, deviceId || "local");
    }
    next._updatedAt = now;
    return next;
  }

  // دمج الحفظ الآمن: يمنع اللقطة القديمة في الذاكرة (baseSnapshot) من مسح تقدّم جهاز آخر وصل في curInDb
  function mergeSave(curInDb, next, now, deviceId, baseSnapshot) {
    if (!isObj(curInDb)) {
      const cloned = JSON.parse(JSON.stringify(next));
      return stampKid(cloned, undefined, now, deviceId);
    }
    const dev = String(deviceId || "local");
    const ref = isObj(baseSnapshot) ? baseSnapshot : curInDb;
    const baseStates = (ref && ref.states) || {};
    const curStates = curInDb.states || {};
    const nextStates = next.states || {};

    // نبدأ بدمج آمن بين قاعدة البيانات الحالية والنسخة المحفوظة
    const merged = mergeKid(curInDb, next);
    const stamps = Object.assign({}, curInDb._stamps || {});
    const hlcStamps = Object.assign({}, curInDb._hlcStamps || {});
    let hlc = hlcReceive(curInDb._hlc, next._hlc, now, dev);

    // أي مهارة اتغيرت عن اللقطة اللي بدأ منها الولد بس هي اللي تتختم وتفوز
    merged.states = {};
    for (const sk of keysOf(curStates, nextStates)) {
      const inNext = nextStates[sk];
      const inBase = baseStates[sk];
      const inCur = curStates[sk];
      if (inNext !== undefined && canon(inNext) !== canon(inBase)) {
        merged.states[sk] = inNext;
        stamps[sk] = now;
        hlc = hlcTick(hlc, now, dev);
        hlcStamps[sk] = hlc;
      } else if (inCur !== undefined) {
        merged.states[sk] = inCur;
      } else if (inNext !== undefined) {
        merged.states[sk] = inNext;
        stamps[sk] = (next._stamps && next._stamps[sk]) || now;
      }
    }
    merged._stamps = stamps;
    merged._hlcStamps = hlcStamps;
    merged._hlc = hlc;
    merged._updatedAt = Math.max(now, curInDb._updatedAt || 0);

    // تحديث عداد العملات والوقت على مستوى الجهاز بحيث مانفقدش مكاسب جهازين بالتوازي
    if (isObj(baseSnapshot)) {
      const coinDelta = Math.max(0, (next.coins || 0) - (baseSnapshot.coins || 0));
      if (coinDelta > 0 || isObj(curInDb._devCoins)) {
        const dc = Object.assign({}, curInDb._devCoins || {});
        if (!Object.keys(dc).length && (curInDb.coins || 0) > 0) dc._legacy = curInDb.coins;
        dc[dev] = (dc[dev] || 0) + coinDelta;
        merged._devCoins = dc;
        const sumCoins = Object.values(dc).reduce((s, n) => s + (Number(n) || 0), 0);
        merged.coins = Math.max(curInDb.coins || 0, next.coins || 0, sumCoins);
      }
      const baseSec = baseSnapshot.seconds || {};
      const nextSec = next.seconds || {};
      const ds = Object.assign({}, curInDb._devSeconds || {});
      let secChanged = false;
      for (const day of keysOf(baseSec, nextSec)) {
        const delta = Math.max(0, (nextSec[day] || 0) - (baseSec[day] || 0));
        if (delta > 0) {
          secChanged = true;
          ds[dev] = Object.assign({}, ds[dev] || {});
          ds[dev][day] = (ds[dev][day] || 0) + delta;
        }
      }
      if (secChanged) {
        merged._devSeconds = ds;
        for (const day of Object.keys(merged.seconds || {})) {
          const sumDay = Object.values(ds).reduce((s, m) => s + (Number(m[day]) || 0), 0);
          merged.seconds[day] = Math.max(merged.seconds[day] || 0, sumDay);
        }
      }
    }

    return sortTop(merged);
  }

  // فصل الصوتيات التقيلة من feedback قبل الرفع السحابي مع الحفاظ عليها في الجهاز
  function stripHeavyFeedback(kidObj) {
    if (!isObj(kidObj)) return kidObj;
    const out = Object.assign({}, kidObj);
    if (Array.isArray(kidObj.feedback)) {
      out.feedback = kidObj.feedback.map((item) => {
        if (!isObj(item)) return item;
        const copy = Object.assign({}, item);
        let stripped = false;
        for (const field of ["audio", "blob", "recording", "voice", "data"]) {
          if (typeof copy[field] === "string" && copy[field].length > 4096) {
            delete copy[field];
            stripped = true;
          }
        }
        if (stripped) copy.hasAudio = true;
        return copy;
      });
    }
    return out;
  }

  const reviewTime = (r) => Math.max((r && r.at) || 0, (r && r.flaggedAt) || 0);

  function mergeFamily(a, b) {
    if (!isObj(b)) return a;
    if (!isObj(a)) return b;
    const sa = a._stamps || {};
    const sb = b._stamps || {};
    const pick = (k) => {
      if (b[k] === undefined) return a[k];
      if (a[k] === undefined) return b[k];
      const diff = (sb[k] || 0) - (sa[k] || 0);
      if (diff > 0) return b[k];
      if (diff < 0) return a[k];
      return cmpStr(canon(b[k]), canon(a[k])) > 0 ? b[k] : a[k];
    };
    const out = { _stamps: { settings: Math.max(sa.settings || 0, sb.settings || 0), trial: Math.max(sa.trial || 0, sb.trial || 0) } };
    const settings = pick("settings");
    if (settings !== undefined) out.settings = settings;
    const trial = pick("trial");
    if (trial !== undefined) out.trial = trial;
    if (a.review !== undefined || b.review !== undefined) {
      out.review = {};
      for (const id of keysOf(a.review, b.review)) {
        const x = (a.review || {})[id];
        const y = (b.review || {})[id];
        out.review[id] = pickByStamp(x, reviewTime(x), y, reviewTime(y)).val;
      }
    }
    return out;
  }

  function mergeAudio(a, b) {
    if (!isObj(b)) return a;
    if (!isObj(a)) return b;
    const ia = a.items || {};
    const ib = b.items || {};
    const items = {};
    for (const id of keysOf(ia, ib)) {
      const x = ia[id];
      const y = ib[id];
      items[id] = pickByStamp(x, x && (x.t || 0), y, y && (y.t || 0)).val;
    }
    return { items };
  }

  const same = (x, y) => canon(x) === canon(y);
  const api = {
    mergeKid, mergeFamily, mergeAudio, stampKid, mergeSave,
    stripHeavyFeedback, hlcTick, hlcReceive, hlcCmp, same, canon,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Sync = api;
})(typeof window !== "undefined" ? window : globalThis);
