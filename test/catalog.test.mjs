import assert from 'node:assert/strict'
import test from 'node:test'
import { binaryEntry, insertionEntry, pathEntry, createCatalog } from '../src/algorithms/catalog.js'

test('only published entries contribute to the index, topics and search results', () => {
  const catalog = createCatalog([
    binaryEntry,
    { ...insertionEntry, published: false },
    pathEntry,
    { ...binaryEntry, id: 'second-search', published: true },
  ])
  assert.deepEqual(catalog.lessons.map(item => item.id), ['binary-search', 'shortest-path', 'second-search'])
  assert.deepEqual(catalog.topics.map(topic => topic.en), ['Search', 'Graphs'])
  assert.deepEqual(catalog.findLessons('插入'), [])
})

test('search works across languages and respects the selected topic', () => {
  const { findLessons } = createCatalog([binaryEntry, insertionEntry, pathEntry])
  for (const query of ['Shortest Path', 'shortest-path', ' B f S ', '广度优先', '迷宫']) {
    assert.deepEqual(findLessons(query).map(item => item.id), ['shortest-path'])
  }
  assert.equal(findLessons('插入', 'Sorting')[0].id, 'insertion-sort')
  assert.equal(findLessons('插入', 'Search').length, 0)
  assert.equal(findLessons('  ').length, 3)
  assert.equal(findLessons('search二分').length, 0)
})

test('large catalogs include standalone pages without loading their visualizations', () => {
  const entries = Array.from({ length: 120 }, (_, i) => ({
    id: 'page-' + i,
    title: { en: 'Exercise ' + i, zh: '练习 ' + i },
    load: () => assert.fail('Listing or searching should not load the lesson'),
  }))
  const { lessons, topics, findLessons } = createCatalog(entries)
  assert.equal(lessons.length, 120)
  assert.deepEqual(topics, [{ en: 'Other', zh: '其他' }])
  assert.equal(findLessons('练习119', 'Other')[0].id, 'page-119')
})
