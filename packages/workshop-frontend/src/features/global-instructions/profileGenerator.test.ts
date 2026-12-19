import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUICK_PROFILE_ANSWERS,
  RECOMMENDED_PROFILE_TOKENS,
  buildProfileResearchPrompt,
  compileQuickProfile,
  estimateProfileTokens,
} from './profileGenerator'

describe('estimateProfileTokens', () => {
  it('returns zero for empty or whitespace-only text', () => {
    expect(estimateProfileTokens('')).toBe(0)
    expect(estimateProfileTokens('   \n\t  ')).toBe(0)
  })

  it('estimates tokens from trimmed UTF-8 byte length', () => {
    expect(estimateProfileTokens('abcd')).toBe(1)
    expect(estimateProfileTokens('  abcde  ')).toBe(2)
  })
})

describe('compileQuickProfile', () => {
  it('compiles default selections into a compact profile under the recommended token budget', () => {
    const profile = compileQuickProfile({
      ...DEFAULT_QUICK_PROFILE_ANSWERS,
      about: 'Staff engineer working on developer tools and automation.',
      notes: 'Include links to primary sources.',
    })
    expect(profile).toContain('# About me\nStaff engineer working on developer tools and automation.')
    expect(profile).toContain('# How I think')
    expect(profile).toContain('# How I consume information')
    expect(profile).toContain('# How I communicate')
    expect(profile).toContain('# How to work with me')
    expect(profile).toContain('Include links to primary sources.')
    expect(estimateProfileTokens(profile)).toBeLessThanOrEqual(RECOMMENDED_PROFILE_TOKENS)
  })

  it('omits sections that have no selection or text', () => {
    const profile = compileQuickProfile({
      about: '',
      information: 'none',
      decisions: 'compare-options',
      communication: 'none',
      initiative: 'none',
      notes: '   ',
    })
    expect(profile).toBe('# How I think\nCompare viable options concisely in a table or list and let me decide.')
  })

  it('returns an empty string when every option is unset', () => {
    expect(compileQuickProfile({
      about: ' ',
      information: 'none',
      decisions: 'none',
      communication: 'none',
      initiative: 'none',
      notes: '',
    })).toBe('')
  })
})

describe('buildProfileResearchPrompt', () => {
  it('instructs expansive authorized research, self-challenge, and compact compilation', () => {
    const prompt = buildProfileResearchPrompt('')
    expect(prompt).toContain('connected resources')
    expect(prompt).toContain(`~${RECOMMENDED_PROFILE_TOKENS} tokens`)
    expect(prompt).toContain('Exclude secrets, credentials')
    expect(prompt).toContain('# About me')
    expect(prompt).toContain('# How to work with me')
  })

  it('asks for a clear comparison when refining an existing profile without embedding its text', () => {
    const prompt = buildProfileResearchPrompt('Sensitive custom note should not leak into prompt.')
    expect(prompt).toContain('already have a saved global profile')
    expect(prompt).not.toContain('Sensitive custom note')
  })
})
