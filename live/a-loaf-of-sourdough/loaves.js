// Draw each flour-dusted crust once. The outer rings follow a banneton.
function crust(mixed) {
  let seed = mixed ? 24 : 510
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const f = (n) => n.toFixed(1)
  const slice = mixed ? 'mix' : 'round'
  let svg = `<symbol id="bread-${slice}" viewBox="0 0 234 184">
    <defs><clipPath id="${slice}"><path d="M11 105C4 61 35 21 85 11C150 -2 212 23 222 83C232 142 173 169 107 167Q16 163 11 105Z"/></clipPath>
    <radialGradient id="gold${slice}" cx=".44" cy=".28" r=".74"><stop stop-color="#ffe3a5"/><stop offset=".63" stop-color="#eda043"/><stop offset=".93" stop-color="#a53c13"/><stop offset="1" stop-color="#782b1d"/></radialGradient></defs>
    <ellipse cx="121" cy="148" rx="94" ry="25" fill="#262245" opacity=".22"/>
    <g transform="rotate(${mixed ? 7 : -8} 117 88)" clip-path="url(#${slice})">
    <path fill="url(#gold${slice})" d="M0 0h234v184H0z"/>`
  for (let i = 0; i < 19; i++) {
    svg += `<ellipse cx="${109 + i * 0.4}" cy="${66 + i * 1.3}" rx="${10 + i * 5.9}" ry="${6 + i * 4.36}" fill="none" stroke="${i > 15 ? '#782b1d' : '#ffedbd'}" stroke-dasharray="${f(22 + rnd() * 67)} ${f(rnd() * 3)}" stroke-width="${f(1.4 + rnd() * 2.5)}" opacity=".66"/>`
  }
  for (let i = 0; i < 460; i++) {
    const x = rnd() * 228,
      y = rnd() * 168,
      size = rnd() ** 3
    svg += `<ellipse fill="${rnd() > 0.53 ? '#943214' : '#fff3c9'}" cx="${f(x)}" cy="${f(y)}" rx="${f(0.32 + size * 2.1)}" ry="${f(0.28 + size * 1.3)}" opacity=".68"/>`
  }
  if (!mixed) {
    svg += `<path fill="#9c4414" d="M36 126Q135 89 131 4Q168 95 36 126"/>
      <path fill="#ffca64" stroke="#7c2915" stroke-width="2" d="M40 125Q132 101 133 11Q158 99 40 125"/>
      <path fill="none" stroke="#943413" stroke-width="2" d="M111 149Q167 116 180 61"/>`
    for (let i = 0; i < 7; i++) {
      const t = i / 7
      svg += `<path transform="translate(${f(123 + 88 * t - 32 * t * t)} ${f(141 - 56 * t - 27 * t * t)}) rotate(${f(-35 - 37 * t)})" d="M0 0Q-15 -5 -15 -23Q-3 -18 0 0M5 1Q12 19 29 14Q15 3 5 1" fill="#a83c0c" stroke="#ffdb8d" stroke-width="1.5"/>`
    }
  } else {
    for (let i = 0; i < 3; i++) {
      svg += `<path transform="translate(${i * 51 - 4} ${i === 1 ? -10 : 2})" fill="#b74c0a" stroke="#752616" stroke-width="2.8" d="M24 126Q70 76 83 20Q101 81 24 126Z"/>`
    }
    for (let i = 0; i < 42; i++) {
      svg += `<path transform="translate(${f(22 + rnd() * 193)} ${f(20 + rnd() * 133)}) rotate(${f(rnd() * 180)}) scale(${f(0.35 + rnd())})" fill="${i % 3 ? '#e5770e' : '#793118'}" stroke="#802e15" d="M-6 0L-3 -4L7 -1L3 5L-5 3Z"/>`
    }
  }
  return svg + '</g></symbol>'
}
