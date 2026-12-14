export const INTRO_KEY = "gourmevel-intro-seen";

/**
 * 첫 페인트 전에 실행: 최근 7일 안에 인트로를 본 방문자는 바로 홈을 보여줍니다.
 * `/?intro=1` 로 접속하면 항상 다시 재생됩니다.
 */
export const INTRO_SCRIPT = `(function(){try{if(location.pathname!=="/"||/[?&]intro=1(&|$)/.test(location.search))return;var t=Number(localStorage.getItem("${INTRO_KEY}"))||0;if(Date.now()-t<6048e5)document.documentElement.classList.add("intro-skip")}catch(e){}})()`;
