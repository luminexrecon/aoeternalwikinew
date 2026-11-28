async function loadGuide() {
  const [sets, npcs] = await Promise.all([
    fetchAll('collection_sets?select=id,name,collection_set_effects(*),collection_items(*)&order=id'),
    loadExchange(),
  ])
  // Player-confirmed beginner route, identified by ID because several sets
  // share the name "Eternal Costumized Set".
  const confirmed = new Set([4, 40, 44, 46, 49, 50, 74, 77, 93, 97, 140, 143, 148, 151, 167, 198, 206, 236, 255, 262, 263, 265, 268, 275])
  return GuideData.build(sets.map(correctCollection).filter((set) => confirmed.has(set.id)), npcs, true)
}

function renderGuide(sets) {
  const root = $('guide-content')
  const params = new URLSearchParams(location.search)
  const effect = el('select', { id: 'guide-effect' },
    el('option', { value: '', textContent: 'Magic Damage & EXP' }),
    ...GuideData.EFFECTS.map((value) => el('option', { value, textContent: value })))
  effect.value = GuideData.EFFECTS.includes(params.get('effect')) ? params.get('effect') : ''
  const cls = el('select', { id: 'guide-class' }, ...['All Classes', 'Melee', 'Range', 'Mage']
    .map((value) => el('option', { value, textContent: value === 'All Classes' ? 'Semua kelas' : value })))
  const input = el('input', { id: 'guide-search', type: 'search', placeholder: 'Nama set, item, NPC, atau bahan…', value: params.get('q') || '' })
  const count = el('p', { className: 'guide-count', role: 'status' })
  const summary = el('section', { className: 'guide-summary' })
  summary.setAttribute('aria-label', 'Total bonus collection')
  summary.setAttribute('aria-live', 'polite')
  const results = el('div', { className: 'guide-results' })
  const field = (label, control) => el('div', {}, el('label', { htmlFor: control.id, textContent: label }), control)
  root.append(el('div', { className: 'guide-filters' }, field('Target bonus', effect), field('Kelas karakter', cls), field('Cari pilihan', input)), count, summary, results)

  function exchangeLink(offer) {
    const query = new URLSearchParams({ npc: offer.npc.id, tab: offer.tabIndex, item: offer.name })
    return `exchange?${query}`
  }
  const applies = (bonus) => cls.value === 'All Classes' || bonus.class === 'All Classes' || bonus.class === cls.value
  function setRows(set) {
    const bonuses = set.effects.filter((b) => applies(b) && (!effect.value || b.effect === effect.value))
    const rows = set.parts.map((part) => {
      const source = el('td', { className: 'guide-cell-source' })
      const cost = el('td', { className: 'guide-cell-cost' })
      if (part.offers.length) {
        for (const offer of part.offers) {
          source.append(el('p', {}, el('a', { href: exchangeLink(offer), textContent: offer.npc.name }),
            el('small', { textContent: `${offer.tab}${offer.npc.event ? ' · Event (data wiki)' : ''}` })))
          cost.append(el('p', {}, el('a', { href: exchangeLink(offer), textContent: `${offer.amount === null ? 'Jumlah belum tercatat' : format(offer.amount)} × ${offer.material}` }),
            el('small', { textContent: exchangeLimits(offer) || 'Batas tukar tidak tercatat' })))
        }
      } else {
        source.append(el('p', { textContent: part.method || 'Sumber belum tercatat' }),
          ...part.sources.map((npc) => el('p', {}, el('a', { href: `exchange?${new URLSearchParams({ npc: npc.id })}`, textContent: `Lihat ${npc.name}` }))))
        cost.append(el('p', { textContent: part.sourceCost || 'Biaya belum tercatat' }))
        if (part.sourceCost) cost.append(el('small', { textContent: 'Dari Collection list; sel sumber gabungan, bukan otomatis biaya per item.' }))
      }
      const notes = el('td', { className: 'note-cell' },
        ...[...new Set(part.offers.map((o) => o.name))].filter((name) => GuideData.key(name) !== (part.part || '').toLowerCase().replace(/^\[all grade\]\s*/, '').trim())
          .map((name) => el('p', { textContent: `Nama di NPC: ${name}` })),
        ...(part.offers.length && part.sourceCost ? [el('p', { textContent: `Biaya Collection list: ${part.sourceCost}. Kolom biaya memakai data NPC Exchange.` })] : []),
        ...(part.note ? [el('p', { textContent: part.note })] : []),
        ...(!part.part ? [el('p', { textContent: 'Nama item belum diisi pada Collection list.' })] : []))
      const image = part.icon ? el('img', { loading: 'lazy', src: part.icon, alt: '', width: 40, height: 40 }) : el('span', { className: 'guide-no-icon', textContent: '?' })
      return el('tr', {}, el('td', { className: 'part' }, el('div', { className: 'guide-table-part' }, image,
        el('span', { textContent: part.part || 'Nama item belum tercatat' }))), notes, source, cost)
    })
    if (rows.length) {
      rows[0].prepend(
        el('th', { className: 'name', scope: 'rowgroup', rowSpan: rows.length },
          el('div', { className: 'stick' }, el('strong', {}, el('a', { href: `collection-list?set=${set.id}`, textContent: set.name })),
            el('small', { textContent: `Collection #${set.id}` }))),
        el('td', { className: 'effects', rowSpan: rows.length }, el('ul', { className: 'stick' },
          ...bonuses.map((b) => el('li', { textContent: `[${b.class}] ${b.effect} ${b.value === null ? 'belum tercatat' : `+${b.value}`}` })))))
    }
    for (const row of rows) {
      for (const cell of row.children) {
        const label = cell.classList.contains('name') ? 'Collection'
          : cell.classList.contains('effects') ? 'Bonus set'
          : cell.classList.contains('part') ? 'Item'
          : cell.classList.contains('note-cell') ? 'Catatan'
          : cell.classList.contains('guide-cell-source') ? 'Sumber'
          : 'Bahan / Biaya'
        cell.dataset.label = label
        if (cell.classList.contains('note-cell') && !cell.textContent.trim()) cell.classList.add('guide-cell-empty')
      }
    }
    return el('tbody', {}, ...rows)
  }
  function collectionTable(shown) {
    const table = el('table', { className: 'sheet guide-sheet' },
      el('caption', { className: 'guide-table-caption', textContent: 'Collection pilihan player — item, efek, sumber, dan biaya' }),
      el('colgroup', {}, ...['17%', '14%', '24%', '13%', '17%', '15%'].map((width) => el('col', { style: `width: ${width}` }))),
      el('thead', {}, el('tr', {}, ...['Collection', 'Efek set', 'Item', 'Catatan', 'Sumber / NPC / Quest', 'Bahan / Biaya'].map((name) => el('th', { scope: 'col', textContent: name })))),
      ...shown.map(setRows))
    const scroll = el('div', { className: 'guide-table-scroll', tabIndex: 0 }, table)
    scroll.setAttribute('role', 'region')
    scroll.setAttribute('aria-label', 'Tabel collection; geser horizontal untuk melihat semua kolom')
    return scroll
  }
  function update() {
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const shown = sets.filter((set) => set.effects.some((b) => applies(b) && (!effect.value || b.effect === effect.value))
      && words.every((word) => `${set.name} ${set.npcNames.join(' ')} ${set.parts.map((p) => `${p.part} ${p.method} ${p.offers.map((o) => o.material).join(' ')}`).join(' ')}`.toLowerCase().includes(word)))
      .sort((a, b) => Number(b.matched === b.parts.length) - Number(a.matched === a.parts.length) || b.matched / b.parts.length - a.matched / a.parts.length || a.id - b.id)
    count.textContent = `${shown.length} collection dari daftar konfirmasi player · rangkuman Collection list · bukan urutan termurah.`
    summary.replaceChildren(
      el('h3', { textContent: 'Total nominal bonus collection dalam hasil filter' }),
      el('div', { className: 'guide-total-grid' }, ...GuideData.totals(shown, effect.value, cls.value).map((total) =>
        el('article', { className: 'guide-total' },
          el('h4', { textContent: total.effect }),
          ...total.classes.map((row) => el('p', {},
            el('span', { textContent: row.className }),
            el('strong', { textContent: `+${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 6 }).format(row.value)}%` }),
            el('small', { textContent: `${row.count} collection${row.unknown ? ` · ${row.unknown} nilai belum tercatat, tidak dijumlahkan` : ''}` })))))),
      el('p', { className: 'guide-total-note', textContent: 'Total merangkum efek set dari daftar yang dikonfirmasi player, mengikuti filter. Bukan bonus akun saat ini atau jaminan maksimum aktif bersamaan. Bonus All Classes sudah dihitung untuk setiap kelas; jangan jumlahkan total antar kelas. Syarat registrasi dan larangan kombinasi set tetap berlaku sesuai game. Set di luar guide tidak dihitung.' }))
    results.replaceChildren(...(shown.length ? [collectionTable(shown)] : [el('p', { className: 'empty', textContent: 'Belum ada pilihan yang cocok. Ganti target, kelas, atau kata pencarian.' })]))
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
  const status = el('p', { className: 'empty', role: 'status', textContent: 'Memuat collection dan NPC Exchange…' })
  root.append(status)
  Promise.resolve().then(loadGuide).then((sets) => {
    status.remove()
    renderGuide(sets)
  }).catch((error) => {
    console.error(error)
    const retry = el('button', { type: 'button', textContent: 'Coba lagi' })
    retry.addEventListener('click', () => { root.replaceChildren(); startGuide() })
    root.replaceChildren(el('p', { className: 'empty', role: 'alert' }, 'Data belum bisa ditampilkan. Periksa koneksi. ', retry))
  })
}
startGuide()
