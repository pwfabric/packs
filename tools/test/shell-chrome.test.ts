/**
 * The shell-shape gate reads the chrome a snippet builds (tools/lib/shell-chrome.mjs).
 *
 * A bottom-bar shell now draws a navbar from md up in place of its bar. That is
 * still ONE navigation per screen — the bar's wide form — so it is `bottombar`.
 * A navbar and a bottom bar visible at the same width are still two chromes.
 */
import { describe, it, expect } from 'vitest'
// @ts-expect-error — a zero-dependency .mjs with no type declarations
import { chromeOfSnippet } from '../lib/shell-chrome.mjs'

const WIDE = ['md', 'lg', 'xl', '2xl']
const col = (children: unknown[]) => ({ id: 's', type: 'container', props: {}, children })
const bar = (layout: Record<string, unknown> = {}) => ({ id: 'b', type: 'bottom-bar', props: {}, layout })
const nav = (layout: Record<string, unknown> = {}) => ({ id: 'n', type: 'navbar', props: {}, layout })

describe('chromeOfSnippet', () => {
  it('a bottom bar alone is bottombar; a navbar alone is topbar', () => {
    expect(chromeOfSnippet(col([bar()]))).toBe('bottombar')
    expect(chromeOfSnippet(col([nav()]))).toBe('topbar')
  })

  it('a navbar shown only where the bar is hidden is the bar\'s wide form: bottombar', () => {
    expect(chromeOfSnippet(col([nav({ showOn: WIDE }), bar({ hideOn: WIDE })]))).toBe('bottombar')
  })

  it('visibility set on an ancestor counts too', () => {
    const wrapped = { id: 'w', type: 'container', props: {}, layout: { showOn: WIDE }, children: [nav()] }
    expect(chromeOfSnippet(col([wrapped, bar({ hideOn: WIDE })]))).toBe('bottombar')
  })

  it('both visible at some width is still two chromes', () => {
    expect(chromeOfSnippet(col([nav(), bar()]))).toBe('bottombar + topbar')
    expect(chromeOfSnippet(col([nav({ showOn: ['lg', 'xl', '2xl'] }), bar({ hideOn: ['xl', '2xl'] })]))).toBe('bottombar + topbar')
  })

  it('a rail and a top bar are a composite', () => {
    expect(chromeOfSnippet(col([nav(), { id: 'r', type: 'sidebar', props: {} }]))).toBe('composite')
  })
})
