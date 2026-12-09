'use strict';
const clock = document.querySelector('.clock');
let remainingAtSync = Number(document.body.dataset.starts) - Number(document.body.dataset.now);
let syncedAt = performance.now();
let pending = false;
let lastAttempt = -Infinity;
let opening = false;
async function sync() {
  if (pending || opening) return;
  pending = true;
  lastAttempt = performance.now();
  try {
    const response = await fetch((window.XENIOS_API || '') + '/api/drop', {cache: 'no-store'});
    if (!response.ok) return;
    const status = await response.json();
    remainingAtSync = status.starts - status.now;
    syncedAt = performance.now();
    if (remainingAtSync <= 0) {
      opening = true;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const curtain = document.createElement('div');
        curtain.className = 'drop-curtain';
        curtain.textContent = 'THE DROP';
        document.body.append(curtain);
        if (curtain.animate) await curtain.animate([
          {transform: 'translateY(110%) skewY(-5deg)'}, {transform: 'translateY(0)'}
        ], {duration: 750, fill: 'forwards'}).finished.catch(() => {});
      }
      const next = new URL(new URLSearchParams(location.search).get('page') === 'book' ? 'book.html' : 'index.html', location.href);
      if (!next.pathname.endsWith('/book.html')) next.searchParams.set('drop', 'reveal');
      location.replace(next.href);
    }
  } catch {
    // Keep the countdown visible while the server is unreachable.
  } finally {
    pending = false;
  }
}
function tick() {
  if (!Number.isFinite(remainingAtSync)) { if (performance.now() - lastAttempt >= 1000) sync(); return; }
  const seconds = Math.max(0, Math.ceil(remainingAtSync - (performance.now() - syncedAt) / 1000));
  const values = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  clock.querySelectorAll('strong').forEach((el, i) => {
    const value = String(values[i]).padStart(2, '0');
    if (el.textContent !== value) el.textContent = value;
  });
  if (performance.now() - lastAttempt >= (seconds ? 10000 : 1000)) sync();
}
tick();
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
