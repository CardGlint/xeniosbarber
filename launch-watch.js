(() => {
  if (location.protocol === 'file:') return;
  let pending = false;
  async function check() {
    if (pending || document.hidden) return;
    pending = true;
    try {
      const response = await fetch((window.XENIOS_API || '') + '/api/drop', {cache:'no-store'});
      if (!response.ok) return;
      const {starts, now} = await response.json();
      if (starts > now) {
        const url = new URL('drop/', document.baseURI);
        if (location.pathname.replace(/\/$/, '').endsWith('/book')) url.searchParams.set('page','book');
        location.replace(url.href);
      }
    } catch {
      // Retry on the next check if the connection drops.
    } finally {
      pending = false;
    }
  }
  check();
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  setInterval(check, 10000);
})();
