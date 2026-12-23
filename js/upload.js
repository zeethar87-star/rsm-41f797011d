// زرار «ارفعي تقدّمي»: يرفع المستويات والنجوم والامتحانات والأخطاء والآراء (كتابة وصوت) لدرايف صاحب الموقع.
// التأكيد بدخول جوجل نفسه وقت الرفع. مفيش أي مفتاح سري هنا.
(function () {
  "use strict";
  const UPLOAD_URL = "https://script.google.com/macros/s/AKfycbwJetxvyFiQptPFvi-QKYL20jo5RljSCdcz2r_lpwP1ONAOZ2X9dUfWpTVwW84L8hzd/exec"; // رابط سكريبت الاستقبال (علني، والحماية بتوكن جوجل)
  const CLIENT_ID = "105556114275-ikt6flluaicu4qir0ui1kl80lopu1qei.apps.googleusercontent.com";

  function buildReport(kid, profile) {
    const lines = [`تقرير ${profile.name || ""} — ${new Date().toLocaleString("ar-EG")}`, ""];
    const stars = kid.stars || {};
    Object.values(window.BANKS || {}).forEach((b) => {
      const got = b.skills.reduce((n, s) => n + (stars[s.id] || 0), 0);
      const mine = (kid.attempts || []).filter((a) => a.bank === b.id);
      const right = mine.filter((a) => a.correct).length;
      lines.push(`== ${b.subject}`);
      lines.push(`النجوم ${got} من ${b.skills.length * 3} · إجابات ${mine.length} · صح ${mine.length ? Math.round((right / mine.length) * 100) : 0}%`);
      b.skills.filter((s) => stars[s.id] || mine.some((a) => a.level === s.id)).forEach((s) => lines.push(`  ${s.name}: ${stars[s.id] || 0}/3`));
      (kid.exams || []).filter((x) => x.bank === b.id).forEach((x) => lines.push(`  امتحان ${x.real || (x.weak ? "نقاط الضعف" : "")}: ${x.score}/${x.total}`));
    });
    lines.push("", "== آراؤها");
    (kid.feedback || []).forEach((f) => lines.push(`- ${f.day || ""} · ${f.where || ""} · ${f.text || "(تسجيل صوتي)"}`));
    if (!(kid.feedback || []).length) lines.push("مفيش");
    return lines.join("\n");
  }

  function gsi() {
    return new Promise((ok, no) => {
      if (window.google && google.accounts) return ok();
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = ok; s.onerror = no;
      document.head.appendChild(s);
    });
  }

  async function send(idToken, say) {
    say("⏳ برفع… ماتقفليش الصفحة.");
    const kid = await window.Store.get("kid:rose", {});
    const profile = window.ROSE_PROFILE || {};
    const data = { kid, profile, version: window.SITE_BUILD || "", at: Date.now() };
    try {
      const r = await fetch(UPLOAD_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ idToken, data, report: buildReport(kid, profile) }) });
      const j = await r.json();
      say(j.ok ? "✅ اترفع. تقدّمك وآراؤك وصلت." : "❌ مانفعش: " + (j.error || ""));
    } catch (e) {
      say("❌ مانفعش. اتأكدي من النت وجرّبي تاني.");
    }
  }

  async function open() {
    const ov = document.createElement("div");
    ov.className = "gate setup";
    const card = document.createElement("div");
    card.className = "gate-card";
    const h = document.createElement("h2"); h.textContent = "⬆️ ارفعي تقدّمك وآراءك";
    const p = document.createElement("p"); p.className = "muted"; p.textContent = "بيترفع: المستويات والنجوم، ونتايج الامتحانات، وأخطاؤك، وآراؤك المكتوبة والصوتية. دوسي على زرار جوجل للتأكيد.";
    const btn = document.createElement("div"); btn.style.cssText = "display:flex;justify-content:center";
    const msg = document.createElement("p"); msg.setAttribute("role", "status");
    const close = document.createElement("button"); close.type = "button"; close.className = "btn ghost"; close.textContent = "إغلاق"; close.onclick = () => ov.remove();
    card.append(h, p, btn, msg, close); ov.append(card); document.body.append(ov);
    const say = (t) => { msg.textContent = t; };
    try {
      await gsi();
      google.accounts.id.initialize({ client_id: CLIENT_ID, callback: (resp) => { btn.hidden = true; send(resp.credential, say); }, ux_mode: "popup" });
      google.accounts.id.renderButton(btn, { theme: "filled_blue", size: "large", shape: "pill", locale: "ar", width: 280 });
    } catch (e) {
      say("مش قادرة أحمّل جوجل. اتأكدي من النت.");
    }
  }

  window.RoseUpload = { ready: () => !!UPLOAD_URL, open, buildReport };
})();
