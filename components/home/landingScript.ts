export const LANDING_KEY = "gourmevel-entered";

/** Runs before paint: skip the landing for the rest of the browser session (`?landing=1` forces it). */
export const LANDING_SCRIPT = `try{if(location.search.indexOf('landing=1')<0&&sessionStorage.getItem('${LANDING_KEY}'))document.documentElement.classList.add('entered')}catch(e){}`;
