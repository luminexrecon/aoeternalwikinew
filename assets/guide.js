async function loadGuide() {
  const [sets, npcs] = await Promise.all([
    fetchAll('collection_sets?select=id,name,collection_set_effects(*),collection_items(*)&order=id'),
    loadExchange(),
  ])
  // The picked sets, by ID because several share the name "Eternal Costumized Set".
  const confirmed = new Set([4, 40, 44, 46, 49, 50, 74, 77, 93, 97, 140, 143, 148, 151, 167, 198, 206, 236, 255, 262, 263, 265, 268, 275])
  return GuideData.build(sets.filter((set) => confirmed.has(set.id)), npcs, true)
}

function renderGuide(sets) {
  const root = $('guide-content')
  const params = new URLSearchParams(location.search)
  const effect = el('select', { id: 'guide-effect' },
    el('option', { value: '', textContent: 'Magic Damage & EXP' }),
    ...GuideData.EFFECTS.map((value) => el('option', { value, textContent: value })))
  effect.value = GuideData.EFFECTS.includes(params.get('effect')) ? params.get('effect') : ''
  const cls = el('select', { id: 'guide-class' }, ...['All Classes', 'Melee', 'Range', 'Mage']
    .map((value) => el('option', { value, textContent: value === 'All Classes' ? 'All classes' : value })))
  const input = el('input', { id: 'guide-search', type: 'search', placeholder: 'Set, item, NPC or material', value: params.get('q') || '' })
  const count = el('p', { className: 'guide-count', role: 'status' })
  const summary = el('section', { className: 'guide-summary' })
  summary.setAttribute('aria-label', 'Total collection bonus')
  summary.setAttribute('aria-live', 'polite')
  const results = el('div', { className: 'guide-results' })
  const field = (label, control) => el('div', {}, el('label', { htmlFor: control.id, textContent: label }), control)
  root.append(el('div', { className: 'guide-filters' }, field('Bonus', effect), field('Class', cls), field('Search', input)), count, summary, results)

  function exchangeLink(offer) {
    const query = new URLSearchParams({ npc: offer.npc.id, tab: offer.tabIndex, item: offer.name })
    return `exchange?${query}`
  }
  // The Collection list writes a price as "Material x250"; a note is only needed when it differs.
  const plain = (text) => text.toLowerCase().replace(/\[event\]|\(event\)/g, '').replace(/[^a-z0-9]/g, '')
  // A cell may hold several prices, one per line, when the item has several NPCs.
  // A line in brackets names the pack and is not a price.
  const samePrice = (part) => part.sourceCost.split('\n').filter((line) => !line.startsWith('(')).every((price) =>
    part.offers.some((o) => plain(price) === plain(`${o.material} x${o.amount}`)))
  const applies = (bonus) => cls.value === 'All Classes' || bonus.class === 'All Classes' || bonus.class === cls.value
  // "?" is how the Collection list writes something nobody has recorded yet.
  const known = (text) => (text && text !== '?' ? text : '')
  // Items of one merged cell without an offer of their own: their source is shown once.
  const shares = (a, b) => Boolean(b) && a.cell === b.cell && !a.offers.length && !b.offers.length
  function setRows(set) {
    const bonuses = set.effects.filter((b) => applies(b) && (!effect.value || b.effect === effect.value))
    const rows = set.parts.map((part, i) => {
      const covered = shares(part, set.parts[i - 1])
      let span = 1
      while (!covered && shares(part, set.parts[i + span])) span++
      const source = el('td', { className: 'guide-cell-source', rowSpan: span })
      const cost = el('td', { className: 'guide-cell-cost', rowSpan: span })
      if (part.offers.length) {
        for (const offer of part.offers) {
          source.append(el('p', {}, el('a', { href: exchangeLink(offer), textContent: offer.npc.name }),
            el('small', { textContent: `${offer.tab}${offer.npc.event ? ' · Event' : ''}` })))
          cost.append(el('p', {}, el('a', { href: exchangeLink(offer), textContent: `${offer.amount === null ? 'Amount not recorded' : format(offer.amount)} × ${offer.material}` }),
            el('small', { textContent: exchangeLimits(offer) || 'No limit recorded' })))
        }
      } else {
        source.append(el('p', { textContent: known(part.method) || 'Source not recorded' }),
          ...part.sources.map((npc) => {
            // Straight to the named pack, on its tab with its row marked; otherwise to the NPC.
            const pack = part.packOffers.find((offer) => offer.npc.id === npc.id)
            const href = pack ? exchangeLink(pack) : `exchange?${new URLSearchParams({ npc: npc.id })}`
            return el('p', {}, el('a', { href, textContent: `See ${npc.name}` }))
          }))
        cost.append(el('p', { textContent: known(part.sourceCost) || 'Cost not recorded' }))
        if (span > 1 && (known(part.method) || known(part.sourceCost))) {
          // A pack name in brackets means one exchange gives all of them.
          const pack = /\(.+\)\s*$/.test(part.sourceCost)
          cost.append(el('small', { textContent: pack ? `One exchange for these ${span} items` : `Listed once for these ${span} items` }))
        } else if (known(part.sourceCost)) cost.append(el('small', { textContent: 'From the Collection list' }))
      }
      const notes = el('td', { className: 'note-cell' },
        ...[...new Set(part.offers.map((o) => o.name))].filter((name) => name.toLowerCase() !== (part.part || '').toLowerCase().replace(/^\[?all grade\]?\s*/, '').trim())
          .map((name) => el('p', { textContent: `NPC name: ${name}` })),
        ...(part.offers.length && known(part.sourceCost) && !samePrice(part) ? [el('p', { textContent: `Collection list price: ${part.sourceCost}` })] : []),
        ...(part.note ? [el('p', { textContent: part.note })] : []),
        ...(!part.part ? [el('p', { textContent: 'The Collection list has no name for this item.' })] : []))
      const image = part.icon ? el('img', { loading: 'lazy', src: part.icon, alt: '', width: 40, height: 40 }) : el('span', { className: 'guide-no-icon', textContent: '?' })
      // On a narrow window each item is its own block, so a covered one says where to look.
      const name = el('span', {}, part.part || 'Name not recorded',
        ...(covered ? [el('small', { className: 'guide-covered', textContent: 'Same source as the item above' })] : []))
      return el('tr', {}, el('td', { className: 'part' }, el('div', { className: 'guide-table-part' }, image, name)),
        notes, ...(covered ? [] : [source, cost]))
    })
    if (rows.length) {
      rows[0].prepend(
        el('th', { className: 'name', scope: 'rowgroup', rowSpan: rows.length },
          el('div', { className: 'stick' }, el('strong', {}, el('a', { href: `collection-list?set=${set.id}`, textContent: set.name })),
            el('small', { textContent: `Collection #${set.id}` }))),
        el('td', { className: 'effects', rowSpan: rows.length }, el('ul', { className: 'stick' },
          ...bonuses.map((b) => el('li', { textContent: `[${b.class}] ${b.effect} ${b.value === null ? 'not recorded' : `+${b.value}`}` })))))
    }
    for (const row of rows) {
      for (const cell of row.children) {
        const label = cell.classList.contains('name') ? 'Collection'
          : cell.classList.contains('effects') ? 'Set effects'
          : cell.classList.contains('part') ? 'Item'
          : cell.classList.contains('note-cell') ? 'Notes'
          : cell.classList.contains('guide-cell-source') ? 'Source'
          : 'Material / Cost'
        cell.dataset.label = label
        if (cell.classList.contains('note-cell') && !cell.textContent.trim()) cell.classList.add('guide-cell-empty')
      }
    }
    return el('tbody', {}, ...rows)
  }
  function collectionTable(shown) {
    const table = el('table', { className: 'sheet guide-sheet' },
      el('caption', { className: 'guide-table-caption', textContent: 'Items, effects, sources and costs' }),
      el('colgroup', {}, ...['17%', '14%', '24%', '13%', '17%', '15%'].map((width) => el('col', { style: `width: ${width}` }))),
      el('thead', {}, el('tr', {}, ...['Collection', 'Set effects', 'Item', 'Notes', 'Source / NPC / Quest', 'Material / Cost'].map((name) => el('th', { scope: 'col', textContent: name })))),
      ...shown.map(setRows))
    const scroll = el('div', { className: 'guide-table-scroll', tabIndex: 0 }, table)
    scroll.setAttribute('role', 'region')
    scroll.setAttribute('aria-label', 'Collection table; scroll sideways to see every column')
    return scroll
  }
  function update() {
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const shown = sets.filter((set) => set.effects.some((b) => applies(b) && (!effect.value || b.effect === effect.value))
      && words.every((word) => `${set.name} ${set.npcNames.join(' ')} ${set.parts.map((p) => `${p.part} ${p.method} ${p.sourceCost} ${p.offers.map((o) => o.material).join(' ')}`).join(' ')}`.toLowerCase().includes(word)))
      .sort((a, b) => Number(b.matched === b.parts.length) - Number(a.matched === a.parts.length) || b.matched / b.parts.length - a.matched / a.parts.length || a.id - b.id)
    count.textContent = `${shown.length} ${shown.length === 1 ? 'collection' : 'collections'}`
    summary.replaceChildren(
      el('h3', { textContent: 'Total bonus of the collections shown' }),
      el('div', { className: 'guide-total-grid' }, ...GuideData.totals(shown, effect.value, cls.value).map((total) =>
        el('article', { className: 'guide-total' },
          el('h4', { textContent: total.effect }),
          ...total.classes.map((row) => el('p', {},
            el('span', { textContent: row.className }),
            el('strong', { textContent: `+${new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(row.value)}%` }),
            el('small', { textContent: `${row.count} ${row.count === 1 ? 'collection' : 'collections'}${row.unknown ? ` · ${row.unknown} not recorded, left out` : ''}` })))))),
      el('p', { className: 'guide-total-note', textContent: 'Totals add up the effects of the sets shown. They are not your current bonus, and not a promise that every set can be active together; the rules in the game still apply. All Classes bonuses are already counted in each class, so do not add classes together.' }))
    results.replaceChildren(...(shown.length ? [collectionTable(shown)] : [el('p', { className: 'empty', textContent: 'No collection matches. Change the bonus, class or search word.' })]))
    const query = new URLSearchParams()
    if (effect.value) query.set('effect', effect.value)
    if (input.value.trim()) query.set('q', input.value.trim())
    if (cls.value !== 'All Classes') query.set('class', cls.value)
    history.replaceState(null, '', `guide${query.size ? `?${query}` : ''}`)
  }
  if (['Melee', 'Range', 'Mage'].includes(params.get('class'))) cls.value = params.get('class')
  effect.addEventListener('change', update)
  cls.addEventListener('change', update)
  input.addEventListener('input', update)
  bindSearchKeys(input, update)
  update()
}

function startGuide() {
  const root = $('guide-content')
  const status = el('p', { className: 'empty', role: 'status', textContent: 'Loading collections and NPC Exchange…' })
  root.append(status)
  Promise.resolve().then(loadGuide).then((sets) => {
    status.remove()
    renderGuide(sets)
  }).catch((error) => {
    console.error(error)
    const retry = el('button', { type: 'button', textContent: 'Try again' })
    retry.addEventListener('click', () => { root.replaceChildren(); startGuide() })
    root.replaceChildren(el('p', { className: 'empty', role: 'alert' }, 'The list could not be loaded. Check your connection. ', retry))
  })
}
startGuide()
