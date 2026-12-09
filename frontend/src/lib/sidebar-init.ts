export const SIDEBAR_STORAGE_KEY = "kutkut-sidebar";

/**
 * Runs before hydration (inlined in <head> by layout.tsx). Sets <html data-sidebar="open|closed">
 * so the CSS `collapsed:` variant in globals.css renders the right width on first paint.
 */
export const sidebarInitScript = `(function(){try{document.documentElement.dataset.sidebar=localStorage.getItem('${SIDEBAR_STORAGE_KEY}')==='closed'?'closed':'open';}catch(e){}})();`;
