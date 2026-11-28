const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const context = vm.createContext({})
vm.runInContext(fs.readFileSync(require.resolve('../assets/db.js'), 'utf8'), context)
const correct = (id, items) => context.correctCollection({ id, collection_items: items })
test('Royal Crown and Outfit use correct Exchange images; input unchanged', () => {
  const items = [{ id: 1405, icon: 'wrong.png' }, { id: 1406, icon: 'wrong.png' }]
  const result = correct(275, items).collection_items
  assert.equal(result[0].icon, 'assets/exchange-icons/royal-crown.png')
  assert.equal(result[1].icon, 'assets/exchange-icons/royal-outfit.png')
  assert.equal(result[1].method, 'Manager Nimrod')
  assert.equal(items[0].icon, 'wrong.png')
})
test('Wedding and Santa retain distinct confirmed NPC sources', () => {
  const items = correct(263, [1351, 1352, 1353, 1354].map(id => ({ id }))).collection_items
  assert.equal(items[0].method, 'Crying Anna')
  assert.equal(items[1].method, 'Crying Anna')
  assert.equal(items[2].method, 'Little Match Girl')
  assert.equal(items[3].method, 'Little Match Girl')
  assert.equal(items[3].part, 'Santa Outfit (Event)')
})
