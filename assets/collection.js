let data
const main = $('main')
const params = new URLSearchParams(location.search)

function head(title, buttonText, buttonHref) {
  return el('div', { className: 'page-head' },
    el('h1', { textContent: title }),
    el('a', { className: 'button', href: buttonHref, textContent: buttonText }))
}

/* ---------------- collection effect (totals) ---------------- */
function renderEffects() {
  const value = (total, label) => {
    const cell = el('td', total === '' ? { className: 'none', textContent: '-' } : { textContent: `+${format(total)}` })
    cell.dataset.label = label
    return cell
  }
  const rows = data.effects.map(([name, ...totals], index) =>
    el('tr', {},
      el('th', { scope: 'row' },
        el('a', { href: `collection-list?effect=${index}`, textContent: name })),
      ...totals.map((total, i) => value(total, data.classes[i]))))

  main.append(
    head('Collection effect', `Collection list (${format(data.setCount)})`, 'collection-list'),
    el('p', { className: 'lead', textContent: 'Total bonus from all collections. Some sets cannot be registered at the same time. Select an effect to see which collections give it.' }),
    el('p', { className: 'tracker' }, 'Offline tracker app: ',
      el('a', { href: 'https://github.com/luminexrecon/aoewikitracker/releases/tag/version-1-64bit', rel: 'noopener', textContent: 'Windows 64-bit' }), ' ',
      el('a', { href: 'https://github.com/luminexrecon/aoewikitracker/releases/tag/version-1-32bit', rel: 'noopener', textContent: 'Windows 32-bit' })),
    el('table', { className: 'effect-table' },
      el('thead', {}, el('tr', {},
        ...['Effect', ...data.classes].map((text) => el('th', { scope: 'col', textContent: text })))),
      el('tbody', {}, ...rows)))
}

/* ---------------- collection list ---------------- */
function searchText(set) {
  return [set.name, ...set.parts, ...set.effects, ...set.columns.flat().map((cell) => cell[2])]
    .join(' | ').toLowerCase()
}

// Headings above the data columns; the last four sit under "Source".
const SOURCE_HEADINGS = ['Box / NPC / Event / Craft', 'IM Box', 'Cost', 'GC cost']
// The Name column is fixed so four 40px pictures fit side by side.
const COLUMN_WIDTHS = ['190px', '19%', '17%', '11%', '14%', '9%', '8%', '6%']
// Positions in a set's data columns: note, method, IM box, cost, GC cost.
const [METHOD, COST, GC_COST] = [1, 3, 4]

function sheetHead() {
  const th = (textContent, props = {}) => el('th', { scope: 'col', textContent, ...props })
  return el('thead', {},
    el('tr', {},
      ...['Name', 'Part', 'Effects', 'Note'].map((t) => th(t, { rowSpan: 2 })),
      th('Source', { colSpan: SOURCE_HEADINGS.length, scope: 'colgroup' })),
    el('tr', {}, ...SOURCE_HEADINGS.map((t) => th(t))))
}

const effectKey = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '')
// "[Mage] M. Def +20" -> "mdef", so "Def" does not also match "M. Def".
const segmentKey = (text) => effectKey(text.replace(/^\[.*?\]|[+-]?\s*[\d,.]+$/g, ''))

// One <tbody> per set; name, effects and merged cells span several part rows.
function setRows(set, terms, picked) {
  const count = set.parts.length

  const rows = []
  // One square per piece, in the same order as the Part column.
  // `loading` stays ahead of `src`: set after it, off-screen icons are fetched too.
  const pictures = el('ul', { className: 'icons' }, ...set.parts.map((part, i) => {
    const picture = set.icons[i]
      ? el('img', { loading: 'lazy', src: set.icons[i], alt: part, width: 40, height: 40 })
      : el('span', { className: 'no-icon' })
    const item = el('li', { title: part }, picture)
    item.addEventListener('pointerenter', () => rows[i].classList.add('hovered'))
    item.addEventListener('pointerleave', () => rows[i].classList.remove('hovered'))
    return item
  }))
  const name = el('th', { scope: 'rowgroup', rowSpan: count, className: 'name' },
    el('div', { className: 'stick' },
      pictures,
      el('strong', {}, ...highlight(set.name, terms)),
      ...(set.tag ? [el('em', { className: 'tag', textContent: set.tag })] : [])))
  const effects = el('td', { rowSpan: count, className: 'effects' },
    el('ul', { className: 'stick' }, ...set.effects.map((text) =>
      el('li', { className: picked.has(segmentKey(text)) ? 'picked' : '' },
        ...highlight(text, terms)))))

  // A column's text for each row, merged cells repeated.
  const perRow = (column) => set.columns[column].flatMap(([, span, text]) => Array(span).fill(text))
  const costs = [perRow(COST), perRow(GC_COST)]

  // A source naming an exchange NPC leads to what that NPC asks for.
  function content(column, row, span, text) {
    const shown = highlight(text, terms)
    if (column !== METHOD) return shown
    const pieces = set.parts.slice(row, row + span)
      .map((part, i) => ({ part, costs: costs.map((c) => c[row + i]) }))
    const link = sourceLink(text, pieces, shown)
    return link ? [link] : shown
  }

  // Cells grouped by the row they start on.
  const starting = set.parts.map(() => [])
  set.columns.forEach((cells, column) => {
    for (const [row, span, text] of cells) {
      starting[row].push(el('td', { rowSpan: span, className: column === 0 ? 'note-cell' : '' },
        ...content(column, row, span, text)))
    }
  })

  rows.push(...set.parts.map((part, row) =>
    el('tr', {},
      ...(row === 0 ? [name] : []),
      el('td', { className: 'part' }, ...highlight(part, terms)),
      ...(row === 0 ? [effects] : []),
      ...starting[row])))
  return el('tbody', { id: `set-${set.id}` }, ...rows)
}

function renderList() {
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Set, item, effect or source',
  })
  // Unknown values in the URL are ignored because no checkbox matches them.
  const filter = (name, label, options) =>
    multiSelect(name, label, options, params.getAll(name), () => update())
  const filters = [
    filter('effect', 'Effects', data.effects.map(([name], i) => [String(i), name])),
    filter('class', 'Classes', data.classes.map((c) => [c, c])),
    filter('npc', 'NPCs', data.npcs.map((n) => [n, n])),
  ]
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const table = el('table', { className: 'sheet' },
    el('colgroup', {}, ...COLUMN_WIDTHS.map((width) => {
      const col = el('col')
      col.style.width = width
      return col
    })))
  const headings = sheetHead()
  const index = new Map(data.sets.map((s) => [s, searchText(s)]))

  function update() {
    // The row a source card belongs to is about to be replaced.
    hideSourceCard()
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
    // Several choices in one dropdown widen the result; separate dropdowns narrow it.
    const [effects, classes, npcs] = filters.map((f) => f.values())
    const anyOf = (wanted, has) => !wanted.length || wanted.some(has)
    const found = data.sets.filter((s) =>
      terms.every((t) => index.get(s).includes(t))
      && anyOf(effects, (e) => s.keys.includes(Number(e)))
      && anyOf(classes, (c) => s.classes.includes(c))
      && anyOf(npcs, (n) => s.npcs.includes(n)))
    const picked = new Set(effects.map((e) => effectKey(data.effects[e][0])))

    table.replaceChildren(table.querySelector('colgroup'), headings, ...found.map((s) => setRows(s, terms, picked)))
    table.hidden = !found.length
    status.textContent = found.length
      ? `${format(found.length)} collections`
      : 'No collection matches. Try a shorter word or clear a filter.'

    const next = new URLSearchParams()
    if (input.value.trim()) next.set('q', input.value.trim())
    for (const { name, values } of filters) for (const value of values()) next.append(name, value)
    history.replaceState(null, '', next.size ? `?${next}` : location.pathname)
  }

  input.addEventListener('input', update)
  bindSearchKeys(input, update)

  main.append(
    head('Collection list', 'Collection effect', 'collection'),
    el('div', { className: 'filters' },
      el('div', { className: 'search' },
        el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search collections' }), input),
      ...filters.map((f) => f.node)),
    status, table)

  const wanted = params.get('set')
  update()
  const target = wanted !== null && $(`set-${wanted}`)
  if (target) {
    target.classList.add('target')
    // Leave room for the sticky table header.
    scrollTo(0, scrollY + target.getBoundingClientRect().top - headings.offsetHeight - 8)
    // update() rewrote the address; keep the link to this set shareable.
    history.replaceState(null, '', `?set=${wanted}`)
  }
}

const isList = document.body.dataset.view === 'list'

loadInto(main, isList ? loadCollections : loadEffectsPage, (loaded) => {
  data = loaded
  if (isList) renderList()
  else renderEffects()
})
