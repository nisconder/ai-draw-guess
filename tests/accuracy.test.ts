import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { calculateAccuracy } from '../lib/accuracy'
import { getGameHistory, saveGameResult } from '../lib/storage'
import type { GameHistory } from '../lib/types'

test('accuracy counts every finished round', () => {
  assert.equal(calculateAccuracy(1, 3), 0.25)
  assert.equal(calculateAccuracy(0, 3), 0)
  assert.equal(calculateAccuracy(10, 0), 1)
  assert.equal(calculateAccuracy(0, 0), 0)
})

test('legacy history is corrected from round counts and survives the next save', () => {
  const legacy: GameHistory = {
    date: '2025-01-01T00:00:00.000Z', mode: 'survival', difficulty: 'normal',
    score: 10, wordsCompleted: 1, livesLost: 3, longestStreak: 1,
    accuracy: -2, achievementsUnlocked: ['first-game'],
  }
  const key = 'survival-rush-history'
  const data = new Map([[key, JSON.stringify([legacy])]])
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name: string) => data.get(name) ?? null,
      setItem: (name: string, value: string) => data.set(name, value),
    },
  })
  try {
    const corrected = { ...legacy, accuracy: 0.25 }
    assert.deepEqual(getGameHistory(), [corrected])
    saveGameResult(corrected)
    const [newGame, oldGame] = JSON.parse(data.get(key)!)
    assert.equal(newGame.accuracy, 0.25)
    assert.deepEqual(oldGame, corrected)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
