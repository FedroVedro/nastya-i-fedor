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
    colors:['Красное','Белое'],
    transfer:['Да','Нет']
  };
  for(const box of form.querySelectorAll('[data-group]')){
    const name=box.dataset.group;
    for(const option of groups[name]){
      const label=document.createElement('label');
      const button=document.createElement('input');
      button.type=['colors','drinks'].includes(name)?'checkbox':'radio';
      button.name=name; button.value=option;
      button.required=name==='attendance';
      const text=document.createElement('span');
      text.textContent=option;
      label.append(button,text);
      box.append(label);
    }
  }
  const wines=[...form.querySelectorAll('select[data-wine]')];
  for(const select of wines){
    select.add(new Option('Выберите сладость',''));
    for(const v of ['Сухое','Полусухое','Полусладкое','Сладкое','Без разницы']) select.add(new Option(v,v));
  }
  for(const counter of form.querySelectorAll('.counter')){
    const input=counter.querySelector('input');
    const [minus,plus]=counter.querySelectorAll('button');
    minus.onclick=()=>{input.stepDown();refresh()};
    plus.onclick=()=>{input.stepUp();refresh()};
  }
  const checked=name=>[...form.querySelectorAll('input[name="'+name+'"]:checked')].map(el=>el.value);
  const choice=name=>checked(name)[0]||'';
  const color=form.querySelector('[name="colors"]');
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
    color.setCustomValidity(wine&&!checked('colors').length?'Выберите цвет вина':'');
    for(const select of wines) select.parentElement.hidden=!wine||!checked('colors').includes(select.dataset.wine);
    $('custom').hidden=!extra||!drinks.includes('Другое');
    for(const el of form.querySelectorAll('input,select,button')){
      el.disabled=!!el.closest('#reply [hidden]');
      if(el.type==='number'||el.tagName==='SELECT'||el.id==='other') el.required=!el.disabled;
    }
    for(const field of [$('guest'),$('other')]){
      field.setCustomValidity(field.value&&!field.value.trim()?'Введите текст':'');
    }
    $('failure').hidden=true;
  }
  form.oninput=e=>{
    const el=e.target;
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
    for(const select of wines) if(!select.disabled) wine[select.dataset.wine]=select.value;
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
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.inert) return;
    // The portable review file has no action or network access.
    if(preview) return showResult(choice('attendance'));
    const reply=payload();
    if(google){
      // Same content after a lost response retries the same revision. A late
      // request must never replace a newer edit, even if it arrives last.
      const current=JSON.stringify(reply);
      if(current!==previous) version++;
      previous=current;
      reply.revision=version;
      reply.request=crypto.randomUUID();
      reply.website=form.elements.website.value;
    }
    form.inert=true;
    $('send').textContent='Сохраняем…';
    $('failure').hidden=true;
    const ctrl=new AbortController();
    const timeout=setTimeout(()=>ctrl.abort(),google?32000:12000);
    try{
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
      $('failure').textContent='Сохранение не подтверждено. Проверьте соединение и нажмите «Отправить ответ» ещё раз. Ваши данные остались в форме.';
      $('failure').hidden=false;
    }finally{
      clearTimeout(timeout);
      form.inert=false;
      $('send').textContent='Отправить ответ';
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
