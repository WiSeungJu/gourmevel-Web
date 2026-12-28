// 어드민 대시보드용 구글 계정 연결 (1회)
//   node scripts/admin/google-connect.mjs <구글 클라우드에서 받은 client_secret_*.json 경로>
// 브라우저에서 "허용"을 누르면 연결 값(GOOGLE_OAUTH_JSON)을
//   ~/Downloads/gourmevel-google-oauth.txt 와 .env.local 에 저장한다. 값은 화면에 출력하지 않는다.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { createServer } from "http";
import { execFile } from "child_process";
import { homedir } from "os";
import { join } from "path";

const file = process.argv[2];
if (!file) {
  console.error("사용법: node scripts/admin/google-connect.mjs <client_secret.json 경로>");
  process.exit(1);
}
const raw = JSON.parse(readFileSync(file, "utf8"));
const c = raw.installed || raw.web;
if (!c?.client_id || !c?.client_secret) {
  console.error("클라이언트 JSON 형식이 아닙니다");
  process.exit(1);
}

const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
].join(" ");

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const code = url.searchParams.get("code");
  if (!code) {
    res.end(url.searchParams.get("error") || "대기 중");
    return;
  }
  const redirect_uri = `http://127.0.0.1:${server.address().port}`;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: c.client_id,
      client_secret: c.client_secret,
      redirect_uri,
      grant_type: "authorization_code",
    }),
  });
  const j = await r.json();
  if (!j.refresh_token) {
    res.end("연결 실패: " + (j.error_description || j.error || "refresh_token 없음"));
    console.error("연결 실패:", j.error_description || j.error || "refresh_token 없음");
    server.close();
    process.exitCode = 1;
    return;
  }
  const value = Buffer.from(
    JSON.stringify({ client_id: c.client_id, client_secret: c.client_secret, refresh_token: j.refresh_token }),
  ).toString("base64");
  const out = join(homedir(), "Downloads", "gourmevel-google-oauth.txt");
  writeFileSync(out, value + "\n", { mode: 0o600 });
  const env = ".env.local";
  const prev = existsSync(env) ? readFileSync(env, "utf8") : "";
  const next = prev.split("\n").filter((l) => !l.startsWith("GOOGLE_OAUTH_JSON=")).join("\n").replace(/\n*$/, "\n");
  writeFileSync(env, next + `GOOGLE_OAUTH_JSON=${value}\n`);
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end("<p style='font:16px sans-serif'>연결 완료. 이 창은 닫아도 됩니다.</p>");
  console.log("연결 완료 → " + out + " 저장, .env.local 갱신");
  server.close();
});

server.listen(0, "127.0.0.1", () => {
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.search = new URLSearchParams({
    client_id: c.client_id,
    redirect_uri: `http://127.0.0.1:${server.address().port}`,
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
  }).toString();
  console.log("브라우저에서 구글 계정(gourmevel@gmail.com)으로 허용해 주세요:\n" + auth.toString());
  execFile("open", [auth.toString()]);
});
