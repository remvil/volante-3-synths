// ------------------------------------------------------------------------------------------------
// Segmented selector: a row of buttons where one is on (waveforms, modes, step rates…).
//
//   seg(parent, items, get, set)
//     items: values, or [value, label] pairs. A value without a label is drawn as a waveform icon
//            (ICONS / WNAME of core/05-interfaccia.js).
//     get(): the current value; set(v): called on click.
//   Registers its render in `renders`, so it follows program changes. Returns the render function.
//
// Uses from the code not yet in modules (at call time only): ICONS, WNAME, initAudio, renders.
// ------------------------------------------------------------------------------------------------

/** Creates a segmented selector inside `parent`. */
import { ICONS, WNAME } from "../instruments/synth/panel.js";
import { initAudio } from "../audio/engine.js";
import { renders } from "../ui/dom.js";

export function seg(parent, items, get, set) {
  const s = document.createElement("div");
  s.className = "seg";
  items.forEach((it) => {
    const [val, label] = Array.isArray(it) ? it : [it, null];
    const b = document.createElement("button");
    b.dataset.v = val;
    if (label != null) b.textContent = label;
    else {
      b.title = WNAME[val] || val;
      b.innerHTML = '<svg viewBox="0 0 24 12"><path d="' + ICONS[val] + '"/></svg>';
    }
    b.onclick = () => {
      initAudio();
      set(val);
      render();
    };
    s.appendChild(b);
  });
  const render = () =>
    s.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v == String(get())));
  parent.appendChild(s);
  renders.push(render);
  render();
  return render;
}
