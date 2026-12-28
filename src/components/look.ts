// Kept apart from use-look.ts, because the layout runs on the server.
export const THEME = "kal-pakka-theme", MOTION = "kal-pakka-motion", SAVED_LANGUAGE = "kal-pakka-ui";

/** Runs before the first paint, so a saved theme never flashes, and neither does English before another language. */
export const LOOK_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("${THEME}"),l=localStorage.getItem("${SAVED_LANGUAGE}");` +
  `if(t==="light"||t==="dark")d.dataset.theme=t;if(localStorage.getItem("${MOTION}")==="still")d.dataset.motion="still";` +
  `if(l&&l!=="en-IN"){d.dataset.wait="";setTimeout(function(){delete d.dataset.wait},2500)}}catch(e){}`;
