(() => {
  const id = window.XENIOS_GTM_ID;
  if (!/^GTM-[A-Z0-9]+$/.test(id)) return;
  const key = 'xenios-analytics-consent-v1';
  const settings = document.querySelector('[data-cookie-settings]');
  const panel = document.querySelector('[data-cookie-panel]');
  let enabled = false;
  function preference() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function enable() {
    if (enabled) return;
    enabled = true;
    window.dataLayer = window.dataLayer || [];
    function tag() { window.dataLayer.push(arguments); }
    tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    window.dataLayer.push({'gtm.start': Date.now(), event:'gtm.js'});
    window.trackCutSaved = event => window.dataLayer.push({event});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.append(script);
  }
  function disable() {
    if (enabled) {
      function tag() { window.dataLayer.push(arguments); }
      tag('consent', 'update', {analytics_storage:'denied'});
    }
    window.trackCutSaved = undefined;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0];
      if (name !== '_ga' && !name.startsWith('_ga_')) continue;
      for (const domain of ['', '; Domain=xeniosbarber.com']) {
        document.cookie = name + '=; Max-Age=0; Path=/' + domain;
      }
    }
    if (enabled) location.reload();
  }
  function apply(choice) {
    panel.hidden = ['allow','decline'].includes(choice);
    if (choice === 'allow') enable();
    else disable();
  }
  settings.hidden = false;
  settings.onclick = () => { panel.hidden = false; panel.querySelector('button').focus(); };
  for (const button of panel.querySelectorAll('button')) {
    button.onclick = () => {
      try { localStorage.setItem(key, button.value); } catch {}
      apply(button.value);
      settings.focus();
    };
  }
  window.addEventListener('storage', event => { if (event.key === key || !event.key) apply(preference()); });
  apply(preference());
})();
