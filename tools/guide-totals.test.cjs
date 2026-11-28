const test = require('node:test')
const assert = require('node:assert/strict')
const { build, totals } = require('../assets/guide-data.js')
const magic = 'Magic Damage (%)'
const exp = 'Earned Exp (%)'
const set = (...effects) => ({ effects })
const bonus = (effect, value, cls = 'All Classes') => ({ effect, value, class: cls })
test('All Classes included once per class, class-specific bonuses kept separate', () => {
  const rows = totals([set(bonus(magic, 3)), set(bonus(magic, 2, 'Mage')), set(bonus(exp, 5))])
  assert.deepEqual(rows[0].classes.map(r => r.value), [3, 3, 5])
  assert.deepEqual(rows[0].classes.map(r => r.count), [1, 1, 2])
  assert.deepEqual(rows[1].classes.map(r => r.value), [5, 5, 5])
})
test('indirect NPC routes stay visible and contribute nominal bonus without invented offers', () => {
  const rows = build([{
    id: 1, collection_set_effects: [bonus(magic, 10)],
    collection_items: [{ id: 1, position: 1, part: '+10 Armor', method: '+5 Box from NPC Nicolas' }],
  }], [{ id: 'nikola', name: 'Nikola', tabs: [] }])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].directComplete, false)
  assert.deepEqual(rows[0].parts[0].offers, [])
  assert.equal(totals(rows, magic, 'Mage')[0].classes[0].value, 10)
})
test('player-selected quest, drop, and blank-source sets stay included without Exchange', () => {
  const fixtures = ['', 'Main Quest', 'Olympus Tower'].map((method, id) => ({
    id, collection_set_effects: [bonus(magic, 5)],
    collection_items: [{ id, position: 1, part: '+10 Weapon', method }],
  }))
  assert.equal(build(fixtures, []).length, 0)
  const rows = build(fixtures, [], true)
  assert.equal(rows.length, 3)
  assert.equal(totals(rows, magic, 'Mage')[0].classes[0].value, 15)
  assert.ok(rows.every(row => row.parts[0].offers.length === 0))
})
test('effect and class filters restrict totals', () => {
  const rows = totals([set(bonus(magic, 3), bonus(exp, 7))], exp, 'Mage')
  assert.deepEqual(rows, [{ effect: exp, classes: [{ className: 'Mage', value: 7, count: 1, unknown: 0 }] }])
})
test('empty results return zero; missing values reported, not silently added', () => {
  assert.equal(totals([], magic, 'Range')[0].classes[0].value, 0)
  const row = totals([set(bonus(magic, null)), set(bonus(magic, 0.1)), set(bonus(magic, 0.2))], magic, 'Mage')[0].classes[0]
  assert.equal(row.value, 0.3)
  assert.equal(row.unknown, 1)
})
