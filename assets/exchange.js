const main = $('main')
// Not items, so there is nothing to look up when they are clicked.
const CURRENCIES = ['Gold', 'AoA Points', 'Guild Points', 'Battle Points', 'Fishing Points', 'AT Points']

const eventTag = (npc) => (npc.event ? [el('em', { className: 'tag', textContent: 'Event' })] : [])

function render(npcs) {
  if (!npcs.length) {
    main.append(el('h1', { textContent: 'NPC Exchange' }),
      el('p', { className: 'empty', textContent: 'No exchange recorded yet.' }))
    return
  }
  const params = new URLSearchParams(location.search)
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Item or material name',
  })
  const body = el('div', {})
  const everyRow = npcs.flatMap((npc) =>
    npc.tabs.flatMap((t, tabIndex) => t.items.map((row) => ({ ...row, npc, tabIndex }))))
  // "npc" is the id, or the name as other pages write it.
  const asked = (params.get('npc') || '').toLowerCase()
  let current = npcs.find((n) => n.id === asked || n.name.toLowerCase() === asked) || npcs[0]
  let tab = Math.min(Math.max(Math.trunc(Number(params.get('tab'))) || 0, 0), current.tabs.length - 1)
  // Rows a link asks to be shown, until another NPC or tab is chosen.
  let marked = new Set(params.getAll('item'))

  const address = (npc, index) =>
    `exchange?${new URLSearchParams({ npc: npc.id, ...(index && { tab: index }) })}`

  // A link that switches the view without reloading the page.
  function jump(npc, index, props, ...children) {
    const link = el('a', { href: address(npc, index), ...props }, ...children)
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      // Rebuilding the view removes the clicked link, so put the focus on its replacement.
      const selector = `a[href="${link.getAttribute('href')}"]`
      current = npc
      tab = index
      input.value = ''
      marked = new Set()
      update()
      body.querySelector(selector)?.focus({ preventScroll: true })
    })
    return link
  }

  function material(name, amount, terms) {
    // The game window hides some amounts behind a long material name.
    const known = amount === null ? '?' : format(amount)
    const count = el('span', { className: 'amount', textContent: name === 'Gold' ? known : `× ${known}` })
    if (amount === null) count.title = 'Amount not recorded yet'
    if (name === 'Gold') return [count, ' Gold']
    if (CURRENCIES.includes(name)) return [el('span', {}, ...highlight(name, terms)), ' ', count]
    const link = el('button', { type: 'button', className: 'material', title: `Search for ${name}` },
      ...highlight(name, terms))
    link.addEventListener('click', () => { input.value = name; update(); scrollTo(0, 0) })
    return [link, ' ', count]
  }

  function picture(row) {
    if (row.icon) return el('img', { loading: 'lazy', src: row.icon, alt: '', width: 40, height: 40 })
    return el('span', { className: 'no-icon' })
  }

  function table(rows, { terms = [], from = false } = {}) {
    const conditional = rows.some(exchangeLimits)
    const headings = ['Item', 'You need', ...(from ? ['NPC'] : []), ...(conditional ? ['Limits'] : [])]
    return el('table', { className: 'exchange-table' },
      el('thead', {}, el('tr', {}, ...headings.map((textContent) => el('th', { scope: 'col', textContent })))),
      el('tbody', {}, ...rows.map((row) => {
        const limits = exchangeLimits(row)
        return el('tr', { className: !from && marked.has(row.name) ? 'target' : '' },
          el('th', { scope: 'row' }, el('span', { className: 'reward' },
            picture(row), el('span', {}, ...highlight(row.name, terms)))),
          el('td', {}, ...material(row.material, row.amount, terms)),
          ...(from ? [el('td', {}, jump(row.npc, row.tabIndex, { className: 'from', textContent: row.npc.name }))] : []),
          ...(conditional ? [el('td', { className: limits ? 'limits' : 'none', textContent: limits || '-' })] : []))
      })))
  }

  function browse() {
    const list = el('nav', { className: 'npc-list' }, ...npcs.map((npc) => {
      const count = npc.tabs.reduce((sum, t) => sum + t.items.length, 0)
      const link = jump(npc, 0, {},
        el('span', {}, npc.name, ...eventTag(npc)),
        el('span', { className: 'rows-count', textContent: format(count) }))
      if (npc === current) link.setAttribute('aria-current', 'page')
      return link
    }))
    list.setAttribute('aria-label', 'NPC')

    const tabs = el('nav', { className: 'tabs' }, ...current.tabs.map((t, i) => {
      const link = jump(current, i, {}, t.name, el('span', { textContent: format(t.items.length) }))
      if (i === tab) link.setAttribute('aria-current', 'page')
      return link
    }))
    tabs.setAttribute('aria-label', 'Tab')

    return el('div', { className: 'exchange' }, list,
      el('section', { className: 'npc' },
        el('h2', {}, current.name, ...eventTag(current)),
        tabs, table(current.tabs[tab].items)))
  }

  function results(query) {
    // The words must follow each other as typed, so "Atlas Ore" is not "Atlas Restoration Ore".
    const flat = (text) => text.toLowerCase().replace(/\s+/g, ' ')
    const terms = [flat(query)]
    const has = (text) => flat(text).includes(terms[0])
    const got = everyRow.filter((row) => has(row.name))
    const used = everyRow.filter((row) => has(row.material))
    const group = (title, rows) => (rows.length ? [el('section', { className: 'found' },
      el('h2', {}, title, el('span', { textContent: format(rows.length) })),
      table(rows, { terms, from: true }))] : [])
    if (!got.length && !used.length) {
      return el('p', { className: 'empty', textContent: 'Nothing matches. Try a shorter word.' })
    }
    return el('div', { className: 'found-list' },
      ...group('Where to get it', got), ...group('What you can trade it for', used))
  }

  function update() {
    const query = input.value.trim()
    body.replaceChildren(query ? results(query) : browse())
    // The chosen NPC stays visible in the list.
    const chosen = body.querySelector('.npc-list [aria-current]')
    if (chosen) chosen.parentElement.scrollTop = chosen.offsetTop - chosen.parentElement.clientHeight / 2
    history.replaceState(null, '', query ? `exchange?${new URLSearchParams({ q: query })}` : address(current, tab))
  }

  input.addEventListener('input', update)
  bindSearchKeys(input, update)
  main.append(
    el('div', { className: 'page-head' },
      el('h1', { textContent: 'NPC Exchange' }),
      el('div', { className: 'search' },
        el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search items' }), input)),
    body)
  const items = params.getAll('item')
  update()
  const target = body.querySelector('tr.target')
  if (target) {
    target.scrollIntoView({ block: 'center' })
    // update() rewrote the address; keep the link to these rows shareable.
    const query = new URLSearchParams(address(current, tab).split('?')[1])
    for (const item of items) query.append('item', item)
    history.replaceState(null, '', `exchange?${query}`)
  }
}

loadInto(main, loadExchange, render)
