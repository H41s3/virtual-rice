// The page: wires the face, the brain and the controls together.
import { EMOTIONS, Face, H, W } from "./face.js";
import { IDLE_LINES, ScriptedBrain, SUGGESTIONS, respond, say } from "./brain.js";

const $ = (id) => document.getElementById(id);
const face = new Face({ calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
const brain = new ScriptedBrain();
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const ctx = $("screen").getContext("2d");
const image = ctx.createImageData(W, H);
function frame(now) {
  if (face.tick(now)) {
    face.pixels.forEach((on, i) => image.data.set(on ? [190, 240, 255, 255] : [5, 8, 11, 255], i * 4));
    ctx.putImageData(image, 0, 0);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function log(direction, line) {
  const row = document.createElement("li");
  row.className = direction;
  row.textContent = line; // textContent, never innerHTML: text can't turn into markup
  $("serial").append(row);
  while ($("serial").children.length > 60) $("serial").firstChild.remove();
  $("serial").scrollTop = $("serial").scrollHeight;
}

// Every face change goes through send(), exactly like the USB cable on the real robot.
function send(line) {
  face.handle(line);
  log("out", line);
  if (line.startsWith("EMO:")) $("screen").setAttribute("aria-label", `Rice's face, looking ${line.slice(4)}`);
}

// Optional voice recordings, one clip per scripted line: {line: file name}.
const clips = fetch("voice/clips.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
clips.then((found) => { $("voice-option").hidden = !Object.keys(found).length; }); // no recordings, no checkbox
let audio, source;

// Browsers block sound until you click something. Waking the audio engine inside the click keeps it
// awake, so Rice can still speak after his thinking pause (Safari is strict about this).
function wakeAudio() {
  if (!$("voice").checked) return;
  audio ??= new AudioContext();
  audio.resume();
}

// Resolves true once the clip has played, false if it couldn't.
async function playClip(words) {
  try {
    const file = (await clips)[words];
    if (!file || !audio) return false;
    await Promise.race([audio.resume(), wait(500)]);
    if (audio.state !== "running") return false;
    // Download the whole clip first: Safari's <audio> tag needs a server with range requests, this doesn't.
    const response = await fetch(`voice/${file}`);
    if (!response.ok) return false;
    const buffer = await audio.decodeAudioData(await response.arrayBuffer());
    if (!$("voice").checked) return false;
    source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    return await new Promise((done) => { source.onended = () => done(true); source.start(); });
  } catch { return false; }
}

async function speak(words) {
  $("speech").textContent = words;
  // Graceful degradation: no clip means silent reading time, never a different voice.
  if ($("voice").checked && (await playClip(words))) return;
  await wait(700 + words.length * 45);
}
$("voice").addEventListener("change", () => { $("voice").checked ? wakeAudio() : source?.stop(); });

let busy = false, lastActive = performance.now(), ignored = 0;
const touch = () => { lastActive = performance.now(); ignored = 0; };

async function whileBusy(action) {
  if (busy) return;
  busy = true;
  document.querySelectorAll("[data-lock]").forEach((el) => { el.disabled = true; });
  try { await action(); } finally {
    busy = false;
    lastActive = performance.now();
    document.querySelectorAll("[data-lock]").forEach((el) => { el.disabled = false; });
  }
}

function chat(text) {
  touch();
  wakeAudio();
  return whileBusy(async () => {
    $("you").textContent = text;
    $("speech").textContent = "…";
    const thinking = { ask: async (t) => { await wait(700); return brain.ask(t); } }; // let the thinking face show
    const reply = await respond({ brain: thinking, send, speak }, text);
    if (reply?.serious) ignored = IDLE_LINES.length + 1; // no nagging after a serious message
  });
}

$("chat").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("text").value.trim();
  if (!text || busy) return;
  $("text").value = "";
  await chat(text);
  $("text").focus();
});
$("text").addEventListener("input", touch);

function addButton(parent, label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.lock = "";
  button.textContent = label;
  button.addEventListener("click", onClick);
  $(parent).append(button);
}
SUGGESTIONS.forEach((text) => addButton("suggestions", text, () => chat(text)));
EMOTIONS.forEach((name) => addButton("emotions", name, () => { touch(); send(`EMO:${name}`); }));
$("poke").addEventListener("click", () => { touch(); log("in", face.poke(performance.now())); });

// Hate being ignored: complain at 45 s, sulk at 90 s, fall asleep at 150 s.
setInterval(() => {
  if (document.hidden) { lastActive = performance.now(); return; }
  if (busy || performance.now() - lastActive < 45_000 + (ignored === 2 ? 15_000 : 0)) return;
  if (ignored < IDLE_LINES.length) {
    const [words, emotion] = IDLE_LINES[ignored++];
    $("you").textContent = "";
    whileBusy(() => say({ send, speak }, { say: words, emotion }));
  } else if (ignored === IDLE_LINES.length) {
    ignored++;
    send("EMO:sleepy");
  }
}, 1000);

send("EMO:neutral");
