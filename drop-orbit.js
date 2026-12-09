const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const orbit = document.querySelector('.orbit');
const photos = document.querySelector('.photos');
const idleSpeed = 2 * Math.PI / 88000; // radians per millisecond
let angle = 0;
let direction = 1;
let speed = motionPreference.matches ? idleSpeed : 2 * Math.PI / 1400;
let drag = null;
let frame = 0;
let lastFrame = 0;

function paint() {
  photos.style.setProperty('--angle', angle + 'rad');
}
function animate(now) {
  frame = 0;
  if (drag || motionPreference.matches || document.hidden) return;
  const elapsed = Math.min(now - lastFrame, 50);
  lastFrame = now;
  angle += speed * elapsed;
  speed += (direction * idleSpeed - speed) * (1 - Math.exp(-elapsed / 850));
  paint();
  frame = requestAnimationFrame(animate);
}
function resume() {
  cancelAnimationFrame(frame);
  lastFrame = performance.now();
  if (!motionPreference.matches && !document.hidden && !drag) frame = requestAnimationFrame(animate);
}
function pointerAngle(event) {
  const box = orbit.getBoundingClientRect();
  return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
}
photos.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0 || !event.isPrimary) return;
  cancelAnimationFrame(frame);
  speed = 0;
  drag = { id: event.pointerId, angle: pointerAngle(event), time: event.timeStamp };
  photos.setPointerCapture(event.pointerId);
});
photos.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const next = pointerAngle(event);
  const diff = next - drag.angle;
  const delta = Math.atan2(Math.sin(diff), Math.cos(diff));
  if (!delta) return;
  angle += delta;
  direction = Math.sign(delta);
  speed = Math.max(-0.014, Math.min(0.014, delta / Math.max(8, event.timeStamp - drag.time)));
  drag.angle = next;
  drag.time = event.timeStamp;
  paint();
});
function release(event) {
  if (drag?.id !== event.pointerId) return;
  if (event.type !== 'pointerup' || event.timeStamp - drag.time > 120) speed = direction * idleSpeed;
  drag = null;
  resume();
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) photos.addEventListener(type, release);
photos.addEventListener('keydown', event => {
  if (drag || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  direction = event.key === 'ArrowLeft' ? -1 : 1;
  angle += direction * Math.PI / 12;
  speed = direction * idleSpeed;
  paint();
});
motionPreference.addEventListener('change', resume);
document.addEventListener('visibilitychange', resume);
resume();
