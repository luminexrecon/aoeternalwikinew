let data
const main = $('main')
const params = new URLSearchParams(location.search)

const bandLabel = ([low, high]) => `Lv. ${low}-${high}`
const bandOf = (mob) => data.bands.find(([low, high]) => mob.level >= low && mob.level <= high)
// "extra" is a list of [name, value] pairs, so one name can repeat.
const bandUrl = (band, extra = []) => {
  const query = new URLSearchParams([...(band ? [['min', band[0]], ['max', band[1]]] : []), ...extra])
  return query.size ? `mobs.html?${query}` : 'mobs.html'
}
const mobUrl = (mob) => `mobs.html?mob=${mob.id}`
const amount = (n) => (n ? format(n) : 'Not recorded')
const ratioBadge = (index) =>
  el('span', { className: `ratio ratio-${index}`, textContent: data.ratios[index] })

/* ---------------- list ---------------- */
function listRow(mob, terms) {
  // When the hit is a dropped item rather than the name, show which one.
  const nameHit = terms.every((t) => mob.name.toLowerCase().includes(t))
  const dropped = terms.length && !nameHit
    ? mob.drops.filter(([item]) => terms.some((t) => item.toLowerCase().includes(t))).slice(0, 3)
    : []
  const sub = join(mob.type, mob.places[0]?.[0])

  return el('li', {}, el('a', { href: mobUrl(mob) },
    el('span', { className: 'level' },
      el('span', { className: 'visually-hidden', textContent: 'Level ' }), String(mob.level)),
    el('span', { className: 'what' },
      el('strong', {}, ...highlight(mob.name, terms)),
      ...(sub ? [el('span', {}, ...highlight(sub, terms))] : []),
      ...(dropped.length
        ? [el('span', {}, 'Drops: ', ...dropped.flatMap(([item, ratio], i) =>
            [i ? ', ' : '', ...highlight(item, terms), ` (${data.ratios[ratio]})`]))]
        : [])),
    el('span', { className: 'steps-count', textContent: `${mob.drops.length} ${mob.drops.length === 1 ? 'drop' : 'drops'}` })))
}

function renderList() {
  let band = data.bands.find(([low]) => String(low) === params.get('min')) || null
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Mob, drop item or location',
  })
  const types = [...new Set(data.mobs.map((m) => m.type).filter(Boolean))].sort()
  // Unknown values in the URL are ignored because no checkbox matches them.
  const typeFilter = multiSelect('type', 'Type', types.map((t) => [t, t]), params.getAll('type'), () => update())
  const tabs = el('nav', { className: 'tabs' })
  tabs.setAttribute('aria-label', 'Level range')
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const list = el('ul', { className: 'entry-list' })
  const index = new Map(data.mobs.map((m) =>
    [m, [m.name, ...m.drops.map((d) => d[0]), ...m.places.flat()].join(' | ').toLowerCase()]))

  function update() {
    const query = input.value.trim()
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    const chosen = typeFilter.values()
    const found = data.mobs.filter((m) =>
      (!chosen.length || chosen.includes(m.type)) && terms.every((t) => index.get(m).includes(t)))
    const extra = [...(query ? [['q', query]] : []), ...chosen.map((t) => ['type', t])]

    tabs.replaceChildren(...[null, ...data.bands].map((option) => {
      const count = option ? found.filter((m) => bandOf(m) === option).length : found.length
      const link = el('a', { href: bandUrl(option, extra) }, option ? bandLabel(option) : 'All',
        el('span', { textContent: format(count) }))
      if (option === band) link.setAttribute('aria-current', 'page')
      // Switching range keeps the page, so typed text and focus order stay put.
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        band = option
        update()
        tabs.querySelector('[aria-current]').focus()
      })
      return link
    }))

    const rows = band ? found.filter((m) => bandOf(m) === band) : found
    list.replaceChildren(...rows.map((m) => listRow(m, terms)))
    list.hidden = !rows.length
    status.textContent = rows.length
      ? `${format(rows.length)} mobs, sorted by level`
      : `No mob matches.${found.length ? ' Other level ranges above have matches.' : ' Try a shorter word.'}`
    history.replaceState(null, '', bandUrl(band, extra))
  }

  input.addEventListener('input', update)
  bindSearchKeys(input, update)
  main.append(
    el('div', { className: 'page-head' },
      el('h1', { textContent: 'Mobs info' })),
    el('div', { className: 'filters' },
      el('div', { className: 'search' },
        el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search mobs' }), input),
      typeFilter.node),
    tabs, status, list)
  update()
}

/* ---------------- one mob ---------------- */
function table(headings, rows) {
  return el('table', { className: 'data-table' },
    el('thead', {}, el('tr', {}, ...headings.map((text) => el('th', { scope: 'col', textContent: text })))),
    el('tbody', {}, ...rows.map((cells) => el('tr', {}, ...cells.map((c) => el('td', {}, c))))))
}

function renderMob(mob) {
  document.title = `${mob.name} - Atlantica Eternal Wiki`
  const band = bandOf(mob)
  const [low, high] = mob.attack
  const facts = [
    ['Level', String(mob.level)],
    ['Attack', low || high ? `${format(low)}-${format(high)}` : 'Not recorded'],
    ['Experience', amount(mob.exp)],
    ['Type', mob.type || 'Not recorded'],
  ]

  const at = data.mobs.indexOf(mob)
  const pager = el('nav', { className: 'pager' })
  pager.setAttribute('aria-label', 'Other mobs')
  for (const [other, rel, hint] of [[data.mobs[at - 1], 'prev', 'Previous mob'], [data.mobs[at + 1], 'next', 'Next mob']]) {
    if (other) {
      pager.append(el('a', { href: mobUrl(other), rel },
        el('span', { textContent: `${hint}, Lv. ${other.level}` }), el('strong', { textContent: other.name })))
    }
  }

  const crumb = el('nav', { className: 'crumb' },
    el('a', { href: 'mobs.html', textContent: 'Mobs' }),
    ...(band ? [' / ', el('a', { href: bandUrl(band), textContent: bandLabel(band) })] : []))
  crumb.setAttribute('aria-label', 'Breadcrumb')

  const empty = (textContent) => el('p', { className: 'step-meta', textContent })

  main.append(
    crumb,
    el('h1', { textContent: mob.name }),
    el('div', { className: 'detail' },
      el('aside', { className: 'summary' },
        el('dl', { className: 'facts' }, ...facts.map(([term, value]) =>
          el('div', {}, el('dt', { textContent: term }), el('dd', { textContent: value }))))),
      el('div', { className: 'detail-main' },
        el('section', {},
          el('h2', { textContent: 'Item drops' }),
          mob.drops.length
            ? table(['Item', 'Drop chance'], mob.drops.map(([item, ratio]) => [
                el('a', { href: bandUrl(null, [['q', item]]), title: `Find mobs that drop ${item}`, textContent: item }),
                ratioBadge(ratio)]))
            : empty('No drop recorded yet.')),
        el('section', {},
          el('h2', { textContent: 'Locations' }),
          mob.places.length
            ? table(['Location', 'Neighborhood'], mob.places)
            : empty('No location recorded yet.')))),
    pager)
}

/* ---------------- route ---------------- */
function route() {
  if (!params.has('mob')) return renderList()
  const mob = data.mobs.find((m) => String(m.id) === params.get('mob'))
  if (mob) return renderMob(mob)
  main.append(
    el('h1', { textContent: 'Mob not found' }),
    el('p', {}, el('a', { href: 'mobs.html', textContent: 'Back to the mob list' })))
}

loadInto(main, loadMobs, (loaded) => {
  data = loaded
  route()
})
