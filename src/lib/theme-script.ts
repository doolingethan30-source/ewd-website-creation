// Dark (Stealth) is EWD's default look; a saved choice wins.
export const themeInitScript = `try{var t=localStorage.getItem('ewd:theme');if(t!=='light')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`;
