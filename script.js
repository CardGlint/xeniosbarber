'use strict';
// Media paths are relative to index.html. Use Xenios's own images when ready.
window.XENIOS = {
  setmoreUrl: "",
  shopAddress: "",
  shopMapsUrl: "",
  featured: { image: "images/mainpic.jpeg", alt: "Xenios Barber cover photo" },
  // Optional review backdrop; otherwise use the first available gallery photo.
  reviewImage: "images/reviewbg.webp",
  about: { image: "images/barberpic.jpeg", alt: "Xenios Barber" }
};



const settings = window.XENIOS || {};
const select = (selector) => document.querySelector(selector);
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};

function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

const header = select('.site-header');
function alignScrollTargets() {
  document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
}
alignScrollTargets();
if ('ResizeObserver' in window) new ResizeObserver(alignScrollTargets).observe(header);

const lightbox = select('#lightbox');
const appointments = select('#appointments');
function dismissDialog(dialog) {
  if (dialog !== lightbox || reducedMotion.matches) {
    dialog.close();
    return;
  }
  if (dialog.classList.contains('is-closing')) return;
  dialog.classList.add('is-closing');
  const finish = () => {
    dialog.close();
    dialog.classList.remove('is-closing');
  };
  const exit = dialog.animate([
    { opacity: getComputedStyle(dialog).opacity, transform: getComputedStyle(dialog).transform },
    { opacity: 0, transform: 'translateY(10px) scale(.96)' }
  ], { duration: 180, easing: 'ease-in', fill: 'forwards' });
  exit.finished.then(() => { finish(); exit.cancel(); }, finish);
}

lightbox.addEventListener('cancel', event => {
  event.preventDefault();
  dismissDialog(lightbox);
});

for (const dialog of [lightbox, appointments]) {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dismissDialog(dialog));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dismissDialog(dialog);
  });
}

const artworkPath = "images/fav.jpg";
const photos = [];
let currentPhoto;
const workItems = Array.from(document.querySelectorAll('#gallery figure'), figure => {
  const img = figure.querySelector('img');
  return {image: img.getAttribute('src'), alt: img.alt, caption: figure.querySelector('figcaption').textContent};
});

function showArtwork(container, eager) {
  const artwork = new Image();
  artwork.alt = 'Xenios Barber mascot artwork';
  artwork.loading = 'eager';
  artwork.src = artworkPath;
  container.classList.add('is-artwork');
  container.replaceChildren(artwork);
  if (container.id === 'featured-space') {
    container.closest('figure').hidden = false;
  }
}

function titleFor(item) {
  return item.haircut || item.caption || 'Photograph';
}

function enableViewer(container, item) {
  const trigger = make('button');
    trigger.className = 'open-photo';
    trigger.setAttribute('aria-label', 'Enlarge ' + titleFor(item));
    trigger.addEventListener('click', () => {
      showPhoto(item);
      lightbox.showModal();
    });
    container.append(trigger);
}

function attachPhoto(container, item, {viewable = false, eager = false} = {}) {
  if (viewable && item) photos.push(item);
  if (!item?.image) {
    showArtwork(container, eager);
    if (viewable && item) enableViewer(container, item);
    return;
  }
  const img = new Image();
  img.alt = item.alt || item.caption || '';
  img.loading = eager ? 'eager' : 'lazy';
  img.decoding = 'async';
  img.addEventListener('load', () => {
    container.classList.add('has-photo');
    if (container.id === 'featured-space') {
      container.style.setProperty('--cover-ratio', img.naturalWidth / img.naturalHeight);
      container.style.setProperty('--cover-image', 'url(' + JSON.stringify(img.src) + ')');
      container.closest('figure').hidden = false;
    }
    const emptyLabel = container.querySelector('.placeholder');
    if (emptyLabel) emptyLabel.hidden = true;
    if (!viewable) return;
    enableViewer(container, item);
  }, {once: container.id !== 'featured-space'});
  img.addEventListener('error', () => {
    showArtwork(container, eager);
    if (viewable && item) enableViewer(container, item);
  }, {once: true});
  img.src = item.image;
  container.append(img);
}

function showPhoto(item) {
  currentPhoto = item;
  const available = photos;
  const image = new Image();
  image.alt = item.image ? (item.alt || titleFor(item)) : 'Xenios Barber artwork';
  image.src = item.image || artworkPath;
  const media = select('#viewer-media');
  image.onerror = () => { image.onerror = null; image.alt = 'Xenios Barber artwork'; image.src = artworkPath; };
  media.replaceChildren(image);
  select('#viewer-caption').textContent = titleFor(item);
  select('#viewer-count').textContent = (available.indexOf(item) + 1) + ' / ' + available.length;
  const extras = select('#viewer-extras');
  extras.replaceChildren();
  const original = httpsUrl(item.originalUrl);
  if (original) {
    const link = make('a', 'Original post');
    link.className = 'underlined';
    link.href = original;
    extras.append(link);
  }
}

function stepPhoto(direction) {
  const available = photos;
  if (!available.length) return;
  const next = (available.indexOf(currentPhoto) + direction + available.length) % available.length;
  showPhoto(available[next]);
}
lightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') stepPhoto(-1);
  if (event.key === 'ArrowRight') stepPhoto(1);
});

attachPhoto(select('#featured-space'), settings.featured, {eager: true});
attachPhoto(select('#about-photo'), settings.about);
document.querySelectorAll('#gallery .photo-space').forEach((space, index) => {
  const item = workItems[index];
  photos.push(item);
  enableViewer(space, item);
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ticker = select('.ticker');
const tickerToggle = select('.ticker-toggle');
function setTickerPaused(paused) {
  ticker.classList.toggle('is-paused', paused);
  const label = paused ? 'Resume scrolling text' : 'Pause scrolling text';
  tickerToggle.setAttribute('aria-label', label);
  tickerToggle.title = label;
}
tickerToggle.addEventListener('click', () => setTickerPaused(!ticker.classList.contains('is-paused')));
function applyMotionPreference() {
  tickerToggle.hidden = reducedMotion.matches;
  setTickerPaused(reducedMotion.matches);
}
applyMotionPreference();
reducedMotion.addEventListener('change', applyMotionPreference);

async function loadReviews() {

  try {
    const response = await fetch(window.XENIOS_API + '/api/reviews', {signal: AbortSignal.timeout(4000)});
    if (response.ok) {
      const reviews = await response.json();
      if (Array.isArray(reviews) && reviews.length) return reviews;
    }
  } catch {}
  return [];
}
async function startReviews() {
  const reviews = await loadReviews();
  if (!reviews.length) { select('#reviews').hidden = true; return; }
  const list = select('#review-list');
  const section = select('#reviews');
  const backdrop = new Image();
  backdrop.className = 'review-backdrop';
  backdrop.alt = '';
  backdrop.loading = 'lazy';
  backdrop.decoding = 'async';
  const sources = [...new Set([settings.reviewImage, ...workItems.map(cut => cut.image), artworkPath].filter(Boolean))];
  function loadBackdrop() {
    const next = sources.shift();
    if (next) backdrop.src = next;
    else backdrop.remove();
  }
  backdrop.addEventListener('error', loadBackdrop);
  section.prepend(backdrop);
  section.hidden = false;
  loadBackdrop();
  for (const review of reviews) {
    const card = make('li');
    if (Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5) {
      const stars = make('span', '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating));
      stars.className = 'review-stars';
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', review.rating + ' out of 5 stars');
      card.append(stars);
    }
    const attribution = make('div');
    attribution.className = 'review-author';
    attribution.append(make('strong', review.name || 'Client'));
    const source = httpsUrl(review.sourceUrl);
    if (source && !review.sample) {
      const link = make('a', 'Original review');
      link.href = source;
      link.className = 'underlined';
      attribution.append(link);
    }
    card.append(make('blockquote', '“' + review.quote + '”'), attribution);
    list.append(card);
  }
  const originals = Array.from(list.children);
  const copies = [];
  // Enough repeated cards to fill the widest layout on either side of a wrap.
  while (copies.length < originals.length + Math.max(4, originals.length)) {
    for (const card of originals) {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      list.append(copy);
      copies.push(copy);
    }
  }
  let span;
  const measure = () => { span = copies[0].offsetLeft - originals[0].offsetLeft; };
  list.addEventListener('scroll', () => {
    if (!span || reducedMotion.matches) return;
    if (list.scrollLeft < 1) list.scrollLeft += span;
    else if (list.scrollLeft >= 2 * span) list.scrollLeft -= span;
  }, {passive:true});
  new ResizeObserver(measure).observe(list);
  let held = false;
  let touching = false;
  let resumeAt = 0;
  let last = 0;
  let fraction = 0;
  list.addEventListener('pointerdown', () => { held = true; });
  for (const event of ['pointerup','pointercancel','blur']) window.addEventListener(event, () => { held = false; });
  list.addEventListener('touchstart', () => { touching = true; }, {passive:true});
  for (const event of ['touchend','touchcancel']) list.addEventListener(event, () => {
    touching = false;
    resumeAt = performance.now() + 180;
  }, {passive:true});
  list.addEventListener('wheel', () => { resumeAt = performance.now() + 180; }, {passive:true});
  let frame;
  function move(now) {
    if (span && !held && !touching && now > resumeAt && !list.matches(':focus-visible, :has(:focus-visible)')) {
      fraction += Math.min(now - last, 50) * .088;
      const pixels = Math.floor(fraction);
      fraction -= pixels;
      if (pixels) list.scrollLeft = list.scrollLeft + pixels;
    }
    last = now;
    frame = requestAnimationFrame(move);
  }
  let visible = false;
  function updateMotion() {
    cancelAnimationFrame(frame);
    copies.forEach(card => { card.hidden = reducedMotion.matches; });
    if (visible && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(move);
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateMotion(); }).observe(list);
  reducedMotion.addEventListener('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);
}
window.pageLoading.track(startReviews());

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }, {threshold: 0.08});
  for (const element of document.querySelectorAll('.section-header,.gallery figure,.gallery-note,#review-list li,.about-copy,.schedule h2,.schedule dl > div,.footer-inner')) {
    element.classList.add('glide-ready');
    reveal.observe(element);
  }
}


const siteMenu = document.getElementById('main-menu');
const menuTrigger = document.getElementById('open-menu');
menuTrigger.addEventListener('click', () => {
  siteMenu.showModal();
  menuTrigger.setAttribute('aria-expanded', 'true');
});
siteMenu.addEventListener('close', () => menuTrigger.setAttribute('aria-expanded', 'false'));
document.getElementById('close-menu').addEventListener('click', () => siteMenu.close());
siteMenu.addEventListener('click', event => {
  if (event.target.closest('a')) siteMenu.close();
});

matchMedia('(max-width: 680px)').addEventListener('change', event => {
  if (!event.matches && siteMenu.open) siteMenu.close();
});
