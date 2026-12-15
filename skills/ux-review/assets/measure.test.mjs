// Run: node --test skills/ux-review/assets/measure.test.mjs
// Covers the colour maths only; the DOM walk is checked against fixtures/ in a real browser (see README, "Testing").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('./measure.js', import.meta.url), 'utf8')
const { contrast, over } = new Function(`return (${src})`)()(true)

test('measure.js is one function expression, as the evaluate tools need', () => {
  assert.match(src, /^\(probe\) => \{/)
})

test('contrast matches WCAG reference values', () => {
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21)
  assert.equal(contrast([255, 255, 255], [0, 0, 0]), 21)
  assert.equal(contrast([0x76, 0x76, 0x76], [255, 255, 255]), 4.54) // the lightest grey that passes AA on white
  assert.equal(contrast([0x9c, 0xa3, 0xaf], [255, 255, 255]), 2.54) // fixtures/signup.html hint text
})

test('a translucent layer is composited before it is measured', () => {
  assert.deepEqual(over([0, 0, 0, 0.5], [255, 255, 255]), [128, 128, 128])
  assert.deepEqual(over([10, 20, 30], [255, 255, 255]), [10, 20, 30])
})
