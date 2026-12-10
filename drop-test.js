'use strict';
const zone = 'Asia/Nicosia';
const initialTarget = Date.parse('2026-12-10T00:00:00+02:00');
const clockFormat = new Intl.DateTimeFormat('sv-SE', {timeZone:zone, year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const select = id => document.getElementById(id);
const input = document.querySelector('input');
let target = initialTarget;
function localStamp(epoch) { return clockFormat.format(epoch).replace(' ', 'T'); }
let revealing = false;
async function revealSite() {
  if (revealing) return;
  revealing = true;
  window.scrollTo(0, 0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const panel = document.createElement('div');
  panel.className = 'drop-curtain';
  panel.textContent = 'THE DROP';
  document.body.append(panel);
  try {
    if (!reduced) {
      document.documentElement.classList.add('dropping');
      await panel.animate([
        { transform: 'translateY(110%) skewY(-5deg)' },
        { transform: 'translateY(0) skewY(0)' }
      ], { duration: 780, easing: 'cubic-bezier(.65,0,.2,1)' }).finished;
    }
    await new Promise(resolve => setTimeout(resolve, 750));
  } finally {
    location.replace(new URL('./?drop=reveal', document.baseURI));
  }
}
function render() {
  const now = Date.now();
  const remaining = Math.max(0, Math.ceil((target-now)/1000));
  for(const [id,value] of [['hours',Math.floor(remaining/3600)],['minutes',Math.floor(remaining/60)%60],['seconds',remaining%60]]) {
    const digits=String(value).padStart(2,'0');
    if(select(id).textContent!==digits) select(id).textContent=digits;
  }
  if (!remaining) revealSite();
}
function setTarget(value) {
  target=value;
  input.value=localStamp(value);
  render();
}
document.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  const wall=Date.parse(input.value+'Z');
  const matches=[2,3].map(offset=>wall-offset*3600000).filter(epoch=>Number.isFinite(epoch)&&localStamp(epoch)===input.value);
  if(matches.length!==1){input.setCustomValidity('Choose a time outside the daylight-saving clock change.');input.reportValidity();return;}
  setTarget(matches[0]);
});
input.addEventListener('input',()=>input.setCustomValidity(''));
select('reset').addEventListener('click',()=>{input.setCustomValidity('');setTarget(initialTarget);});
select('preview-reveal').addEventListener('click', () => {
  target = Date.now();
  render();
});
setTarget(initialTarget);
setInterval(render,1000);
document.addEventListener('visibilitychange',render);

