(() => {
  const id = document.currentScript.dataset.measurementId || window.XENIOS_GA4_ID;
  const key = 'xenios-analytics-consent-v1';
  const panel = document.querySelector('[data-cookie-panel]');
  let enabled = false;
  function preference() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function enable() {
    if (enabled || !/^G-[A-Z0-9]+$/.test(id)) return;
    enabled = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    function tag() { window.dataLayer.push(arguments); }
    tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    tag('js', new Date());
    tag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function disable() {
    if (enabled) {
      function tag() { window.dataLayer.push(arguments); }
      tag('consent', 'update', {analytics_storage:'denied'});
    }
    window['ga-disable-' + id] = true;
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
  for (const button of panel.querySelectorAll('button')) {
    button.onclick = () => {
      try { localStorage.setItem(key, button.value); } catch {}
      apply(button.value);
    };
  }
  window.addEventListener('storage', event => { if (event.key === key || !event.key) apply(preference()); });
  apply(preference());
  if (new URLSearchParams(location.search).has("cookies")) panel.hidden = false;
})();
