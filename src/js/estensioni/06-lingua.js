// ===== Language: translation of the interface =====
// ------------------------------------------------------------------------------------------------
// Translates the interface into the chosen language. The texts are in src/i18n/ (it.js, en.js…),
// one file per language with the same keys; here there is only the engine that swaps them on the
// page and the language picker under POWER ON. Italian is the source language: the code writes
// Italian texts and, with another language chosen, each one is replaced as soon as it appears.
// Sound, bank and riff names stay in Italian.
//
// Uses from other files:
//   core/05-interfaccia.js: $.
//   src/i18n/index.js (through modules/bridge.js): i18n.
// ------------------------------------------------------------------------------------------------
(function () {
  const SKIP = "#bpresets,#bGiroSel,[data-noi18n]";
  const ATTRS = ["aria-label", "title", "placeholder"];
  let lang = i18n.getLanguage(),
    T = i18n.translator(lang);
  const orig = new Map(); // text node → its original Italian text

  // translation of one text, or null if it is not known
  function tr(t) {
    const k = t.trim();
    if (!k) return null;
    if (T.strings.has(k)) return t.replace(k, T.strings.get(k));
    for (const [re, rep] of T.patterns) if (re.test(k)) return t.replace(k, k.replace(re, rep));
    return null;
  }
  const skip = (el) => el && el.closest && el.closest(SKIP);
  function doText(n) {
    const p = n.parentElement;
    if (!p || /SCRIPT|STYLE/.test(p.tagName) || skip(p)) return;
    const r = tr(n.nodeValue);
    if (r != null && r !== n.nodeValue) {
      if (!orig.has(n)) orig.set(n, n.nodeValue);
      n.nodeValue = r;
    }
  }
  function doAttr(el) {
    if (skip(el)) return;
    ATTRS.forEach((a) => {
      const v = el.getAttribute && el.getAttribute(a);
      if (!v) return;
      const r = tr(v);
      if (r != null && r !== v) {
        if (!el.hasAttribute("data-it-" + a)) el.setAttribute("data-it-" + a, v);
        el.setAttribute(a, r);
      }
    });
  }
  function walk(root) {
    if (root.nodeType === 3) {
      doText(root);
      return;
    }
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) doText(n);
    doAttr(root);
    root.querySelectorAll("[aria-label],[title],[placeholder]").forEach(doAttr);
  }
  const mo = new MutationObserver((ms) => {
    if (lang === i18n.SOURCE) return;
    ms.forEach((m) => {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "childList") m.addedNodes.forEach(walk);
      else if (m.type === "attributes") doAttr(m.target);
    });
  });
  // puts back the Italian texts
  function restore() {
    mo.disconnect();
    orig.forEach((v, n) => {
      n.nodeValue = v;
    });
    orig.clear();
    document.querySelectorAll(ATTRS.map((a) => "[data-it-" + a + "]").join(",")).forEach((el) =>
      ATTRS.forEach((a) => {
        const v = el.getAttribute("data-it-" + a);
        if (v != null) {
          el.setAttribute(a, v);
          el.removeAttribute("data-it-" + a);
        }
      }),
    );
  }
  function apply() {
    restore();
    T = i18n.translator(lang);
    if (lang !== i18n.SOURCE) {
      walk(document.body);
      mo.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS,
      });
    }
    document.documentElement.lang = lang;
  }
  // language picker under POWER ON: one button per language in src/i18n/
  const st = $("#start");
  if (st) {
    const box = document.createElement("div");
    box.className = "lang";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Lingua / Language");
    box.setAttribute("data-noi18n", "");
    box.innerHTML = Object.values(i18n.LANGUAGES)
      .map((L) => '<button type="button" data-l="' + L.code + '">' + L.name + "</button>")
      .join("");
    st.querySelector("button").insertAdjacentElement("afterend", box);
    const mark = () =>
      box.querySelectorAll("button").forEach((b) => {
        const on = b.dataset.l === lang;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on);
      });
    box.onclick = (e) => {
      e.stopPropagation();
      const b = e.target.closest("button");
      if (!b) return;
      lang = b.dataset.l;
      try {
        localStorage.setItem("v3lang", lang);
      } catch (_) {}
      mark();
      apply();
    };
    mark();
  }
  window.vLang = () => lang;
  apply();
})();
