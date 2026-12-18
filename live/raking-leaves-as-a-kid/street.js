'use strict'

// A small paper-cut neighborhood. All coordinates share a 720 × 436 drawing.
function street(yard, depth, finish, bags) {
  let seed = 421 + yard
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const n = max => Math.floor(random() * max)
  const repeat = (count, fn) => Array.from({length: count}, (_, i) => fn(i)).join('')
  const group = (x, y, a, content) => `<g transform="translate(${x} ${y}) scale(${a})">${content}</g>`
  const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`
  const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
  const ink = '#183e36', teal = '#246154', pine = '#316958', brick = '#ab3724', red = '#d44c23', tangerine = '#ee7528', sun = '#ffc340', butter = '#ffe28d', paper = '#fff4cf'
  const leaves = [brick, red, tangerine, sun, butter]
  const leaf = (x, y, a, color) => `<use href="#leaf" transform="translate(${x} ${y}) rotate(${n(360)}) scale(${a})" fill="${color}"/>`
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
    const wall = ['#88bc9d', '#ffdaa0', '#d76036'][yard]
    const shadow = ['#528470', '#efa962', '#a63e20'][yard]
    const roof = [brick,ink,'#234a49'][yard]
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
    return group(372, 232, [0.83,1,0.92][yard],
      path('M-92 -83V-159H-73V-83ZM-96 -160H-69V-153H-96Z',brick) +
      path('M-125 0V-89H125V0Z',wall) +
      path('M-125 -90H125V-71H-125Z',shadow)+
      repeat(10, i=>path(`M-125 ${-68+i*7}h250v1h-250Z`,shadow)) +
      path('M-142 -82L-102 -141H95L140 -82Z',roof)+
      repeat(6, i=>path(`M${-104-6*i} ${-134+9*i}h${203+12*i}v1h-${203+12*i}Z`,pine)) +
      path('M-141 -82H140V-76H-141Z',paper) +
      (yard===2 ? gable(-73,-115,.81) + gable(74,-115,.81) : '') +
      (yard===0 ? gable(0,-93,1.24) : gable(0,-106,1.08)) +
      window(-77,-63) + window(77,-63) +
      path('M-23 -67H23V0H-23Z',paper)+path('M-18 -63H18V-1H-18Z',yard===2 ? teal:brick)+
      circle(0,-44,10,sun) + path('M-2 -55H2V-33H-2ZM-12 -46H12V-42H-12Z',paper)+circle(11,-22,2.3,sun)+
      path('M-40 -69L-30 -81H30L40 -69Z',roof)+path('M-40 -69H40V-65H-40ZM-36 -65H-31V-4H-36ZM31 -65H36V-4H31Z',paper)+
      path('M-40 -4H40V2H45V8H50V14H-50V8H-45V2H-40Z',ink)+path('M-40 -5H40V-2H-40ZM-45 2H45V5H-45ZM-50 9H50V12H-50Z',paper) +
      bush(-116,3,.91,teal,'#9aa849') + bush(-74,8,.65,pine,'#94a852') + bush(111,5,1.1,ink,'#81a15a')+bush(73,9,.72,pine,'#94a852'))
  }

  const sky = path('M0 0H720V245H0Z','#99d2ce') +
    circle(491,77,45,'#ffeb9d') +
    path('M169 76Q179 64 201 65Q211 35 241 48Q267 24 285 57Q311 51 329 76ZM465 105Q474 92 492 97Q500 79 523 84Q536 69 551 91Q569 91 581 105Z',paper) +
    repeat(4, i => group(326+29*i,22 + [8,0,4,17][i],.65,path('M-16 0Q-8 -3 0 6Q7 -2 15 1Q6 2 0 12Q-6 3 -16 0',ink)))+
    path('M0 174Q119 81 322 166Q524 119 720 111V231H0Z','#71a483') +
    repeat(23, i=>bush(i*35,215,1.5+n(13)/10,[teal,'#7d943d',pine,'#d8912e'][n(4)],'#9ba347')) +
    path('M0 188H720V194H0ZM0 210H720V216H0Z','#cca46a') +
    repeat(51, i=>path(`M${i*15-8} 226v-43l5 -6l5 6v43Z`,paper)) +
    repeat(17, i=>bush(45*i,233,.6+n(6)/10,[teal,ink,pine][n(3)],'#8fa047'))

  const grass = path('M0 224Q234 234 435 224T720 225V436H0Z','#91ac4e') +
    path('M0 244Q74 199 353 234T720 233V257Q388 221 0 263ZM0 378Q240 325 720 367V436H0Z','#7e9a45') +
    path('M0 279Q195 221 295 282Q155 306 0 349ZM720 220Q592 229 504 290Q651 265 720 307Z','#638745') +
    path('M352 239C371 286 598 257 342 327Q218 363 243 436H417Q376 376 470 327C580 279 456 266 392 239Z','#f5d292') +
    path('M377 257L425 250L429 253L382 260ZM442 278L484 269L487 273L448 282ZM446 291L503 304L502 309L442 294ZM403 310L455 331L450 335L398 313ZM350 325L397 370L392 372L344 327ZM291 352L390 405L391 409L288 356Z','#ce9250') +
    repeat(92,()=>group(n(720),238+n(200),.5+n(7)/12,path('M0 0L-5 -9L2 -4L4 -13L5 -4L12 -7L7 0Z',n(2)?'#638141':'#afbe5c')))
  const trees = tree([142,106,60][yard],279,1.11,[brick,red,tangerine],1) + tree([583,620,657][yard],273,1.04,['#be6528','#ec9126',sun],-1)
  const groundLeaves = repeat([26,144,398][depth],() => {
    const x=n(720), y=246+n(193)
    return leaf(x,y,((y-155)/227).toFixed(2),leaves[n(5)])
  })
  const pile = group(510,363,[.66,.87,1.11][depth],
    path('M-102 2Q-57 -33 -49 -48Q-15 -87 15 -80Q42 -77 81 -28L112 2Z',brick)+
    repeat(129, () => {
      const x=n(199)-100, y= -n(89 - Math.abs(x)*.84)
      return leaf(x,y,1.3,leaves[n(4)])
    }))
  const sack = (x,y) => group(x,y,1,
    path('M-35 -93L-29 -102L-19 -97L-8 -103L3 -98L17 -103L29 -97L35 -99L30 0H-28Z','#ecc076') +
    path('M11 -101L18 -98L24 -102L34 -98L30 -1H5Z','#c57d3d') +
    path('M-28 -83L9 -79L9 -76L-28 -80ZM-24 -8L1 -11L4 -5ZM-13 -98L-18 -66L-16 -102Z','#cb883f') +
    '<use href="#leaf" transform="translate(-10 -47) scale(1.65)" fill="#944421"/>')
  const rake = group(580,365,1,`<g transform="rotate(22)">` +
    path('M-5 -181Q0 -187 5 -181L4 -50H-4Z',ink) + path('M-2 -177H3V-50H-2Z','#efb34c') +
    path('M-6 -89H6V-57L39 -15L-39 -15L-6 -57Z',ink) +
    repeat(12,i=>path(`M${-40+7*i} -3l${1.8-i*.31} -14h3l${-1.8+i*.31} 15Z`,ink)) +
    repeat(9,i=>path(`M${-30+7*i} -22l${15-i*3.5} -20l${-12+i*3.5} 20Z`,pine)) + '</g>')
  const actions = (finish ? repeat(Math.min(bags,3), i => sack((finish === 1 ? 432 : 495)+i*43,327+12*i)) : pile) + rake
  const floating = repeat(7, i => `<g class="breeze" style="animation-delay:-${i*.62}s">`+leaf(73+n(560),27+n(195),.83,leaves[n(4)])+'</g>')
  return `<svg viewBox="0 0 720 436" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <path id="leaf" d="M0 11L-1 5L-9 5L-7 1L-13 -4L-7 -4L-6 -8L-3 -5L0 -14L3 -5L7 -9L7 -5L12 -5L8 1L10 4L1 5L2 11Z"/>
      <filter id="tooth" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>${sky+grass+cottage()+trees+groundLeaves+actions+floating}
    <rect width="720" height="436" filter="url(#tooth)" opacity=".16" style="mix-blend-mode:multiply"/>
  </svg>`
}
