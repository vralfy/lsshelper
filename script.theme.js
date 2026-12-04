// Alternative color schemes. Loaded (and re-evaluated) via lsshelper.update.js.
// The generic theme rules live in lsshelper.css (active once <html data-lss-theme> is set),
// themes/<value>.css only overrides the --lsst-* palette variables.
document.lss_helper.themes = [
 { value: 'original', label: 'Original' },
 { value: 'midnight', label: 'Midnight' },
 { value: 'nord', label: 'Nord' },
 { value: 'solarized', label: 'Solarized Dark' },
 { value: 'gruvbox', label: 'Gruvbox' },
 { value: 'paper', label: 'Soft Light' },
 { value: 'mono', label: 'Monochrom (matt)' },
 { value: 'retro', label: 'Retro Pixel' },
 { value: 'neon', label: 'Neon' },
 { value: 'davinci', label: 'Da Vinci (Pergament)' },
];

document.lss_helper.fetchThemeCss = (theme, repoUrl) => {
 // same repository/channel resolution as updateStyle
 const settingsRepo = document.lss_helper.getSetting('repository_url');
 const repo = settingsRepo ? settingsRepo : (repoUrl ?? 'https://raw.githubusercontent.com/vralfy/lsshelper/refs/heads');
 const channel = document.lss_helper.getSetting('channel', '"master"');

 return fetch(repo + '/' + channel + '/themes/' + theme + '.css', { method: 'GET', cache: 'no-cache' })
  .then((response) => {
   if (!response.ok) {
    throw new Error('LSS Helper theme ' + theme + ' could not be loaded: ' + response.status);
   }
   return response.text();
  })
  .catch((err) => {
   document.lss_helper.error(err);
   return repoUrl ? '' : document.lss_helper.fetchThemeCss(theme, 'https://raw.githubusercontent.com/vralfy/lsshelper');
  });
};

document.lss_helper.getTheme = () => {
 const theme = document.lss_helper.getSetting('theme', '"original"');
 return document.lss_helper.themes.some((t) => t.value === theme) ? theme : 'original';
};

document.lss_helper.setStyleContent = (doc, id, content) => {
 let style = doc.getElementById(id);
 if (!style) {
  style = doc.createElement('style');
  style.id = id;
  (doc.head || doc.documentElement).appendChild(style);
 }
 if (style.textContent !== content) {
  style.textContent = content;
 }
};

// Writes theme variables + attribute into a document (main page or a same-origin lightbox iframe).
document.lss_helper.applyThemeToDocument = (doc, isFrame) => {
 const css = document.lss_helper.themeCss;
 if (!doc?.documentElement || !css) {
  return;
 }

 if (isFrame) {
  // the main helper only runs on the main page, so the frames also need lsshelper.css
  const helperCss = document.getElementById('lss_helper_style_inline')?.textContent;
  if (!helperCss) {
   return;
  }
  document.lss_helper.setStyleContent(doc, 'lss_helper_style_inline', helperCss);
 }
 document.lss_helper.setStyleContent(doc, 'lss_helper_theme_vars', css.vars);

 if (css.theme === 'original') {
  doc.documentElement.removeAttribute('data-lss-theme');
 } else if (doc.documentElement.getAttribute('data-lss-theme') !== css.theme) {
  doc.documentElement.setAttribute('data-lss-theme', css.theme);
 }
};

document.lss_helper.applyThemeToFrames = () => {
 document.querySelectorAll('iframe').forEach((frame) => {
  try {
   document.lss_helper.applyThemeToDocument(frame.contentDocument, true);
  } catch (_e) {
   // cross-origin frame, ignore
  }
 });
};

// Last loaded theme in localStorage. lsshelper.user.js applies it at document-start (main page and popups),
// so the original game colors do not flash up while the theme is fetched from github.
document.lss_helper.themeCacheKey = 'lss_helper_cache_theme';

document.lss_helper.cacheTheme = (theme, vars) => {
 if (theme !== 'original' && !vars) {
  // fetch failed, keep the last working version
  return;
 }
 try {
  const content = JSON.stringify({ theme, vars });
  if (localStorage.getItem(document.lss_helper.themeCacheKey) !== content) {
   localStorage.setItem(document.lss_helper.themeCacheKey, content);
  }
 } catch (e) {
  document.lss_helper.warn('LSS Helper could not cache theme', e);
 }
};

document.lss_helper.getCachedTheme = () => {
 try {
  return JSON.parse(localStorage.getItem(document.lss_helper.themeCacheKey) || 'null');
 } catch (_e) {
  return null;
 }
};

document.lss_helper.updateTheme = (force) => {
 const theme = document.lss_helper.getTheme();
 const loaded = document.lss_helper.themeCss;
 if (!force && (document.lss_helper.themeLoading === theme || loaded?.theme === theme)) {
  document.lss_helper.applyThemeToDocument(document);
  document.lss_helper.applyThemeToFrames();
  return;
 }

 document.lss_helper.themeLoading = theme;
 const vars = theme === 'original' ? Promise.resolve('') : document.lss_helper.fetchThemeCss(theme);
 vars.then((content) => {
  // the user may have switched again while we were loading
  if (document.lss_helper.themeLoading !== theme) {
   return;
  }
  document.lss_helper.themeCss = { theme, vars: content };
  document.lss_helper.themeLoading = null;
  document.lss_helper.cacheTheme(theme, content);
  document.lss_helper.updateTheme();
 });
};

// Use the cached theme until the fresh one is loaded (popups opened in the meantime are themed right away).
if (!document.lss_helper.themeCss) {
 const cached = document.lss_helper.getCachedTheme();
 if (cached?.theme === document.lss_helper.getTheme()) {
  document.lss_helper.themeCss = cached;
 }
}

// This file is re-evaluated on every remote update: reload the css (picks up changes) but keep a single interval.
document.lss_helper.updateTheme(true);
document.lss_helper.themeIntervalId = document.lss_helper.themeIntervalId || setInterval(() => document.lss_helper.updateTheme(), 1000);
