// A source naming an exchange NPC becomes a link to NPC Exchange, with a floating
// card showing what that NPC asks for. The exchange data is read on the first use.
const hideSourceCard = (() => {
  // Named by the collection, but their exchange lists are not recorded.
  const WITHOUT_LIST = ['Goddes Lea']
  // The collection's spelling of a material -> the game's.
  const MATERIALS = { 'repairing toy': 'regular toy repair hammer', 'rice box coupon': 'ricebox coupon' }
  // Words too common to tell two items apart.
  const COMMON = new Set(('all grade no notrade trade the of a s and set box equipment collection event hat head '
    + 'headdress headpiece costume outfit clothes suit armor hair wing wings decoration decor ornament').split(' '))
  const EXACT_SHOWN = 6
  const SIMILAR_SHOWN = 4

  const plain = (text) => text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  // "[All Grade] Phoenix" and "+10 Phoenix (No Trade)" are both "phoenix".
  const itemKey = (name) => plain(name.toLowerCase()
    .replace(/[[(]\s*(all grade|event|no ?trade|untradeable)\s*[\])]/g, ' ')
    .replace(/^\s*all grade\b/, '')
    .replace(/^\s*\+\d+/, ''))
  const materialKey = (name) => {
    const key = plain(name.replace(/[[(]\s*event\s*[\])]/gi, ' '))
    return MATERIALS[key] || key
  }
  const words = (name) => new Set((name.toLowerCase().replace(/['’]s\b/g, '').match(/[a-z]+/g) || [])
    .filter((word) => !COMMON.has(word)).map((word) => word.slice(0, 5)))

  // "Rose x4000" per line; Nikola's boxes are written "50 box/exchange".
  function costsOf(text) {
    return text.split(/[\n,]/).flatMap((line) => {
      const box = line.match(/^\s*(\d+)\s*box/i)
      if (box) return [{ material: null, amount: Number(box[1]) }]
      const found = line.match(/^\s*(.*?)\s*x\s*(\d[\d.]*)\s*$/i)
      return found ? [{ material: materialKey(found[1]), amount: Number(found[2].replace(/\D/g, '')) }] : []
    })
  }

  // What one NPC offers for these pieces: rows with the same name, else rows with the same price.
  function match(npc, pieces) {
    const rows = npc.tabs.flatMap((tab, tabIndex) => tab.items.map((row) => ({ ...row, tabIndex })))
    const exact = new Set()
    const similar = new Map()
    for (const piece of pieces) {
      const key = itemKey(piece.part)
      const same = key ? rows.filter((row) => itemKey(row.name) === key) : []
      if (same.length) {
        for (const row of same) exact.add(row)
        continue
      }
      const costs = piece.costs.flatMap(costsOf)
      const wanted = words(piece.part)
      const priced = rows.filter((row) => costs.some((cost) => cost.amount === row.amount
        && (cost.material === null ? /box/i.test(row.name) : cost.material === materialKey(row.material))))
        .map((row) => {
          const own = words(row.name)
          const shared = [...own].filter((word) => wanted.has(word)).length
          return { row, shared, ratio: own.size ? shared / own.size : 0 }
        })
        .sort((a, b) => b.shared - a.shared || b.ratio - a.ratio)
      // A look-alike name beats the others at the same price.
      const best = priced[0]
      for (const entry of priced) {
        if (best.shared && (entry.shared < best.shared || entry.ratio < best.ratio)) break
        similar.set(entry.row, Math.max(similar.get(entry.row) || 0, entry.shared + entry.ratio))
      }
    }
    return {
      exact: [...exact],
      similar: [...similar].filter(([row]) => !exact.has(row)).sort((a, b) => b[1] - a[1]).map(([row]) => row),
    }
  }

  function address(npc, rows) {
    const query = new URLSearchParams({ npc: npc.id })
    if (rows.length) {
      if (rows[0].tabIndex) query.set('tab', rows[0].tabIndex)
      for (const name of new Set(rows.slice(0, 20).map((row) => row.name))) query.append('item', name)
    }
    return `exchange?${query}`
  }

  function line(npc, row) {
    const amount = row.amount === null ? '?' : format(row.amount)
    const cost = row.material === 'Gold' ? `${amount} Gold` : `${row.material} × ${amount}`
    const limits = exchangeLimits(row)
    return el('li', {}, el('a', { href: address(npc, [row]) },
      row.icon ? el('img', { src: row.icon, alt: '', width: 40, height: 40 }) : el('span', { className: 'no-icon' }),
      el('span', {},
        el('strong', { textContent: row.name }),
        el('span', { textContent: cost }),
        ...(limits ? [el('small', { textContent: limits })] : []))))
  }

  function section(npc, { exact, similar }) {
    const more = Math.max(exact.length - EXACT_SHOWN, 0) + Math.max(similar.length - SIMILAR_SHOWN, 0)
    const list = (rows) => el('ul', {}, ...rows.map((row) => line(npc, row)))
    return el('section', {},
      el('h3', { textContent: npc.name }),
      ...(exact.length ? [list(exact.slice(0, EXACT_SHOWN))] : []),
      ...(similar.length ? [el('p', { className: 'same-price', textContent: 'Same price, different name' }),
        list(similar.slice(0, SIMILAR_SHOWN))] : []),
      ...(exact.length || similar.length ? [] : [el('p', { className: 'nothing', textContent: 'No matching item listed.' })]),
      el('a', {
        className: 'open', href: address(npc, [...exact, ...similar]),
        textContent: more ? `${format(more)} more in NPC Exchange →` : 'Open in NPC Exchange →',
      }))
  }

  let cached
  const exchangeData = () => {
    cached ||= loadExchange().catch((error) => { cached = null; throw error })
    return cached
  }

  let card = null
  let owner = null
  let timer

  function hide() {
    clearTimeout(timer)
    card?.remove()
    card = owner = null
  }
  const hideSoon = () => { clearTimeout(timer); timer = setTimeout(hide, 250) }
  const keep = () => clearTimeout(timer)

  // Below the source, or above it when there is more room there.
  function place() {
    const box = owner.getBoundingClientRect()
    const below = innerHeight - box.bottom - 16
    const above = box.top - 16
    card.style.maxHeight = ''
    const upwards = card.offsetHeight > below && above > below
    card.style.maxHeight = `${Math.max(upwards ? above : below, 160)}px`
    const left = Math.min(Math.max(box.left + box.width / 2 - card.offsetWidth / 2, 8),
      document.documentElement.clientWidth - card.offsetWidth - 8)
    card.style.left = `${left + scrollX}px`
    card.style.top = `${(upwards ? box.top - card.offsetHeight - 6 : box.bottom + 6) + scrollY}px`
  }

  function open(link, names, pieces) {
    if (owner === link) return keep()
    hide()
    owner = link
    card = el('div', { className: 'source-card' }, el('p', { textContent: 'Loading exchange data...' }))
    card.setAttribute('role', 'group')
    card.setAttribute('aria-label', `NPC Exchange: ${names.join(', ')}`)
    card.addEventListener('pointerenter', keep)
    card.addEventListener('pointerleave', hideSoon)
    card.addEventListener('focusin', keep)
    card.addEventListener('focusout', hideSoon)
    document.body.append(card)
    place()
    exchangeData().then((npcs) => {
      if (owner !== link) return
      const found = names.map((name) => npcs.find((npc) => npc.name === name)).filter(Boolean)
        .map((npc) => [npc, match(npc, pieces)])
      card.replaceChildren(...(found.length ? found.map(([npc, result]) => section(npc, result))
        : [el('p', { textContent: 'This NPC is not in NPC Exchange.' })]))
      // The link itself leads to the first NPC that has something to show.
      const first = found.find(([, r]) => r.exact.length || r.similar.length) || found[0]
      if (first) link.href = address(first[0], [...first[1].exact, ...first[1].similar])
      place()
    }, (error) => {
      console.error(error)
      if (owner === link) card.replaceChildren(el('p', { textContent: 'The exchange data could not be loaded.' }))
    })
  }

  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide() })
  addEventListener('pagehide', hide)

  // The link for a source cell, or nothing when it names no NPC with a list.
  // "pieces" are the set's rows that the cell covers: { part, costs }.
  window.sourceLink = (text, pieces, children) => {
    const names = npcsNamed(text).filter((name) => !WITHOUT_LIST.includes(name))
    if (!names.length) return null
    const link = el('a', { className: 'source-link', href: `exchange?${new URLSearchParams({ npc: names[0] })}` },
      ...children)
    link.addEventListener('pointerenter', () => {
      keep()
      // A short pause, so cards do not flash while the pointer crosses the table.
      if (owner !== link) timer = setTimeout(() => open(link, names, pieces), 150)
    })
    link.addEventListener('pointerleave', hideSoon)
    link.addEventListener('focus', () => open(link, names, pieces))
    link.addEventListener('blur', hideSoon)
    return link
  }

  return hide
})()
