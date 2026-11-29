// The daily event strip under the menu. The list is the "daily_events" table in Supabase.
// The game's times are WIB (GMT+7, no daylight saving); visitors elsewhere also see
// them in their own time.
{
  const DAY = 86400
  const WIB = 7 * 3600

  const two = (n) => String(n).padStart(2, '0')
  const clock = (seconds) => `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`
  const hourMinute = (seconds) => clock(seconds).slice(0, 5)

  // "05:00, 17:30" as seconds after midnight. Anything that is not a time is skipped.
  const startsOf = (text) => String(text || '').split(',').flatMap((part) => {
    const [, hour, minute] = /^\s*([01]?\d|2[0-3]):([0-5]\d)\s*$/.exec(part) || []
    return hour ? [hour * 3600 + minute * 60] : []
  }).sort((a, b) => a - b)

  // The session running now, or else the next one. "start" is its beginning in milliseconds,
  // "at" its time of day in WIB. A session of unknown length (0) is never "running".
  function status(minutes, starts, now) {
    const second = Math.floor(now / 1000)
    const today = (second + WIB) % DAY
    let next
    for (const at of starts) {
      const since = (today - at + DAY) % DAY
      if (since < minutes * 60) return { live: true, at, left: minutes * 60 - since, start: (second - since) * 1000 }
      const left = (DAY - since) % DAY
      if (!next || left < next.left) next = { live: false, at, left, start: (second + left) * 1000 }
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

  function show(rows) {
    const tiles = rows.flatMap((row) => {
      const starts = startsOf(row.start_times_wib)
      if (!starts.length) return []
      const count = el('strong', {})
      const wib = el('span', {})
      const here = el('span', {})
      const tile = el('li', { title: `${row.name}: daily at ${starts.map(hourMinute).join(', ')} WIB` },
        el('span', { className: 'event-name', textContent: row.name }), count, el('small', {}, wib, here))
      return [{ minutes: row.duration_minutes || 0, starts, tile, count, wib, here }]
    })
    strip.hidden = !tiles.length
    // Up to seven share one line; more of them continue on the next.
    strip.style.setProperty('--tiles', Math.min(tiles.length, 7))
    strip.replaceChildren(...tiles.map((t) => t.tile))

    function tick() {
      const now = Date.now()
      const all = tiles.map((t) => ({ ...t, ...status(t.minutes, t.starts, now) }))
      // The soonest start is marked, so it stands out among the countdowns.
      const soonest = Math.min(...all.filter((t) => !t.live).map((t) => t.left))
      for (const t of all) {
        t.tile.className = t.live ? 'live' : t.left === soonest ? 'next' : ''
        // A running session shows what is left of it, without the empty hours.
        t.count.textContent = t.live ? `Now ${clock(t.left).replace(/^00:/, '')}` : clock(t.left)
        t.wib.textContent = `${hourMinute(t.at)} WIB`
        t.here.textContent = localTime(t.start)
      }
    }
    tick()
    setInterval(tick, 1000)
  }

  fetchAll('daily_events?select=name,start_times_wib,duration_minutes&order=position,id')
    .then(show)
    // No schedule, no strip: the rest of the page works without it.
    .catch((error) => {
      console.error(error)
      strip.hidden = true
    })
}
