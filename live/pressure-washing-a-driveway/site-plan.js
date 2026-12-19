"use strict";
const Survey = (() => {
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const rad=Math.PI/180;
  function locate(s,p) {
    const scale=Math.min(346/Math.max(40,p.length,s.walk?s.walkLength:0),
      210/Math.max(24,p.width+(s.walk?s.walkWidth:4)));
    // Prevent a ruler from disappearing when the other side is unusually long.
    const width=Math.max(172,p.length*scale);
    const height=Math.max(110,p.width*scale);
    const walkW=Math.max(47,Math.min(346,s.walkLength*scale));
    const walkH=Math.max(20,Math.min(104,s.walkWidth*scale));
    const x=94+Math.max(0,(346-Math.max(width,walkW))*.43);
    const y=Math.max(53,149-height*.5-Math.max(0,walkH-34)*.38);
    const approximate=s.sizeMode==='area'||width>p.length*scale+.01||height>p.width*scale+.01||
      (s.walk&&(Math.abs(walkW-s.walkLength*scale)>.01||Math.abs(walkH-s.walkWidth*scale)>.01));
    return {x,y,width,height,scale,walkW,walkH,approximate};
  }
  function tree(x,y,r,seed) {
    let rand=()=>{seed=(1664525*seed + 1013904223)>>>0;return seed/4294967296};
    const point=(deg,k)=>[Math.cos(deg*rad)*k,Math.sin(deg*rad)*k].map(v=>v.toFixed(1)).join(' ');
    const contour='M'+repeat(54,i=>point(i*360/54,r*(.83+rand()*.21))+' ')+'Z';
    const leaves=repeat(21,i=>{
      const a=360*i/21,b=r*(.24+rand()*.3);
      return 'M'+point(a,b)+' Q'+point(a+8,b+4)+' '+point(a,r*(.74+rand()*.1))+' m0 0l2 2';
    });
    return `<g transform="translate(${x} ${y})">
      <path d="${contour}" transform="translate(4 6)" fill="#072e43" opacity=".6"/>
      <path d="${contour}" stroke="#64b7bb" stroke-width="1.2" fill="#1a5965"/>
      <path d="${leaves}" fill="none" stroke="#83caca" stroke-width=".8"/>
      <circle r="${r*.34}" stroke="#8ababd" stroke-dasharray="1 3" fill="none"/>
      <path d="M-4 0h8M0 -4v8" stroke="#c0e3dd"/>
    </g>`;
  }
  const margins=tree(11,4,44,32)+tree(69,12,22,15)+tree(3,316,39,14)+tree(49,331,29,57)+
    tree(533,318,48,133)+tree(487,310,22,32)+tree(464,335,17,17);
  const arrow=`<path d="M-7 -11v22m-6-6 6 6 6-6M7 11v-22m-6 6 6-6 6 6" fill="none" stroke="#35788c" stroke-width="1.55"/>`;
  const sprayer=`<g transform="translate(62 256) rotate(-25)">
    <ellipse fill="#062b40" opacity=".6" rx="17" ry="13" cx="6" cy="7"/>
    <rect x="-13" y="-8" width="26" height="20" rx="3" fill="#224553" stroke="#adcede"/>
    <path d="M-10 -4V-18H10V-4" stroke="#e0edf1" stroke-width="2" fill="none"/>
    <rect x="-18" y="-5" width="6" height="14" rx="2" fill="#061f2f" stroke="#afcfd2"/>
    <rect x="12" y="-5" width="6" height="14" rx="2" fill="#061f2f" stroke="#afcfd2"/>
    <rect x="-9" y="-6" width="18" height="15" rx="3" fill="#ffb437" stroke="#674326"/>
    <circle r="6" cy="1" fill="#1b4052" stroke="#f8dfb6"/>
    <circle r="3" cy="1" fill="none" stroke="#82a6ad" stroke-dasharray="2 1"/>
    <path d="M-8 12H8" stroke="#e9f4e9" stroke-width="3"/>
    </g>`;
  const tag=(x,y,text,rotate=0)=>`<g transform="translate(${x} ${y}) rotate(${rotate})"><rect x="-45" y="-13" width="90" height="26" fill="#143e54" rx="3"/><text y="6" font-size="${text.length>7?14:19}" fill="#fcfbdf" font-weight="600">${text}</text></g>`;
  const handle=(x,y,key,v)=>`<g transform="translate(${x} ${y})" data-drag="${key}" class="grab">
    <title>Drag to set the ${key}</title><circle r="28" fill="transparent"/>
    <circle r="16" fill="#143649" stroke="#ffe381" stroke-width="1.5"/><circle r="13" fill="#ffcf58"/>
    <path transform="rotate(${v?90:0})" d="M-8 0H8M-4 -4l-4 4 4 4M4 -4l4 4-4 4" stroke="#0e384c" stroke-width="2.4" stroke-linejoin="round" fill="none"/>
  </g>`;
  function paint(s,p,g,print=false) {
    const {x,y,scale,width:w,height:h,walkW:ww,walkH:wh,approximate}=g;
    const R=x+w, B=y+h, mid=x+w/2, cy=y+h/2, gap=22, wy=B+gap;
    const {n}=Driveway.format(s);
    const number=(v)=>n(v,1)+' ft';
    const stripes=repeat(10,i=>{
      const flagged=Boolean(s.stains & (1<<i));
      return `<g transform="translate(${x+i%5*w/5} ${y+Math.floor(i/5)*h/2})">
        <rect data-slab="${i}" class="slab" width="${w/5}" height="${h/2}" fill="${flagged?'url(#spots)':'transparent'}" stroke="#5b8b9c" stroke-width="1.3"/>
        ${w>=155&&h>=75?'<g transform="translate('+w/10+' '+h/4+')" pointer-events="none">'+(flagged?'<circle r="11" fill="#6a391b"/><text y="5" fill="#fff2d3" font-weight="700" font-size="14">+1</text>':arrow)+'</g>':''}
      </g>`;
    });
    const street=`<rect fill="#10364e" width="${x-12}" height="326"/><path stroke="#78a4b5" stroke-width="1.5" fill="none" d="M${x-20} 0V326M${x-12} 0V326"/>
    <path d="M16 50V278" stroke="#7295a3" stroke-width="2" stroke-dasharray="22 20"/>
    <text x="-150" y="32" transform="rotate(-90)" fill="#9bb9c2" font-size="12" letter-spacing="4">CURB</text>`;
    const hx=R+13, hy=y-14;
    const house=`<g transform="translate(${hx} ${hy})"><path fill="#133548" stroke="#75a3ae" d="M0 0h500v${h+28}H0Z"/>
    <path d="M0 0h500v${h+28}H0Z" fill="url(#shingle)"/>
    <path d="M3 3l${h/2+10} ${h/2+11}L3 ${h+25}M${h/2+13} ${h/2+14}H490" fill="none" stroke="#b7d7d9" stroke-width="2"/>
    <rect x="-13" y="14" width="16" height="${h}" fill="#255066" stroke="#bed9de" stroke-width="1"/>
    <path stroke="#9abebf" d="M-9 14v${h}m4 0V14m4 0v${h}"/>
    ${h>=94?'<g transform="translate(33 '+(h/2+14)+') rotate(-90)"><rect fill="#133548" x="-46" y="-9" width="92" height="18"/><text fill="#bddee1" y="4" font-size="12" letter-spacing="2">GARAGE</text></g>':''}</g>`;
    const walkColor=s.walk?'#afdecb':'url(#pathGhost)';
    const walkTitle=s.walk?'Remove the walkway':'Include the walkway';
    const walklabel=s.walk?'WALK　'+n(p.walkArea)+' ft²':'+ WALKWAY';
    const walk=`<g class="pathArea" data-walk="1">
      <title>${walkTitle}</title>
      <rect x="${x}" y="${wy}" width="${ww}" height="${wh}" fill="${walkColor}" stroke="#caebdf" stroke-width="1.4" stroke-dasharray="${s.walk?'none':'6 5'}"/>
      <path d="${repeat(5,i=>'M'+(x+ww*(i+1)/6)+' '+wy+'v'+wh)}" stroke="#539189" stroke-width="1"/>
      ${ww>=150?'<rect x="'+(x+ww/2-74)+'" y="'+(wy+wh/2-11)+'" width="148" height="22" rx="2" fill="'+(s.walk?'#afdecb':'#103b52')+'"/><text x="'+(x+ww/2)+'" y="'+(wy+wh/2+5)+'" letter-spacing=".7" fill="'+(s.walk?'#194657':'#d6f5ef')+'" font-size="14" font-weight="bold">'+(print&&!s.walk?'EXCLUDED':walklabel)+'</text>':''}
     </g>`;
    const dimensions=`<g stroke="#bedde2" stroke-width="1.4" fill="none">
    <path d="M${x} ${y-7}v-33m0 12h${w}m0 -12v33M${x-6} ${y}h-41m14 0v${h}m-14 0h41"/>
    <path stroke-width="2.3" d="M${x-5} ${y-23}l10 -10M${R-5} ${y-23}l10 -10M${x-38} ${y+5}l10 -10M${x-38} ${B+5}l10 -10"/></g>
    ${tag(mid,y-28,number(p.length))}${tag(x-33,cy,number(p.width),-90)}`;
    const planLabel=s.sizeMode==='area'?'AREA ONLY':approximate?'SCHEMATIC':'PLAN VIEW';
    const details=`<g><text x="538" y="24" text-anchor="end" letter-spacing="1.7" fill="#c5e4e7" font-size="12">${planLabel}</text></g>`;
    const center=`<g pointer-events="none"><rect x="${mid-72}" y="${cy-17}" width="144" height="34" rx="4" fill="#103b52"/>
      <text x="${mid}" y="${cy+7}" font-size="21" fill="#fbffea" font-weight="700">${n(p.area)} ft²</text></g>`;
    const tool=(!print&&s.sizeMode==='sides')?handle(R,cy,'length')+handle(mid,B,'width',true):'';
    const hose='<path fill="none" stroke="#f4c16a" stroke-width="2" d="M59 263Q38 282 62 291C78 298 100 248 66 259C44 264 57 303 106 306Q139 308 151 321"/>';
    return `<g text-anchor="middle" font-family="ui-monospace, Menlo, monospace">
      <rect width="560" height="326" fill="#12485d"/><rect width="560" height="326" fill="url(#grid)"/>
      ${street}${margins}${house}${details}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c7e4e5" stroke="#e3faff" stroke-width="3"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#grit)"/>
      ${stripes}${w>210&&h>116?center:''}${s.sizeMode==='sides'?dimensions:''}${hose}${sprayer}${!print||s.walk?walk:''}${tool}
    </g>`;
  }
  return {locate,paint};
})();
