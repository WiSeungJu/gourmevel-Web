/**
 * 뒤로가기로 돌아왔을 때 보던 자리(스크롤 위치·펼친 글 수·고른 필터)를 되살린다.
 * 탭이 살아 있는 동안만 메모리에 둔다.
 */
const scrolls = new Map<string, number>();
const views = new Map<string, unknown>();
let popTo: string | null = null;
let moved = false;

export const saveScroll = (path: string, y: number) => void scrolls.set(path, y);
export const savedScroll = (path: string) => scrolls.get(path);

/** popstate 때 부른다: 지금 뒤로/앞으로 가는 중인 경로 */
export const markPop = (path: string) => void (popTo = path);
/** 이동이 끝나면 부른다. 뒤로/앞으로 온 것이면 true */
export function settlePop(path: string) {
  const popped = popTo === path;
  popTo = null;
  return popped;
}

export const saveView = (key: string, value: unknown) => void views.set(key, value);
/** 뒤로 돌아온 경우에만 저장된 상태를, 아니면 기본값을 준다 */
export function restoredView<T>(path: string, fallback: T): T {
  return popTo === path && views.has(path) ? (views.get(path) as T) : fallback;
}

export const markMoved = () => void (moved = true);
/** 사이트 안에서 돌아갈 이전 페이지가 있는지 (외부에서 바로 들어왔으면 false) */
export function canGoBackInSite() {
  const nav = (window as unknown as { navigation?: { canGoBack: boolean } }).navigation;
  return nav ? nav.canGoBack : moved;
}
