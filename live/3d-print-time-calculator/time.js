const PrintSchedule = (() => {
  function commentTime(text) {
    const cura = text.match(/^;[ \t]*TIME:[ \t]*(\d+(?:\.\d+)?)[ \t]*\r?$/im)
    const total = text.match(/^;[ \t]*(?:model printing time:[^;\r\n]*;[ \t]*)?total estimated time[ \t]*:[ \t]*([^;\r\n]+)/im)
    const normal = text.match(/^;[ \t]*estimated printing time(?: \(normal mode\))?[ \t]*=[ \t]*([^;\r\n]+)/im)
    const time = total || normal
    let seconds
    if (time) {
      const units = /^(?:(\d+)d\s*)?(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+(?:\.\d+)?)s)?$/i.exec(time[1].trim())
      if (!units) return null
      const [, days = 0, hours = 0, mins = 0, secs = 0] = units
      seconds = days * 86400 + hours * 3600 + mins * 60 + Number(secs)
    } else if (cura) seconds = Number(cura[1])
    const minutes = Math.ceil(seconds / 60)
    if (!minutes || minutes > 599999) return null
    return { hours: Math.floor(minutes / 60), mins: minutes % 60, seconds, source: (time || cura)[0].trim() }
  }

  // Each successive plate goes on the next printer. Identical neighboring rows can share a track.
  function lanes({ machines }, { plates, runs }) {
    const used = Math.min(machines, runs)
    const rows = []
    for (let i = 0; i < used; i++) {
      const jobs = Math.ceil((runs - i) / machines)
      const needed = Math.max(0, Math.ceil((plates - i) / machines))
      const previous = rows.at(-1)
      if (used > 4 && previous?.jobs === jobs && previous.needed === needed) previous.end++
      else rows.push({ first: i + 1, end: i + 1, jobs, needed })
    }
    return rows
  }

  function progress({ machines, turnaround }, { runs, minutes, elapsed }, t) {
    const period = minutes + turnaround
    const index = Math.min(Math.floor(t / period), Math.ceil(runs / machines) - 1)
    const offset = t - index * period
    const complete = offset >= minutes || t >= elapsed
    const done = Math.min((index + Number(complete)) * machines, runs)
    return { done, gap: done < runs && complete, fraction: complete ? 1 : offset / minutes }
  }

  function local(value) {
    const date = new Date(value)
    if (!Number.isFinite(+date)) return NaN
    const wallTime = new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0,16)
    return wallTime === value.slice(0,16) ? +date : NaN
  }

  function clock({ start, deadline, turnaround }, { elapsed, minutes, runs }, now = Date.now()) {
    const begin = start ? local(start) : Math.ceil(now / 60000) * 60000
    const finish = begin + elapsed * 60000
    if (!deadline) return { begin, finish }
    const due = local(deadline)
    const fits = Math.floor(((due - begin) / 60000 + turnaround) / (minutes + turnaround))
    return {
      begin, finish,
      latest: due - elapsed * 60000,
      slack: (due - finish) / 60000,
      required: fits > 0 ? Math.ceil(runs / fits) : null,
    }
  }

  return { commentTime, lanes, progress, clock }
})()

if (typeof module === 'object') module.exports = PrintSchedule
