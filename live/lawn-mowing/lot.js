'use strict';

function drawLot(svg, shift) {
  // Ground coordinates follow the two fence lines. Z is height above the lawn.
  // Slide the house and its paths together. Stretch only the grass on either side.
  const project = (u,v,z=0) => {
    const move = shift * Math.max(0,Math.min(v/105,1,(330-v)/111));
    return [341+u*1.04-(v+move)*.97, 13+u*.47+(v+move)*.48-z];
  };
  const arrows = svg.nextElementSibling;
  const points = [project(193,277),project(260,127)].map(([x,y])=>[x+9,y+7]);
  arrows.firstElementChild.setAttribute('d','M142 327H170L'+points[0].join(' ')+'M576 33H542L'+points[1].join(' '));
  points.forEach(([x,y],i)=>{
    arrows.children[i+1].setAttribute('cx', x);
    arrows.children[i+1].setAttribute('cy', y);
  });
  const pts = points => points.map(p=>project(...p).map(n=>n.toFixed(1)).join(',')).join(' ');
  const poly = (points,c,more='') => '<polygon points="'+pts(points)+'" fill="'+c+'" '+more+'/>';
  const path = (points,c,w=1) => '<polyline points="'+pts(points)+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
  const plane = (u,v,w,d,z,c) => poly([[u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z]],c);
  const box = (u,v,w,d,h,top,front,side,z=0) =>
    poly([[u,v+d,z],[u+w,v+d,z],[u+w,v+d,z+h],[u,v+d,z+h]],front)+
    poly([[u+w,v,z],[u+w,v+d,z],[u+w,v+d,z+h],[u+w,v,z+h]],side)+
    plane(u,v,w,d,z+h,top);
  const group = (u,v,z,inner,scale=1) => '<g transform="translate('+project(u,v,z).join(' ')+') scale('+scale+')">'+inner+'</g>';
  const dot = (x,y,r,c) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  let seed=61;
  const dice = () => (seed = seed*16807 % 2147483647)/2147483647;
  function bush(u,v,size,flowers=false) {
    const c = ['#216145','#307847','#579237','#adbd39'];
    return group(u,v,0,'<ellipse rx="15" ry="6" cx="4" cy="0" fill="#254f3780"/>'+
      dot(0,-5,11,c[0])+dot(5,-4,7,c[1])+dot(-5,-7,8,c[2])+dot(0,-12,5,c[2])+dot(-4,-14,3,c[3])+
      (flowers ? repeat(8,i=>dot(dice()*18-9,dice()*11-14,1.8,i%2?'#ffc148':'#ff623f')) : ''),size);
  }
  function tree(u,v,size) {
    const crown = [[0,0,32],[-24,4,14],[19,0,20],[-9,-22,22],[16,-16,14],[-18,14,13],[9,14,19]];
    return group(u,v,0,'<ellipse cx="30" cy="3" rx="52" ry="19" transform="rotate(12)" fill="#19493857"/>'+
      '<path d="M-5 1L-3 -50L3 -50L5 1Z" fill="#74462d"/><path d="M-4 0L-3 -39L-1 -39L-1 1Z" fill="#c0824b"/>'+
      '<path d="M1 -18l-18 -22m18 25l15 -24" stroke="#603e2c" stroke-width="4"/>'+
      crown.map(([x,y,r])=>dot(x,y-50,r,'#155841')).join('')+
      crown.map(([x,y,r])=>dot(x-4,y-55,r*.9,'#277343')).join('')+
      crown.map(([x,y,r])=>dot(x-9,y-58,r*.74,'#4a963d')).join('')+
      crown.map(([x,y,r])=>dot(x-12,y-63,r*.5,'#81b339')).join('')+
      repeat(32,()=>dot(Math.round(dice()*44-32),Math.round(dice()*36-82),Math.round(1+dice()*3),dice()>.7?'#bdd345':'#9dc647')),size);
  }
  const fence = repeat(34,i=>box(i*10,0,9,3,13,'#ffedbe','#d89f62','#ac7c55'))+
    repeat(29,i=>box(0,i*10,3,9,13,'#ffedbe','#d89f62','#ad7354'))+
    repeat(9,i=>box(i*40,0,4,4,16,'#fff6ce','#a97252','#845339'))+
    repeat(8,i=>box(0,i*40,4,4,16,'#fff6ce','#a97252','#845339'));
  const roof=(u,v,w,d,z,h) => {
    const mid=v+d/2;
    return poly([[u+w,v,z],[u+w,mid,z+h],[u+w,v+d,z]],'#cec7a1')+
      poly([[u-4,v-5,z],[u+w+4,v-5,z],[u+w+4,mid,z+h],[u-4,mid,z+h]],'#213f43')+
      poly([[u-5,mid,z+h],[u+w+5,mid,z+h],[u+w+5,v+d+5,z],[u-5,v+d+5,z]],'#426368')+
      repeat(10,i=>path([[u-5,mid+(d/2+5)*i/10,z+h-h*i/10],[u+w+5,mid+(d/2+5)*i/10,z+h-h*i/10]],'#295057',1.3))+
      repeat(13,i=>path([[u-5+(w+10)*i/13,mid,z+h],[u-5+(w+10)*i/13,v+d+5,z]],'#56797a',.9))+
      path([[u+w+5,v-5,z],[u+w+5,mid,z+h],[u+w+5,v+d+5,z],[u-5,v+d+5,z]],'#193e40',4)+
      path([[u+w+5,v-5,z+2],[u+w+5,mid,z+h+2],[u+w+5,v+d+5,z+2],[u-5,v+d+5,z+2]],'#74928b',2)+
      path([[u-5,mid,z+h+1],[u+w+5,mid,z+h+1]],'#8ba298',3);
  };
  const windowAt = (u,v,side) => side ?
    box(u,v,1,15,20,'#fff2c9','#a39874','#fff2c9',8)+box(u+1,v+2,.6,11,16,'#233736','#273d42','#29414a',10)+
    path([[u+2,v+7,10],[u+2,v+7,26]],'#eedfac',1.3)+path([[u+2,v+2,18],[u+2,v+13,18]],'#eedfac',1.3) :
    box(u,v,16,1.5,20,'#fff8d4','#fff8de','#ad9167',8)+box(u+2,v+1.5,12,1,16,'#384140','#396168','#444',10)+
    path([[u+8,v+3,10],[u+8,v+3,26]],'#fff8db',1.5)+path([[u+2,v+3,18],[u+14,v+3,18]],'#fff8db',1.5);
  const house =
    poly([[35,129],[176,104],[231,147],[217,195],[174,215],[106,246],[35,226]],'#214c3957')+
    box(45,110,128,78,43,'#fff6d8','#ffefc7','#cec7a1')+
    repeat(11,i=>path([[45,188,i*3.7],[173,188,i*3.7],[173,110,i*3.7]],'#99835f70',.72))+
    [118,142,166].map(v=>windowAt(173,v,true)).join('')+
    windowAt(142,188,false)+windowAt(98,188,false)+
    box(120,188,17,2,29,'#fdeaac','#23443b','#193e39')+box(122,190,13,.5,27,'#fffeda','#dc5433','#a7412c')+
    box(124,191,9,1,9,'#ffdd8f','#193e39','#ffdd8f',15)+
    group(124,192,11,dot(0,0,1.1,'#f6edaf'))+
    roof(45,110,128,78,43,29)+
    box(57,126,14,12,22,'#eb8a58','#c65336','#953e30',56)+
    box(55,124,18,16,4,'#f5b478','#a1442f','#752e29',78)+plane(59,128,10,8,82,'#74352e')+
    box(30,149,61,69,33,'#fff2c1','#fff2c1','#cec7a1')+
    box(35,218,51,1,27,'#947855','#567677','#315659')+
    repeat(5,i=>box(37,219,47,.5,4,'#fbf5e8','#c7d8c5','#e9e4b5',1+i*5))+
    repeat(5,i=>box(38+9*i,220,7,.5,3,'#487077','#384d50','#334646',21))+
    roof(30,149,61,69,33,21)+
    box(115,191,25,9,4,'#fff1c7','#c9986b','#a27651')+
    repeat(5,i=>bush(144+7*i,196,.57,true))+repeat(5,i=>bush(178,183-i*10,.7,i%2))+
    bush(101,193,.9,true)+bush(111,196,.55);
  const patio = plane(48,34,91,72,0,'#c98d4e')+
    repeat(12,i=>plane(48,34+i*6,91,5,0,'#e1aa71'))+
    box(75,55,25,28,7,'#f6dfac','#ad7d4f','#945c45')+
    box(87,69,2,2,22,'#fff0d2','#745445','#563736')+
    repeat(8,i=>{
      const point=t=>[88+26*Math.cos(t*Math.PI/4),69+26*Math.sin(t*Math.PI/4),23];
      return poly([[88,69,35],point(i),point(i+1)],i%2?'#fcf1c9':'#fa6940');
    });
  const mower =
    '<ellipse rx="17" ry="6" cx="5" cy="3" fill="#1b472b80"/>'+
    '<path d="M5 0L27 -9L24 -13L14 -16L-3 -5" stroke="#29372e" stroke-width="2.2" fill="none"/>'+
    '<path d="M-13 -3L2 -9L12 -4L-2 5L-13 2Z" fill="#a63425"/>'+
    '<path d="M-14 -4L2 -11L12 -6L-2 1Z" fill="#ff4c28"/>'+
    '<path d="M-6 -8L1 -11L6 -9L6 -6L0 -3L-6 -5Z" fill="#293c38"/>'+
    dot(-10,2,3,'#213836')+dot(2,3,3,'#213836')+dot(10,-2,3,'#213836')+
    dot(-10,2,1,'#fff1cc')+dot(2,3,1,'#fff1cc')+dot(10,-2,1,'#fff1cc');
  svg.innerHTML =
    '<defs><filter id="shadow" x="-25%" y="-35%" width="150%" height="180%"><feGaussianBlur stdDeviation="9"/></filter></defs>'+
    plane(0,0,340,349,0,'#a06538').replace('/>',' filter="url(#shadow)" opacity=".32" transform="translate(4 18)"/>')+
    box(0,0,340,348,8,'#6a9841','#aa773d','#755332',-9)+
    fence+
    ['back','front'].map((key,i)=>{
      const start=i?187:3, d=i?143:184;
      return '<g class="zone" data-zone="'+key+'" data-tap="'+key+'">'+
        plane(3,start,337,d,0,'#b4d95a')+
        '<g class="stripes"><g id="'+key+'Stripes"></g>'+
        '<g class="trimLine">'+
        path(i?[[93,326],[335,326],[335,189]]:[[335,186],[335,6],[6,6],[6,107]],'#417739',5)+
        path(i?[[93,324],[333,324],[333,189]]:[[333,186],[333,8],[8,8],[8,107]],'#eef583',2)+
        '</g>'+
        repeat(220,()=>group(5+dice()*330,start+dice()*d,0,'<path d="M-1 0l-1 -2M1 0l1 -1" stroke="#4a872d66" stroke-width="1"/>'))+
        '</g></g>';
    }).join('')+
    path([[6,187],[336,187]],'#fff5b7',1.4).replace('/>',' stroke-dasharray="4 7"/>')+
    plane(4,327,336,4,0,'#4a7b36')+
    box(0,330,340,18,3,'#ede4ca','#baab92','#958e78',-4)+
    repeat(17,i=>path([[i*20,330],[i*20,348]],'#c4b9a6',1))+
    plane(31,217,60,114,0,'#e2d9bf')+
    repeat(4,i=>path([[31,217+i*27],[91,217+i*27]],'#c3b598'))+
    path([[61,217],[61,330]],'#c3b598')+
    plane(90,202,44,12,0,'#f3ead4')+plane(119,190,15,16,0,'#f3ead4')+
    repeat(13,i=>bush(i*24+15,14,.8+dice()*.4,i%3===0))+
    tree(173,22,.82)+tree(42,62,.85)+patio+
    tree(303,62,1.14)+tree(326,108,.64)+
    '<g id="backMower">'+group(243,125,0,mower,1.08)+'</g>'+
    house+tree(17,266,.83)+
    '<g id="frontMower">'+group(290,210,0,mower,1.4)+'</g>'+
    box(95,318,3,3,17,'#f9dcc2','#936246','#85533a')+
    box(92,314,10,8,6,'#38534e','#203e39','#264c44',17)+
    box(102,318,1,2,8,'#ffb654','#ed5632','#f85928',21)+
    bush(104,322,.6,true)+
    repeat(8,i=>bush(324,188+i*16,.8,i%3===0))+
    tree(312,287,.99)+
    '<g id="pavingClippings">'+
    repeat(85,()=>group(dice()*330+5,331+dice()*12,0,'<path d="M-3 1l5 -2m-1 3l3 -2" stroke="#708c31" stroke-width="2"/>'))+
    '</g><g id="curbBags">'+
    group(26,335,0,
      '<ellipse rx="12" ry="5" fill="#354a4260"/>'+
      '<path d="M-8 0q-4 -8 6 -18l-3 -5h9l-3 5q10 9 7 18q-7 5 -16 0Z" fill="#233e38"/>'+
      '<path d="M-4 -2Q-7 -8 -1 -16" stroke="#608073" stroke-width="3" fill="none"/>'+
      '<path d="M-3 -18h6" stroke="#ffb654" stroke-width="2"/>',1.5)+
    '</g>'+
    poly([[3,3],[340,3],[340,187],[174,187],[174,110],[34,110],[34,187],[3,187]],'transparent','data-tap="back"')+
    poly([[96,187],[340,187],[340,329],[96,329]],'transparent','data-tap="front"');
  return (key,area,width)=>{
    const stripes=document.getElementById(key+'Stripes');
    const count=Math.max(4,Math.min(30,Math.round(12*Math.sqrt(area/(key==='front'?2000:3000))*30/width)));
    if (stripes.childElementCount===count) return;
    const step=336/count;
    const [start,d]=key==='front'?[187,143]:[3,184];
    stripes.innerHTML=repeat(count,n=>plane(4+n*step,start,step/2,d,0,'#8bc844'));
  };
}
