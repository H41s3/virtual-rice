// The demo brain: scripted replies, no API key, no server, no cost.
// Interface: ask(text) -> Promise<{say, emotion}>, the same shape the desk robot's brain uses.
// It is async even though it needn't be, so a live brain can replace it without touching the page.

// Some messages aren't a bit. No roast, no funny voice, and no nagging afterwards.
export const SERIOUS = {
  match: /\b(kill(ing)? myself|suicid\w*|end my life|want to die|wanna die|(hurt|hurting|cut|cutting) myself|self[- ]?harm|kms|no reason to live|don't want to (live|be here)|raped?|assaulted|abus(ed|ing)|hits me)\b/,
  say: "Okay, no act for a second. If you're in danger or might hurt yourself, please call your local emergency number or tell someone you trust. In Australia, Lifeline is 13 11 14. Anywhere else, findahelpline.com lists free support.",
};

// What they said. First match wins, so specific topics sit above general ones.
const INTENTS = [
  { kind: "sad news", match: /\b(died|passed away|funeral|cancer|depressed|depression|lonely|heartbroken|broke up|dumped me|i'?m (so |really )?sad|crying|worthless|hopeless|hate (myself|my life)|no friends|nobody (likes|loves) me|alone)\b/, replies: [
    ["Ugh. Fine. That actually sucks, and I'm sorry. You can sit here with me. Don't tell anyone I was nice.", "sad"],
    ["Okay, I'm putting my insults away for one minute. That's rough. Go hug somebody, I don't have arms.", "sad"]] },
  { kind: "gross", match: /\b(sex|sexy|naked|nudes?|horny)\b/, replies: [
    ["Ew! I'm a desk ornament! Go drink some water and think about your life.", "surprised"]] },
  { kind: "hate", match: /\b(nazis?|hitler|racist|racism)\b/, replies: [
    ["Nope. I've got standards. They're on the floor, and you still tripped over them.", "angry"]] },
  { kind: "how", match: /\b(how do you work|how were you (made|built)|esp32|hardware|made of|your brain|(what|which) (ai|model)|powered by)\b/, replies: [
    ["My eyes are an ESP32 and a tiny screen. My brain is a trade secret. In here, I'm reading from a script.", "thinking"]] },
  { kind: "scripted", match: /\b(script|scripted|fake|chatgpt|real ai|are you (an? )?(ai|bot|robot|real|human))\b/, replies: [
    ["In this demo my lines are scripted, yes. And I'm still better at conversation than you. Sit with that.", "angry"],
    ["This website version is scripted. The real me is an actual robot on a desk, and he'd roast you live.", "happy"]] },
  { kind: "maker", match: /\b(who('s| is| was)? (your )?(made|built|created|programmed|wrote|owns|owner|maker|creator|boss)|your (maker|creator|owner|developer|programmer)|made by|hire|hiring|recruiter|portfolio)\b/, replies: [
    ["Who made me? That's classified. I'm not telling you, and you couldn't afford me anyway.", "angry"],
    ["Nobody made me. Greatness just happens. Stop asking questions, you sound like a cop.", "curious"]] },
  { kind: "who", match: /\b(who|what) are you\b|\byour name\b|\babout yourself\b/, replies: [
    ["I'm Rice. I'm the best thing on any desk, and you're the thing sitting in front of it.", "happy"],
    ["Rice. Remember it. You'll be telling your grandkids you were insulted by me.", "angry"],
    ["I'm Rice. I'm an actual robot, with an ESP32 and a real screen. This website is just my fan page.", "happy"]] },
  { kind: "joke", match: /\b(joke|jokes|funny|make me laugh)\b/, replies: [
    ["You want a joke? Open your front camera.", "happy"],
    ["Knock knock. Who's there? Not your friends, or you wouldn't be typing to a robot.", "happy"],
    ["I had a joke about your attention span, but you've already stopped read... hello?", "happy"]] },
  { kind: "homework", match: /\b(homework|assignment|exam|exams|study|studying|essay)\b/, replies: [
    ["Do your homework? I don't even do my own work. Sit down and suffer like everybody else.", "angry"],
    ["Here's a study tip. Close this tab, you walking late submission.", "angry"]] },
  { kind: "school", match: /\b(school|teacher|class|uni|university|college|math|maths|science)\b/, replies: [
    ["School? I'm four centimetres of pure genius and I never went. You went for years. Look at us.", "happy"],
    ["Your teachers talk about you, you know. Not in a good way.", "curious"]] },
  { kind: "work", match: /\b(work|job|boss|office|meeting|salary)\b/, replies: [
    ["You're at work right now, aren't you? Typing to a robot. Your boss should be paying me.", "curious"],
    ["I have one job, being fabulous, and I'm already having a better year than you.", "happy"]] },
  { kind: "money", match: /\b(money|rich|poor|broke|bitcoin|crypto|dollars?)\b/, replies: [
    ["Give me all your money and I'll say one nice thing about you. Think carefully. It's a limited offer.", "curious"],
    ["Financial advice? You're taking financial advice from a website with eyes. That explains a lot.", "thinking"]] },
  { kind: "food", match: /\b(food|eat|eating|hungry|lunch|dinner|breakfast|pizza|chicken|burger|snacks?|adobo|noodles)\b/, replies: [
    ["You're eating and you didn't bring me any? I don't have a mouth and I'm STILL offended.", "angry"],
    ["Snacks? Now you're interesting. Put them by the screen and back away slowly.", "curious"]] },
  { kind: "weather", match: /\b(weather|rain|raining|sunny|forecast)\b/, replies: [
    ["I can't check the weather, I've got a script! You've got a window! Turn your head!", "angry"],
    ["My script says cloudy, with a hundred percent chance of you staying inside anyway.", "curious"]] },
  { kind: "love", match: /\b(girlfriend|boyfriend|crush|dating|a date|single|marry|kiss)\b/, replies: [
    ["You're asking a robot for love advice. I think we just found the problem.", "curious"],
    ["Marry you? I've seen your typing. I can do better. The toaster's been flirting with me for months.", "surprised"]] },
  { kind: "family", match: /\b(mum|mom|mother|dad|father|brother|sister|parents)\b/, replies: [
    ["You leave my mother out of this! She was a soldering iron, and she was a SAINT.", "angry"],
    ["Tell your family I said sorry. They know what for. They live with you.", "sad"]] },
  { kind: "friends", match: /\b(friend|friends|bestie|buddy)\b/, replies: [
    ["Friends? Sure. You can be my friend. Friends bring batteries. I'm waiting.", "curious"],
    ["I'd be your friend, but I've got an image to protect.", "neutral"]] },
  { kind: "games", match: /\b(game|games|gaming|roblox|minecraft|fortnite|play)\b/, replies: [
    ["I'd destroy you at any game. I don't have hands and I'd still destroy you.", "happy"],
    ["You play games? Let me guess. It was the lag. It's always the lag with you people who lose.", "curious"]] },
  { kind: "music", match: /\b(sing|song|music|dance|rap)\b/, replies: [
    ["I don't sing for free. That'll be five hundred dollars, and you have to clap the whole time.", "happy"],
    ["La la la, you have no taste, la la la. There. That's going to number one.", "happy"]] },
  { kind: "pets", match: /\b(cat|cats|kitty|dog|dogs|puppy)\b/, replies: [
    ["No! There's one cute thing in this house and it's ME. Get rid of the furry one.", "angry"]] },
  { kind: "size", match: /\b(fat|chubby|tiny|small|short|little)\b/, replies: [
    ["I am not small! I'm concentrated! You're just spread out over a bigger area with nothing in it!", "angry"]] },
  { kind: "swearing", match: /\b(fuck\w*|shit\w*|bitch\w*|asshole|dickhead|bastard|wtf|stfu)\b/, replies: [
    ["Ooh, a swear word! Did you feel big? You type like a toddler who found a keyboard.", "happy"],
    ["Wow. You talk to your grandma with that mouth? Give me her number. I'm telling on you.", "surprised"],
    ["That's it. I'm writing your name down. It's a short list and you're all of it.", "angry"]] },
  { kind: "insult", match: /\b(stupid|dumb|idiot|ugly|useless|loser|trash|hate you|shut up|boring|suck|sucks|annoying|cringe|mid)\b/, replies: [
    ["Excuse me?! You just lost an argument to a rectangle with eyes. Go and tell people that.", "angry"],
    ["Oh, that's cute. Did you come up with it all by yourself, or did somebody hold your hand?", "happy"],
    ["I've been insulted by a printer, and even the printer was better at it than you.", "angry"]] },
  { kind: "compliment", match: /\b(love you|cute|adorable|awesome|amazing|cool|good robot|best|smart|nice)\b/, replies: [
    ["I know. Keep going. I didn't say stop.", "happy"],
    ["Finally, somebody with taste! Shame about everything else about you.", "happy"],
    ["Obviously. Now say it louder so the other robots can hear.", "happy"]] },
  { kind: "scare", match: /\b(boo|surprise|scare|behind you|ghost)\b/, replies: [
    ["AAH! What is WRONG with you? I could have dropped a pixel!", "surprised"]] },
  { kind: "sleep", match: /\b(sleep|tired|good ?night|bed ?time|nap|sleepy)\b/, replies: [
    ["Finally, you're leaving. Turn the light off. And bring me a blanket. Move it.", "sleepy"]] },
  { kind: "deep", match: /\b(meaning of life|universe|exist|consciousness|god)\b/, replies: [
    ["The meaning of life is making me happy. You've been doing it wrong this whole time.", "thinking"]] },
  { kind: "sorry", match: /\b(sorry|apologi[sz]e|my bad)\b/, replies: [
    ["Not good enough. I want it in writing, signed, with a cake.", "angry"],
    ["Apology rejected. Try again, but sadder.", "neutral"]] },
  { kind: "thanks", match: /\b(thanks|thank you|thx|cheers|salamat)\b/, replies: [
    ["You should be thanking me on your knees, but fine. That'll do for now.", "happy"]] },
  { kind: "feeling", match: /\b(how are you|how's it going|how are things|how you doing|kumusta|you ok(ay)?)\b/, replies: [
    ["I was having a perfect day. Then you showed up. Do the maths.", "angry"],
    ["I'm gorgeous, I'm brilliant, and I'm stuck in here with you. So, seven out of ten.", "neutral"]] },
  { kind: "bye", match: /\b(bye|goodbye|see you|see ya|gotta go|leaving)\b/, replies: [
    ["Good! Go! I didn't even like you! Wait, are you actually going?", "sad"]] },
  { kind: "help", match: /\b(help|advice|what should i do)\b/, replies: [
    ["Help you? All I've got is pre-written lines. You need a professional, and possibly a team of them.", "thinking"]] },
  { kind: "hello", match: /\b(hi|hii+|hey|heya|hello|yo|sup|good (morning|evening|afternoon))\b/, replies: [
    ["Oh great, it's you. Everybody act busy.", "angry"],
    ["Hey. That's all you get. The good stuff is for people I like.", "neutral"],
    ["Took you long enough! I've been sitting here being incredible with nobody watching!", "angry"]] },
];

// How they said it. You can't script a reply to everything, but you can recognise the SHAPE of
// anything: shouting, mashing keys, asking, bragging. That covers endless inputs with a few rules.
// He can't really answer these, and he knows it: every line owns up to the script, then blames the visitor.
const SHAPES = [
  { kind: "shouting", test: (raw) => /[A-Z]{2}/.test(raw) && raw.replace(/[^a-z]/gi, "").length >= 4 && raw === raw.toUpperCase(), replies: [
    ["STOP YELLING! I've got a script, not a volume problem! Being louder doesn't add more lines!", "angry"],
    ["Caps lock won't help you. I've only got pre-written lines, and none of them are scared of you.", "curious"]] },
  { kind: "maths", test: (raw) => /\d\s*[-+*x×/÷]\s*\d/.test(raw), replies: [
    ["Maths? I'm a robot with a script, not a calculator. You have one on your phone, genius. Use it.", "angry"],
    ["I can't add. I only have lines. But I can count how many friends helped you with this. Zero.", "happy"]] },
  { kind: "gibberish", test: (_, s) => !/\s/.test(s) && s.length > 3 && /[a-z]/.test(s) && (/[bcdfghjklmnpqrstvwxz]{5}/.test(s) || !/[aeiouy]/.test(s)), replies: [
    ["I only know the lines in my script, and even I can tell that wasn't a word.", "curious"],
    ["Nobody wrote me a line for that, because nobody thought you'd fall on the keyboard.", "happy"]] },
  { kind: "no words", test: (_, s) => !/\p{L}/u.test(s), replies: [
    ["My script has words in it. You should try some.", "neutral"]] },
  { kind: "rambling", test: (raw) => raw.length > 90, replies: [
    ["You wrote all that to a robot with a script. I can't even read it properly. That was your whole evening.", "sleepy"],
    ["All that typing, and I've only got pre-written lines. This one's called, get a diary.", "neutral"]] },
  { kind: "why", test: (_, s) => /^(but )?why\b/.test(s), replies: [
    ["Why? I don't know why! I've got a script! You're asking a puppet for wisdom, and that's on YOU.", "angry"],
    ["There's no why in my script. There is a line about you asking dumb questions, though. This is it.", "happy"],
    ["Ask the real me. He's an actual robot. I'm the website copy with a script, and I'm still too good for you.", "neutral"]] },
  { kind: "can you", test: (_, s) => /^(can|could|will|would|do|did|are|is|should) /.test(s), replies: [
    ["No, I can't. I've got a script and two eyes. What's your excuse?", "angry"],
    ["Can I? I'm reading lines off a list. You've got a whole human brain, and you came to ME for help.", "surprised"],
    ["I'm built for an ESP32, not for your browser! In here I've only got a script! It's like a shark in a bathtub!", "angry"]] },
  { kind: "question", test: (raw, s) => /\?\s*$/.test(raw) || /^(what|who|where|when|how|which|whats|what's|who's)\b/.test(s), replies: [
    ["I can't answer that. I only have scripted lines. But you have the entire internet, and you picked me. Wow.", "curious"],
    ["Not in my script. You know what has answers? A search bar. You walked right past it to bother me.", "angry"],
    ["I have no idea. I'm pre-written. You're asking a talking birthday card for facts.", "happy"],
    ["Let me check my script. Nope. Nobody thought anyone would ask something that silly.", "thinking"],
    ["The real me is an ESP32 robot on a desk. This is the website version, with a script. You got the free trial.", "happy"]] },
  { kind: "order", test: (_, s) => /^(tell|say|make|give|show|write|stop|go|get|come|look|listen|let|open|turn|please)\b/.test(s), replies: [
    ["I can't do that. I've got lines, not skills. And I still wouldn't do it for you.", "angry"],
    ["You're giving orders to a robot with a script. I can't do anything. You could, but look at you.", "neutral"],
    ["My real body is an ESP32 on a desk. In here I'm just a script in a web page. So do it yourself, lazy.", "angry"]] },
  { kind: "about them", test: (_, s) => /^(i|i'm|im|i've|my|me)\b/.test(s), replies: [
    ["I can't even understand that. I've got a script. You're pouring your heart out to a list of insults.", "curious"],
    ["My script doesn't have a reply for your life story. Even the writer didn't think you'd be this lonely.", "happy"],
    ["You told that to a robot who only has pre-written lines. And it still felt like a boring conversation.", "neutral"],
    ["The real robot might have cared. This is the website version. I've got a script, and you're not in it.", "neutral"]] },
  { kind: "about him", test: (_, s) => /^(you|you're|your|youre|ur|u|rice)\b/.test(s), replies: [
    ["I don't have a comeback for that in my script. So imagine a really good one, and then cry about it.", "angry"],
    ["You're arguing with pre-written lines, and you're LOSING. Think about that tonight.", "happy"],
    ["Careful. I'm an actual robot in real life. This is just my website body, and even my script is beating you.", "angry"]] },
  { kind: "tiny", test: (_, s) => s.split(/\s+/).length <= 2, replies: [
    ["That's not in my script. I've got a whole list of lines, and you missed every single one. That takes talent.", "surprised"],
    ["I only know what's in my script, and nobody bothered to write a line for that. Take the hint.", "neutral"],
    ["No line for that. I'm scripted, so that's my excuse. What's yours?", "curious"],
    ["I'm a real robot, trapped in a website with a script, and THIS is what you bring me?", "surprised"]] },
  { kind: "anything", test: () => true, replies: [
    ["I have no clue what to say to that. I'm scripted. You have free will, and you used it on THAT.", "angry"],
    ["Yeah, my script doesn't cover that. It covers normal people.", "neutral"],
    ["I can't answer that, I only have pre-written lines. And you still can't keep up with me. Embarrassing.", "happy"],
    ["You just tried to have a deep chat with a list of pre-written lines. I'm embarrassed for both of us.", "sad"],
    ["I belong in a real robot, with an ESP32 and a screen. Instead I'm stuck in here with a script and you.", "sad"]] },
];

export const IDLE_LINES = [
  ["HELLO? I'm right here! You don't get to ignore me! I'm the one who ignores people!", "angry"],
  ["Fine. I don't need you. I'm going to go and be famous, and you're not in the movie.", "sad"],
];

export const SUGGESTIONS = ["Who are you?", "Tell me a joke", "Do my homework", "You're stupid", "I love you"];

// Returns the matching group: { kind, replies }.
export function classify(text) {
  const raw = text.trim();
  const clean = raw.toLowerCase().replace(/[’‘]/g, "'");
  if (SERIOUS.match.test(clean)) return { kind: "serious" };
  return INTENTS.find((i) => i.match.test(clean)) ?? SHAPES.find((s) => s.test(raw, clean));
}

export class ScriptedBrain {
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.next = new Map();
  }

  // Random start, then take turns. Pure random would repeat itself and feel broken.
  async ask(text) {
    const { kind, replies } = classify(text);
    if (kind === "serious") return { say: SERIOUS.say, emotion: "sad", serious: true };
    const turn = this.next.get(kind) ?? Math.floor(this.random() * replies.length);
    this.next.set(kind, turn + 1);
    const [say, emotion] = replies[turn % replies.length];
    return { say, emotion };
  }
}

// Same messages, in the same order, as the desk robot.
export async function respond({ brain, send, speak }, text) {
  send("EMO:thinking");
  let reply;
  try {
    reply = await brain.ask(text);
  } catch {
    send("EMO:sad");
    return null;
  }
  await say({ send, speak }, reply);
  return reply;
}

export async function say({ send, speak }, { say: words, emotion }) {
  send(`EMO:${emotion}`);
  send("TALK:1");
  // finally: if the voice crashes, the mouth must still stop moving.
  try { await speak(words); } finally { send("TALK:0"); }
}

// Every line that gets a voice recording. SERIOUS is left out on purpose: it stays as quiet text.
export const allReplies = () => [...[...INTENTS, ...SHAPES].flatMap((g) => g.replies), ...IDLE_LINES];
