import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { calculateAccuracy } from '../lib/accuracy'
import { getGameHistory, getGameStats, saveGameResult } from '../lib/storage'
import type { GameHistory } from '../lib/types'

test('accuracy counts every finished round', () => {
  assert.equal(calculateAccuracy(1, 3), 0.25)
  assert.equal(calculateAccuracy(0, 3), 0)
  assert.equal(calculateAccuracy(10, 0), 1)
  assert.equal(calculateAccuracy(0, 0), 0)
})

const legacy: GameHistory = {
  date: '2025-01-01T00:00:00.000Z', mode: 'survival', difficulty: 'normal',
  score: 10, wordsCompleted: 1, livesLost: 3, longestStreak: 1,
  accuracy: -2, achievementsUnlocked: ['first-game'],
}
const key = 'survival-rush-history'

function withHistory(entries: unknown[], check: (data: Map<string, string>) => void) {
  const data = new Map([[key, JSON.stringify(entries)]])
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name: string) => data.get(name) ?? null,
      setItem: (name: string, value: string) => data.set(name, value),
    },
  })
  try {
    check(data)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
}

test('legacy history is corrected from round counts and survives the next save', () => {
  withHistory([legacy], data => {
    const corrected = { ...legacy, accuracy: 0.25 }
    assert.deepEqual(getGameHistory(), [corrected])
    saveGameResult(corrected)
    const [newGame, oldGame] = JSON.parse(data.get(key)!)
    assert.equal(newGame.accuracy, 0.25)
    assert.deepEqual(oldGame, corrected)
  })
})

test('corrupt rows do not hide valid games or break the history panel', () => {
  withHistory([null, legacy, { ...legacy, score: '10' }, { ...legacy, livesLost: -1 },
    { ...legacy, achievementsUnlocked: null }, { ...legacy, date: 'invalid' }], () => {
    assert.deepEqual(getGameStats(), {
      totalGames: 1, totalScore: 10, totalWordsCompleted: 1, totalLivesLost: 3,
      averageScore: 10, bestScore: 10, bestStreak: 1, totalAchievements: 1,
    })
    assert.deepEqual(getGameHistory(), [{ ...legacy, accuracy: 0.25 }])
    assert.equal(getGameStats([]).totalGames, 0)
  })
  withHistory([null], () => {
    assert.equal(getGameStats().averageScore, 0)
    assert.equal(getGameStats().totalGames, 0)
  })
})
