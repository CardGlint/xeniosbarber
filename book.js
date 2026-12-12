'use strict';
const $ = id => document.getElementById(id);
const stages = [...document.querySelectorAll('article section')];
const indicators = [...document.querySelectorAll('nav span')];
const places = [
  ['Barber shop','In the shop','M3 10h18l-2-6H5l-2 6Zm2 1v9h14v-9m-9 9v-6h4v6'],
  ["Xenios' house",'Private haircut','m2 11 10-8 10 8m-17-1v11h14V10m-9 11v-7h4v7'],
  ['Custom location','Private haircut at your place','M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z']
];
let prices = {};
function priceForPlace(index) {
  return prices[index] == null ? '' : '€' + (prices[index]/100).toLocaleString('en-US');
}
let place, slot;
function now() {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Nicosia',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
}
let currentStep = 0;
function animateChange(element, distance, axis = 'X') {
  if (!element.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate([
    {opacity: 0, transform: 'translate'+axis+'('+distance+'px)'},
    {opacity: 1, transform: 'none'}
  ], {duration: 280, easing: 'cubic-bezier(.22,.78,.22,1)'});
}
function show(i, focus=true) {
  stages.forEach((s,n)=>{s.hidden=n!==i;indicators[n].removeAttribute('aria-current')});
  indicators[i].setAttribute('aria-current','step');
  indicators.forEach((label,index)=>label.classList.toggle('done', index<i));
  animateChange(stages[i], i < currentStep ? -14 : 14);
  $('houseNotice').hidden = i !== 3 || place !== 1;
  currentStep = i;
  if(focus){const h=stages[i].querySelector('h1');h.tabIndex=-1;h.focus();}
}
places.forEach(([title,detail,path],i)=>{
  const price = priceForPlace(i);
  const description = price ? detail + ' · ' + price : detail;
  const b=document.createElement('button');b.className='spot';
  b.innerHTML='<span class="icon"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.5"><path d="'+path+'"/></svg></span><span><strong>'+title+'</strong><small>'+description+'</small></span>';
  b.onclick=()=>{if(place!==i) slot=null;
    place=i;
    $('detailsNext').hidden = false;
    $('detailsNext').disabled = false;
    const custom = place === 2;
    $('customInstructions').hidden = !custom;
    indicators[3].hidden = custom;
    $('visitTitle').textContent = custom ? 'Choose a day' : 'Choose a date and time';
    $('detailsNext').textContent = custom ? 'Send haircut request' : 'Review appointment';
    $('detailsBack').textContent = custom ? 'Back to dates' : 'Back to times';
    $('customStatus').hidden = true;
    $('customDm').hidden = true;
    if (!locationAllowsDate($('date').value, place)) {
      $('date').value='';
      slot=null;
    }
    [...$('locations').children].forEach((el,n)=>el.setAttribute('aria-pressed',String(i===n)));show(1);loadSchedule()};
  $('locations').append(b);
});
const today = () => now().slice(0,10);
let month = new Date(today().slice(0,7)+'-01T12:00:00');
let schedule;
let scheduleRequest = 0;
function locationAllowsDate(day, locationIndex) {
  if (!day || !schedule || schedule.blocked.includes(day)) return false;
  const weekday = (new Date(day+'T12:00:00Z').getUTCDay()+6)%7;
  return schedule.weekdays[locationIndex]?.includes(weekday);
}
function showPlaceholders(container, count, label) {
  const status = document.createElement('span');
  status.className = 'loading-label';
  status.setAttribute('role', 'status');
  status.textContent = label;
  container.replaceChildren(status);
  for (let i = 0; i < count; i++) {
    const shape = document.createElement('span');
    shape.className = 'loading-shape';
    shape.setAttribute('aria-hidden', 'true');
    container.append(shape);
  }
}
async function loadSchedule() {
  const request = ++scheduleRequest;
  schedule = null;
  ++availabilityVersion;
  $('schedule').hidden = true;
  renderCalendar();
  showPlaceholders($('days'), 28, 'Loading appointment dates');
  try {
    const yearMonth = month.getFullYear() + '-' + String(month.getMonth() + 1).padStart(2, '0');
    const result = await api('/api/schedule?' + new URLSearchParams({month: yearMonth, place}));
    if (request !== scheduleRequest) return;
    schedule = result;
    showPrices(result.prices);
    if (!locationAllowsDate($('date').value,place)) {
      $('date').value = '';
      slot = null;
    }
    renderCalendar();
    renderTimes();
  } catch {
    if (request !== scheduleRequest) return;
    const retry = document.createElement('button');
    retry.textContent = 'Could not load booking days. Try again';
    retry.style.gridColumn = '1 / -1';
    retry.onclick = loadSchedule;
    $('days').replaceChildren(retry);
  }
}
function slotTime(minutes) {
  const hour = Math.floor(minutes / 60) % 24;
  return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}
let availabilityVersion=0;
let lastSubmission;
function api(path, options={}) {
  return window.pageLoading.track(requestJson(path, options));
}
async function requestJson(path, options) {
  if (!window.XENIOS_API) throw new Error('Online booking is not connected yet.');
  const response=await fetch(window.XENIOS_API.replace(/\/$/,'')+path, {
    signal: AbortSignal.timeout(20000), ...options, credentials:'omit', cache:'no-store'
  });
  if (!response.ok) {
    const error=new Error(response.status===409 ? 'That time is already booked. Choose another.' :
      'Could not complete the request. Please try again.');
    error.status=response.status;
    throw error;
  }
  return response.json();
}
function renderCalendar() {
  const year = month.getFullYear(), m = month.getMonth();
  const prefix = year+'-'+String(m+1).padStart(2,'0');
  $('prev').disabled = prefix <= today().slice(0,7);
  $('month').textContent = month.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  $('days').replaceChildren();
  const count = new Date(year,m+1,0).getDate();
  for(let n=1;n<=count;n++) {
    const value = prefix+'-'+String(n).padStart(2,'0');
    const label = new Date(value+'T12:00:00').toLocaleDateString('en-GB',{dateStyle:'full'});
    const button = document.createElement('button');
    button.textContent = n;
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(value===$('date').value));
    if(value===today()) button.setAttribute('aria-current','date');
    button.disabled = value < today() || !locationAllowsDate(value, place);
    if(n===1) button.style.gridColumnStart = (month.getDay()+6)%7+1;
    button.onclick = () => {
      $('date').value=value;
      slot=null;
      for(const dayButton of $('days').children) {
        dayButton.setAttribute('aria-pressed', String(dayButton===button));
      }
      if (place === 2) {
        $('detailsNext').hidden = false;
    $('detailsNext').disabled = false;
        $('customStatus').hidden = true;
        $('customDm').hidden = true;
        $('customInstructions').hidden = false;
        $('visitRecap').textContent = label;
        show(2);
        return;
      }
      renderTimes();
      animateChange($('schedule'), 8, 'Y');
    };
    $('days').append(button);
  }
}
for(const [id, offset] of [['prev',-1],['next',1]]) {
  $(id).onclick=()=>{month.setMonth(month.getMonth()+offset);loadSchedule();animateChange($('days'),offset*12)};
}
async function renderTimes() {
  const version=++availabilityVersion;
  const day=$('date').value;
  $('schedule').hidden=place===2 || !locationAllowsDate(day, place) || day<today();
  const times=$('times');
  times.replaceChildren();
  if($('schedule').hidden) return;
  const dateLabel=new Date(day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
  $('timeCaption').textContent=dateLabel;
  showPlaceholders(times, 4, 'Checking available times');
  let available, haircutMinutes;
  try {
    const result=await api('/api/availability?'+new URLSearchParams({day,place}));
    if (version!==availabilityVersion) return;
    available=result.times;
    haircutMinutes=result.duration;
    if (!Number.isInteger(haircutMinutes) || haircutMinutes <= 0) {
      throw new Error('The booking calendar is being updated. Please try again shortly.');
    }
    $('timeCaption').textContent=dateLabel+' · '+haircutMinutes+' min';
    times.replaceChildren();
  } catch(error) {
    if (version!==availabilityVersion) return;
    times.textContent=error.message+' ';
    const retry=document.createElement('button');
    retry.textContent='Try again';
    retry.onclick=renderTimes;
    times.append(retry);
    return;
  }
  for (const value of available) {
    const [hour, minute] = value.split(':').map(Number);
    const start = hour * 60 + minute;
    const label = slotTime(start) + ' – ' + slotTime(start + haircutMinutes);
    const choice = document.createElement('button');
    choice.textContent = label;
    choice.setAttribute('aria-pressed', String(slot?.value === value));
    choice.onclick = () => {
      slot = {value, label};
      $('visitRecap').textContent = places[place][0] + ' · ' + dateLabel + ' · ' + label;
      show(2);
    };
    times.append(choice);
  }
  if(!times.childElementCount) times.textContent='No times available on this date. Choose another date.';
}
document.querySelectorAll('.back').forEach((b,i)=>b.onclick=()=>{if(i===1)renderTimes();show(i)});
const fields=['handle','phone'];
function errorFor(field) {
  if(field==='handle' && !/^@?[a-zA-Z0-9._]{1,30}$/.test($(field).value.trim())) return 'Enter your Instagram username, like xenios_barber.';
  if(field==='phone' && !/^\d{8}$/.test($(field).value.replace(/\s/g,''))) return 'Enter the eight digits after +357.';
  return '';
}
function validateField(field) {
  const message=errorFor(field);
  $(field+'Error').textContent=message;
  $(field).setAttribute('aria-invalid',String(Boolean(message)));
  return !message;
}
for(const field of fields) {
  const error=document.createElement('small');
  error.id=field+'Error';
  error.className='field-error';
  $(field).closest('label').append(error);
  $(field).setAttribute('aria-describedby',error.id);
  $(field).oninput=()=>{if($(field).getAttribute('aria-invalid')==='true')validateField(field)};
}
document.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  if(!locationAllowsDate($('date').value, place) || $('date').value<today() || (place!==2 && (!slot || $('date').value+' '+slot.value<=now()))){renderTimes();show(1);return;}
  const phone=$('phone').value.replace(/\s/g,'');
  const invalid=fields.filter(field=>!validateField(field));
  if(invalid.length){$(invalid[0]).focus();return;}
  const date=new Date($('date').value+'T12:00:00').toLocaleDateString('en-GB',{dateStyle:'full'}),location=places[place][0],handle='@'+$('handle').value.trim().replace(/^@/,'');
  if (place === 2) {
    const button = $('detailsNext'), status = $('customStatus');
    if (button.disabled) return;
    button.disabled = true;
    $('detailsBack').disabled = true;
    status.hidden = false;
    status.textContent = 'Saving your request…';
    try {
      await saveBooking({place, day:$('date').value, handle:handle.slice(1), phone});
      window.trackCutSaved?.('custom_cut_requested');
      status.textContent = 'Haircut request sent.';
      button.hidden = true;
      $('customInstructions').hidden = true;
      status.hidden = true;
      openConfirmation(true);
    } catch (error) {
      status.textContent = error.status === 409 ? 'Please go back and choose another day.' : error.message;
      button.disabled = false;
    } finally {
      $('detailsBack').disabled = false;
    }
    return;
  }
  const rows=[['Location',location],['Date',date],['Time',slot.label],['Instagram',handle],['Phone','+357 '+phone]];
  const price = priceForPlace(place);
  if (price) rows.push(['Price', price]);
  $('summary').replaceChildren();
  for(const [label,value] of rows){const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;row.append(dt,dd);$('summary').append(row)}
  $('bookNow').hidden=false;
  $('status').textContent='';
  show(3);
};
async function saveBooking(details) {
  const signature=JSON.stringify(details);
  if(lastSubmission?.signature!==signature) lastSubmission={signature,key:crypto.randomUUID()};
  const result=await api('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...details,requestId:lastSubmission.key})});
  if(!result.saved) throw new Error('Booking could not be verified. Please retry.');
}
$('bookNow').onclick=async()=>{
  const button=$('bookNow');
  if(button.hidden || button.disabled) return;
  const details={place, day:$('date').value, time:slot.value,
    handle:$('handle').value.trim().replace(/^@/,''), phone:$('phone').value.replace(/\s/g,''),
    address:''};
  const edit=document.querySelector('section:last-of-type .back');
  button.disabled=true;
  edit.disabled=true;
  button.textContent='Booking…';
  try {
    await saveBooking(details);
    window.trackCutSaved?.('booking_saved');
    button.hidden=true;
    edit.hidden=true;
    $('houseNotice').hidden = true;
    $('status').textContent='Appointment booked.';
    openConfirmation(false);
  } catch(error) {
    if(error.status===409) {
      slot=null;
      show(1);
      await loadSchedule();
      $('timeCaption').textContent=error.message;
    } else {
      $('status').textContent=error.message || 'Could not confirm your booking. Please retry.';
    }
  } finally {
    button.disabled=false;
    edit.disabled=false;
    button.textContent='Book now';
  }
};
function openConfirmation(custom) {
  $('confirmation-title').textContent = custom ? 'Haircut request sent' : 'You’re booked!';
  $('confirmation-note').textContent = custom
    ? 'DM Xenios to agree on a place, time and price.'
    : 'Your appointment is saved. See you in the chair.';
  $('confirmation').showModal();
}
$('closeConfirmation').onclick=()=>$('confirmation').close();
$('confirmation').onclose=()=>$(place === 2 ? 'detailsBack' : 'summary').focus();
show(0,false);

function showPrices(values) {
  prices = values || {};
  [...$('locations').children].forEach((button,index)=>{
    const price = priceForPlace(index);
    button.querySelector('small').textContent = places[index][1] + (price ? ' · ' + price : '');
  });
}
api('/api/schedule').then(result=>{ if (!scheduleRequest) showPrices(result.prices); }).catch(()=>{});
