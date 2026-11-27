const LIMIT = 6
let data
function renderOverview() {
  document.querySelectorAll('[data-count]').forEach((node) => {
    node.textContent = format(data.counts[node.dataset.count])
  })
  $('quest-categories').append(...data.questCategories.map(([name, count]) =>
    el('li', {}, el('a', { href: `quest.html?category=${encodeURIComponent(name)}` },
      el('span', { textContent: name }),
      el('span', { textContent: format(count) })))))
  $('mob-bands').append(...data.mobBands.map(([low, high, count]) =>
    el('li', {}, el('a', { href: `mobs.html?min=${low}&max=${high}` },
      el('strong', { textContent: `Lv. ${low}-${high}` }),
      el('span', { textContent: `${format(count)} mobs` })))))
}

// Every term must appear somewhere in the record; name matches rank first.
function find(records, terms, nameOf, textOf) {
  const hits = []
  for (const record of records) {
    const name = nameOf(record).toLowerCase()
    const text = textOf(record).toLowerCase()
    if (!terms.every((t) => text.includes(t))) continue
    const rank = name.startsWith(terms[0]) ? 0 : terms.every((t) => name.includes(t)) ? 1 : 2
    hits.push({ record, rank })
  }
  return hits.sort((a, b) => a.rank - b.rank).map((h) => h.record)
}

const matching = (values, terms) => values.filter((v) => terms.some((t) => v.toLowerCase().includes(t)))

const GROUPS = [
  {
    title: 'Quest',
    href: (q) => `quest.html?chain=${q[6]}`,
    records: () => data.quests,
    name: (q) => q[0],
    text: (q) => `${q[0]} ${q[1]} ${q[2]} ${q[4]}`,
    detail: ([, chain, npc, level, location, category]) =>
      join(category, level && `Lv. ${level}`, npc && `NPC ${npc}`, location, chain),
  },
  {
    title: 'Collection',
    href: (s) => `collection-list.html?set=${s[3]}`,
    records: () => data.sets,
    name: (s) => s[0],
    text: (s) => `${s[0]} ${s[2].join(' ')} ${s[1].join(' ')}`,
    detail: ([name, effects, parts], terms) => {
      const found = terms.every((t) => name.toLowerCase().includes(t)) ? [] : matching(parts, terms)
      return join(found.slice(0, 3).join(', '), effects.slice(0, 3).join('; ') || `${parts.length} items`)
    },
  },
  {
    title: 'Mobs',
    href: (m) => `mobs.html?mob=${m[4]}`,
    records: () => data.mobs,
    name: (m) => m[0],
    text: (m) => `${m[0]} ${m[3].join(' ')}`,
    detail: ([name, level, type, drops], terms) => {
      const found = terms.every((t) => name.toLowerCase().includes(t)) ? [] : matching(drops, terms)
      const dropText = found.length ? `Drops ${found.slice(0, 3).join(', ')}` : `${drops.length} known drops`
      return join(`Lv. ${level}`, type, dropText)
    },
  },
]

const input = $('search')
const results = $('results')

function search() {
  const query = input.value.trim().toLowerCase()
  // Before the data has arrived there is nothing to search yet.
  const active = Boolean(data) && query.length >= 2
  results.hidden = !active
  $('ledgers').hidden = active
  results.replaceChildren()
  $('search-status').textContent = ''
  if (!active) return

  const terms = query.split(/\s+/)
  let total = 0
  for (const group of GROUPS) {
    const hits = find(group.records(), terms, group.name, group.text)
    if (!hits.length) continue
    total += hits.length
    const section = el('div', { className: 'group' },
      el('h2', {}, group.title, el('span', { textContent: `${format(hits.length)} found` })),
      el('ul', {}, ...hits.slice(0, LIMIT).map((record) =>
        el('li', {},
          el(group.href ? 'a' : 'div', group.href ? { className: 'hit', href: group.href(record) } : { className: 'hit' },
            el('strong', {}, ...highlight(group.name(record), terms)),
            el('span', {}, ...highlight(group.detail(record, terms), terms)))))))
    if (hits.length > LIMIT) {
      section.append(el('p', {
        className: 'more',
        textContent: `Showing ${LIMIT} of ${format(hits.length)}. Add another word to narrow it down.`,
      }))
    }
    results.append(section)
  }
  if (!total) {
    results.append(el('p', {
      className: 'empty',
      textContent: `Nothing matches "${input.value.trim()}". Check the spelling or try a shorter word.`,
    }))
  }
  $('search-status').textContent = `${total} results`
}

input.addEventListener('input', search)
$('search-form').addEventListener('submit', (event) => event.preventDefault())

document.querySelectorAll('[data-query]').forEach((button) => {
  button.addEventListener('click', () => {
    input.value = button.dataset.query
    input.focus()
    search()
  })
})

bindSearchKeys(input, search)

loadInto($('load-state'), loadIndex, (loaded) => {
  data = loaded
  renderOverview()
  search()
})
