document.lss_helper.updateStyle = (repoUrl) => {
 let style = document.getElementById('lss_helper_style');
 if (!style) {
  style = document.createElement('link');
  style.id = 'lss_helper_style';
  style.rel = 'stylesheet';
  style.type = 'text/css';
  document.getElementsByTagName('head')[0].appendChild(style);
 }

 const settingsRepo = document.lss_helper.getSetting('repository_url');
 const repo = settingsRepo ? settingsRepo : (repoUrl ?? 'https://raw.githubusercontent.com/vralfy/lsshelper/refs/heads');
 const channel = document.lss_helper.getSetting('channel', '"master"');
 style.href = repo + '/' + channel + '/lsshelper.css';

 // no-cache like fetchRemoteFile: otherwise the browser may combine new scripts with an outdated lsshelper.css
 fetch(style.href, { method: 'GET', cache: 'no-cache' })
  .then((response) => response.text())
  .then((response) => {
   let style_inline = document.getElementById('lss_helper_style_inline');
   if (!style_inline) {
    $('head').append('<style id="lss_helper_style_inline">' + response + '</style>');
   } else {
    style_inline.innerHTML = response;
   }
   // cache for the next page load: lsshelper.user.js applies it at document-start, before anything is fetched
   try {
    if (response && localStorage.getItem('lss_helper_cache_style') !== response) {
     localStorage.setItem('lss_helper_cache_style', response);
    }
   } catch (e) {
    document.lss_helper.warn('LSS Helper could not cache lsshelper.css', e);
   }

   return response;
  })
  .catch((err) => {
   document.lss_helper.error(err);
   if (!repoUrl) {
    setTimeout(() => {
     document.lss_helper.updateStyle('https://raw.githubusercontent.com/vralfy/lsshelper');
    }, 10000);
   }
  });
};

document.lss_helper.updateStyle();
