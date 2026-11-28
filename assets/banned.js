const main = $('main')
const params = new URLSearchParams(location.search)
// [field, heading]
const COLUMNS = [['nick', 'Nick'], ['guild', 'Guild'], ['nation', 'Nation'], ['case_detail', 'Case'], ['status', 'Status']]
const ROWS_IN_VIEW = 25  // a longer list scrolls by itself, like the streamer panel
const SECONDS_PER_ROW = 1.4

// A span or div that screen readers treat as a part of a table.
function part(tag, role, props, ...children) {
  const node = el(tag, props, ...children)
  node.setAttribute('role', role)
  return node
}

// "copy" rows only make the loop seamless, so screen readers skip them.
function row(player, terms, copy) {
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
  if (copy) node.setAttribute('aria-hidden', 'true')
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
    part('div', 'row', { className: 'banned-row banned-head' },
      ...COLUMNS.map(([, heading]) => part('span', 'columnheader', { textContent: heading }))),
    viewport)
  const index = new Map(players.map((p) => [p, COLUMNS.map(([field]) => p[field]).join(' | ').toLowerCase()]))

  function update() {
    const query = input.value.trim()
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    const found = players.filter((p) => terms.every((t) => index.get(p).includes(t)))
    const long = found.length > ROWS_IN_VIEW
    // Only the full list runs by itself; search results stay still.
    const runs = long && !query
    track.replaceChildren(...found.map((p) => row(p, terms)),
      ...(runs ? found.map((p) => row(p, terms, true)) : []))
    table.hidden = !found.length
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
    // Released players stay on the list, so the count is of the list rather than of bans.
    const total = `${format(players.length)} ${players.length === 1 ? 'player' : 'players'}`
    if (!players.length) status.textContent = 'No player recorded yet.'
    else if (!query) status.textContent = `${total}, sorted by nick`
    else if (found.length) status.textContent = `${format(found.length)} of ${total} match`
    else status.textContent = 'No player matches. Try a shorter word.'
    history.replaceState(null, '', query ? `banned?${new URLSearchParams({ q: query })}` : 'banned')
  }

  input.addEventListener('input', update)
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
