import { describe, expect, it } from 'vitest'
import { pluralizeUk } from './plural'

describe('pluralizeUk', () => {
  it('uses the right Ukrainian plural form', () => {
    expect(pluralizeUk(1, 'активна', 'активні', 'активних')).toBe('1 активна')
    expect(pluralizeUk(3, 'активна', 'активні', 'активних')).toBe('3 активні')
    expect(pluralizeUk(5, 'активна', 'активні', 'активних')).toBe('5 активних')
    expect(pluralizeUk(21, 'активна', 'активні', 'активних')).toBe(
      '21 активна',
    )
    expect(pluralizeUk(0, 'активна', 'активні', 'активних')).toBe(
      '0 активних',
    )
  })
})
