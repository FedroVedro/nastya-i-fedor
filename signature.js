'use strict';
// Centre lines in writing order. Increase nib pressure on the downstrokes.
const writeNames = (() => {
  const page = document.getElementById('signature');
  const ink = page.getContext('2d');
  const lines = [
    // Настя
    'M108 39 C48 46 22 68 28 82 C36 101 94 84 131 22 C143 2 119 10 107 31 C89 62 79 100 44 113 C-3 131 -3 79 44 72 C84 66 83 92 59 97',
    'M81 68 C102 61 122 70 152 59',
    'M179 18 C156 13 134 60 121 88 C111 110 129 100 145 79',
    'M174 68 C174 50 155 58 142 80 C128 104 146 108 161 88 L184 56 C177 65 148 119 184 85 L190 77',
    'M213 68 C220 43 189 62 181 86 C174 107 199 100 214 79',
    'M211 83 Q235 48 227 63 L205 98 Q249 38 241 65 L222 98 Q266 37 258 65 C251 81 225 121 269 78',
    'M302 59 C291 52 258 73 280 80 C250 76 267 104 243 97',
    'M305 56 C294 72 258 131 320 77 Q337 62 349 62',
    // Ampersand
    'M202 140 C185 166 158 168 164 150 C168 139 195 136 191 124 C188 113 167 130 184 150 Q199 169 208 152',
    'M194 140 Q209 136 210 140',
    // Фёдор
    'M123 202 C84 177 26 240 62 247 C103 255 174 177 116 189 C92 195 73 219 79 232',
    'M145 168 C103 157 87 251 44 267 C-10 287 3 238 45 236',
    'M126 245 Q155 236 152 225 C148 211 109 254 127 262 Q139 268 162 242',
    'M145 211 L146 210','M158 211 L159 210',
    'M193 231 C193 213 166 228 159 250 C152 271 172 263 185 242 L200 220 C180 249 154 325 124 316 C103 310 147 282 193 246',
    'M224 227 C219 211 186 242 193 257 C200 274 231 237 223 226 C213 214 200 248 241 230',
    'M229 245 L249 219 L197 312',
    'M235 245 C272 196 278 230 255 253 C244 264 232 267 230 259 C228 251 247 262 268 248 C298 228 318 197 342 203 C358 207 340 229 317 233'
  ];
  let strokes,frame;
  // Flatten absolute M/L/Q/C segments once. Repeated SVG getPointAtLength
  // traversals on every fraction of a pixel would stall the first frame.
  function trace(d){
    const tokens=d.match(/[MLQC]|-?[\d.]+/g);
    const pair=()=>[Number(tokens.shift()),Number(tokens.shift())];
    const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    tokens.shift();
    let from=pair(), last=from;
    const points=[];
    while(tokens.length){
      const type=tokens.shift();
      const a=pair(), b=type==='L'?a:pair(), end=type==='C'?pair():b;
      const steps=Math.ceil((distance(from,a)+distance(a,b)+distance(b,end))*2.5);
      for(let i=1;i<=steps;i++){
        const t=i/steps;
        let next=mix(from,a,t);
        if(type!=='L'){
          const ab=mix(a,b,t);
          next=mix(next,ab,t);
          if(type==='C') next=mix(next,mix(ab,mix(b,end,t),t),t);
        }
        const step=distance(last,next);
        if(step<.42) continue;
        const down=Math.max(0,(next[1]-last[1])/step);
        points.push([next[0],next[1],down*down]);
        last=next;
      }
      from=end;
    }
    return points.map(([x,y,pressure],i)=>[
      x,y,points.length<4?2.65:.58+2.15*pressure*Math.min(1,i/16,(points.length-i)/16)
    ]);
  }
  return (animate)=>{
    cancelAnimationFrame(frame);
    strokes ||= lines.map(trace).flat();
    ink.setTransform(page.width/360,0,0,page.height/324,0,0);
    ink.clearRect(0,0,360,324);
    ink.fillStyle='#522625';
    delete page.dataset.complete;
    const start=performance.now();
    let cursor=0;
    function draw(now){
      const progress=animate?Math.min(1,(now-start)/2090):1;
      const stop=Math.round(progress*strokes.length);
      while(cursor<stop){
        const [x,y,r]=strokes[cursor++];
        ink.beginPath();
        ink.arc(x,y,r,0,Math.PI*2);
        ink.fill();
      }
      if(progress<1) frame=requestAnimationFrame(draw);
      else page.dataset.complete='';
    }
    draw(start);
  };
})();
