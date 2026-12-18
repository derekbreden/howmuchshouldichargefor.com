// A single crackled crust across the pan. Each piece takes its own crop.
function crustTexture() {
  const pan = document.createElement('canvas')
  const w = (pan.width = 960),
    h = (pan.height = 760)
  const c = pan.getContext('2d')
  let seed = 17
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const color = (r, g, b, a = 1) => `rgba(${r},${g},${b},${a})`
  c.fillStyle = '#722f19'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      r = 10 + rnd() ** 2 * 53
    const glow = c.createRadialGradient(x, y, 0, x, y, r)
    glow.addColorStop(0, rnd() < 0.53 ? '#29090770' : '#eea66852')
    glow.addColorStop(1, '#722f1900')
    c.fillStyle = glow
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  for (let i = 0; i < 1600; i++) {
    let x = rnd() * w,
      y = rnd() * h,
      a = rnd() * Math.PI * 2
    c.beginPath()
    c.moveTo(x, y)
    const n = 2 + rnd() ** 2 * 12
    for (let j = 0; j < n; j++) {
      a += rnd() * 1.7 - 0.85
      x += Math.cos(a) * 7
      y += Math.sin(a) * 7
      c.lineTo(x, y)
    }
    c.lineWidth = 1 + rnd() * 3
    c.strokeStyle = '#47170ea0'
    c.stroke()
    c.save()
    c.translate(1, 2)
    c.lineWidth *= 0.53
    c.strokeStyle = '#ffc79088'
    c.stroke()
    c.restore()
  }
  for (let i = 0; i < 380; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      r = 3 + rnd() ** 1.7 * 12
    c.save()
    c.translate(x, y)
    c.rotate(rnd() * 5)
    c.fillStyle = '#44140b'
    c.shadowColor = '#3a0f0b'
    c.shadowBlur = 9
    c.beginPath()
    c.moveTo(-r, 0)
    c.quadraticCurveTo(r * 0.3, -r * 1.6, r, r * 0.4)
    c.quadraticCurveTo(0, r * 1.5, -r, 0)
    c.fill()
    c.strokeStyle = '#9f603d'
    c.lineWidth = 1.7
    c.beginPath()
    c.arc(0, 1, r * 0.6, 2.9, 4.8)
    c.stroke()
    c.restore()
  }
  for (let i = 0; i < 38000; i++) {
    c.fillStyle = rnd() > 0.55 ? color(242, 169, 111, 0.36) : color(33, 4, 1, 0.33)
    c.fillRect(rnd() * w, rnd() * h, rnd() * 3, rnd() * 3)
  }
  return pan.toDataURL('image/jpeg', 0.9)
}
