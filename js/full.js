// الشرح الكامل المبسّط لكل درس (data/full/*.js): أقسام، وكل قسم فيه كلام بسيط وبنود وجدول ومثال.
(function (root) {
  "use strict";
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  const sections = (skillId) => (root.FULL || {})[skillId] || null;

  function render(skillId) {
    const list = sections(skillId);
    if (!list) return null;
    const wrap = el("div", "full-lesson");
    list.forEach((s) => {
      const box = el("section", "full-sec");
      box.append(el("h3", "", s.h));
      if (s.text) box.append(el("p", "", s.text));
      if (s.items) {
        const ul = el("ol", "full-items");
        s.items.forEach((it) => {
          const li = el("li");
          if (Array.isArray(it)) li.append(el("b", "", it[0]), el("span", "", " — " + it[1]));
          else li.textContent = it;
          ul.append(li);
        });
        box.append(ul);
      }
      if (s.table) {
        const t = el("table", "full-table");
        const head = el("tr");
        s.table.head.forEach((c) => head.append(el("th", "", c)));
        t.append(head);
        s.table.rows.forEach((r) => {
          const tr = el("tr");
          r.forEach((c) => tr.append(el("td", "", c)));
          t.append(tr);
        });
        const scroll = el("div", "full-scroll");
        scroll.append(t);
        box.append(scroll);
      }
      if (s.example) box.append(el("div", "full-ex", "✏️ مثال: " + s.example));
      if (s.key) box.append(el("div", "full-key", "📌 الخلاصة: " + s.key));
      wrap.append(box);
    });
    return wrap;
  }

  // نص القراءة بصوت المتصفح: كل الأقسام بالترتيب
  function speech(skillId) {
    const list = sections(skillId);
    if (!list) return null;
    return list.map((s) => [s.h, s.text]
      .concat((s.items || []).map((it) => (Array.isArray(it) ? it.join(": ") : it)))
      .concat(s.table ? s.table.rows.map((r) => r.map((c, i) => `${s.table.head[i]}: ${c}`).join("، ")) : [])
      .concat([s.example ? "مثال: " + s.example : "", s.key || ""])
      .filter(Boolean).join(". ")).join(". ");
  }

  const api = { render, speech, has: (id) => !!sections(id) };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Full = api;
})(typeof window !== "undefined" ? window : globalThis);
