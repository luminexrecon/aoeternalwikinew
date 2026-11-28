const test = require('node:test')
const assert = require('node:assert/strict')
const { build, key } = require('../assets/guide-data.js')
const fixture = (name, amount = 40) => build([{
  id: 1, name: 'Test', collection_set_effects: [{ effect: 'Earned Exp (%)', class: 'All Classes', value: 1 }],
  collection_items: [{ id: 1, position: 1, part: name, method: 'Calypso' }],
}], [{ id: 'calypso', name: 'Calypso', tabs: [{ name: 'Event', items: [{ name: 'Bomris Headpiece', amount, material: 'Coupon' }] }] }])
test('reviewed spelling correction resolves real offer with original name', () => {
  const rows = fixture('[All Grade] Bomris Headdress')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].parts[0].offers[0].name, 'Bomris Headpiece')
})
test('unknown amount keeps route visible without claiming completeness', () => {
  const rows = fixture('Bomris Headpiece', null)
  assert.equal(rows[0].directComplete, false)
  assert.equal(rows[0].parts[0].offers[0].amount, null)
})
test('known spelling correction does not erase variants or grade', () => {
  assert.notEqual(key('Bomris Headdress (Event)'), key('Bomris Headpiece'))
  assert.equal(fixture('+10 Bomris Headdress')[0].parts[0].offers.length, 0)
})
test('colon whitespace and NoTrade whitespace normalized without removing variants', () => {
  assert.equal(key('Reombarth : The Quiet'), key('Reombarth: The Quiet'))
  assert.equal(key('Hat (NoTrade)'), key('Hat (No Trade)'))
  assert.notEqual(key('Hat (NoTrade)'), key('Hat'))
})
