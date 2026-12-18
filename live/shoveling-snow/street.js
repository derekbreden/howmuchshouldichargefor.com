function neighborhood() {
  const fir = (x, y, s, hue) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-6 0V-60H6V0" fill="#263a66"/>
    ${[0, 1, 2].map((i) => `<g transform="translate(0 ${-28 * i}) scale(${1 - i * 0.16})"><path fill="${hue}" d="M0 -98L-47 -20Q-12 -10 0 -14Q28 -10 47 -22Z"/><path d="M0 -98L-38 -34L-19 -39L-20 -32L2 -43L25 -36L22 -43L39 -33Z" fill="#c5edff"/><path d="M0 -98L2 -43L25 -36L22 -43L39 -33Z" fill="#8aa9e5"/></g>`).join('')}
  </g>`
  let seed = 33
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const snowflakes = (n) =>
    Array.from(
      { length: n },
      () =>
        `<circle cx="${(600 * random()).toFixed(1)}" cy="${(304 * random()).toFixed(1)}" r="${(random() ** 3 * 2.4 + 0.6).toFixed(1)}" fill="#fff" opacity="${(0.4 + random() * 0.6).toFixed(1)}"/>`,
    ).join('')
  const window = (
    x,
    y,
    w,
    h,
  ) => `<g transform="translate(${x} ${y})"><rect x="-4" y="-5" width="${w + 8}" height="${h + 10}" rx="1" fill="#142450"/>
    <rect width="${w}" height="${h}" fill="url(#lit)"/><path stroke="#8e5339" stroke-width="3" d="M${w / 2} 0v${h}M0 ${h / 2}h${w}"/>
    <rect x="-8" y="${h + 2}" rx="3" width="${w + 16}" height="6" fill="#e0f2ff"/></g>`
  return `<defs>
  <linearGradient id="evening" x2="0" y2="1"><stop stop-color="#14204b"/><stop offset=".62" stop-color="#536fba"/><stop offset="1" stop-color="#fbacc3"/></linearGradient>
  <linearGradient id="lit" x2="0" y2="1"><stop stop-color="#fff5a9"/><stop offset="1" stop-color="#ff9642"/></linearGradient>
  <linearGradient id="yard" x2="0" y2="1"><stop stop-color="#e3f5ff"/><stop offset="1" stop-color="#9ebcec"/></linearGradient>
  <linearGradient id="road" x2=".3" y2="1"><stop stop-color="#7388bc"/><stop offset="1" stop-color="#455783"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="#fff6a0" stop-opacity=".9"/><stop offset="1" stop-color="#ff9420" stop-opacity="0"/></radialGradient>
  <pattern id="siding" width="12" height="11" patternUnits="userSpaceOnUse"><rect width="12" height="11" fill="#a2463b"/><path stroke="#7c3737" stroke-width="2" d="M0 0H12"/></pattern>
  </defs>
  <rect width="600" height="224" fill="url(#evening)"/>
  <circle cx="482" cy="53" r="44" fill="url(#glow)" opacity=".6"/><circle cx="482" cy="53" r="23" fill="#ffedba"/>
  ${snowflakes(106)}
  <path d="M0 160Q109 112 228 170T600 143V240H0Z" fill="#455991"/>
  ${Array.from({ length: 17 }, (_, i) => fir(i * 40, 221, 0.3 + random() * 0.44, '#344d82')).join('')}
  <path fill="url(#yard)" d="M0 202Q82 192 170 203Q300 198 425 209Q538 193 600 202V650H0Z"/>
  ${fir(536, 219, 1.12, '#233866')}${fir(50, 224, 1.29, '#213456')}
  <g transform="translate(-54 0)"><rect x="136" y="47" width="30" height="83" fill="#903b38"/><rect x="130" y="45" width="42" height="8" rx="3" fill="#e3f6ff"/>
  <path fill="url(#siding)" d="M103 214V122L211 43L334 131V214Z"/>
  <path fill="#222848" d="M74 137L210 38L326 120L320 142L210 66L99 148Z"/>
  <path fill="#dff5ff" stroke="#dff5ff" stroke-linejoin="round" stroke-linecap="round" stroke-width="10" d="M75 133L211 32L350 127L325 127L211 45L88 135Z"/>
  ${window(193, 95, 35, 32)}${window(131, 158, 46, 38)}
  <rect x="202" y="148" width="44" height="67" fill="#4e2535"/><rect x="207" y="151" width="34" height="63" fill="#1a405e"/><rect x="214" y="159" width="20" height="21" fill="url(#lit)"/><circle cx="233" cy="191" r="3" fill="#ffc967"/>
  <path d="M193 214h61" stroke="#6b6393" stroke-width="6"/>
  </g><rect x="265" y="125" width="195" height="91" fill="url(#siding)"/><path fill="#233664" d="M249 138L285 90H456L491 138Z"/>
  <path fill="#aecbf1" d="M253 128L283 83H458L487 128Z"/>
  <path fill="#e1f4ff" d="M249 125L282 77H460L472 96L361 100L330 117Z"/>
  <rect x="245" y="120" width="247" height="12" fill="#f2f9ff" rx="6"/>
  <rect x="290" y="147" width="157" height="69" fill="#243157"/><rect x="296" y="152" width="145" height="63" fill="#66739b"/>
  <path d="M296 178H441M296 191H441M296 204H441" fill="none" stroke="#45537d" stroke-width="3"/>
  ${[0, 1, 2, 3].map((i) => `<rect x="${305 + i * 34}" y="159" width="25" height="11" fill="url(#lit)"/>`).join('')}
  ${[134, 274, 457].map((x) => `<circle cx="${x}" cy="159" r="27" fill="url(#glow)"/><rect x="${x - 4}" y="151" width="8" height="14" rx="3" fill="#ffec98"/>`).join('')}
  <path d="M0 225Q121 196 194 220L172 230Q112 214 0 243M517 227Q528 189 600 228V245Z" fill="#94afd9"/>
  ${fir(56, 245, 0.67, '#192e54')}${fir(549, 244, 0.67, '#1a315b')}${fir(587, 250, 1.36, '#19335c')}
  <g id="surface"></g>`
}
// The walk meets the near lane above the street sidewalk, even on a one-row drive.
function lot(wide, long, lane, position = 0) {
  const start = 214
  const row = 40 + 186 / long
  const curb = start + row * long
  const sidewalk = curb - 104
  const column = 88
  const left = 379 - (column * wide) / 2
  const right = left + column * wide
  const selected = lane ? Math.min(position, wide - 1) : 0
  const from = left + selected * column
  const end = lane ? from + column : right
  const spaces = Array.from({ length: long * wide }, (_, i) => {
    const col = i % wide
    const index = Math.floor(i / wide)
    return {
      x: left + column * (col + 0.5),
      y: start + (index + 0.5) * row,
      cleared: !lane || col === selected,
    }
  })
  return { start, row, curb, sidewalk, column, left, right, from, end, spaces }
}
function surfaces(s) {
  const {
    start,
    curb,
    row,
    left,
    right,
    from,
    end,
    spaces,
    sidewalk: y,
  } = lot(s.wide, s.long, s.lane, s.position)
  const edge = s.driveway ? end : from
  const height = curb + 44
  const snow = '#effaff'
  const lane = (d, active, key) =>
    '<path data-area="' +
    key +
    '" fill="' +
    (active ? 'url(#road)' : snow) +
    '" stroke="' +
    (active ? '#fff' : '#6c91be') +
    '" stroke-width="3" stroke-dasharray="' +
    (active ? 'none' : '8 6') +
    '" d="' +
    d +
    '"/>'
  const car = (x, y) => {
    const h = Math.min(row - 13, 91)
    const tint = '#c7e4ff'
    return `<g transform="translate(${x} ${y}) scale(${h / 90})" fill="none" stroke="${tint}" stroke-width="3" opacity=".66">
      <rect x="-21" y="-41" width="42" height="82" rx="11" stroke-dasharray="9 4"/>
      <path d="M-18 -22Q0 -29 18 -22L14 -11Q0 -14 -14 -11Z M-14 15Q0 18 14 15L17 25Q0 30 -17 25Z M-18 -14L-14 -7V12L-18 18Z M18 -14L14 -7V12L18 18Z" fill="${tint}" stroke="none"/>
      <path stroke="${tint}" stroke-width="5" d="M-19 -9h-9M19 -9h9"/>
    </g>`
  }
  const mark = (x, cy, on, key) => `<g data-area="${key}" transform="translate(${x},${cy})">
    <circle r="18" fill="${on ? '#ffce60' : '#24416f'}" stroke="white" stroke-width="2"/>
    <path d="${on ? 'M-8 0l6 6 11-13' : 'M-8 0h16M0 -8V8'}" stroke="${on ? '#14204b' : '#fff'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`
  const drift = (
    x,
    side,
  ) => `<g transform="translate(${x} ${curb}) scale(${side} 1)"><path d="M0 0Q2 -26 26 -23Q55 -57 83 -17Q99 -14 101 0" fill="#b0c9ee"/>
    <path d="M0 0Q2 -28 26 -26Q58 -63 83 -21Q49 -33 41 -15Q22 -20 0 0" fill="#fff"/></g>`
  const posts = [30, 570]
    .map(
      (x) =>
        `<g transform="translate(${x} ${y - 12})"><ellipse rx="18" ry="6" fill="#8daee0"/><rect x="-4" y="-29" width="8" height="29" fill="#754557"/><path fill="#d84e3d" d="M-15 -21V-37H15V-21Z"/><path fill="#fff" d="M-17 -34Q-15 -45 9 -41Q16 -41 17 -34Z"/></g>`,
    )
    .join('')
  const trail = [...Array(5)]
    .map(
      (_, i) =>
        `<ellipse transform="translate(${i < 2 ? 163 + 12 * i : 188 + ((i - 2) * (left - 205)) / 2} ${i < 2 ? 225 + i * 19 : 263 + (i % 2) * 10}) rotate(${i < 2 ? 0 : 90})" rx="4" ry="8" fill="#c7dfff"/>`,
    )
    .join('')
  const drive = `M${left} ${start}H${right}V${curb}H${left}Z`
  const front = `M147 216H193V245H${from + 1}V291H180Q147 291 147 258Z`
  const crossing = `M26 ${y}H574V${y + 48}H26Z`
  const stripes =
    Array.from({ length: s.long - 1 }, (_, i) => `M${left} ${start + (i + 1) * row}H${right}`).join('') +
    Array.from({ length: s.wide - 1 }, (_, i) => `M${left + (i + 1) * 88} ${start}V${curb}`).join('')
  const road = `<rect y="${curb}" width="600" height="44" fill="#222f55"/><path stroke="#91a5bf" stroke-width="4" stroke-dasharray="45 20" d="M0 ${curb + 28}h600"/>`
  const whole = edge === right && from === left ? '' : lane(drive, false, 'driveway')
  const width = edge - from
  const mound = (x, w) =>
    `<path d="M${x} ${curb}q0 -23 ${w / 3} -26q${w / 3} -27 ${(2 * w) / 3} 26Z" fill="#fff" stroke="#94b2d9" stroke-width="3"/>`
  const banks =
    s.bank && s.driveway
      ? (from === left ? drift(left, -1) : mound(left, from - left)) +
        (edge === right ? drift(edge, 1) : mound(edge, right - edge))
      : ''
  const post = Array.from({ length: 10 }, (_, i) => `M-7 ${-i * 5}h${i % 3 ? 5 : 11}`).join('')
  return {
    height,
    art: `
  <rect y="246" width="600" height="${curb - 246}" fill="url(#yard)"/>
  ${road}${posts}
  <g transform="translate(74 ${y - 22})"><rect x="-8" width="16" height="53" y="-49" rx="2" fill="#ef8e40"/><path stroke="#42273d" stroke-width="2" d="${post}"/>
  <path d="M-52 7Q-37 0 -14 ${-s.depth * 2.5}Q6 ${-s.depth * 2.5 - 6} 48 7" fill="#f8ffff"/></g>
  ${whole}
  ${lane(crossing, s.sidewalk, 'sidewalk')}
  <g class="ink"><path d="${Array.from({ length: 10 }, (_, i) => `M${55 + i * 54} ${y + 2}v44`).join('')}" stroke="#96b1d1" stroke-width="2" opacity=".62"/></g>
  ${width ? lane(`M${from} ${start}H${edge}V${curb}H${from}Z`, true, 'driveway') : ''}
  ${lane(front, s.walk, 'walk')}
  <g class="ink">${s.driveway && s.walk ? `<rect x="${from - 3}" y="247" width="7" height="42" fill="#607ba7"/>` : ''}
  ${s.sidewalk && width ? `<path stroke="#546c98" stroke-width="6" d="M${from} ${y + 2}v44M${edge} ${y + 2}v44"/>` : ''}
  ${s.walk ? trail : ''}
  <path d="${stripes}" stroke="#a0b9db" stroke-width="2" stroke-dasharray="8 7"/>
  ${spaces.map((p) => (!s.driveway || !p.cleared ? '' : car(p.x, p.y))).join('')}
  </g>
  ${width ? `<path stroke="#475982" stroke-width="4" d="M${from + 2} ${curb}H${edge - 2}" />` : ''}
  ${Array.from({ length: s.wide }, (_, i) => `<rect data-area="driveway" data-position="${i}" x="${left + i * 88}" y="${start}" width="88" height="${curb - start}" fill="transparent"/>`).join('')}
  ${mark(116, 266, s.walk, 'walk')}
  ${mark(103, y + 24, s.sidewalk, 'sidewalk')}
  <path d="M27 ${y - 8}H${left}V${y + 54}H27ZM${right} ${y - 8}H574V${y + 54}H${right}Z" fill="transparent" data-area="sidewalk"/>
  <path d="M91 241H146V216H193V238H${from}V299H91Z" fill="transparent" data-area="walk"/>
  <g data-area="bank">${banks}</g>
  `,
  }
}
if (typeof module === 'object') module.exports = { lot, surfaces }
