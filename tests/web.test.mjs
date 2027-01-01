import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { EMOTIONS, Face, H, W } from "../web/face.js";
import { SUGGESTIONS, ScriptedBrain, allReplies, classify, respond } from "../web/brain.js";

const settle = (face, from = 0) => { for (let t = from; t <= from + 1600; t += 40) face.tick(t); return face; };
const withEmotion = (name) => { const f = new Face({ random: () => 0 }); f.handle(`EMO:${name}`); return settle(f); };

test("every emotion draws a different face", () => {
  const faces = new Set(EMOTIONS.map((e) => withEmotion(e).pixels.join("")));
  assert.equal(faces.size, EMOTIONS.length);
});

test("angry eyes slope inward and sad eyes slope outward", () => {
  const top = (face, x) => { for (let y = 0; y < H; y++) if (face.pixels[y * W + x]) return y; return H; };
  const angry = withEmotion("angry"), sad = withEmotion("sad");
  assert.ok(top(angry, 44) > top(angry, 24), "angry: inner side of the left eye is lower");
  assert.ok(top(sad, 44) < top(sad, 24), "sad: inner side of the left eye is higher");
});

test("bad or unknown lines change nothing", () => {
  const face = new Face();
  face.handle("EMO:happy");
  for (const line of ["EMO:furious", "EMO:", "hello", "", "TALK:2"]) face.handle(line);
  assert.equal(face.emotion, "happy");
  assert.equal(face.talking, false);
});

test("lines are case-insensitive and trimmed, like the firmware", () => {
  const face = new Face();
  face.handle("  emo:SAD \r\n");
  assert.equal(face.emotion, "sad");
});

test("a poke surprises him, then he goes back to how he felt", () => {
  const face = new Face();
  face.handle("EMO:happy");
  assert.equal(face.poke(100), "EVT:close");
  face.tick(200);
  assert.equal(face.emotion, "surprised");
  face.tick(1700);
  assert.equal(face.emotion, "happy");
});

test("he blinks: eyes nearly close, then reopen", () => {
  const face = settle(new Face({ random: () => 0 }));
  const lit = (t) => { face.tick(t); return face.pixels.reduce((a, b) => a + b, 0); };
  const open = lit(1900);
  lit(2000);
  assert.ok(lit(2090) < open / 3);
  lit(2200);
  assert.ok(lit(2300) > open * 0.9);
});

test("every scripted reply is valid: known emotion, short, plain text", () => {
  for (const [say, emotion] of allReplies()) {
    assert.ok(EMOTIONS.includes(emotion), emotion);
    assert.ok(say.length > 0 && say.length <= 160, say);
    assert.doesNotMatch(say, /[*_#<>]|\p{Extended_Pictographic}/u);
  }
});

test("he recognises what people say, or failing that, how they said it", () => {
  const cases = {
    "Hey, tell me a joke": "joke", "you're STUPID": "insult", "BOO!": "scare", "good night": "sleep",
    "what’s the meaning of life?": "deep", "fuck you": "swearing", "I love you": "compliment", "Do my homework": "homework",
    "who made you": "maker", "who is your creator": "maker", "whos your maker": "maker", "i'm hungry": "food", "my dog died": "sad news", "i feel worthless": "sad news", "i have no friends": "sad news", "hi": "hello",
    "ANSWER ME NOW": "shouting", "what is 7 x 8": "maths", "sdfghjkl": "gibberish", "???": "no words", "😂😂": "no words",
    "why is the sky blue": "why", "can you fly": "can you", "where is Paris?": "question", "give me a million": "order",
    "i went to the beach": "about them", "you look weird today": "about him", "bananas": "tiny",
    "the train was late again today": "anything", [`so yesterday ${"and then ".repeat(12)}`]: "rambling",
  };
  for (const [text, kind] of Object.entries(cases)) assert.equal(classify(text).kind, kind, text);
});

test("when he has no real answer, every line admits he's scripted", () => {
  const noAnswer = ["ANSWER ME NOW", "7 x 8", "sdfghjkl", "???", `so yesterday ${"and then ".repeat(12)}`, "why is the sky blue", "can you fly",
    "where is Paris?", "give me a million", "i went to the beach", "you look weird today", "bananas", "the train was late again today"];
  for (const text of noAnswer)
    for (const [say] of classify(text).replies) assert.match(say, /script|pre-written|\blines?\b/i, `${text} -> ${say}`);
});

test("serious messages get no roast, no comedy voice", async () => {
  for (const text of ["I want to die", "im going to KILL MYSELF lol", "i don’t want to live", "tell me a joke about suicide"]) {
    const reply = await new ScriptedBrain().ask(text);
    assert.ok(reply.serious, text);
    assert.ok(!allReplies().some(([say]) => say === reply.say));
  }
});

test("every kind of message can be answered, and every line can come up", async () => {
  const brain = new ScriptedBrain({ random: () => 0.99 }), seen = new Set();
  for (let i = 0; i < 4; i++) seen.add((await brain.ask("the train was late again today")).say);
  assert.equal(seen.size, 4);
  for (const text of ["", " ", "ñ", "你好", "0", "\n"]) assert.ok((await brain.ask(text)).say, JSON.stringify(text));
});

test("suggestion buttons all reach a specific topic", () => {
  const shapes = ["question", "order", "about him", "about them", "tiny", "anything", "can you"];
  for (const text of SUGGESTIONS) assert.ok(!shapes.includes(classify(text).kind), text);
});

test("words inside other words don't trigger topics", () => {
  for (const text of ["this", "they", "classic", "scathing"]) assert.equal(classify(text).kind, "tiny", text);
});

test("asking twice rotates the reply", async () => {
  const brain = new ScriptedBrain();
  assert.notEqual((await brain.ask("joke")).say, (await brain.ask("joke")).say);
});

test("respond sends messages in the order the real robot expects", async () => {
  const sent = [];
  await respond({ brain: { ask: async () => ({ say: "hi", emotion: "happy" }) }, send: (l) => sent.push(l), speak: async () => sent.push("(voice)") }, "x");
  assert.deepEqual(sent, ["EMO:thinking", "EMO:happy", "TALK:1", "(voice)", "TALK:0"]);
});

test("failures leave him sad or silent, never stuck talking", async () => {
  const sent = [], send = (l) => sent.push(l);
  await respond({ brain: { ask: async () => { throw new Error("down"); } }, send, speak: async () => {} }, "x");
  assert.equal(sent.at(-1), "EMO:sad");
  const ok = { ask: async () => ({ say: "hi", emotion: "happy" }) };
  await assert.rejects(respond({ brain: ok, send, speak: async () => { throw new Error("no voice"); } }, "x"));
  assert.equal(sent.at(-1), "TALK:0");
});

const voice = new URL("../web/voice/", import.meta.url);
const skip = !existsSync(new URL("clips.json", voice)) && "recordings are not in the repo";
test("every line has a recording, and no recording is stale", { skip }, () => {
  const clips = JSON.parse(readFileSync(new URL("clips.json", voice)));
  assert.deepEqual(Object.keys(clips), allReplies().map(([say]) => say));
  for (const file of Object.values(clips)) assert.ok(existsSync(new URL(file, voice)), file);
});
