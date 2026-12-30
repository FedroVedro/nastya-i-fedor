'use strict';
const byId = id => document.getElementById(id);
const intro = byId('intro'), cover = byId('cover'), card = byId('card');
const letter = byId('letter'), dog = byId('dog');
const secret = byId('secret');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let busy = false;

// Two joints in the original engraving. Only this small part of the print moves.
const pose = document.createElement('canvas');
pose.width=84*2; pose.height=64*2;
pose.className='whippet';
pose.setAttribute('aria-hidden','true');
const brush=pose.getContext('2d');
// Start times are 4.5 s apart. Keep the unhurried motion of the ear and muzzle.
const dogGestureMs=1700, dogPauseMs=4500-dogGestureMs;
let dogTimer, dogFrame;
function restDog(){
  clearTimeout(dogTimer);
  cancelAnimationFrame(dogFrame);
  pose.remove();
  pose.style.opacity=0;
}
function cueDog(delay=1225){
  restDog();
  // The PNG header reports its size before the bottom of the card is available.
  if(!brush || !window.Path2D || !cover.complete || !cover.naturalWidth || document.hidden ||
     reduced.matches || intro.hidden || busy || secret.open) return;
  dogTimer=setTimeout(prickEar,delay);
}
function prickEar(){
  // Coordinates use the 941 × 1672 artwork, including the JPEG in the offline copy.
  const paper=new Path2D('M181 1353 Q180 1327 198 1326 Q205 1315 219 1316 L249 1311 Q252 1327 226 1339 L221 1344 H199 Q198 1353 181 1353Z');
  const head=new Path2D('M199 1332 Q201 1323 209 1320 Q213 1318 221 1319 L241 1314 Q248 1313 245 1320 Q242 1329 227 1335 Q218 1346 209 1343 Q199 1341 199 1332Z');
  const ear=new Path2D('M204 1328 Q187 1327 184 1349 Q184 1353 192 1349 Q197 1346 198 1341 L203 1340 Q206 1335 204 1328Z');
  const start=performance.now();
  cover.after(pose);
  function pivot(x,y,angle){
    brush.translate(x,y);
    brush.rotate(angle);
    brush.translate(-x,-y);
  }
  function print(outline){
    brush.save();
    brush.clip(outline);
    brush.drawImage(cover,0,0);
    brush.restore();
  }
  function frame(now){
    const t=Math.max(0,now-start);
    if(t>=dogGestureMs){ cueDog(dogPauseMs); return; }
    function gesture(from,peak,hold,end){
      const u=Math.max(0,Math.min(1,(t-from)/(peak-from),(end-t)/(end-hold)));
      return u*u*(3-2*u);
    }
    const lift=gesture(120,590,875,dogGestureMs);
    const flick=gesture(45,235,255,575);
    pose.style.opacity=Math.min(1,t/105,(dogGestureMs-t)/180);
    brush.setTransform(2,0,0,2,-172*2,-1294*2);
    brush.clearRect(172,1294,84,64);
    // Expose matching paper and the nape under the raised muzzle.
    brush.save();
    brush.clip(paper);
    brush.drawImage(cover,340,1240,72,44,178,1310,72,44);
    brush.drawImage(cover,198,1343,23,2,198,1336,23,9);
    brush.restore();
    pivot(209,1335,-.27*lift);
    print(head);
    pivot(202,1333,.65*flick+.13*lift);
    print(ear);
    dogFrame=requestAnimationFrame(frame);
  }
  dogFrame=requestAnimationFrame(frame);
}
cover.addEventListener('load',()=>cueDog());
document.addEventListener('visibilitychange',()=>cueDog());
reduced.addEventListener('change',()=>cueDog());
secret.addEventListener('close',()=>cueDog(dogPauseMs));
cueDog();

// Coordinates follow the empty spaces between the engraved branches of the 941 × 1672 cover.
const branches = [
  {left:true, top:true, edge:'M0 0H610L620 258 540 370 390 460 220 480 170 700 0 752Z'},
  {left:false,top:true, edge:'M610 0H941V880L760 763 710 625 730 585 635 545 635 449 505 422 540 370 620 258Z'},
  {left:true,top:false, edge:'M0 752L124 750 184 832 196 919 270 945 367 1070 525 1240 521 1398 380 1535 386 1672H0Z'},
  {left:false,top:false,edge:'M941 880L805 871 726 927 570 990 525 1240 521 1398 380 1535 386 1672H941Z'}
];

function prepareFlowers(){
  if(card.querySelector(':scope > canvas') || !cover.naturalWidth) return;
  const layer = document.createElement('canvas');
  layer.width = 941; layer.height = 1672;
  const ctx = layer.getContext('2d');
  ctx.drawImage(cover,0,0);
  const pixels = ctx.getImageData(0,0,941,1672);
  const rgba = pixels.data;
  // Keep warm foil and dark green stems, key out the burgundy paper.
  for(let i=0; i<rgba.length; i+=4){
    const r=rgba[i], g=rgba[i+1], b=rgba[i+2];
    rgba[i+3] = Math.max(g-48, Math.min(g-r*.59+3,g-b+2))*24;
  }
  ctx.putImageData(pixels,0,0);
  for(const branch of branches){
    const canvas = document.createElement('canvas');
    canvas.width = layer.width; canvas.height = layer.height;
    const c = canvas.getContext('2d');
    c.clip(new Path2D(branch.edge));
    c.drawImage(layer,0,0);
    canvas.style.transformOrigin = (branch.left?'0%':'100%')+' '+(branch.top?'6%':'94%');
    canvas.setAttribute('aria-hidden','true');
    card.append(canvas);
    // Reprint the same engraving on the inside margins, without duplicating the dog.
    if(!branch.top && branch.left) continue;
    const piece=document.createElement('canvas');
    piece.width=branch.left?610:560;
    piece.height=branch.top?890:810;
    piece.getContext('2d').drawImage(canvas,branch.left?0:piece.width-canvas.width,branch.top?0:piece.height-canvas.height);
    byId('botany').append(piece);
    if(!branch.top){
      const leaf=document.createElement('canvas');
      leaf.width=piece.width; leaf.height=piece.height;
      const foliage=leaf.getContext('2d');
      foliage.translate(piece.width,0);
      foliage.scale(-1,1);
      foliage.drawImage(piece,0,0);
      byId('botany').append(leaf);
    }
  }
}

// Tiny foil glints lift off the paper only while the invitation opens.
function gild(){
  for(let i=0;i<24;i++){
    const fleck=document.createElement('i');
    fleck.className='glint';
    fleck.style.left=(8+84*((i*.618)%1))+'%';
    fleck.style.top=(15+68*((i*.382+i*i*.17)%1))+'%';
    intro.append(fleck);
    const drift=(i%2?-1:1)*(30+i*3);
    fleck.animate([
      {opacity:0,transform:'scale(.1)'},
      {opacity:1,transform:'translate('+drift*.2+'px,-18px) scale(1)',offset:.32},
      {opacity:0,transform:'translate('+drift+'px,-120px) rotate(80deg) scale(.1)'}
    ],{duration:820+i%5*60,delay:180+i%7*65,easing:'ease-out',fill:'both'}).onfinish=()=>fleck.remove();
  }
}
function sign(){
  const page=byId('signature');
  if(typeof writeNames!=='function'){
    page.hidden=true;
    page.nextElementSibling.hidden=false;
    return;
  }
  try{
    writeNames(!reduced.matches);
    page.style.visibility='visible';
    page.hidden=false;
    page.nextElementSibling.hidden=true;
  }catch{
    page.hidden=true;
    page.nextElementSibling.hidden=false;
  }
}

async function openLetter(){
  if(busy || intro.hidden) return;
  busy = true;
  restDog();
  intro.inert = true;
  letter.hidden = false;
  letter.inert = true;
  scrollTo(0,0);
  try{prepareFlowers()}catch{ /* The invitation also works without canvas artwork. */ }
  const flowers=card.querySelectorAll(':scope > canvas');
  if(!reduced.matches && flowers.length===4){
    let penTimer;
    try{
      gild();
      const timing = {duration:1550,fill:'forwards',easing:'cubic-bezier(.38,0,.25,1)'};
      const anim = (el,frames,opts={})=>el.animate(frames,{...timing,...opts});
      anim(byId('reveal'),[{opacity:1},{opacity:0}],{duration:640,delay:80});
      anim(letter,[
        {transform:'perspective(1100px) translateY(10vh) rotateX(-14deg) scale(.74)',opacity:0},
        {transform:'none',opacity:1}
      ],{delay:170,duration:1120,fill:'both'});
      if(typeof writeNames==='function'){
        const page=byId('signature');
        page.hidden=false;
        page.style.visibility='hidden';
        page.nextElementSibling.hidden=true;
        penTimer=setTimeout(sign,620);
      }
      const parts = [...flowers].map((canvas,i)=>{
        const {left,top} = branches[i];
        const x=left?-1:1, y=top?-1:1;
        return anim(canvas,[
          {opacity:1, transform:'none'},
          {opacity:1, transform:'translate('+(-2*x)+'%,0) rotate('+(-x*y*4)+'deg)',offset:.22},
          {opacity:1, transform:'translate('+(x*27)+'%,'+(y*6)+'%) rotate('+(x*y*11)+'deg)',offset:.56},
          {opacity:0, transform:'translate('+(x*106)+'%,'+(y*17)+'%) rotate('+(x*y*31)+'deg)'}
        ],{delay:top?0:110,fill:'both'}).finished;
      });
      await Promise.all(parts);
    } catch(e) { clearTimeout(penTimer); sign(); }
  }else sign();
  intro.hidden = true;
  intro.querySelectorAll('.glint').forEach(el=>el.remove());
  document.body.classList.remove('closed');
  for(const a of [...intro.getAnimations({subtree:true}),...letter.getAnimations()]) a.cancel();
  letter.inert = false;
  byId('greeting').focus({preventScroll:true});
  busy = false;
}
// The whole viewport opens the letter. A tap on the whippet belongs only to him.
intro.addEventListener('click',event=>{
  if(!dog.contains(event.target)) openLetter();
});
let swipe=null;
intro.addEventListener('pointerdown',event=>{
  swipe=event.isPrimary && event.button===0
    ? {id:event.pointerId,x:event.clientX,y:event.clientY} : null;
});
intro.addEventListener('pointercancel',()=>{swipe=null});
intro.addEventListener('pointerup',event=>{
  const start=swipe;
  swipe=null;
  if(start && event.pointerId===start.id &&
     Math.hypot(event.clientX-start.x,event.clientY-start.y)>=38) openLetter();
});
byId('show-cover').onclick = ()=>{
  if(busy) return;
  letter.hidden = true;
  document.body.classList.add('closed');
  intro.hidden = false;
  intro.inert = false;
  cueDog();
  scrollTo(0,0);
  byId('reveal').focus({preventScroll:true});
};
dog.onclick = ()=>{
  if(busy || intro.hidden) return;
  restDog();
  secret.showModal();
};
secret.onclick=e=>{if(e.target===secret) secret.close()};
for(const key of ['date','gathering','venue','address','deadline','route','plannerName','plannerPhone']){
  if(wedding[key]) byId(key).textContent=(key==='deadline'?' ':'')+wedding[key];
}
if(wedding.plannerPhone) byId('call').href='tel:'+wedding.plannerPhone.replace(/[^0-9+]/g,'');
else byId('call').hidden=true;
if(wedding.hostPhone){
  const host=document.createElement('a');
  host.href='tel:'+wedding.hostPhone.replace(/[^0-9+]/g,'');
  host.textContent='Ведущий · '+wedding.hostPhone;
  byId('people').append(host);
}

// Finite accents. Content is visible without IntersectionObserver and stays readable on a fast scroll.
if('IntersectionObserver' in window){
  const accents=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting) continue;
      target.classList.add('seen');
      accents.unobserve(target);
    }
  },{threshold:.16});
  for(const el of document.querySelectorAll('.palette,.ornament,.venue-prints,.gallery,#program,.sign')) accents.observe(el);
}
reduced.addEventListener('change',()=>{
  if(reduced.matches && !letter.hidden) sign();
});

// Keep the touch target stationary. The printed layer alone responds to a mouse.
function levelCard(){
  card.style.removeProperty('--rx');
  card.style.removeProperty('--ry');
}
card.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||busy||reduced.matches) return;
  const bounds=card.getBoundingClientRect();
  card.style.setProperty('--rx',((.5-(event.clientY-bounds.top)/bounds.height)*7)+'deg');
  card.style.setProperty('--ry',(((event.clientX-bounds.left)/bounds.width-.5)*9)+'deg');
});
card.addEventListener('pointerleave',levelCard);
card.addEventListener('pointerdown',levelCard);
