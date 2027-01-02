// ------------------------------------------------------------------------------------------------
// Pages of controls of the phone demo view: tabs and a sideways swipe move between them. Also the
// helpers to put in a page a second view of a control of the full app.
// ------------------------------------------------------------------------------------------------

import { mirrorKnob } from "../components/knob.js";

/** Adds to `parent` a new `tag` element with class `cls` and text `text`. */
export const add = (parent, tag, cls, text) => {
  const el = parent.appendChild(document.createElement(tag));
  el.className = cls;
  if (text) el.textContent = text;
  return el;
};

/** Adds to `page` a second view of each knob of `ids` (ids of knobRegistry). */
export const knobs = (page, ids) => ids.forEach((id) => mirrorKnob(page, id));

/** Adds a button that presses `source` and shows it as on when `source` is. */
export function mirrorButton(parent, source, cls) {
  const b = add(parent, "button", cls);
  b.innerHTML = source.innerHTML;
  if (source.title) b.setAttribute("aria-label", source.title);
  if (source.dataset.v) b.dataset.v = source.dataset.v;
  b.onclick = () => source.click();
  const render = () => b.classList.toggle("on", source.classList.contains("on"));
  new MutationObserver(render).observe(source, { attributes: true, attributeFilter: ["class"] });
  render();
}

/** Builds tabs and pages in `box` from a list of [name, build(page)]. */
export function pager(box, list) {
  const tabs = add(box, "div", "pdTabs");
  const pages = list.map(([name, build]) => {
    const page = add(box, "div", "pdPage");
    build(page);
    return { page, tab: add(tabs, "button", "", name) };
  });

  let current = 0;
  const show = (i) => {
    current = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach(({ page, tab }, k) => {
      page.classList.toggle("on", k === current);
      tab.classList.toggle("on", k === current);
    });
  };
  pages.forEach(({ tab }, i) => (tab.onclick = () => show(i)));

  // swipe on the controls only, so that sliding on the keys is left alone
  pages.forEach(({ page }) => {
    let from = null;
    page.addEventListener("pointerdown", (e) => (from = { x: e.clientX, y: e.clientY }), true);
    page.addEventListener(
      "pointerup",
      (e) => {
        if (!from) return;
        const dx = e.clientX - from.x;
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - from.y))
          show(current + (dx < 0 ? 1 : -1));
        from = null;
      },
      true,
    );
  });
  show(0);
}
