// 그림이 다 그려질 때까지 기다렸다가 PDF 로 인쇄한다: node print.mjs <주소> <저장할 곳>
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url, out] = process.argv.slice(2);
const dir = mkdtempSync(join(tmpdir(), "mediakit-"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", `--user-data-dir=${dir}`, "--remote-debugging-port=0", "--no-first-run", "--window-size=1400,1000",
    "--force-device-scale-factor=2", "--enable-unsafe-swiftshader", "about:blank"],
  { stdio: "ignore" },
);
const exited = new Promise((r) => chrome.on("exit", r));
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await wait(100);
    try { port = readFileSync(join(dir, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch {}
  }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) waiting.get(m.id)(m);
    if (m.method === "Runtime.exceptionThrown") console.error(m.params.exceptionDetails.exception?.description);
    if (m.method === "Runtime.consoleAPICalled") console.error(...m.params.args.map((a) => a.value));
  };
  const send = (method, params = {}) =>
    new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.navigate", { url });
  let ready = false;
  for (let i = 0; i < 300 && !ready; i++) {
    await wait(200);
    ready = (await send("Runtime.evaluate", { expression: "document.body?.dataset.ready === ''" })).result?.result?.value;
  }
  if (!ready) throw new Error("그림이 준비되지 않음");
  const r = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
  writeFileSync(out, Buffer.from(r.result.data, "base64"));
} finally {
  chrome.kill();
  await exited;
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
