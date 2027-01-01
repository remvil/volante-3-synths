// ------------------------------------------------------------------------------------------------
// Camera -> hands. Opens the camera and passes its frames to the recognition thread
// (hand-worker.js). Knows nothing about gestures, audio or the page.
// ------------------------------------------------------------------------------------------------

/** Folder of the MediaPipe files, next to app/index.html (copied there by scripts/build.mjs). */
const LIB = "lib/hands/";

/** Starts the recognition thread; resolves when it is ready to receive frames. */
function startWorker() {
  const source = document.getElementById("handWorkerSrc").textContent;
  const url = URL.createObjectURL(new Blob([source], { type: "application/javascript" }));
  const worker = new Worker(url);
  return new Promise((resolve, reject) => {
    const fail = (message) => {
      worker.terminate();
      reject(new Error(message));
    };
    worker.onerror = (e) => fail(e.message || "hand tracking did not start");
    worker.onmessage = ({ data }) => (data.ready ? resolve(worker) : fail(data.error));
    worker.postMessage({ lib: new URL(LIB, document.baseURI).href });
  }).finally(() => URL.revokeObjectURL(url));
}

/**
 * A tracker that calls onHands(hands, ms) for every frame looked at. Each hand is the 21 MediaPipe
 * points, x and y from 0 to 1, mirrored like a mirror in front of the player; ms is the time the
 * recognition took. A new frame is sent only when the previous one is done, so none pile up.
 */
export function createHandTracker({ onHands, onError = () => {} }) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  let worker = null,
    stream = null,
    running = false;

  async function sendFrame() {
    if (!running) return;
    const frame = await createImageBitmap(video);
    if (running) worker.postMessage({ frame }, [frame]);
    else frame.close();
  }

  const nextFrame = () => video.requestVideoFrameCallback(() => sendFrame().catch(fail));

  function stop() {
    running = false;
    worker?.terminate();
    worker = null;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
  }

  function fail(e) {
    if (!running) return;
    stop();
    onError(e);
  }

  /** Opens the camera and starts; rejects when the camera or the files are missing. */
  async function start() {
    if (running) return;
    running = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 30 } },
      });
      video.srcObject = stream;
      await video.play();
      worker = await startWorker();
    } catch (e) {
      stop();
      throw e;
    }
    if (!running) return stop(); // stopped while loading
    worker.onerror = (e) => fail(new Error(e.message));
    worker.onmessage = ({ data }) => {
      if (data.error) return fail(new Error(data.error));
      onHands(data.hands, data.ms);
      if (running) nextFrame();
    };
    nextFrame();
  }

  return { video, start, stop };
}
