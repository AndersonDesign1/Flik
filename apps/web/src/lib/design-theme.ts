/** Where /design keeps a pick of Light or Dark. System keeps nothing. */
export const DESIGN_THEME_KEY = "flik-design-theme";

/** Marks a dark class that the script below added, not the page. */
export const DESIGN_THEME_BOOTSTRAP_ATTR = "data-design-theme";

/**
 * Runs before the first paint, so /design opens dark when its saved pick or
 * the device says so, instead of flashing light until React takes over.
 */
export const designThemeScript = `(function(){try{var p=location.pathname;if(p!=="/design"&&p.indexOf("/design/")!==0)return;var s=null;try{s=localStorage.getItem("${DESIGN_THEME_KEY}")}catch(e){}if(s==="dark"||(s!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches)){var r=document.documentElement;r.classList.add("dark");r.setAttribute("${DESIGN_THEME_BOOTSTRAP_ATTR}","")}}catch(e){}})();`;
