'use strict';
// Media paths are relative to index.html. Use Xenios's own images when ready.
window.XENIOS = {
  setmoreUrl: "",
  shopAddress: "",
  shopMapsUrl: "",
  featured: { image: "images/mainpic.jpeg", alt: "Xenios Barber cover photo" },
  work: [
    { name: "", date: "", haircut: "", caption: "Side profile", image: "images/pic1.jpeg", alt: "" },
    { name: "", date: "", haircut: "", caption: "Haircut detail", image: "images/pic2.jpeg", alt: "" },
    { name: "", date: "", haircut: "", caption: "Texture", image: "images/pic3.jpeg", alt: "" },
    { name: "", date: "", haircut: "", caption: "In the chair", image: "images/pic4.jpeg", alt: "" },
    { name: "", date: "", haircut: "", caption: "This could be you.", image: "images/fav.jpg", alt: "Xenios Barber profile artwork" },
    { name: "", date: "", haircut: "", caption: "Your next cut could go here.", image: "images/fav.jpg", alt: "Xenios Barber profile artwork" }
  ],
  // Optional review backdrop; otherwise use the first available gallery photo.
  reviewImage: "images/reviewbg.webp",
  reviews: [
    {
      "name": "Andreas Georgiou",
      "month": "December 2026",
      "rating": 5,
      "quote": "Showed him a pic on my phone and he got it straight away. Gonna go back.",
      "sample": true
    },
    {
      "name": "Marios Kyriakou",
      "month": "December 2026",
      "rating": 5,
      "quote": "Went on my lunch break. Had time to grab a freddo after, so I’m happy.",
      "sample": true
    },
    {
      "name": "Christos Ioannou",
      "month": "November 2026",
      "rating": 4,
      "quote": "Waited a bit on Saturday but my hair came out nice. Next time I’ll go earlier.",
      "sample": true
    },
    {
      "name": "Stavros Michael",
      "month": "November 2026",
      "rating": 5,
      "quote": "My mate put me on to Xenios. We talked football the whole time lol.",
      "sample": true
    },
    {
      "name": "Michalis Charalambous",
      "month": "November 2026",
      "rating": 5,
      "quote": "Washed it the next day and it still looked good. Didn’t even have to style it.",
      "sample": true
    }
  ],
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
const workItems = Array.isArray(settings.work) ? settings.work.filter(item => item.image) : [];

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
for (const item of workItems) {
  const figure = make('figure');
  const space = make('div');
  space.className = 'photo-space';
  const mark = make('span');
  mark.className = 'crop-mark';
  mark.setAttribute('aria-hidden', 'true');
  space.append(mark);
  const caption = make('figcaption', titleFor(item));
  figure.append(space, caption);
  select('#gallery').append(figure);
  attachPhoto(space, item, {viewable: true});
}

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

const reviews = (settings.reviews || []).filter(review => review.quote?.trim());
if (reviews.length) {
  const allSamples = reviews.every(review => review.sample);
  if (allSamples) select('#reviews-title').textContent = 'Example reviews';
  const list = select('#review-list');
  const buttons = document.querySelectorAll('[data-review-step]');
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
  select('.review-buttons').hidden = false;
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
    if (review.month) attribution.append(make('small', review.month));
    if (review.sample && !allSamples) attribution.append(make('small', 'Example'));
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
  function updateReviewControls() {
    const gap = parseFloat(getComputedStyle(list).columnGap);
    const stride = list.firstElementChild.offsetWidth + gap;
    const count = Math.min(reviews.length, Math.max(1, Math.floor((list.clientWidth + gap + 2) / stride)));
    const first = Math.min(reviews.length - count + 1, 1 + Math.round(list.scrollLeft / stride));
    const range = count === 1 ? String(first) : first + '–' + (first + count - 1);
    select('#review-position').textContent = range + ' / ' + reviews.length;
    buttons[0].disabled = list.scrollLeft <= 2;
    buttons[1].disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const stride = list.firstElementChild.offsetWidth + parseFloat(getComputedStyle(list).columnGap);
      list.scrollBy({left: stride * Number(button.dataset.reviewStep), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    });
  }
  list.addEventListener('scroll', updateReviewControls, {passive: true});
  window.addEventListener('resize', updateReviewControls);
  updateReviewControls();
}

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
