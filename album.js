'use strict';
(()=>{
  const viewer=document.getElementById('enlarged');
  for(const print of document.querySelectorAll('.venue-prints button')){
    print.onclick=()=>{
      viewer.append(print.querySelector('img').cloneNode());
      viewer.showModal();
    };
  }
  viewer.onclick=()=>viewer.close();
  viewer.onclose=()=>viewer.querySelector('img')?.remove();

  const story=document.getElementById('story');
  const slides=document.getElementById('slides');
  const photos=[...slides.children];
  const counter=document.getElementById('indicators');
  const back=document.getElementById('back');
  const forward=document.getElementById('forward');
  const pad=n=>String(n).padStart(2,'0');
  const last=photos.length-1;

  // Every photo has a position in the document. The frame stays in place
  // while the browser handles vertical scrolling, including momentum.
  const track=document.createElement('div');
  track.className='album-track';
  track.setAttribute('aria-hidden','true');
  const stops=photos.map(()=>track.appendChild(document.createElement('div')));
  story.append(track);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let index=-1, position=-1;
  // An in-app toolbar or keyboard can resize the viewport while scrolling.
  // Keep the steps, typography and last frame stable until the phone turns.
  const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches;
  let layoutWidth=0;
  function resize(){
    if(innerHeight>0 && (!touch || innerWidth!==layoutWidth)){
      layoutWidth=innerWidth;
      story.classList.toggle('compact',innerHeight<=540);
      if(touch) story.style.setProperty('--album-vh',innerHeight/100+'px');
    }
    update();
  }
  function update(){
    const step=stops[0].getBoundingClientRect().height;
    if(!step) return; // The letter is still closed.
    const offset=Math.min(last,Math.max(0,-track.getBoundingClientRect().top/step));
    const next=Math.round(offset);
    const progress=motion.matches?next:offset;
    if(position!==progress){
      position=progress;
      counter.style.setProperty('--position',(100*position/last)+'%');
    }
    if(index===next) return;
    if(index>=0){
      photos[index].setAttribute('aria-hidden','true');
      slides.dataset.direction=next>index?'down':'up';
    }
    index=next;
    photos[index].setAttribute('aria-hidden','false');
    counter.textContent=pad(index+1)+' / '+pad(photos.length);
    back.setAttribute('aria-disabled',String(index===0));
    forward.setAttribute('aria-disabled',String(index===last));
  }
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',resize);
  motion.addEventListener('change',update);
  new ResizeObserver(update).observe(story);
  resize();

  // Buttons, arrow keys and swipes all navigate the same scroll positions.
  function move(step){
    stops[index+step]?.scrollIntoView({block:'start',behavior:'instant'});
    update();
  }
  back.onclick=()=>move(-1);
  forward.onclick=()=>move(1);
  slides.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      move(e.key==='ArrowRight'?1:-1);
    }
  };
  let gesture=null;
  slides.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    slides.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  slides.onlostpointercapture=slides.onpointercancel=slides.onpointerup=e=>{
    if(!gesture || gesture.id!==e.pointerId) return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    gesture=null;
    if(e.type==='pointerup' && Math.abs(dx)>Math.max(32,Math.abs(dy))) move(dx<0?1:-1);
  };
})();
