# Virtual Rice

A browser version of Rice, an ESP32 desk robot with two glowing eyes and a bad attitude. Type anything and he'll roast you for it.

**Talk to him:** [virtual-rice.netlify.app](https://virtual-rice.netlify.app)

![Virtual Rice](docs/screenshot.png)

The real Rice is hardware: an ESP32 and a 128x64 OLED screen. This page is his scripted stand-in, and he knows it. The robot's own code isn't public.

## Run it

No build step, no dependencies, no API key:

```bash
python3 -m http.server 8000 -d web     # then open http://localhost:8000
```

Tests need Node 22 or newer:

```bash
node --test tests/web.test.mjs
```

## How it works

```
 you type ──► brain.js ──► { say, emotion } ──► EMO:angry  TALK:1  TALK:0 ──► face.js ──► 128x64 pixels
```

- **One protocol, two faces.** The page drives the face with the same text messages the real robot gets over USB. They scroll past in the page's serial monitor.
- **`face.js` is a port of the robot's face code.** It takes messages in and gives a grid of 0s and 1s out, and never touches the page, so it can be tested without a browser.
- **`brain.js` looks at what you said, then how you said it.** It tries about 30 topics first. If none fit, it reacts to the shape of the message: shouting, key mashing, questions, orders, rambling. That way any input gets a reply that makes sense.
- **The brain is swappable.** The page only needs `ask(text)` to return `{ say, emotion }`.
- **He knows when to stop.** Messages about self-harm or abuse get support contacts instead of a joke.

## Messages

| Message | Meaning |
|---|---|
| `EMO:<name>` | `neutral` `happy` `sad` `angry` `surprised` `curious` `sleepy` `thinking` |
| `TALK:1` / `TALK:0` | start / stop the talking animation |
| `EVT:close` | sent back when you poke him |

## Voice

Tick **Speak out loud** and he talks. Every line is recorded ahead of time, so the page needs no speech service. The voice is *Michael* from [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), pitched up with a robot wobble. After editing a line in `brain.js`, run `python3 record_voice.py`; a test fails if you forget.

## Limits

His replies are scripted, so he matches keywords and doesn't understand you. Some comebacks will miss. He'll blame you for it.

## License

[MIT](LICENSE)
