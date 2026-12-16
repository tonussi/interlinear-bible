// Shared by the server layout (inline script) and the client toggle.
export const THEME_KEY = "interlinear:theme";

/** Runs in <head> before first paint so a saved theme never flashes. */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
