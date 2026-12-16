import { describe, it, expect } from 'vitest'
import { generateId, createNote, countWords, DEFAULT_SETTINGS, EMOJIS } from './utils'

describe('generateId', () => {
  it('returns a non-empty alphanumeric string', () => {
    expect(generateId()).toMatch(/^[a-z0-9]+$/)
  })

  it('does not repeat across many calls', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => generateId()))
    expect(ids.size).toBe(1000)
  })
})

describe('createNote', () => {
  it('fills in id, timestamps and defaults to empty content', () => {
    const note = createNote('📝', 'Groceries')
    expect(note.icon).toBe('📝')
    expect(note.name).toBe('Groceries')
    expect(note.content).toBe('')
    expect(note.id).toBeTruthy()
    expect(note.createdAt).toBe(note.updatedAt)
    expect(Number.isNaN(Date.parse(note.createdAt))).toBe(false)
  })

  it('keeps the content it is given', () => {
    expect(createNote('🌸', 'n', '<p>hi</p>').content).toBe('<p>hi</p>')
  })
})

describe('countWords', () => {
  it('is zero for empty or tag-only html', () => {
    expect(countWords('')).toBe(0)
    expect(countWords('<p></p><br>')).toBe(0)
    expect(countWords('   ')).toBe(0)
  })

  it('counts words across tags and whitespace', () => {
    expect(countWords('<h1>Hello</h1><p>brave   new\nworld</p>')).toBe(4)
  })

  it('treats a tag boundary as a word break', () => {
    expect(countWords('<p>one</p><p>two</p>')).toBe(2)
  })
})

describe('defaults', () => {
  it('keeps settings inside the ranges the UI allows', () => {
    expect(DEFAULT_SETTINGS.fontSize).toBeGreaterThanOrEqual(12)
    expect(DEFAULT_SETTINGS.fontSize).toBeLessThanOrEqual(18)
    expect(DEFAULT_SETTINGS.opacity).toBeGreaterThanOrEqual(0.3)
    expect(DEFAULT_SETTINGS.opacity).toBeLessThanOrEqual(1)
    expect(DEFAULT_SETTINGS.accent).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('has no duplicate note icons', () => {
    expect(new Set(EMOJIS).size).toBe(EMOJIS.length)
  })
})
