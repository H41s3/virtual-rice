// Rice's face: a browser port of the real robot's ESP32 face.
// No DOM in this file. Input is protocol lines, output is a 128x64 array of 0/1 pixels.
// That boundary lets the same class run in a browser, in a test, or anywhere else.
export const EMOTIONS = ["neutral", "happy", "sad", "angry", "surprised", "curious", "sleepy", "thinking"];
export const W = 128;
export const H = 64;

const FRAME_MS = 40; // ~25 fps, same as the ESP32
const SHAPES = {
  happy: [38, 36], sad: [34, 36], angry: [38, 34], surprised: [34, 52], sleepy: [38, 32], thinking: [32, 30],
};
const DEFAULT_SHAPE = [36, 40];
const int = Math.trunc; // C++ (int) casts cut toward zero

export class Face {
  // Dependency injection: tests pass a fixed `random`, so "random" glances become repeatable.
  constructor({ random = Math.random, calm = false } = {}) {
    this.random = random;
    this.calm = calm; // reduced motion: no glancing or bobbing
    this.pixels = new Uint8Array(W * H);
    this.base = this.emotion = "neutral";
    this.talking = false;
    this.tempUntil = 0;
    this.w = 36; this.h = 40;
    this.look = { x: 0, y: 0 };
    this.target = { x: 0, y: 0 };
    this.lastFrame = -Infinity;
    this.nextBlink = 2000; this.blinkStart = 0; this.nextLook = 3000;
  }

  // Messages to the face. Unknown lines are ignored, like the firmware does.
  handle(line) {
    const s = line.trim().toLowerCase();
    if (s === "talk:1") this.talking = true;
    else if (s === "talk:0") this.talking = false;
    else if (s.startsWith("emo:") && EMOTIONS.includes(s.slice(4))) {
      this.base = this.emotion = s.slice(4);
      this.tempUntil = 0;
    }
  }

  // Stands in for the distance sensor seeing something very close. Returns the event the ESP32 would send.
  poke(now) {
    this.emotion = "surprised";
    this.tempUntil = now + 1500;
    return "EVT:close";
  }

  // Advance the animation. Returns true when there is a new frame to show.
  tick(now) {
    if (this.tempUntil && now > this.tempUntil) { this.emotion = this.base; this.tempUntil = 0; }
    if (now - this.lastFrame < FRAME_MS) return false;
    this.lastFrame = now;

    // Exponential easing: cover 30% of the remaining distance each frame. Fast start, soft landing.
    const [tw, th] = SHAPES[this.emotion] ?? DEFAULT_SHAPE;
    this.w += (tw - this.w) * 0.3;
    this.h += (th - this.h) * 0.3;

    if (this.emotion === "thinking") this.target = { x: 6, y: -6 };
    else if (this.emotion === "surprised" || this.calm) this.target = { x: 0, y: 0 };
    else if (now >= this.nextLook) {
      this.target = this.random() < 0.4
        ? { x: 0, y: 0 }
        : { x: int(this.random() * 17) - 8, y: int(this.random() * 11) - 5 };
      this.nextLook = now + 1500 + this.random() * 3000;
    }
    this.look.x += (this.target.x - this.look.x) * 0.25;
    this.look.y += (this.target.y - this.look.y) * 0.25;

    if (!this.blinkStart && now >= this.nextBlink) this.blinkStart = now;
    this.draw(now);
    return true;
  }

  blinkScale(now) {
    if (!this.blinkStart) return 1;
    const t = now - this.blinkStart;
    if (t < 90) return 1 - (0.92 * t) / 90;
    if (t < 180) return 0.08 + (0.92 * (t - 90)) / 90;
    this.blinkStart = 0;
    this.nextBlink = now + 2500 + this.random() * 3500;
    return 1;
  }

  draw(now) {
    this.pixels.fill(0);
    const blink = this.blinkScale(now);
    const moving = this.talking && !this.calm;
    const bob = moving ? int(Math.sin(now / 90) * 2.5) : 0;
    const pulse = moving ? Math.sin(now / 70) * 3 : 0;
    const [ls, rs] = this.emotion === "curious" ? [0.85, 1.25] : [1, 1];
    const height = (scale) => Math.max(4, Math.min(60, int((this.h + pulse) * scale * blink)));
    const cy = 32 + int(this.look.y) + bob;
    this.drawEye(32 + int(this.look.x), cy, int(this.w), height(ls), true);
    this.drawEye(96 + int(this.look.x), cy, int(this.w), height(rs), false);
  }

  // Constructive drawing: paint a white rounded box, then cut eyelids out of it in black.
  drawEye(cx, cy, w, h, left) {
    const x = cx - int(w / 2), y = cy - int(h / 2);
    const r = Math.min(10, int(Math.min(w, h) / 2));
    this.fill(x, y, w, h, 1, (px, py) => {
      const dx = Math.max(x + r - px, px - (x + w - 1 - r), 0);
      const dy = Math.max(y + r - py, py - (y + h - 1 - r), 0);
      return dx * dx + dy * dy <= r * r + r; // rounded corners
    });
    if (h < 12) return; // mid-blink: skip lids

    const slope = int(h / 2);
    if (this.emotion === "angry" || this.emotion === "sad") {
      const lowOnRight = (this.emotion === "angry") === left; // angry: inner corners low, sad: outer
      this.fill(x, y - 1, w, slope + 2, 0, (px, py) => {
        const across = (px - x) / w;
        return py - (y - 1) <= (slope + 1) * (lowOnRight ? across : 1 - across);
      });
    } else if (this.emotion === "sleepy") {
      this.fill(x - 1, y - 1, w + 2, slope, 0);
    } else if (this.emotion === "happy") {
      const radius = int(w / 2) + 1, top = y + h + 2;
      this.fill(cx - radius, top - radius, radius * 2 + 1, radius * 2 + 1, 0,
        (px, py) => (px - cx) ** 2 + (py - top) ** 2 <= radius * radius + radius);
    }
  }

  // Set every on-screen pixel in a box for which inside(x, y) is true.
  fill(x, y, w, h, value, inside = () => true) {
    for (let py = Math.max(0, y); py < Math.min(H, y + h); py++)
      for (let px = Math.max(0, x); px < Math.min(W, x + w); px++)
        if (inside(px, py)) this.pixels[py * W + px] = value;
  }
}
