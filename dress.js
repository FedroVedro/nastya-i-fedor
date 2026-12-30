'use strict';
(()=>{
  const fitting=document.getElementById('fitting');
  // The fabric wheel gives both outfits the same order, labels and colours.
  const shades=Array.from(document.querySelectorAll('.palette li'),tile=>({
    label:tile.textContent.trim(),
    color:getComputedStyle(tile).getPropertyValue('--color').trim()
  }));
  shades.push({label:'Молочный',color:'#E9DEC7'});
  const looks=[...fitting.querySelectorAll('figure')];
  const pairs=[[0,4],[7,5],[9,12],[1,6],[8,3],[2,9],[10,1],[11,10],[12,0],[6,7],[4,11],[3,8],[5,2]];
  let example=0;
  function paint(look){
    const swatch=look.querySelector('input:checked');
    look.style.setProperty('--fabric',swatch.value);
    look.querySelector('figcaption').textContent=swatch.getAttribute('aria-label');
  }
  for(const [column,look] of looks.entries()){
    const options=look.querySelector('.options');
    for(const [i,{label,color}] of shades.entries()){
      const option=document.createElement('label');
      const radio=document.createElement('input');
      radio.type='radio';
      radio.name='garment-'+column;
      radio.value=color;
      radio.setAttribute('aria-label',label);
      radio.checked=i===pairs[example][column];
      option.title=label;
      option.style.setProperty('--color',color);
      option.append(radio,document.createElement('span'));
      if(i===shades.length-1){
        option.className='milk';
        option.append(label);
      }else{
        const angle=i*2*Math.PI/(shades.length-1);
        option.style.left=(50+39.6*Math.sin(angle))+'%';
        option.style.top=(50-39.6*Math.cos(angle))+'%';
      }
      options.append(option);
    }
    options.addEventListener('change',()=>paint(look));
    paint(look);
  }
  fitting.querySelector('button').onclick=()=>{
    do{
      example=(example+1)%pairs.length;
    }while(looks.every((look,i)=>look.querySelectorAll('input')[pairs[example][i]].checked));
    looks.forEach((look,i)=>{
      look.querySelectorAll('input')[pairs[example][i]].checked=true;
      paint(look);
    });
  };
  fitting.hidden=false;
})();
