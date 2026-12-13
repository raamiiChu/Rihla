// Loads a page of the dev server in headless Chrome, optionally scrolls or
// moves a slider, and writes a PNG (one per scroll position).
//
//   node shot.mjs --out=<file.png> [--path=lab/15] [--scroll=0.11] [--slider=0.35]
//                 [--size=1500x900] [--load=25000] [--after=8000]
//
// --path    no leading slash: Git Bash turns `--path=/lab/15` into a Windows path
// --scroll   page scroll as a fraction of the scrollable height (the home
//            page's progress is about the same number). A comma list takes
//            several shots in one page load, named `<out>-<scroll>.png`.
// --slider   click the first slider's track at this fraction of its width
//            (keyboard PageUp does not move it; a click does)
// --load     ms to wait after navigating (SwiftShader is slow); --after, ms
//            to wait after the scroll or click
// --lang    Accept-Language for a fresh profile: en-GB (default), zh-TW or ar
// --debug   print the page address, ready state and first text before acting
// REDUCE=1 emulates prefers-reduced-motion; PORT changes the debugging port.
//
// Leave a few seconds between two runs: back-to-back launches fight over the
// port and the second one fails without writing a PNG.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = ""] = arg.replace(/^--/, "").split("=");
    return [key, value];
  }),
);
const out = args.out;
if (!out) {
  console.error("--out=<file.png> is required");
  process.exit(1);
}
const [width, height] = (args.size ?? "1400x900").split("x").map(Number);
const port = process.env.PORT ?? "9483";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    `--window-size=${width},${height}`,
    `--accept-lang=${args.lang || "en-GB"}`,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${out}.profile`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

// Never hang: give up (and close Chrome) if a step stalls.
const watchdog = setTimeout(() => {
  console.error("timed out");
  chrome.kill();
  process.exit(1);
}, Number(args.load ?? 25000) + Number(args.after ?? 8000) * (args.scroll ? args.scroll.split(",").length : 1) + 60000);
watchdog.unref();

let targets;
for (let i = 0; i < 40; i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    if (targets.length) break;
  } catch {}
  await sleep(300);
}
const page = targets?.find((target) => target.type === "page");
if (!page) {
  chrome.kill();
  console.error("Chrome did not start; try again in a few seconds");
  process.exit(1);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => {
  ws.onopen = resolve;
});
let nextId = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message.result);
    pending.delete(message.id);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) =>
  (await send("Runtime.evaluate", { expression, returnByValue: true })).result
    .value;

await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
if (process.env.REDUCE) {
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
}

await send("Page.navigate", {
  url: `http://localhost:3000/${(args.path ?? "").replace(/^\/+/, "")}`,
});
await sleep(Number(args.load ?? 25000));

if (args.debug !== undefined) {
  console.error(
    await evaluate(
      "location.href + ' | ' + document.readyState + ' | ' + document.body.innerText.slice(0, 120)",
    ),
  );
}

// One page load can take several shots: `--scroll=0.219,0.2245` writes
// `<out>-0.219.png`, `<out>-0.2245.png` (the load is the slow part).
const scrolls = args.scroll ? args.scroll.split(",").map(Number) : [null];
const fileFor = (scroll) =>
  scrolls.length > 1 ? out.replace(/\.png$/, `-${scroll}.png`) : out;

// Scroll first, as before, so a click lands on the slider where it ends up.
if (scrolls[0] !== null) {
  await evaluate(
    `window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * ${scrolls[0]})`,
  );
}

if (args.slider) {
  // shadcn's slider marks its track; failing that, climb from the thumb to the
  // first ancestor much wider than it.
  const box = await evaluate(`(() => {
    let el = document.querySelector('[data-slot=slider-track]');
    if (!el) {
      const thumb = document.querySelector('[role=slider], input[type=range]');
      if (!thumb) return null;
      const own = thumb.getBoundingClientRect().width;
      el = thumb.parentElement;
      while (el && el.getBoundingClientRect().width < own * 5) el = el.parentElement;
      if (!el) return null;
    }
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y + r.height / 2, width: r.width };
  })()`);
  if (!box) {
    console.error("no slider on the page");
  } else {
    const x = box.x + box.width * Number(args.slider);
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", {
        type,
        x,
        y: box.y,
        button: "left",
        clickCount: 1,
      });
    }
  }
}

for (const scroll of scrolls) {
  if (scroll !== null) {
    await evaluate(
      `window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * ${scroll})`,
    );
  }
  await sleep(Number(args.after ?? 8000));

  const shot = await send("Page.captureScreenshot", { format: "png" });
  const file = fileFor(scroll);
  writeFileSync(file, Buffer.from(shot.data, "base64"));
  console.log("wrote", file);
}
ws.close();
chrome.kill();
process.exit(0);
