import test from 'node:test'
import assert from 'node:assert/strict'
import { extractJson, validateItinerary } from '../src/utils/jsonExtract.js'

test('从 ```json 代码块提取', () => {
  const text = '好的\n```json\n{"city":"北京","days":3}\n```\n再见'
  const r = extractJson(text)
  assert.equal(r.success, true)
  assert.equal(r.data.city, '北京')
})

test('从裸 JSON 文本提取', () => {
  const text = '{"city":"上海","days":2}'
  const r = extractJson(text)
  assert.equal(r.success, true)
  assert.equal(r.data.city, '上海')
})

test('尾逗号自动清洗', () => {
  const text = '```json\n{"a":1,}\n```'
  const r = extractJson(text)
  assert.equal(r.success, true)
  assert.equal(r.data.a, 1)
})

test('无法解析返回 success:false', () => {
  const text = '```json\n{不是合法json}\n```'
  const r = extractJson(text)
  assert.equal(r.success, false)
  assert.ok(r.error)
})

test('validateItinerary 校验 dailyItinerary', () => {
  assert.equal(validateItinerary({ dailyItinerary: [{ day: 1 }] }), true)
  assert.equal(validateItinerary({ city: '北京' }), false)
  assert.equal(validateItinerary(null), false)
})
