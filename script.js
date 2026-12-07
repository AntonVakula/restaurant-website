// Mobile navigation
const toggle = document.querySelector('#toggle');
const nav = document.querySelector('nav');

toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
});

nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
}));

// Menu category filters
const tabs = document.querySelectorAll('[data-filter]');

tabs.forEach(button => {
    button.setAttribute('aria-pressed', String(button.classList.contains('active')));
    button.addEventListener('click', () => {
        tabs.forEach(b => {
            b.classList.toggle('active', b === button);
            b.setAttribute('aria-pressed', String(b === button));
        });
        document.querySelectorAll('[data-kind]').forEach(card => {
            card.hidden = button.dataset.filter !== 'all' && card.dataset.kind !== button.dataset.filter;
        });
    });
});

// Set this to an HTTPS booking endpoint supplied by the restaurant.
// The endpoint must accept JSON, validate requests and return {accepted:true}
// only after securely storing or forwarding the request. No secret keys here.
const BOOKING_ENDPOINT = '';
const form = document.querySelector('#reservation');
const review = document.querySelector('#review');
const statusText = document.querySelector('#booking-status');
const send = document.querySelector('#send-booking');
if (form) {
const dateField = form.elements.date;
const timeField = form.elements.time;
let pending = null;
function localDate(date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function refreshTimes() {
  const previous = timeField.value;
  const now = new Date();
  dateField.min = localDate(now);
  timeField.replaceChildren(new Option('Choose a time',''));
  // Illustrative request times, not a live availability schedule.
  for(let minutes=15*60; minutes<=22*60; minutes+=30) {
    const value = `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
    if(dateField.value && new Date(`${dateField.value}T${value}`) <= now) continue;
    timeField.add(new Option(value,value));
  }
  if([...timeField.options].some(option=>option.value===previous)) timeField.value=previous;
}
refreshTimes();
dateField.addEventListener('change',refreshTimes);
form.addEventListener('submit',event=>{
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if(!data.name.trim() || !data.phone.trim() || new Date(`${data.date}T${data.time}`)<=new Date()) {
    statusText.textContent='Please enter valid contact details and a future date and time.'; return;
  }
  pending = data;
  const summary = document.querySelector('#summary');
  summary.replaceChildren();
  for(const [key,label] of Object.entries({date:'Date',time:'Time',guests:'Guests',seating:'Seating',name:'Name',phone:'Phone',email:'Email',notes:'Requests'})) {
    const dt=document.createElement('dt'); dt.textContent=label;
    const dd=document.createElement('dd'); dd.textContent=data[key] || 'None';
    summary.append(dt,dd);
  }
  document.querySelector('#review-note').textContent=BOOKING_ENDPOINT ? 'Your request is subject to restaurant confirmation.' : 'Preview only. No booking will be sent or confirmed.';
  send.textContent=BOOKING_ENDPOINT ? 'Send reservation request' : 'Finish preview';
  review.showModal();
});
document.querySelector('#edit-booking').addEventListener('click',()=>review.close());
review.addEventListener('close',()=>{pending=null;});
send.addEventListener('click',async()=>{
  if(!pending) return;
  if(!BOOKING_ENDPOINT) {review.close();statusText.textContent='Preview complete. No reservation was sent. Contact the restaurant directly to book.';return;}
  send.disabled=true;
  try {
    const response=await fetch(BOOKING_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});
    if(!response.ok || (await response.json()).accepted!==true) throw new Error('Request not accepted');
    review.close();form.reset();refreshTimes();statusText.textContent='Request received. Please wait for the restaurant to confirm your table.';
  } catch(error) {document.querySelector('#review-note').textContent='Unable to verify receipt. Contact the restaurant before retrying.';}
  finally {send.disabled=false;}
});

}
