const main = $('main')
const params = new URLSearchParams(location.search)
// [field, heading]
const COLUMNS = [['nick', 'Nick'], ['guild', 'Guild'], ['nation', 'Nation'], ['case_detail', 'Case'], ['status', 'Status']]
const ROWS_IN_VIEW = 25  // a longer list scrolls by itself, like the streamer panel
const SECONDS_PER_ROW = 1.4
// Rows are drawn in steps of this many, with at least as many to spare above and below the view.
const STEP = 10

// A span or div that screen readers treat as a part of a table.
function part(tag, role, props, ...children) {
  const node = el(tag, props, ...children)
  node.setAttribute('role', role)
  return node
}

// "place" is the row's position in the track. "copy" rows only make the loop seamless,
// so screen readers skip them.
function row(player, terms, place, copy) {
  const node = part('div', 'row', { className: 'banned-row' }, ...COLUMNS.map(([field]) => {
    const text = player[field].trim()
    const role = field === 'nick' ? 'rowheader' : 'cell'
    // Long text is cut off, so the full text shows on hover.
    const props = { className: `banned-${field}`, title: text }
    if (!text) return part('span', role, { className: 'none', textContent: '-' })
    if (field !== 'status') return part('span', role, props, ...highlight(text, terms))
    const kind = { Permanent: 'permanent', Released: 'released' }[text] || 'temporary'
    return part('span', role, props, el('span', { className: `ban ban-${kind}` }, ...highlight(text, terms)))
  }))
  node.style.top = `calc(var(--ban-row) * ${place})`
  if (copy) node.setAttribute('aria-hidden', 'true')
  // Only some rows exist at a time, so each says where it belongs. Row 1 is the headings.
  else node.setAttribute('aria-rowindex', place + 2)
  return node
}

function render(players) {
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Nick, guild, nation or case',
  })
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const track = el('div', { className: 'banned-track' })
  const viewport = part('div', 'rowgroup', { className: 'banned-viewport' }, track)
  const table = part('div', 'table', { className: 'banned-table' },
    part('div', 'row', { className: 'banned-row banned-head', ariaRowIndex: '1' },
      ...COLUMNS.map(([, heading]) => part('span', 'columnheader', { textContent: heading }))),
    viewport)
  const index = new Map(players.map((p) => [p, COLUMNS.map(([field]) => p[field]).join(' | ').toLowerCase()]))

  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let found = []
  let terms = []
  let runs = false
  // The rows that exist now, by place. The list is long, so only those near the view are made.
  const drawn = new Map()

  function draw() {
    // A running list holds every player twice. Reached with the keyboard it stops, and holds them once.
    const loops = runs && !viewport.matches(':focus-visible')
    const places = found.length * (loops ? 2 : 1)
    track.style.height = `calc(var(--ban-row) * ${places})`
    const wanted = new Set()
    if (places) {
      const height = track.offsetHeight / places
      // How far the list has moved, by itself or by scrolling.
      const moved = viewport.getBoundingClientRect().top - track.getBoundingClientRect().top
      const first = (Math.floor(moved / height / STEP) - 1) * STEP
      const last = first + ROWS_IN_VIEW + 3 * STEP
      // A looping list also needs the same rows one list away, ready for the jump back to the start.
      for (const shift of loops ? [-found.length, 0, found.length] : [0]) {
        for (let i = Math.max(0, first + shift); i < Math.min(places, last + shift); i++) wanted.add(i)
      }
    }
    if (wanted.size === drawn.size && [...wanted].every((i) => drawn.has(i))) return
    const rows = [...wanted].sort((a, b) => a - b).map((i) =>
      [i, drawn.get(i) || row(found[i % found.length], terms, i, i >= found.length)])
    drawn.clear()
    for (const [i, node] of rows) drawn.set(i, node)
    track.replaceChildren(...drawn.values())
  }

  function update() {
    const query = input.value.trim()
    terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    found = players.filter((p) => terms.every((t) => index.get(p).includes(t)))
    const long = found.length > ROWS_IN_VIEW
    // Only the full list runs by itself; search results and "reduce motion" stay still.
    runs = long && !query && !lessMotion.matches
    drawn.clear()
    track.replaceChildren()
    table.hidden = !found.length
    table.setAttribute('aria-rowcount', found.length + 1)
    viewport.classList.remove('scrolls', 'still')
    track.style.animationDuration = `${found.length * SECONDS_PER_ROW}s`
    if (long) {
      // Reading the width restarts the animation from the top.
      void track.offsetWidth
      viewport.classList.add(runs ? 'scrolls' : 'still')
      // Focus stops a running list, so either kind can be scrolled with the keyboard.
      viewport.tabIndex = 0
    } else viewport.removeAttribute('tabindex')
    viewport.scrollTop = 0
    draw()
    // Released players stay on the list, so the count is of the list rather than of bans.
    const total = `${format(players.length)} ${players.length === 1 ? 'player' : 'players'}`
    if (!players.length) status.textContent = 'No player recorded yet.'
    else if (!query) status.textContent = `${total}, sorted by nick`
    else if (found.length) status.textContent = `${format(found.length)} of ${total} match`
    else status.textContent = 'No player matches. Try a shorter word.'
    history.replaceState(null, '', query ? `banned?${new URLSearchParams({ q: query })}` : 'banned')
  }

  input.addEventListener('input', update)
  lessMotion.addEventListener('change', update)
  viewport.addEventListener('scroll', draw, { passive: true })
  viewport.addEventListener('focus', draw)
  viewport.addEventListener('blur', () => {
    // A list that runs again starts from the top.
    if (runs) viewport.scrollTop = 0
    draw()
  })
  addEventListener('resize', draw)
  // After time in another tab the list is elsewhere: draw as soon as it is shown again.
  document.addEventListener('visibilitychange', () => requestAnimationFrame(draw))
  // A running list moves without any event, so it is looked at twice a second.
  setInterval(() => { if (runs) draw() }, 500)
  bindSearchKeys(input, update)
  main.append(
    el('div', { className: 'page-head' },
      el('h1', { textContent: 'Banned List' }),
      el('div', { className: 'search' },
        el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search banned players' }), input)),
    status, table)
  update()
}

loadInto(main, loadBanned, render)
