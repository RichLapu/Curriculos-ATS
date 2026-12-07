export const THEME_STORAGE_KEY = 'curriculos_ats_theme';

/**
 * Script executado no <head> antes da primeira pintura: aplica o tema salvo
 * (ou o do sistema) para não haver "flash" de tela clara no modo escuro.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}})();`;
