'use strict'

// A small paper-cut neighborhood. All coordinates share a 720 × 488 drawing.
function street(yard, depth, finish, bags, prefix = "", printed = false) {
  let seed = 421
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const n = max => Math.floor(random() * max)
  const repeat = (count, fn) => Array.from({length: count}, (_, i) => fn(i)).join('')
  const group = (x, y, a, content) => `<g transform="translate(${x} ${y}) scale(${a})">${content}</g>`
  const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`
  const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
  const ink = '#183e36', teal = '#246154', pine = '#316958', brick = '#ab3724', red = '#d44c23', tangerine = '#ee7528', sun = '#ffc340', butter = '#ffe28d', paper = '#fff4cf'
  const leaves = [brick, red, tangerine, sun, butter]
  const leaf = (x, y, a, color) => `<use href="#${prefix}leaf" transform="translate(${x} ${y}) rotate(${n(360)}) scale(${a})" fill="${color}"/>`
  function bush(x, y, r, color, highlight) {
    return group(x, y, r, path('M-37 0 Q-41 -17 -23 -16 C-25 -31 -5 -38 3 -26 Q19 -35 22 -16 Q42 -17 39 0Z', color) +
      path('M-24 -10q0 -8 6 -7q1 5 -6 7M-19 -7q4 -8 8 -5q0 5 -8 5M-7 -19q-3 -7 3 -7q2 6 -3 7M8 -13q3 -7 8 -6q1 6 -8 6M7 -8q5 -5 8 -2q-2 5 -8 2', highlight))
  }
  function tree(x, y, a, palette, side) {
    const [dark, mid, light] = palette
    const crown = (tx, ty, r, color, tone) =>
      group(tx, ty, r, path('M-92 20 C-129 5 -114 -48 -83 -49 C-83 -82 -53 -102 -22 -91 C-1 -124 51 -93 48 -76 C82 -79 94 -58 88 -35 C128 -23 117 26 91 33 C89 68 54 78 29 72 C3 100 -45 81 -47 64 C-77 73 -104 48 -92 20', color) +
        repeat(20, () => leaf(n(142)-71, n(106)-62, 0.85, tone)))
    return group(x,y,a,`<g transform="scale(${side} 1)">` +
      crown(-10,-223,1.47,dark,mid) + crown(80,-250,.88,mid,light) +
      crown(-65,-175,.87,mid,light) + crown(2,-308,.96,light,mid) +
      path('M-39 2 Q-11 -6 -14 -60 L-18 -102 Q-22 -116 -81 -152 L-77 -156 L-54 -146 L-68 -181 L-63 -182 L-43 -139 L-15 -126 Q-10 -174 -31 -211 L-28 -216 L-9 -190 L-5 -246 L-1 -247 L3 -159 Q49 -185 61 -215 L66 -215 L56 -189 L96 -207 L98 -203 Q34 -173 10 -144 L6 -79 Q36 -113 40 -141 L43 -141 L43 -122 L84 -143 L83 -138 Q37 -113 6 -58 Q6 -2 32 1Z',ink) +
      path('M-6 -8L-4 -91L1 -8M-13 -114L-10 -153L-10 -121L-36 -132M14 -10L2 -29L6 -10',pine) +
      crown(77,-240,.49,light,mid) + crown(-76,-210,.45,light,mid) + '</g>')
  }

  function cottage() {
    const wall = "#ffdaa0", shadow = "#efa962", roof = ink
    const gable = (x, y, a) => group(x,y,a,
      path('M-53 48V-4L0 -50L53 -4V48Z',wall) +
      path('M-54 8L0 -37L54 8V-10L0 -53L-54 -8Z',shadow) +
      path('M-65 0L0 -60L65 0L60 6L0 -46L-60 6Z',paper) +
      path('M-68 0L0 -65L68 0L65 4L0 -54L-65 4Z',roof) +
      circle(0,-13,14,paper)+circle(0,-13,10,teal)+path('M-1 -24H1V-2H-1ZM-11 -14H11V-12H-11Z',paper))
    const window = (x, y) => group(x,y,1,
      path('M-23 -3H23V44H-23Z',paper) + path('M-19 0H19V40H-19Z',teal) +
      path('M-19 32L12 0H19V6L-15 40H-19Z',pine) +
      path('M-2 0H2V40H-2ZM-19 17H19V20H-19Z',paper)+
      path('M-34 -3H-26V41H-34ZM26 -3H34V41H26Z',ink) +
      path('M-26 41H26V46H-26Z',paper))
    return group(410, 261, .75,
      path('M-92 -83V-159H-73V-83ZM-96 -160H-69V-153H-96Z',brick) +
      path('M-125 0V-89H125V0Z',wall) +
      path('M-125 -90H125V-71H-125Z',shadow)+
      repeat(10, i=>path(`M-125 ${-68+i*7}h250v1h-250Z`,shadow)) +
      path('M-142 -82L-102 -141H95L140 -82Z',roof)+
      repeat(6, i=>path(`M${-104-6*i} ${-134+9*i}h${203+12*i}v1h-${203+12*i}Z`,pine)) +
      path('M-141 -82H140V-76H-141Z',paper) +
      gable(0,-106,1.08) +
      window(-77,-63) + window(77,-63) +
      path('M-23 -67H23V0H-23Z',paper)+path('M-18 -63H18V-1H-18Z',brick)+
      circle(0,-44,10,sun) + path('M-2 -55H2V-33H-2ZM-12 -46H12V-42H-12Z',paper)+circle(11,-22,2.3,sun)+
      path('M-40 -69L-30 -81H30L40 -69Z',roof)+path('M-40 -69H40V-65H-40ZM-36 -65H-31V-4H-36ZM31 -65H36V-4H31Z',paper)+
      path('M-40 -4H40V2H45V8H50V14H-50V8H-45V2H-40Z',ink)+path('M-40 -5H40V-2H-40ZM-45 2H45V5H-45ZM-50 9H50V12H-50Z',paper) +
      bush(-116,3,.91,teal,'#9aa849') + bush(-74,8,.65,pine,'#94a852') + bush(111,5,1.1,ink,'#81a15a')+bush(73,9,.72,pine,'#94a852'))
  }

  const pile = (x,y) => group(x,y,[.28,.43,.57][depth],
    path('M-102 2Q-57 -33 -49 -48Q-15 -87 15 -80Q42 -77 81 -28L112 2Z',brick)+
    repeat(129, () => {
      const x=n(199)-100, y= -n(89 - Math.abs(x)*.84)
      return leaf(x,y,1.3,leaves[n(4)])
    }))
  const sack = (x,y,a) => group(x,y,a,
    path('M-35 -93L-29 -102L-19 -97L-8 -103L3 -98L17 -103L29 -97L35 -99L30 0H-28Z','#ecc076') +
    path('M11 -101L18 -98L24 -102L34 -98L30 -1H5Z','#c57d3d') +
    path('M-28 -83L9 -79L9 -76L-28 -80ZM-24 -8L1 -11L4 -5ZM-13 -98L-18 -66L-16 -102Z','#cb883f') +
    `<use href="#${prefix}leaf" transform="translate(-10 -47) scale(1.65)" fill="#944421"/>`)
  const rake = group(655,376,.66,`<g transform="rotate(22)">` +
    path('M-5 -181Q0 -187 5 -181L4 -50H-4Z',ink) + path('M-2 -177H3V-50H-2Z','#efb34c') +
    path('M-6 -89H6V-57L39 -15L-39 -15L-6 -57Z',ink) +
    repeat(12,i=>path(`M${-40+7*i} -3l${1.8-i*.31} -14h3l${-1.8+i*.31} 15Z`,ink)) +
    repeat(9,i=>path(`M${-30+7*i} -22l${15-i*3.5} -20l${-12+i*3.5} 20Z`,pine)) + '</g>')
  const selected = Raking.sections[yard]
  const areas = [
    {x:68,y:280,w:314,h:116,name:'Front left'},
    {x:438,y:280,w:214,h:116,name:'Front right'},
    {x:68,y:16,w:584,h:116,name:'Back'}
  ]
  const box = (x,y,w,h,color,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
  const label = (x,y,title,color) => `<text x="${x}" y="${y}" font-family="system-ui, sans-serif" fill="${color}" font-weight="750" text-anchor="middle" font-size="26">${title}</text>`
  const plot = ({x,y,w,h,name}, i) => {
    const active = selected.includes(i)
    seed = 23 + i
    const spacing = [59,23,14][depth]
    const cols = Math.floor(w/spacing), rows = Math.floor(h/spacing)
    const ground = repeat(cols * rows, j => {
      const px = x + 12 + (w-24) * (j % cols + random()) / cols
      const py = y + 10 + (h-20) * (Math.floor(j/cols) + random()) / rows
      return leaf(Math.round(px), Math.round(py), (.83 + random() * .44).toFixed(2),leaves[n(5)])
    })
    const badge = printed && active ? box(x+w/2-84,y+6,168,42,ink,18) + label(x+w/2,y+36,name,paper) : ''
    return box(x-5,y-5,w+10,h+10,active ? ink : '#92a47a',14) +
      box(x-2,y-2,w+4,h+4,active ? paper : '#bed29a',11) +
      box(x+2,y+2,w-4,h-4,['#97b453','#9fa942','#de7827'][depth],8) +
      repeat(Math.floor(w/15),()=>group(x+10+n(w-20),y+15+n(h-20),.8,path('M0 0L-5 -9L2 -4L4 -13L5 -4L12 -7L7 0Z','#6c8935'))) +
      ground + (active ? (!finish ? pile(x+w*.5,y+h-8) : '') : box(x-2,y-2,w+4,h+4,'#e5e9c2d9',9)) + badge
  }

  const fence = path('M0 186H720V193H0ZM0 211H720V218H0Z','#af843d') +
    repeat(42, i=>path(`M${i*18-8} 225v-43l6 -6l6 6v43Z`,paper))
  const grounds = box(0,0,720,488,'#638745') +
    repeat(110,()=>group(n(720),n(380),1,path('M0 0L-5 -9L2 -4L4 -13L5 -4L12 -7L7 0Z','#94ad59'))) +
    repeat(21, i=>bush(i*38,196,1+n(6)/10,[teal,'#7d943d',pine,'#d8912e'][n(4)],'#9ba347')) + fence +
    repeat(20, i=>bush(42*i,243,.7+n(7)/10,[teal,ink,pine][n(3)],'#8fa047')) +
    box(0,408,720,80,'#425459') + box(0,408,720,31,'#c79e72') +
    repeat(9, i=>box(i*85-10,408,82,23,'#ffe1a4')) +
    repeat(5,i=>box(i*164-20,462,91,5,'#ffebac')) +
    repeat(5,i=>box(390,269+i*28,40,25,'#ffd78c',3))
  const trees = tree(28,268,.78,[brick,red,tangerine],1) + tree(691,266,.85,['#be6528','#ec9126',sun],-1)
  const border = repeat(12,i=>bush(i%2?713:6,302+Math.floor(i/2)*24,.88+n(5)/10,[pine,teal,ink][n(3)],'#8fa047'))
  const street = grounds + trees + cottage() + border + areas.map(plot).join('') + rake
  let placed = ''
  if (bags) {
    const curb = finish === 2
    const area = areas[selected[0]]
    const center = curb ? (bags > 6 ? 360 : selected.includes(0) ? 202 : 548) : area.x + area.w/2
    const width = curb ? (bags > 6 ? 575 : 210) : area.w-12
    const end = curb ? 434 : area.y + area.h - 5
    if (bags <= 16) {
      const scale = Math.min(.59, width / (73*bags))
      placed = repeat(bags, i => sack(center + (i-(bags-1)/2)*73*scale, end, scale))
    } else {
      placed = sack(center-56,end,.59) + box(center-33,end-46,110,42,ink,14) + label(center+22,end-16,'× ' + bags,paper)
    }
  }
  const result = finish ? Raking.plural(bags) + (finish===2 ? ' at curb' : ' on lawn') : 'Piles only'
  const tag = box(183,441,354,46,ink,22) + label(360,474,result,paper)
  return `<svg viewBox="0 0 720 488" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <path id="${prefix}leaf" d="M0 11L-1 5L-9 5L-7 1L-13 -4L-7 -4L-6 -8L-3 -5L0 -14L3 -5L7 -9L7 -5L12 -5L8 1L10 4L1 5L2 11Z"/>
      <filter id="${prefix}tooth" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>${street+placed+tag}
    <rect width="720" height="488" filter="url(#${prefix}tooth)" opacity=".16" style="mix-blend-mode:multiply"/>
  </svg>`
}
