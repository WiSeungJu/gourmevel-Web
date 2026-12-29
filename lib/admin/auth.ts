// 어드민 로그인: 비밀번호는 Vercel 환경 변수 ADMIN_PASSWORD 에만 둔다 (코드·레포에 없음).
// 맞히면 서명된 쿠키(30일)를 주고, 어드민 화면과 데이터는 서버에서 그 쿠키를 확인한 뒤에만 보여준다.
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "gv_admin";
/** 대표님 브라우저 표시: 이 쿠키가 있으면 GA 집계에서 빠진다 */
export const OWNER_COOKIE = "gv_owner";
const MAX_AGE = 60 * 60 * 24 * 30;

const password = () => process.env.ADMIN_PASSWORD || "";
// 서명 키: 따로 정하지 않으면 비밀번호에서 만든다 (비밀번호를 바꾸면 기존 로그인은 모두 풀린다)
const secret = () => process.env.ADMIN_SECRET || `gourmevel-admin:${password()}`;

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const adminConfigured = () => password().length >= 12;

export function checkPassword(input: string) {
  return adminConfigured() && safeEqual(sign(`pw:${input}`), sign(`pw:${password()}`));
}

export function sessionToken() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  return `${exp}.${sign(`session:${exp}`)}`;
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, sign(`session:${exp}`));
}

export const SESSION_MAX_AGE = MAX_AGE;

// ---------- 기고자(우석이 형님 등): 초안 제출 화면만 들어갈 수 있다 ----------
//   CONTRIBUTOR_PASSWORD : 기고자 비밀번호 (12자 이상, 대표님 비밀번호와 달라야 함)
//   CONTRIBUTOR_NAME     : 초안에 남을 이름 (기본 "우석")
export const CONTRIB_COOKIE = "gv_contrib";
const contribPassword = () => process.env.CONTRIBUTOR_PASSWORD || "";
export const contributorName = () => process.env.CONTRIBUTOR_NAME || "우석";
export const contributorConfigured = () => contribPassword().length >= 12 && contribPassword() !== password();

export function checkContributorPassword(input: string) {
  return contributorConfigured() && safeEqual(sign(`cpw:${input}`), sign(`cpw:${contribPassword()}`));
}

export function contributorToken() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  // 기고자 비밀번호를 바꾸면 기존 기고자 로그인은 풀린다
  return `${exp}.${sign(`contrib:${exp}:${sign(`cpw:${contribPassword()}`)}`)}`;
}

export async function isContributor() {
  if (!contributorConfigured()) return false;
  const token = (await cookies()).get(CONTRIB_COOKIE)?.value;
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, sign(`contrib:${exp}:${sign(`cpw:${contribPassword()}`)}`));
}

/** 누가 들어왔나: 대표님(admin) / 기고자(contributor) / 없음 */
export async function whoami(): Promise<"admin" | "contributor" | null> {
  if (await isAdmin()) return "admin";
  if (await isContributor()) return "contributor";
  return null;
}

// 비밀번호 무작위 대입 막기: 같은 IP에서 10분에 5번 틀리면 10분 동안 막는다 (서버 인스턴스 단위)
const fails = new Map<string, { n: number; until: number }>();
export function loginBlocked(ip: string) {
  const f = fails.get(ip);
  return !!f && f.n >= 5 && f.until > Date.now();
}
export function recordFail(ip: string) {
  const f = fails.get(ip);
  const fresh = !f || f.until < Date.now();
  fails.set(ip, { n: fresh ? 1 : f!.n + 1, until: Date.now() + 10 * 60 * 1000 });
}
export function clearFails(ip: string) {
  fails.delete(ip);
}
