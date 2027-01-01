// ------------------------------------------------------------------------------------------------
// Hand recognition in its own thread, so a camera frame never delays MIDI, sequencer and display.
// The page puts this file in a Blob (see hand-tracker.js).
//   in:  { lib }               address of the folder with the MediaPipe files: load them
//        { frame }             an ImageBitmap to look at
//   out: { ready }, { hands, ms }, { error }
// ------------------------------------------------------------------------------------------------

// MediaPipe Hands expects a page. It only uses it to add scripts and to create canvases: this is
// the small part of a page that it needs.
function fakeScript() {
  const script = new EventTarget();
  script.setAttribute = (name, value) => {
    script[name] = value;
  };
  return script;
}

function fakeCanvas() {
  const canvas = new OffscreenCanvas(1, 1);
  canvas.style = {};
  return canvas;
}

function addToPage(element) {
  if (!element.src) return;
  importScripts(element.src);
  element.dispatchEvent(new Event("load"));
}

self.window = self;
self.document = {
  createElement: (tag) => (tag === "script" ? fakeScript() : fakeCanvas()),
  body: { appendChild: addToPage },
  head: { appendChild: addToPage },
  addEventListener() {},
};

let model = null,
  found = [];

async function load(lib) {
  importScripts(lib + "hands.js");
  const hands = new self.Hands({ locateFile: (file) => lib + file });
  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.5,
  });
  hands.onResults((r) => {
    // mirrored, like a mirror in front of the player
    found = (r.multiHandLandmarks || []).map((points) => points.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })));
  });
  await hands.initialize();
  // the very first picture takes seconds (the graphics card prepares): an empty one, before "ready"
  const empty = new OffscreenCanvas(640, 360);
  empty.getContext("2d").fillRect(0, 0, 640, 360);
  await hands.send({ image: empty.transferToImageBitmap() });
  model = hands;
  postMessage({ ready: true });
}

async function look(frame) {
  const from = performance.now();
  found = [];
  await model.send({ image: frame });
  frame.close();
  postMessage({ hands: found, ms: performance.now() - from });
}

self.onmessage = ({ data }) => {
  const work = data.lib ? load(data.lib) : look(data.frame);
  work.catch((e) => postMessage({ error: String(e?.message || e) }));
};
