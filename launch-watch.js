'use strict';
{
  let pending = false;
  async function checkLaunch() {
    if (pending || document.hidden) return;
    pending = true;
    try {
      const response = await fetch('/api/drop', {cache: 'no-store'});
      if (response.ok) {
        const {starts, now} = await response.json();
        if (starts > now) location.reload();
      }
    } catch {
      // Retry when the tab is active or the next check runs.
    } finally {
      pending = false;
    }
  }
  setInterval(checkLaunch, 10000);
  window.addEventListener('pageshow', checkLaunch);
  document.addEventListener('visibilitychange', checkLaunch);
}
