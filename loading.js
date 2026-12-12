(() => {
  const root = document.documentElement;
  let pending = 0;
  let reveal;
  let visibleSince;
  function track(task) {
    if (!pending) {
      visibleSince = performance.now();
      reveal?.cancel();
    }
    pending++;
    root.classList.add('page-loading');
    return Promise.resolve(task).finally(() => {
      if (--pending) return;
      root.classList.remove('page-loading');
      const main = document.querySelector('main');
      if (performance.now() - visibleSince > 100 && main?.animate &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        reveal = main.animate([
          {opacity: 0, transform: 'translateY(8px)'},
          {opacity: 1, transform: 'translateY(0)'}
        ], {duration: 320, easing: 'cubic-bezier(.2,.75,.25,1)'});
      }
    });
  }
  window.pageLoading = {track};
  const cover = document.querySelector('#featured-space img');
  if (cover) {
    if (!cover.complete) {
      const ready = new Promise(resolve => {
        cover.addEventListener('load', resolve, {once: true});
        cover.addEventListener('error', resolve, {once: true});
        setTimeout(resolve, 4000);
      });
      const delay = setTimeout(() => track(ready), 250);
      ready.then(() => clearTimeout(delay));
    }
    return;
  }
  track(new Promise(resolve => {
    window.addEventListener('load', resolve, {once:true});
    setTimeout(resolve, 15000);
  }));
})();
