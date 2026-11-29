const test = require('node:test')
const assert = require('node:assert/strict')
const { build, key } = require('../assets/guide-data.js')
const npc = { id: 'calypso', name: 'Calypso', tabs: [{ name: 'Event', items: [{ name: 'Hat', material: 'Coupon', amount: 50 }, { name: '+0 Sword', material: 'Coin', amount: 1 }] }] }
const set = (parts, effects = [{ effect: 'Magic Damage (%)', class: 'All Classes', value: 3 }]) => ({ id: 1, name: 'Test', collection_set_effects: effects, collection_items: parts.map((p, i) => ({ id: i, position: i, method: '', ...p })) })
test('All Grade wrapper ignored; enhancement and variants preserved', () => {
  assert.equal(key('[All Grade] Hat'), key('Hat'))
  assert.notEqual(key('+10 Sword'), key('+0 Sword'))
  assert.notEqual(key('Hat (Event)'), key('Hat'))
})
test('merged NPC source carried forward; exact item cost retained', () => {
  const rows = build([set([{ part: '[All Grade] Hat', method: 'Calypso' }, { part: '+10 Sword' }])], [npc])
  assert.equal(rows[0].directComplete, false)
  assert.equal(rows[0].parts[1].offers.length, 0)
  assert.equal(rows[0].matched, 1)
  const complete = build([set([{ part: '[All Grade] Hat', method: 'Calypso' }, { part: '+0 Sword' }])], [npc])
  assert.equal(complete[0].parts[0].offers[0].amount, 50)
  assert.equal(complete[0].parts[1].sources[0].name, 'Calypso')
})
test('rows of one merged cell are numbered together; a new price starts a new cell', () => {
  const [row] = build([set([{ part: 'A', method: 'Calypso', cost: 'Coin x1' }, { part: 'B' }, { part: 'C', method: '?', cost: '?' },
    { part: 'D' }, { part: 'E', cost: 'Coin x2' }])], [npc])
  assert.deepEqual(row.parts.map((p) => p.cell), [1, 1, 2, 2, 3])
  assert.equal(row.parts[3].method, '?')
})
test('a pack named in brackets is found at the named NPC only, for every row of its cell', () => {
  const other = { id: 'other', name: 'Other', tabs: [{ name: 'General', items: [{ name: 'Gift Box', material: 'Coin', amount: 1 }] }] }
  const shop = { ...npc, tabs: [...npc.tabs, { name: 'Event 2', items: [{ name: 'Gift Box', material: 'Coin', amount: 2 }] }] }
  const [row] = build([set([{ part: 'A', method: 'Calypso', cost: 'Coin x2\n(Gift Box)' }, { part: 'B' },
    { part: 'C', method: 'Calypso', cost: 'Coin x2' }])], [shop, other])
  assert.deepEqual(row.parts.map((p) => p.packOffers.map((o) => [o.npc.id, o.tabIndex])), [[['calypso', 1]], [['calypso', 1]], []])
})
test('unmatched item remains uncertain; unrelated effects excluded', () => {
  assert.equal(build([set([{ part: 'Unknown', method: 'Calypso' }])], [npc])[0].matched, 0)
  assert.equal(build([set([{ part: 'Hat' }], [{ effect: 'Attack (%)' }])], [npc]).length, 0)
})
test('named source prevents matching different NPC', () => {
  const other = { ...npc, id: 'other', name: 'Other', tabs: [{ name: 'General', items: [] }] }
  assert.equal(build([set([{ part: 'Hat', method: 'Other' }])], [npc, other])[0].matched, 0)
})
test('no data and blank item names do not create false matches', () => {
  assert.deepEqual(build([], []), [])
  assert.equal(build([set([{ part: '', method: 'Calypso' }])], [npc])[0].matched, 0)
})
