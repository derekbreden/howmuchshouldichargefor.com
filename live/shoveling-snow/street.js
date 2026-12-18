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
  <rect width="600" height="233" fill="url(#evening)"/>
  <circle cx="482" cy="53" r="44" fill="url(#glow)" opacity=".6"/><circle cx="482" cy="53" r="23" fill="#ffedba"/>
  ${snowflakes(106)}
  <path d="M0 160Q109 112 228 170T600 143V240H0Z" fill="#455991"/>
  ${Array.from({ length: 17 }, (_, i) => fir(i * 40, 221, 0.3 + random() * 0.44, '#344d82')).join('')}
  <path fill="url(#yard)" d="M0 202Q82 192 170 203Q300 198 425 209Q538 193 600 202V380H0Z"/>
  ${fir(536, 219, 1.12, '#233866')}${fir(50, 224, 1.29, '#213456')}
  <rect x="136" y="47" width="30" height="83" fill="#903b38"/><rect x="130" y="45" width="42" height="8" rx="3" fill="#e3f6ff"/>
  <path fill="url(#siding)" d="M103 214V122L211 43L334 131V214Z"/>
  <path fill="#222848" d="M74 137L210 38L326 120L320 142L210 66L99 148Z"/>
  <path fill="#dff5ff" stroke="#dff5ff" stroke-linejoin="round" stroke-linecap="round" stroke-width="10" d="M75 133L211 32L350 127L325 127L211 45L88 135Z"/>
  ${window(193, 95, 35, 32)}${window(131, 158, 46, 38)}
  <rect x="202" y="148" width="44" height="67" fill="#4e2535"/><rect x="207" y="151" width="34" height="63" fill="#1a405e"/><rect x="214" y="159" width="20" height="21" fill="url(#lit)"/><circle cx="233" cy="191" r="3" fill="#ffc967"/>
  <path d="M193 214h61" stroke="#6b6393" stroke-width="6"/>
  <rect x="273" y="125" width="195" height="91" fill="url(#siding)"/><path fill="#233664" d="M249 138L285 90H456L491 138Z"/>
  <path fill="#aecbf1" d="M253 128L283 83H458L487 128Z"/>
  <path fill="#e1f4ff" d="M249 125L282 77H460L472 96L361 100L330 117Z"/>
  <rect x="245" y="120" width="247" height="12" fill="#f2f9ff" rx="6"/>
  <rect x="290" y="147" width="157" height="69" fill="#243157"/><rect x="296" y="152" width="145" height="63" fill="#66739b"/>
  <path d="M296 178H441M296 191H441M296 204H441" fill="none" stroke="#45537d" stroke-width="3"/>
  ${[0, 1, 2, 3].map((i) => `<rect x="${305 + i * 34}" y="159" width="25" height="11" fill="url(#lit)"/>`).join('')}
  ${[188, 278, 457].map((x) => `<circle cx="${x}" cy="159" r="27" fill="url(#glow)"/><rect x="${x - 4}" y="151" width="8" height="14" rx="3" fill="#ffec98"/>`).join('')}
  <path d="M0 225Q121 196 194 220L172 230Q112 214 0 243M483 227Q528 189 600 228V245Z" fill="#94afd9"/>
  ${fir(93, 235, 0.65, '#192e54')}${fir(505, 240, 0.62, '#1a315b')}${fir(587, 250, 1.36, '#19335c')}
  <path fill="#475b87" d="M0 358L600 358V380H0Z"/>
  <g id="surface"></g>${snowflakes(36)}`
}
function surfaces(s) {
  const band = (selected, d) =>
    `<path d="${d}" stroke="${selected ? '#f5fbff' : '#91aadd'}" stroke-width="3" stroke-dasharray="${selected ? 'none' : '8 6'}" fill="${selected ? 'url(#road)' : '#e1f2ff'}"/>`
  const half = 34 * s.wide,
    x = 368
  const bankHeight = 10 + s.depth
  const length = 111 / s.long
  return `${band(true, `M${x - half} 215H${x + half}L${x + half * 1.69} 359H${x - half * 1.69}Z`)}
    ${Array.from({ length: s.long - 1 }, (_, i) => `<path d="M${x - half * (1 + (0.54 * (i + 1)) / s.long)} ${215 + (i + 1) * length}h${2 * half * (1 + (0.54 * (i + 1)) / s.long)}" stroke="#bcd8ff" stroke-width="2" stroke-dasharray="8 6"/>`).join('')}
    ${Array.from({ length: s.wide - 1 }, (_, i) => `<path d="M${x - half + 68 * (i + 1)} 216L${x + (-half + 68 * (i + 1)) * 1.69} 358" stroke="#bcd8ff" stroke-width="2" stroke-dasharray="8 6"/>`).join('')}
    ${band(s.walk, 'M200 217H247L201 295H140Z')}
    ${band(s.sidewalk, `M0 277H${x - half * 1.3}L${x - half * 1.44} 306H0ZM${x + half * 1.3} 277H600V306H${x + half * 1.44}Z`)}
    ${
      s.bank
        ? `<path d="M${x - half * 1.59} 336H${x + half * 1.59}L${x + half * 1.69} 358H${x - half * 1.69}Z" fill="#2f456e"/>`
        : `<path fill="#f5fcff" d="M${x - half * 1.84} 359q0 -${bankHeight} ${half} -${bankHeight}q${half} -${bankHeight} ${1.7 * half} 0q${half} -7 ${half} ${bankHeight}Z"/>`
    }
    <path d="M14 364H${x - half * 1.89}M${x + half * 1.89} 364H594" stroke="#839ccb" stroke-width="6" stroke-linecap="round"/>`
}
