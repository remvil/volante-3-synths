// ------------------------------------------------------------------------------------------------
// Dragging with the pointer, with a copy of the dragged element following it. A press that does not
// move is a click.
// ------------------------------------------------------------------------------------------------

/**
 * Follows the pointer from the pointerdown event `e` on `node`. click() when it did not move;
 * otherwise move(under) while dragging and drop(under) at the end, where `under` is the elements
 * under the pointer. Elements given the class "slover" by move() are cleared here.
 */
export function pointerDrag(e, node, { click, move, drop }) {
  if (e.button) return;
  e.preventDefault();
  const x0 = e.clientX,
    y0 = e.clientY,
    box = node.getBoundingClientRect();
  let ghost = null,
    under = [];
  const clear = () => document.querySelectorAll(".slover").forEach((x) => x.classList.remove("slover"));
  const onMove = (ev) => {
    if (!ghost) {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return;
      ghost = node.cloneNode(true);
      ghost.classList.add("slghost");
      ghost.style.width = box.width + "px";
      ghost.style.height = box.height + "px";
      document.body.appendChild(ghost);
    }
    ghost.style.left = ev.clientX - (x0 - box.left) + "px";
    ghost.style.top = ev.clientY - (y0 - box.top) + "px";
    under = document.elementsFromPoint(ev.clientX, ev.clientY).filter((x) => !ghost.contains(x));
    clear();
    move && move(under);
  };
  const end = (ev) => {
    removeEventListener("pointermove", onMove);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
    clear();
    if (ghost) {
      ghost.remove();
      if (ev.type === "pointerup") drop && drop(under);
    } else if (ev.type === "pointerup") click && click();
  };
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
}

/** The first element under the pointer inside something matching `selector`. */
export function hit(under, selector) {
  for (const x of under) {
    const m = x.closest(selector);
    if (m) return m;
  }
  return null;
}
