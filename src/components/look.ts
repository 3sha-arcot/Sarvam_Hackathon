// Kept apart from use-look.ts, because the layout runs on the server.
export const THEME = "kal-pakka-theme", AIR = "kal-pakka-air";

/** Runs before the first paint, so a saved theme never flashes. */
export const LOOK_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("${THEME}"),a=localStorage.getItem("${AIR}");` +
  `if(t==="light"||t==="dark")d.dataset.theme=t;if(a==="snow"||a==="still")d.dataset.air=a}catch(e){}`;
