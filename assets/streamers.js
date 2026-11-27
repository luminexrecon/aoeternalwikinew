// The streamer panel. The list is the "streamers" table in Supabase.
const SECONDS_PER_ROW = 3.2
const ROWS_IN_VIEW = 4  // a shorter list fits the panel, so it does not scroll
const PLATFORMS = [
  { column: 'youtube_url', label: 'YouTube', logo: 'assets/streamers/ytlogo.png' },
  { column: 'tiktok_url', label: 'TikTok', logo: 'assets/streamers/ttlogo.png' },
]

// A usable web address, or '' for an empty or invalid cell.
function webAddress(value) {
  const text = (value || '').trim()
  if (!text) return ''
  try {
    // Accept "youtube.com/@name" typed without "https://".
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`)
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : ''
  } catch (error) {
    return ''
  }
}

// "copy" rows only make the loop seamless: hidden from screen readers and the Tab key.
function streamerRow(streamer, copy) {
  // An icon appears only when that platform has a link.
  const links = PLATFORMS.flatMap(({ column, label, logo }) => {
    const href = webAddress(streamer[column])
    if (!href) return []
    const link = el('a', { href, target: '_blank', rel: 'noopener', title: label },
      el('img', { src: logo, alt: '', width: 28, height: 28 }))
    link.setAttribute('aria-label', `${streamer.name} on ${label} (opens in a new tab)`)
    if (copy) link.tabIndex = -1
    return [link]
  })
  const row = el('li', {},
    el('span', { className: 'who' },
      el('strong', { textContent: streamer.name }),
      el('small', { textContent: streamer.description || '' })),
    ...links)
  if (copy) row.setAttribute('aria-hidden', 'true')
  return row
}

loadStreamers().then((rows) => {
  const track = $('streamer-list')
  const scrolls = rows.length > ROWS_IN_VIEW
  track.append(...rows.map((s) => streamerRow(s, false)),
    ...(scrolls ? rows.map((s) => streamerRow(s, true)) : []))
  track.style.animation = scrolls ? '' : 'none'
  if (scrolls) track.style.animationDuration = `${rows.length * SECONDS_PER_ROW}s`
  $('streamers').hidden = !rows.length
}).catch((error) => {
  console.error(error)
  $('streamers').hidden = true
})
