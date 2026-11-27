const main = $('main')
const params = new URLSearchParams(location.search)

function render(nicks) {
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Player nick',
  })
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const list = el('ul', { className: 'nick-list' })

  function update() {
    const query = input.value.trim()
    const found = nicks.filter((nick) => nick.toLowerCase().includes(query.toLowerCase()))
    list.replaceChildren(...found.map((nick) => el('li', {}, ...highlight(nick, query ? [query] : []))))
    const total = `${format(nicks.length)} banned ${nicks.length === 1 ? 'player' : 'players'}`
    if (!nicks.length) status.textContent = 'No banned player recorded yet.'
    else if (!query) status.textContent = `${total}, sorted by nick`
    else if (found.length) status.textContent = `${format(found.length)} of ${total} match`
    else status.textContent = 'No banned player matches. Try a shorter part of the nick.'
    history.replaceState(null, '', query ? `banned?${new URLSearchParams({ q: query })}` : 'banned')
  }

  input.addEventListener('input', update)
  bindSearchKeys(input, update)
  main.append(
    el('div', { className: 'page-head' },
      el('h1', { textContent: 'Banned List' }),
      el('div', { className: 'search' },
        el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search banned players' }), input)),
    status, list)
  update()
}

loadInto(main, loadBanned, render)
