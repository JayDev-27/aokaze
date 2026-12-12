import test from 'node:test'
import assert from 'node:assert/strict'
import { gamePoint, stickVector, pinchZoom, holdControl } from '../src/touch.js'

test('Portrait turns touch coordinates into the same landscape positions', () => {
  assert.deepEqual(gamePoint({ clientX: 100, clientY: 640 }, true, 390), [640, 290])
  assert.deepEqual(gamePoint({ clientX: 640, clientY: 290 }, false, 844), [640, 290])
})
test('Joystick ignores small tremors and limits diagonal speed', () => {
  assert.deepEqual(stickVector(3, 1, 90), [0, 0])
  assert.deepEqual(stickVector(30, -40, 100), [0.6, -0.8])
  assert.deepEqual(stickVector(0, -16, 100), [0, -0.5])
})
test('Pinch ignores jitter and keeps gameplay within the chase camera range', () => {
  for (let i = -16; i <= 16; i++) assert.equal(pinchZoom(200, 200 + i, 5.55, false), 5.55)
  assert.equal(pinchZoom(500, 20, 5.55, false), 7.5)
  assert.equal(pinchZoom(120, 700, 5.55, false), 2.6)
  assert.equal(pinchZoom(120, 700, 5.55, true), 0.64)
})
test('A held control survives unrelated touches and recovers on capture loss and rotation', () => {
  const el = {
    setPointerCapture(id) {
      this.id = id
    },
    hasPointerCapture(id) {
      return this.id === id
    },
    releasePointerCapture() {
      this.id = null
    },
  }
  let moves = 0,
    stops = 0
  const reset = holdControl(
    el,
    () => {},
    () => stops++,
    () => moves++,
  )
  const a = { pointerId: 1 },
    b = { pointerId: 2 }
  el.onpointerdown(a)
  el.onpointerdown(b)
  el.onpointermove(b)
  el.onpointerup(b)
  assert.equal(stops, 0)
  el.onpointermove(a)
  assert.equal(moves, 1)
  el.onlostpointercapture(a)
  el.onpointerup(a)
  assert.equal(stops, 1)
  el.onpointerdown(b)
  reset()
  assert.equal(el.id, null)
  el.onpointerdown(a)
  el.onpointercancel(a)
  assert.equal(stops, 3)
})
