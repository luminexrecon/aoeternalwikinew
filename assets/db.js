// Reads the wiki data from Supabase and shapes it for the pages.
const PAGE_SIZE = 500
const CLASSES = ['All Classes', 'Melee', 'Range', 'Mage']
const RATIOS = ['Very High', 'High', 'Medium', 'Low', 'Very Low']
const LEVEL_BANDS = [[1, 50], [51, 100], [101, 150], [151, 200]]
// Exchange NPCs offered by the NPC filter, spelled as the data spells them.
// One without any collection stays listed, so it does not look forgotten.
const NPCS = [
  'Young Momotaro', 'Prince Vaclav of Opava', 'Antark Outpost Captain',
  'Manager Nimrod', 'Calypso', 'Pandora Acong', 'Bookworm Ariana', 'Goddes Lea',
  'Mystery Train Guide', 'Manager Michael', 'Crying Anna', 'Tigerfield K.T',
  'Aspiration Eternal', 'Drunk Fatty', 'Halloween Ghost', 'Paddle Doll', 'Raina',
  'Little Match Girl', 'Nikola',
]
// Other spellings of an NPC in the collection's method column.
const NPC_SPELLINGS = { Nikola: ['nicolas'] }
// The NPCs a source text names, as whole words.
function npcsNamed(text) {
  const flat = text.toLowerCase().replace(/\s+/g, ' ')
  return NPCS.filter((npc) => [npc.toLowerCase(), ...(NPC_SPELLINGS[npc] || [])]
    .some((s) => new RegExp(`\\b${s.replaceAll('.', '\\.')}\\b`).test(flat)))
}

// Every row of a query. Supabase caps one response, so it is read page by page.
async function fetchAll(path) {
  const { url, key } = window.WIKI_CONFIG
  const headers = { apikey: key }
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`
  const rows = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const response = await fetch(`${url}/rest/v1/${path}&limit=${PAGE_SIZE}&offset=${offset}`,
      { headers, cache: 'no-store' })
    if (!response.ok) throw new Error(`Supabase answered ${response.status} for ${path.split('?')[0]}`)
    const page = await response.json()
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

const textLines = (text) => {
  const lines = (text || '').split('\n').map((l) => l.trim()).filter(Boolean)
  return lines.length ? lines : undefined
}

/* ---------------- quest ---------------- */
async function loadQuests() {
  const rows = await fetchAll('quests?select=id,title,category,tag,quest_steps(*)'
    + '&order=id&quest_steps.order=position,id')
  return rows.map((quest) => ({
    id: quest.id,
    title: quest.title,
    category: quest.category,
    tag: quest.tag,
    steps: quest.quest_steps.map((s) => ({
      title: s.title,
      npc: s.npc.trim(),
      level: s.level === null ? '' : String(s.level),
      location: s.location.trim(),
      mission: textLines(s.mission),
      items: textLines(s.reward_items),
      exp: s.reward_exp,
      gold: s.reward_gold,
      stamina: s.reward_stamina,
      notes: s.notes.trim(),
    })),
  }))
}

/* ---------------- collection ---------------- */
// Totals are added up by the database from the sets themselves.
async function loadEffectTotals() {
  const rows = await fetchAll('collection_effect_totals?select=*&order=position')
  return rows.map((e) => [e.name,
    ...[e.total_all, e.total_melee, e.total_range, e.total_mage].map((v) => v ?? '')])
}

async function loadEffectsPage() {
  const [effects, sets] = await Promise.all([loadEffectTotals(), fetchAll('collection_sets?select=id&order=id')])
  return { effects, classes: CLASSES, setCount: sets.length }
}

// Rebuild the spreadsheet's merged cells: a value spans the blank cells under it.
function mergedCells(values) {
  const cells = []
  values.forEach((text, row) => {
    const last = cells[cells.length - 1]
    if (text || !last || !last[2]) cells.push([row, 1, text])
    else last[1] += 1
  })
  return cells
}

function npcsOf(items) {
  const names = items.flatMap((i) => i.method.split(/[\n,]/))
    .map((t) => t.trim().toLowerCase()).filter(Boolean)
  return NPCS.filter((npc) => {
    const spellings = [npc.toLowerCase(), ...(NPC_SPELLINGS[npc] || [])]
    return names.some((n) => spellings.some((s) => s.includes(n) || n.includes(s)))
  })
}

// Local presentation corrections confirmed by player; database stays unchanged.
// Royal icons use the corresponding Exchange artwork, not Cafe Maid artwork.
function correctCollection(set) {
  return { ...set, collection_items: set.collection_items.map((item) => {
    if (set.id === 275) {
      const royal = { 1405: ['Royal Crown', 'royal-crown'], 1406: ['Royal Outfit', 'royal-outfit'] }[item.id]
      return { ...item, method: 'Manager Nimrod', ...(royal ? {
        part: `All Grade ${royal[0]}`, icon: `assets/exchange-icons/${royal[1]}.png`,
      } : {}) }
    }
    if (set.id === 263) {
      if ([1351, 1352].includes(item.id)) return { ...item, method: 'Crying Anna' }
      if ([1353, 1354].includes(item.id)) return { ...item, method: 'Little Match Girl',
        part: item.id === 1354 ? 'Santa Outfit (Event)' : item.part }
    }
    return item
  }) }
}

async function loadCollections() {
  const [effects, rows] = await Promise.all([
    loadEffectTotals(),
    fetchAll('collection_sets?select=id,name,tag,collection_set_effects(*),collection_items(*)'
      + '&order=id&collection_set_effects.order=position,id&collection_items.order=position,id'),
  ])
  const effectIndex = new Map(effects.map(([name], i) => [name, i]))
  const sets = rows.map(correctCollection).map((set) => {
    const bonuses = set.collection_set_effects
    const items = set.collection_items
    return {
      id: set.id,
      name: set.name,
      tag: set.tag,
      parts: items.map((i) => i.part),
      icons: items.map((i) => i.icon),
      effects: bonuses.map((b) => `[${b.class}] ${b.effect}${b.value === null ? '' : ` +${b.value}`}`),
      keys: [...new Set(bonuses.map((b) => effectIndex.get(b.effect)))],
      classes: CLASSES.filter((c) => bonuses.some((b) => b.class === c)),
      npcs: npcsOf(items),
      columns: ['note', 'method', 'im_box', 'cost', 'gc_cost']
        .map((column) => mergedCells(items.map((i) => i[column]))),
    }
  })
  return { effects, classes: CLASSES, npcs: NPCS, sets }
}

/* ---------------- mobs ---------------- */
async function loadMobs() {
  const rows = await fetchAll('mobs?select=*,mob_drops(*),mob_locations(*)'
    + '&order=level,name,id&mob_drops.order=position,id&mob_locations.order=position,id')
  const mobs = rows.map((m) => ({
    id: m.id,
    name: m.name,
    level: m.level,
    attack: [m.attack_min, m.attack_max],
    exp: m.experience,
    type: m.type,
    // Best chance first.
    drops: m.mob_drops.map((d) => [d.item, RATIOS.indexOf(d.chance)]).sort((a, b) => a[1] - b[1]),
    places: m.mob_locations.map((p) => [p.location, p.neighborhood]),
  }))
  return { bands: LEVEL_BANDS, ratios: RATIOS, mobs }
}

/* ---------------- streamers ---------------- */
const loadStreamers = () =>
  fetchAll('streamers?select=name,description,youtube_url,tiktok_url&order=position,id')

/* ---------------- banned list ---------------- */
async function loadBanned() {
  const rows = await fetchAll('banned_users?select=nick,guild,nation,case_detail,status&order=nick,id')
  return rows.sort((a, b) => a.nick.localeCompare(b.nick, 'en', { sensitivity: 'base' }))
}

/* ---------------- npc exchange ---------------- */
async function loadExchange() {
  const rows = await fetchAll('exchange_npcs?select=id,name,is_event,exchange_items(*)'
    + '&order=name,id&exchange_items.order=position,id')
  return rows.filter((npc) => npc.exchange_items.length).map((npc) => {
    // Tabs appear in the order of their first row.
    const tabs = new Map()
    for (const i of npc.exchange_items) {
      if (!tabs.has(i.tab)) tabs.set(i.tab, [])
      tabs.get(i.tab).push({
        name: i.item,
        material: i.material,
        amount: i.amount,
        limit: i.exchange_limit,
        level: i.level_range.trim(),
        reset: i.reset_time.trim(),
        icon: i.icon.trim(),
      })
    }
    return {
      id: npc.id,
      name: npc.name,
      event: npc.is_event,
      tabs: [...tabs].map(([name, items]) => ({ name, items })),
    }
  }).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
}

// "3 times · Lv. 180-200 · resets daily at 04:00", or nothing.
function exchangeLimits(row) {
  const times = row.limit && `${row.limit} ${row.limit === 1 ? 'time' : 'times'}`
  return [times, row.level && `Lv. ${row.level}`, row.reset && `resets ${row.reset}`].filter(Boolean).join(' · ')
}

/* ---------------- home page ---------------- */
// Only what the cards show: a few KB, so the full data can wait for a search.
async function loadOverview() {
  const [quests, sets, mobs] = await Promise.all([
    // One row per quest, with the number of its steps that have a title.
    fetchAll('quests?select=category,quest_steps(count)&quest_steps.title=neq.&order=id'),
    fetchAll('collection_sets?select=id&order=id'),
    fetchAll('mobs?select=level&order=id'),
  ])
  const categories = new Map()
  for (const quest of quests) {
    const steps = quest.quest_steps[0]?.count
    if (steps) categories.set(quest.category, (categories.get(quest.category) || 0) + steps)
  }
  const questCategories = [...categories].sort((a, b) => b[1] - a[1])
  return {
    counts: {
      quests: questCategories.reduce((total, [, count]) => total + count, 0),
      sets: sets.length,
      mobs: mobs.length,
    },
    questCategories,
    mobBands: LEVEL_BANDS.map(([low, high]) =>
      [low, high, mobs.filter((m) => m.level >= low && m.level <= high).length]),
  }
}

/* ---------------- home page search ---------------- */
const unique = (values) => [...new Set(values.filter(Boolean))]

async function loadIndex() {
  const [quests, collections, mobData] = await Promise.all([loadQuests(), loadCollections(), loadMobs()])
  const steps = quests.flatMap((q) => q.steps.filter((s) => s.title).map((s) =>
    [s.title, q.title, s.npc, s.level, s.location, q.category, q.id]))
  return {
    quests: steps,
    sets: collections.sets.map((s) => [s.name, s.effects, unique(s.parts), s.id]),
    mobs: mobData.mobs.map((m) => [m.name, m.level, m.type, unique(m.drops.map((d) => d[0])), m.id]),
  }
}
