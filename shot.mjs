// Headless screenshot + playtest driver for Sunroot Garden (Node 22+, no
// dependencies). Launches the Playwright-cached Chromium, opens the game
// URL over CDP, waits for window.__shotReady, then either saves a JPEG
// screenshot or runs a scripted playtest (real mouse/keyboard events).
// Usage:
//   node shot.mjs <url> <out.jpg>
//   node shot.mjs --playtest <url>
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch(url) {
  const PORT = 9333 + Math.floor(Math.random() * 200);
  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--window-size=1280,720',
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ], { stdio: 'ignore' });
  let targets = null;
  for (let i = 0; i < 50; i++) {
    await sleep(200);
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      targets = await res.json();
      break;
    } catch { /* not up yet */ }
  }
  if (!targets) throw new Error('chromium did not start');
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params.exceptionDetails?.exception?.description ?? JSON.stringify(msg.params.exceptionDetails));
    }
    if (msg.method === 'Network.loadingFailed') {
      failedRequests.push(msg.params.errorText);
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  const errors = { consoleErrors, pageErrors, failedRequests };
  return { chrome, ws, send, errors };
}

async function waitReady(send, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (res.result?.result?.value === true) return true;
    await sleep(200);
  }
  return false;
}

async function evalJs(send, expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) return { error: res.result.exceptionDetails.exception?.description ?? 'eval error' };
  return res.result?.result?.value;
}

async function click(send, x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(150);
}

async function key(send, k, code) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: code ?? k, text: k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code ?? k });
  await sleep(150);
}

async function screenshot(send, out) {
  const res = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(out, Buffer.from(res.result.data, 'base64'));
}

// Plot centres in the new 4-bed layout (1280x720): bed 0 plot 0 is (300,136),
// bed 1 plot 0 is (837,136); the seed cards sit at x~100, tools at y~566.
const P00 = [300, 136];
const P10 = [837, 136];

const args = process.argv.slice(2);
if (args[0] === '--playtest') {
  const url = args[1];
  const { chrome, ws, send, errors } = await launch(url);
  try {
    const ready = await waitReady(send);
    console.log('ready:', ready);
    const snap = () => evalJs(send, `(() => {
      const g = window.__sunroot;
      if (!g) return { error: 'no __sunroot hook' };
      return { day: g.day, coins: g.coins, earned: g.earned, seeds: g.seeds,
        harvest: g.harvest, harvested: g.harvestedCount, planted: g.plantedCount,
        watered: g.wateredCount, tool: g.tool, selected: g.selectedSeed,
        orders: g.orders.map((o) => \`\${o.crop}x\${o.qty}->\${o.reward}\${o.filled ? 'F' : ''}\`).join(','),
        ordersFilled: g.ordersFilled, compost: g.compost, goldenCan: g.goldenCan,
        weather: g.weather, msg: g.message, over: g.over, won: g.won,
        plots: g.beds.flat().map((c) => c.crop ? \`\${c.crop}:\${c.growth}/\${c.moisture}\${c.pests ? '!' + c.pests : ''}\${c.wilted ? '!wilt' : ''}\${c.fertilized ? '+comp' : ''}\` : \`empty:\${c.moisture}\`).join(' ') };
    })()`);
    console.log('start:', JSON.stringify(await snap()));
    // Start the game from the title screen.
    await key(send, ' ', 'Space');
    console.log('after start:', JSON.stringify(await snap()));
    // Plant a radish (seed 1 selected by default) in bed A plot 1.
    await click(send, ...P00);
    console.log('after plant:', JSON.stringify(await snap()));
    // Water it: Q then click the same plot.
    await key(send, 'q', 'KeyQ');
    await click(send, ...P00);
    console.log('after water:', JSON.stringify(await snap()));
    // End day: radish grows 1 day -> ripe.
    await key(send, 'n', 'KeyN');
    console.log('after day 2:', JSON.stringify(await snap()));
    // Click the ripe radish to harvest.
    await click(send, ...P00);
    console.log('after harvest:', JSON.stringify(await snap()));
    // Buy a pumpkin seed (card 7) and plant it in bed B plot 1.
    await click(send, 100, 503);
    console.log('after pumpkin card:', JSON.stringify(await snap()));
    await click(send, ...P10);
    console.log('after pumpkin plant:', JSON.stringify(await snap()));
    // Compost it: C then click the same plot (starts with 1 bag).
    await key(send, 'c', 'KeyC');
    await click(send, ...P10);
    console.log('after compost:', JSON.stringify(await snap()));
    // End days until the season ends (day 21 -> over). Cap at 25 presses.
    for (let i = 0; i < 25; i++) {
      const s = await snap();
      if (s.over) break;
      await key(send, 'n', 'KeyN');
    }
    console.log('final:', JSON.stringify(await snap()));
    // Restart with Space.
    await key(send, ' ', 'Space');
    console.log('after restart:', JSON.stringify(await snap()));
    await screenshot(send, '/tmp/ptest-final.jpg');
    console.log('console errors:', JSON.stringify(errors.consoleErrors));
    console.log('page errors:', JSON.stringify(errors.pageErrors));
    console.log('failed requests:', JSON.stringify(errors.failedRequests));
  } finally {
    ws.close();
    chrome.kill();
  }
  process.exit(0);
}

const [url, out] = args;
if (!url || !out) {
  console.error('usage: node shot.mjs <url> <out.jpg>  OR  node shot.mjs --playtest <url>');
  process.exit(2);
}
const { chrome, ws, send, errors } = await launch(url);
try {
  const ready = await waitReady(send);
  if (!ready) console.error('WARNING: __shotReady never became true');
  await sleep(400);
  await screenshot(send, out);
  console.log(`saved ${out} ready=${ready} consoleErrors=${errors.consoleErrors.length} pageErrors=${errors.pageErrors.length} failedRequests=${errors.failedRequests.length}`);
  if (errors.consoleErrors.length) console.log('console errors:', JSON.stringify(errors.consoleErrors));
  if (errors.pageErrors.length) console.log('page errors:', JSON.stringify(errors.pageErrors));
  if (errors.failedRequests.length) console.log('failed requests:', JSON.stringify(errors.failedRequests));
} finally {
  ws.close();
  chrome.kill();
}
