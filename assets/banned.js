const main = $('main')
const params = new URLSearchParams(location.search)
// [field, heading]
const COLUMNS = [['nick', 'Nick'], ['guild', 'Guild'], ['nation', 'Nation'], ['case_detail', 'Case'], ['status', 'Status']]

function row(player, terms) {
  return el('tr', {}, ...COLUMNS.map(([field]) => {
    const text = player[field].trim()
    if (field === 'nick') return el('th', { scope: 'row' }, ...highlight(text, terms))
    if (!text) return el('td', { className: 'none', textContent: '-' })
    if (field !== 'status') return el('td', {}, ...highlight(text, terms))
    const kind = text === 'Permanent' ? 'permanent' : 'temporary'
    return el('td', {}, el('span', { className: `ban ban-${kind}` }, ...highlight(text, terms)))
  }))
}

function render(players) {
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Nick, guild, nation or case',
  })
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const body = el('tbody')
  const table = el('table', { className: 'banned-table' },
    el('thead', {}, el('tr', {}, ...COLUMNS.map(([, heading]) => el('th', { scope: 'col', textContent: heading })))),
    body)
  const index = new Map(players.map((p) => [p, COLUMNS.map(([field]) => p[field]).join(' | ').toLowerCase()]))

  function update() {
    const query = input.value.trim()
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    const found = players.filter((p) => terms.every((t) => index.get(p).includes(t)))
    body.replaceChildren(...found.map((p) => row(p, terms)))
    table.hidden = !found.length
    const total = `${format(players.length)} banned ${players.length === 1 ? 'player' : 'players'}`
    if (!players.length) status.textContent = 'No banned player recorded yet.'
    else if (!query) status.textContent = `${total}, sorted by nick`
    else if (found.length) status.textContent = `${format(found.length)} of ${total} match`
    else status.textContent = 'No banned player matches. Try a shorter word.'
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
