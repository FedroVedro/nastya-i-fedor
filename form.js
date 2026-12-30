'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const form=$('reply');
  const preview=form.hasAttribute('data-preview');
  const google=form.hasAttribute('data-google');
  if(!preview&&!window.crypto?.randomUUID) return;
  const groups={
    attendance:['Буду','Не уверен','Не буду'],
    kids:['Да','Нет'],
    drinks:['Игристое','Вино','Виски','Коньяк','Водка','Другое','Без алкоголя'],
    transfer:['Да','Нет']
  };
  const tastes=['Сухое','Полусухое','Полусладкое','Сладкое','Без разницы'];
  for(const box of form.querySelectorAll('[data-group]')){
    const {group:name,wine}=box.dataset;
    for(const option of wine?tastes:groups[name]){
      const label=document.createElement('label');
      const button=document.createElement('input');
      button.type=(wine||name==='drinks')?'checkbox':'radio';
      button.name=name; button.value=option;
      button.required=name==='attendance';
      if(wine) button.setAttribute('aria-label',wine+' '+option.toLowerCase());
      if(option==='Вино') button.setAttribute('aria-controls','wine');
      const text=document.createElement('span');
      text.textContent=option;
      label.append(button,text);
      box.append(label);
    }
  }
  const wines=$('wine').querySelectorAll('[data-wine]');
  const firstWine=$('wine').querySelector('input');
  for(const counter of form.querySelectorAll('.counter')){
    const input=counter.querySelector('input');
    const [minus,plus]=counter.querySelectorAll('button');
    minus.onclick=()=>{input.stepDown();refresh()};
    plus.onclick=()=>{input.stepUp();refresh()};
  }
  const checked=name=>[...form.querySelectorAll('input[name="'+name+'"]:checked')].map(el=>el.value);
  const choice=name=>checked(name)[0]||'';
  const send=$('send'), failure=$('failure');
  const sendLabel=send.textContent;
  const notices=new Map();
  const prompts={
    guest:'Укажите имя и фамилию.',
    attendance:'Выберите, получится ли у вас прийти.',
    kids:'Уточните, будут ли с вами дети.',
    children:'Укажите число детей от 1 до 30.',
    transfer:'Уточните, нужен ли вам обратный трансфер.',
    other:'Напишите, что вы хотели бы пить.'
  };
  function promptFor(field){
    if(field===firstWine) return field.validationMessage;
    if(field.id==='seats') return 'Укажите число детских мест от 0 до '+field.max+'.';
    return prompts[field.id||field.name] || 'Проверьте ответ.';
  }
  // A WebView may not display native validation bubbles, especially on custom radio buttons.
  function checkAnswers(){
    let first;
    for(const field of form.elements){
      if(!field.willValidate || field.validity.valid) continue;
      const box=field.closest('.choices') || field.closest('.counter,label') || field;
      if(!first) first={field,box};
      if(notices.has(box)) continue;
      const msg=document.createElement('p');
      msg.className='field-error';
      msg.id='error-'+(field===firstWine?'wine':field.id||field.name);
      msg.textContent=promptFor(field);
      const controls=box.matches('.choices')?box.querySelectorAll('input'):[field];
      for(const control of controls){
        control.setAttribute('aria-invalid','true');
        control.setAttribute('aria-describedby',msg.id);
      }
      box.after(msg);
      notices.set(box,{field,controls,msg});
    }
    if(!first) return true;
    first.field.focus({preventScroll:true});
    reveal(first.box,notices.get(first.box).msg);
    return false;
  }
  function reveal(start,end){
    const view=window.visualViewport, top=view?.offsetTop||0;
    const bottom=top+(view?.height||innerHeight);
    const from=start.getBoundingClientRect().top, to=end.getBoundingClientRect().bottom;
    if(from<top+32 || to>bottom-16){
      // Centre the question with its message. In landscape the choices may be taller than the screen.
      window.scrollBy(0,Math.max((from+to-top-bottom)/2,to-bottom+16));
    }
  }
  function refresh(){
    const status=choice('attendance'), extra=['Буду','Не уверен'].includes(status);
    $('maybe').hidden=status!=='Не уверен';
    $('extra').hidden=!extra;
    for(const el of form.querySelectorAll('[name="kids"],[name="transfer"]')) el.required=status==='Буду';
    const children=extra && choice('kids')==='Да';
    const bus=extra && choice('transfer')==='Да';
    $('child-count').hidden=!children;
    $('kid-seats').hidden=!(children&&bus);
    $('seats').max=String(Math.max(0,Math.min(Number($('children').value),30)));
    if(Number($('seats').value)>Number($('seats').max)) $('seats').value=$('seats').max;
    $('seat-note').hidden=!bus;
    $('seat-note').textContent='Мест с учётом вашего: '+(1+(children?Number($('seats').value):0));
    const drinks=checked('drinks');
    const wine=extra&&drinks.includes('Вино');
    $('wine').hidden=!wine;
    if(!drinks.includes('Вино')){
      for(const item of $('wine').querySelectorAll('input:checked')) item.checked=false;
    }
    firstWine.setCustomValidity(wine&&!$('wine').querySelector('input:checked')
      ? 'Выберите, какое вино вы предпочитаете.' : '');
    $('custom').hidden=!extra||!drinks.includes('Другое');
    for(const el of form.querySelectorAll('input,button')){
      el.disabled=!!el.closest('#reply [hidden]');
      if(el.type==='number'||el.id==='other') el.required=!el.disabled;
    }
    for(const field of [$('guest'),$('other')]){
      field.setCustomValidity(field.value&&!field.value.trim()?'Введите текст':'');
    }
    for(const [box,{field,controls,msg}] of notices){
      if(field.willValidate && !field.validity.valid){
        msg.textContent=promptFor(field);
        continue;
      }
      for(const control of controls){
        control.removeAttribute('aria-invalid');
        control.removeAttribute('aria-describedby');
      }
      msg.remove();
      notices.delete(box);
    }
    failure.hidden=true;
    send.textContent=sendLabel;
  }
  let sending=false;
  form.oninput=form.onchange=e=>{
    if(sending) return;
    const el=e.target;
    // One taste per colour. Tapping the same choice again clears just that colour.
    const column=el.closest('[data-wine]');
    if(column && el.checked){
      for(const item of column.querySelectorAll('input:checked')) if(item!==el) item.checked=false;
    }
    if(el.name==='drinks' && el.checked){
      for(const item of form.querySelectorAll('[name="drinks"]')){
        if((item.value==='Без алкоголя')!==(el.value==='Без алкоголя')) item.checked=false;
      }
    }
    refresh();
  };
  // The submission key lives only in this page and survives retries and edits.
  const newKey=()=>preview?null:crypto.randomUUID();
  let key=newKey();
  let version=0, previous='';
  function payload(){
    const data=new FormData(form);
    const wine={};
    for(const {dataset} of wines){
      const taste=data.get(dataset.group);
      if(taste) wine[dataset.wine]=taste;
    }
    return {id:key,name:data.get('name'),attendance:data.get('attendance'),kids:data.get('kids'),
      children:Number(data.get('children')),drinks:data.getAll('drinks'),wine,other:data.get('other'),
      transfer:data.get('transfer'),seats:Number(data.get('seats'))};
  }
  function showResult(attendance){
    form.hidden=true;
    $('saved').querySelector('p').textContent={
      'Буду':'Спасибо! До встречи на свадьбе.',
      'Не уверен':'Спасибо! Мы свяжемся с вами чуть позже.',
      'Не буду':'Спасибо, что дали знать. Будем скучать!'
    }[attendance];
    $('saved').hidden=false;
    $('saved').focus({preventScroll:true});
    $('rsvp').scrollIntoView();
  }
  form.noValidate=true;
  send.setAttribute('aria-live','polite');
  form.onsubmit=async e=>{
    e.preventDefault();
    if(sending) return;
    refresh();
    if(!checkAnswers()) return;
    // The portable review file has no action or network access.
    if(preview) return showResult(choice('attendance'));
    sending=true;
    const enabled=form.querySelectorAll('input:enabled,button:enabled');
    let timeout,waiting;
    try{
      const reply=payload();
      if(google){
        // Keep the same revision for retries and issue a new receipt per attempt.
        const current=JSON.stringify(reply);
        if(current!==previous) version++;
        previous=current;
        reply.revision=version;
        reply.request=crypto.randomUUID();
        reply.website=form.elements.website.value;
      }
      for(const control of enabled) control.disabled=true;
      send.textContent='Сохраняем…';
      waiting=setTimeout(()=>{send.textContent='Ждём подтверждения…'},5000);
      const ctrl=new AbortController();
      timeout=setTimeout(()=>ctrl.abort(),google?32000:12000);
      // Apps Script accepts a simple POST and redirects to a one-use receipt.
      const res=await fetch(form.action,{
        method:'POST',headers:{'Content-Type':google?'text/plain;charset=UTF-8':'application/json'},
        credentials:'omit',referrerPolicy:'no-referrer',redirect:'follow',
        body:JSON.stringify(reply),signal:ctrl.signal
      });
      if(!res.ok) throw new Error('Save failed');
      const receipt=await res.json();
      if(receipt.ok!==true || (google && receipt.request!==reply.request)) throw new Error('Missing receipt');
      showResult(reply.attendance);
    }catch{
      failure.textContent='Подтверждение не пришло. Ответы остались в анкете. Проверьте интернет и повторите отправку. Если не получится, напишите нам в чате.';
      failure.hidden=false;
    }finally{
      clearTimeout(timeout);
      clearTimeout(waiting);
      for(const control of enabled) control.disabled=false;
      sending=false;
      send.textContent=failure.hidden?sendLabel:'Повторить отправку';
      if(!failure.hidden) reveal(send,failure);
    }
  };
  function edit(another){
    if(another){key=newKey();version=0;previous='';form.reset()}
    $('saved').hidden=true;
    form.hidden=false;
    refresh();
    $('rsvp').scrollIntoView();
    $('guest').focus({preventScroll:true});
  }
  $('edit').onclick=()=>edit(false);
  $('another').onclick=()=>edit(true);
  refresh();
  $('unavailable').hidden=true;
  form.hidden=false;
})();
