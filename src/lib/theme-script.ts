// EWD's app is always in light mode (there is no dark mode switch). Clears any old saved choice.
export const themeInitScript = `try{localStorage.removeItem('ewd:theme')}catch(e){}document.documentElement.classList.remove('dark')`;
