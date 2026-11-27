const CATEGORIES = ['Main', 'General', 'Recruit', 'Repeat', 'Legion']
let chains
const main = $('main')
const params = new URLSearchParams(location.search)

const distinct = (chain, key) => [...new Set(chain.steps.map((s) => s[key]).filter(Boolean))]
// Main is the default tab, so it is left out of the address.
const listUrl = (category, query) => {
  const search = new URLSearchParams([
    ...(category === 'Main' ? [] : [['category', category]]),
    ...(query ? [['q', query]] : []),
  ])
  return search.size ? `quest?${search}` : 'quest'
}
const chainUrl = (chain) => `quest?chain=${chain.id}`
const stepCount = (chain) => `${chain.steps.length} ${chain.steps.length === 1 ? 'step' : 'steps'}`

function levelOf(chain) {
  const levels = distinct(chain, 'level').map(Number).filter(Number.isFinite)
  if (!levels.length) return null
  const low = Math.min(...levels)
  const high = Math.max(...levels)
  return { low, label: low === high ? String(low) : `${low}-${high}` }
}

// Same order as the in-game quest log: by level, unknown levels last.
function inOrder(category) {
  return chains
    .filter((c) => c.category === category)
    .sort((a, b) =>
      (levelOf(a)?.low ?? Infinity) - (levelOf(b)?.low ?? Infinity) || a.title.localeCompare(b.title))
}

/* ---------------- list ---------------- */
function matches(chain, terms) {
  const text = [chain.title, ...chain.steps.flatMap((s) => [s.title, s.npc, s.location])]
    .join(' ').toLowerCase()
  return terms.every((t) => text.includes(t))
}

function listRow(chain, terms) {
  const level = levelOf(chain)
  const npcs = distinct(chain, 'npc')
  const npcText = npcs.length > 3 ? `${npcs.slice(0, 3).join(', ')} +${npcs.length - 3}` : npcs.join(', ')
  // When the hit is inside a step, say which one.
  const hit = terms.length && !terms.every((t) => chain.title.toLowerCase().includes(t))
    ? chain.steps.find((s) => terms.some((t) => (s.title || '').toLowerCase().includes(t)))
    : null
  const sub = join(npcText, distinct(chain, 'location')[0])

  return el('li', {}, el('a', { href: chainUrl(chain) },
    el('span', { className: 'level' },
      el('span', { className: 'visually-hidden', textContent: 'Level ' }),
      level ? level.label : '?'),
    el('span', { className: 'what' },
      el('strong', {}, ...highlight(chain.title, terms),
        ...(chain.tag ? [el('em', { className: 'tag', textContent: chain.tag })] : [])),
      ...(sub ? [el('span', {}, ...highlight(sub, terms))] : []),
      ...(hit ? [el('span', {}, 'Step: ', ...highlight(hit.title, terms))] : [])),
    el('span', { className: 'steps-count', textContent: stepCount(chain) })))
}

function renderList() {
  const category = CATEGORIES.includes(params.get('category')) ? params.get('category') : 'Main'
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false,
    value: params.get('q') || '', placeholder: 'Quest, step, NPC or location',
  })
  const tabs = el('nav', { className: 'tabs' })
  tabs.setAttribute('aria-label', 'Quest category')
  const list = el('ul', { className: 'entry-list' })
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const label = el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search quests' })

  function update() {
    const query = input.value.trim()
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    const found = chains.filter((c) => matches(c, terms))
    tabs.replaceChildren(...CATEGORIES.map((name) => {
      const link = el('a', { href: listUrl(name, query) }, name,
        el('span', { textContent: format(found.filter((c) => c.category === name).length) }))
      if (name === category) link.setAttribute('aria-current', 'page')
      return link
    }))
    const rows = inOrder(category).filter((c) => found.includes(c))
    list.replaceChildren(...rows.map((c) => listRow(c, terms)))
    list.hidden = !rows.length
    status.textContent = rows.length
      ? `${format(rows.length)} quest lines, sorted by level`
      : `No ${category} quest matches "${query}".${found.length ? ' Other categories above have matches.' : ''}`
    history.replaceState(null, '', listUrl(category, query))
  }

  input.addEventListener('input', update)
  bindSearchKeys(input, update)
  main.append(
    el('div', { className: 'page-head' },
      el('h1', { textContent: 'Quest' }),
      el('div', { className: 'search' }, label, input)),
    tabs, status, list)
  update()
}

/* ---------------- one quest line ---------------- */
function totals(chain) {
  const sum = { exp: 0, gold: 0, stamina: 0 }
  const items = new Map()
  for (const step of chain.steps) {
    for (const key in sum) sum[key] += step[key] || 0
    for (const line of step.items || []) {
      const [, name, qty] = line.match(/^(.*?) ×(\d+)$/) || [null, line, 0]
      const entry = items.get(name) || { qty: 0, times: 0 }
      entry.qty += Number(qty)
      entry.times += 1
      items.set(name, entry)
    }
  }
  const itemLines = [...items].map(([name, { qty, times }]) =>
    qty ? `${name} ×${format(qty)}` : times > 1 ? `${name} (${times} times)` : name)
  return { ...sum, itemLines }
}

const facts = (pairs) => el('dl', { className: 'facts' }, ...pairs
  .filter(([, value]) => value)
  .map(([term, value]) => el('div', {}, el('dt', { textContent: term }), el('dd', { textContent: value }))))

function rewardLines({ exp, gold, stamina, items = [], itemLines = items }) {
  return [
    exp && `${format(exp)} EXP`,
    gold && `${format(gold)} gold`,
    stamina && `${format(stamina)} stamina`,
    ...itemLines,
  ].filter(Boolean)
}

const lines = (values, className) =>
  el('ul', { className }, ...values.map((v) => el('li', { textContent: v })))

function stepItem(step, index, shared) {
  const rewards = rewardLines(step)
  // NPC, location and level are repeated per step only when they change within the line.
  const meta = join(
    !shared.npc && step.npc && `NPC ${step.npc}`,
    !shared.location && step.location,
    !shared.level && step.level && `Lv. ${step.level}`)
  const body = el('div', {}, el('h3', { textContent: step.title || `Step ${index + 1}` }))
  if (meta) body.append(el('p', { className: 'step-meta', textContent: meta }))
  if (step.mission) body.append(el('h4', { textContent: 'Mission' }), lines(step.mission, 'mission'))
  if (rewards.length) body.append(el('h4', { textContent: 'Reward' }), lines(rewards, 'rewards'))
  if (step.notes) body.append(el('p', { className: 'note', textContent: step.notes }))
  if (!step.mission && !rewards.length) {
    body.append(el('p', { className: 'step-meta', textContent: 'No mission or reward recorded yet.' }))
  }
  return el('li', { id: `step-${index + 1}` },
    el('span', { className: 'step-number', textContent: index + 1 }), body)
}

function renderChain(chain) {
  document.title = `${chain.title} - Atlantica Eternal Wiki`
  const npcs = distinct(chain, 'npc')
  const locations = distinct(chain, 'location')
  const level = levelOf(chain)
  const shared = { npc: npcs.length < 2, location: locations.length < 2, level: !level?.label.includes('-') }
  const total = rewardLines(totals(chain))

  const ordered = inOrder(chain.category)
  const at = ordered.indexOf(chain)
  const pager = el('nav', { className: 'pager' })
  pager.setAttribute('aria-label', 'Other quests')
  for (const [other, rel, hint] of [[ordered[at - 1], 'prev', 'Previous quest'], [ordered[at + 1], 'next', 'Next quest']]) {
    if (other) {
      pager.append(el('a', { href: chainUrl(other), rel },
        el('span', { textContent: hint }), el('strong', { textContent: other.title })))
    }
  }

  const crumb = el('nav', { className: 'crumb' },
    el('a', { href: 'quest', textContent: 'Quest' }), ' / ',
    el('a', { href: listUrl(chain.category), textContent: chain.category }))
  crumb.setAttribute('aria-label', 'Breadcrumb')

  main.append(
    crumb,
    el('h1', { textContent: chain.title }),
    ...(chain.tag ? [el('p', {}, el('em', { className: 'tag', textContent: chain.tag }))] : []),
    el('div', { className: 'detail' },
      el('aside', { className: 'summary' },
        facts([
          ['Level', level?.label],
          ['NPC', npcs.join(', ')],
          ['Location', locations.join(', ')],
          ['Length', stepCount(chain)],
        ]),
        el('h2', { textContent: chain.steps.length > 1 ? 'Total reward' : 'Reward' }),
        total.length
          ? lines(total, 'rewards')
          : el('p', { className: 'step-meta', textContent: 'No reward recorded yet.' })),
      el('section', {},
        el('h2', { textContent: 'Steps' }),
        el('ol', { className: 'steps' }, ...chain.steps.map((s, i) => stepItem(s, i, shared))))),
    pager)
}

/* ---------------- route ---------------- */
function route() {
  if (!params.has('chain')) return renderList()
  const chain = chains.find((c) => String(c.id) === params.get('chain'))
  if (chain) return renderChain(chain)
  main.append(
    el('h1', { textContent: 'Quest not found' }),
    el('p', {}, el('a', { href: 'quest', textContent: 'Back to the quest list' })))
}

loadInto(main, loadQuests, (loaded) => {
  chains = loaded
  route()
})
