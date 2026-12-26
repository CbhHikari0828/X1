import assert from 'node:assert/strict'
import test from 'node:test'
import { labels } from '../src/algorithms/labels.js'
import { strings } from '../src/strings.js'
import { toolMessages } from '../src/toolMessages.js'
import { toolsByLocale } from '../src/tools.js'

test('both languages provide the same labels and message formatters', () => {
  for (const { en, zh } of [strings, toolMessages, labels]) {
    assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
    for (const key of Object.keys(en)) {
      assert.equal(typeof en[key], typeof zh[key], key)
      for (const value of [en[key], zh[key]]) {
        const text = typeof value === 'function' ? value(1, 2) : value
        assert.ok(text.trim() && !text.includes('undefined'), key)
      }
    }
  }
})

test('language changes preserve tool IDs and allow searches in either language', () => {
  const { en, zh } = toolsByLocale
  assert.deepEqual(en.map(tool => tool.id), zh.map(tool => tool.id))
  for (const tools of [en, zh]) {
    for (const [i, tool] of tools.entries()) {
      for (const name of [en[i].name, zh[i].name]) {
        assert.ok(tool.keywords.includes(name.toLowerCase().replaceAll(' ', '')), name)
      }
    }
  }
})

test('search still finds each tool by its task after shortening the card copy', () => {
  const tasks = {
    word: ['word document', 'convert files', '文档转换'],
    audio: ['transcribe media', '音频', '音视频转写'],
    web: ['extract web text', 'web page', '网页采集'],
    algorithms: ['visualization', '算法讲解'],
  }
  for (const tools of Object.values(toolsByLocale)) {
    for (const [id, queries] of Object.entries(tasks)) {
      const tool = tools.find(item => item.id === id)
      for (const query of queries) assert.ok(tool.keywords.includes(query.replaceAll(' ', '')), query)
    }
  }
})
