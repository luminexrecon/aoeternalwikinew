// The daily event strip under the menu. The game's times are WIB (GMT+7, no daylight
// saving); visitors elsewhere also see them in their own time.
{
  // [name, how long in minutes (0 = not recorded), starting hours in WIB]
  const EVENTS = [
    ['Free League', 60, [5, 8, 12, 17, 20]],
    ['Colosseum League', 60, [7, 10, 13, 18, 21]],
    ['Betting', 60, [0, 15, 18, 21]],
    ['Infinity Challenge', 0, [0, 11, 15, 17, 21]],
    ['Fishing', 0, [9, 19, 21]],
    ['Daruma!', 0, [7, 19]],
    ['Ticket Reset', 60, [6]],
  ]
  const DAY = 86400
  const WIB = 7 * 3600

  const two = (n) => String(n).padStart(2, '0')
  const clock = (seconds) => `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`

  // The session running now, or else the next one. "start" is its beginning in milliseconds.
  function status(minutes, hours, now) {
    const second = Math.floor(now / 1000)
    const today = (second + WIB) % DAY
    let next
    for (const hour of hours) {
      const since = (today - hour * 3600 + DAY) % DAY
      if (since < minutes * 60) return { live: true, hour, left: minutes * 60 - since, start: (second - since) * 1000 }
      const left = (DAY - since) % DAY
      if (!next || left < next.left) next = { live: false, hour, left, start: (second + left) * 1000 }
    }
    return next
  }

  // "13:00 WITA" for a visitor outside WIB, nothing for one inside it.
  const local = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' })
  function localTime(start) {
    if (new Date(start).getTimezoneOffset() === -WIB / 60) return ''
    const parts = Object.fromEntries(local.formatToParts(start).map((p) => [p.type, p.value]))
    return `${parts.hour}:${parts.minute} ${parts.timeZoneName}`
  }

  const strip = document.getElementById('events')
  const tiles = EVENTS.map(([name, minutes, hours]) => {
    const count = el('strong', {})
    const wib = el('span', {})
    const here = el('span', {})
    const tile = el('li', { title: `${name}: daily at ${hours.map((h) => `${two(h)}:00`).join(', ')} WIB` },
      el('span', { className: 'event-name', textContent: name }), count, el('small', {}, wib, here))
    return { minutes, hours, tile, count, wib, here }
  })
  strip.replaceChildren(...tiles.map((t) => t.tile))

  function tick() {
    const now = Date.now()
    const all = tiles.map((t) => ({ ...t, ...status(t.minutes, t.hours, now) }))
    // The soonest start is marked, so it stands out among the countdowns.
    const soonest = Math.min(...all.filter((t) => !t.live).map((t) => t.left))
    for (const t of all) {
      t.tile.className = t.live ? 'live' : t.left === soonest ? 'next' : ''
      // A running session shows what is left of it, without the empty hours.
      t.count.textContent = t.live ? `Now ${clock(t.left).replace(/^00:/, '')}` : clock(t.left)
      t.wib.textContent = `${two(t.hour)}:00 WIB`
      t.here.textContent = localTime(t.start)
    }
  }
  tick()
  setInterval(tick, 1000)
}
