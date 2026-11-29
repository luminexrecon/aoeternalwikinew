// Conservative joins: only ignore the collection's "All Grade" wrapper.
// Enhancement levels, Event/No Trade variants and punctuation remain significant.
const GuideData = (() => {
  const EFFECTS = ['Magic Damage (%)', 'Earned Exp (%)']
  // Spelling-only corrections checked against tools/icon_aliases.json and
  // tools/exchange/*.txt. Icon equivalence alone is NOT proof of item identity.
  const ITEM_NAMES = {
    'royal attire': 'royal outfit',
    'cafe maid headdress': 'cafe maid headpiece',
    'trip to the cafe with cake': 'cafe cake mount',
    'bomris headdress': 'bomris headpiece',
    'therymathias dragon horn': 'therymathias dragon horns',
    'shining wayangg decoration': 'shining wayang decoration',
    'plain funny decoration': 'plain funny decorations',
    'cimson kronos warhorse': 'crimson kronos warhorse',
    'frankestein mask': 'frankenstein mask',
    'halloween sharp sryinge mount': 'halloween sharp syringe mount',
    'halloween simple intraveneous decoration': 'halloween simple intravenous decoration',
    'halloween ghost decoration': 'halloween ghost decorations',
    'valentines\'s affectionate outfit': 'valentine\'s affectionate outfit',
    'valentines\'s affectionate hat': 'valentine\'s affectionate hat',
    'raiment of endless eye': 'raiment of endless eyes',
    'vestments of the waves': 'vestment of the waves',
    'battle of the waves seahorses': 'battle of the waves seahorse',
    'azure leader\'s battle wings': 'azure leader\'s wings',
    'azure leader\'s battle majesty': 'azure leader\'s majesty',
    'mercilless spirit commander head decoration': 'merciless spirit commander head decoration',
    'mercilless spirit commander outfit': 'merciless spirit commander outfit',
    'creepy clark\'s costume': 'creepy clerk\'s costume',
    'end of season headdress': 'end of season headress',
    'hip-hop gambit headdress': 'hip-hop gambit headress',
  }
  const key = (text) => {
    const plain = (text || '').toLowerCase()
      .replace(/^\s*(?:\[all grade\]|all grade)\s*/i, '')
      .replace(/\s*:\s*/g, ': ').replace(/\(no\s*trade\)/g, '(no trade)')
      .replace(/\s+/g, ' ').trim()
    return ITEM_NAMES[plain] || plain
  }
  const sourceKey = (text) => (text || '').toLowerCase().replace(/\[event\]/gi, '').replace(/\s+/g, ' ').trim()
  const ALIASES = { nicolas: 'nikola' }

  function sourceNames(method, npcs) {
    const text = sourceKey(method)
    return npcs.filter((npc) => [sourceKey(npc.name), ...Object.entries(ALIASES)
      .filter(([, target]) => target === sourceKey(npc.name)).map(([alias]) => alias)]
      .some((name) => text === name || new RegExp(`(?:^|[^a-z0-9])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`).test(text)))
  }

  function build(sets, npcs, includeWithoutExchange = false) {
    const offers = npcs.flatMap((npc) => npc.tabs.flatMap((tab, tabIndex) =>
      tab.items.map((offer) => ({ ...offer, npc, tab: tab.name, tabIndex }))))
    return sets.flatMap((set) => {
      const effects = set.collection_set_effects.filter((e) => EFFECTS.includes(e.effect))
      if (!effects.length) return []
      let method = ''
      let sourceCost = ''
      let cell = 0
      const parts = [...set.collection_items].sort((a, b) => a.position - b.position || a.id - b.id)
        .map((item) => {
          // Blank source cells continue the previous merged source, as on Collection list.
          if (item.method.trim()) {
            if (item.method.trim() !== method) sourceCost = ''
            method = item.method.trim()
          }
          if ((item.cost || '').trim()) sourceCost = item.cost.trim()
          // A row with its own source or price starts a new cell, as on Collection list.
          if (item.method.trim() || (item.cost || '').trim()) cell++
          const sources = sourceNames(method, npcs)
          const exact = item.part.trim() ? offers.filter((offer) => key(offer.name) === key(item.part)
            && (!sources.length || sources.some((npc) => npc.id === offer.npc.id))) : []
          // A line of the price in brackets names the pack to exchange: "(Succubus Dress Box)".
          const packs = sourceCost.split('\n').flatMap((line) => line.trim().match(/^\((.+)\)$/)?.[1].toLowerCase() ?? [])
          const packOffers = offers.filter((offer) => packs.includes(offer.name.toLowerCase())
            && sources.some((npc) => npc.id === offer.npc.id))
          return { ...item, method, sourceCost, cell, sources, offers: exact, packOffers }
        })
      // Include partial and indirect routes when Collection names an Exchange NPC
      // or an item has a direct offer. Missing evidence stays visible, not invented.
      if (!includeWithoutExchange && !parts.some((p) => p.sources.length || p.offers.length)) return []
      const directComplete = parts.every((p) => p.offers.length && p.offers.every((o) => o.amount !== null))
      return [{ ...set, effects, parts, directComplete, matched: parts.filter((p) => p.offers.length).length,
        npcNames: [...new Set(parts.flatMap((p) => [...p.sources.map((n) => n.name), ...p.offers.map((o) => o.npc.name)]))] }]
    })
  }
  function totals(sets, selectedEffect = '', selectedClass = 'All Classes') {
    const classes = selectedClass === 'All Classes' ? ['Melee', 'Range', 'Mage'] : [selectedClass]
    return EFFECTS.filter((effect) => !selectedEffect || effect === selectedEffect).map((effect) => ({
      effect,
      classes: classes.map((className) => {
        let value = 0
        let unknown = 0
        let count = 0
        for (const set of sets) {
          const bonuses = set.effects.filter((bonus) => bonus.effect === effect
            && (bonus.class === 'All Classes' || bonus.class === className))
          if (bonuses.length) count++
          for (const bonus of bonuses) {
            if (typeof bonus.value === 'number' && Number.isFinite(bonus.value)) value += bonus.value
            else unknown++
          }
        }
        return { className, value: Math.round(value * 1000000) / 1000000, count, unknown }
      }),
    }))
  }
  return { EFFECTS, key, build, totals }
})()
if (typeof module !== 'undefined') module.exports = GuideData
