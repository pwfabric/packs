/**
 * consent-banner (B1, B28): the block that asks the visitor for consent to the
 * app's scripts of a category and records the answer (envelope §2.2,
 * `context.setConsent`). Every word is a prop; the block writes none.
 */
import { describe, it, expect, afterEach, vi } from 'vitest'
import * as React from 'react'
import { render, cleanup, fireEvent, act } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { ConsentBannerBlock } from '../atoms/blocks/feedback/consent-banner/component.js'
import { applied } from '../../../tools/test-support/applied-props.js'

afterEach(() => {
  cleanup()
  document.documentElement.style.removeProperty('scroll-padding-bottom')
})

type Ctx = { consentCategories?: string[]; consent?: Record<string, boolean>; setConsent?: (a: Record<string, boolean>) => void }

const WORDS = {
  title: 'Cookies',
  message: 'We measure visits only with your consent.',
  acceptLabel: 'Accept',
  rejectLabel: 'Essential only',
  settingsLabel: 'Cookie settings',
}

function el(props: Record<string, unknown>, context: Ctx): React.ReactElement {
  const Comp = ConsentBannerBlock as unknown as React.FC<Record<string, unknown>>
  const p = { ...WORDS, ...props }
  return <Comp props={applied('consent-banner', p)} block={{ id: 'cb', type: 'consent-banner', props: p, layout: {} }} context={{ interactionMode: 'live', ...context }} />
}

const dialog = (c: HTMLElement): HTMLElement | null => c.querySelector('[role="dialog"]')
const button = (c: HTMLElement, word: string): HTMLButtonElement =>
  [...c.querySelectorAll('button')].find((b) => b.textContent === word) as HTMLButtonElement

describe('consent-banner', () => {
  it('draws nothing when the app’s scripts name no category it asks about', () => {
    const { container } = render(el({}, { consentCategories: [], consent: {} }))
    expect(container.innerHTML).toBe('')
    const other = render(el({ category: 'analytics' }, { consentCategories: ['support'], consent: {} }))
    expect(other.container.innerHTML).toBe('')
  })

  it('draws nothing in the first frame (the build knows no visitor)', () => {
    expect(renderToString(el({}, { consentCategories: ['analytics'], consent: {} }))).toBe('')
  })

  it('an unanswered category opens the dialog once mounted, beside the settings button', () => {
    const { container } = render(el({}, { consentCategories: ['analytics'], consent: {} }))
    expect(button(container, 'Cookie settings')).toBeTruthy()
    const d = dialog(container)
    expect(d).not.toBeNull()
    expect(d!.getAttribute('aria-modal')).toBe('false')
    expect(d!.textContent).toContain('We measure visits only with your consent.')
  })

  it('a stored answer draws no dialog; the settings button is there and asks again', () => {
    const { container } = render(el({}, { consentCategories: ['analytics'], consent: { analytics: false } }))
    expect(dialog(container)).toBeNull()
    const settings = button(container, 'Cookie settings')
    expect(settings).toBeTruthy()
    fireEvent.click(settings)
    expect(dialog(container)).not.toBeNull()
  })

  it('the stored answer arriving in the update after hydration does not open the dialog', async () => {
    // The runtime hands `{}` while hydrating and the stored answer right after.
    const Comp = ConsentBannerBlock as unknown as React.FC<Record<string, unknown>>
    const p = { ...WORDS }
    function Host(): React.ReactElement {
      const [consent, setC] = React.useState<Record<string, boolean>>({})
      React.useLayoutEffect(() => setC({ analytics: true }), [])
      return <Comp props={applied('consent-banner', p)} block={{ id: 'cb', type: 'consent-banner', props: p, layout: {} }} context={{ consentCategories: ['analytics'], consent }} />
    }
    const { container } = render(<Host />)
    await act(async () => {})
    expect(dialog(container)).toBeNull()
  })

  it('accept and reject each call setConsent once with the right value, and close', () => {
    for (const [word, value] of [['Accept', true], ['Essential only', false]] as const) {
      const setConsent = vi.fn()
      const { container } = render(el({}, { consentCategories: ['analytics'], consent: {}, setConsent }))
      fireEvent.click(button(container, word))
      expect(setConsent).toHaveBeenCalledTimes(1)
      expect(setConsent).toHaveBeenCalledWith({ analytics: value })
      expect(dialog(container)).toBeNull()
      cleanup()
    }
  })

  it('several categories: accept all and reject all stay one click; preferences record exactly what is ticked', () => {
    const setConsent = vi.fn()
    const choices = [
      { category: 'analytics', label: 'Measurement' },
      { category: 'advertising', label: 'Advertising', text: 'Ads that follow you.' },
      { category: 'chat', label: 'Chat' },
    ]
    const ctx = { consentCategories: ['analytics', 'advertising'], consent: { analytics: true }, setConsent }
    const { container } = render(el({ choices, preferencesLabel: 'Choose', saveLabel: 'Save' }, ctx))
    // A choice no script names is not asked about.
    fireEvent.click(button(container, 'Choose'))
    const boxes = [...container.querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[]
    expect(boxes.map((b) => b.name)).toEqual(['analytics', 'advertising'])
    // Each switch starts at the visitor's earlier answer, off without one.
    expect(boxes.map((b) => b.checked)).toEqual([true, false])
    fireEvent.click(boxes[1]!)
    fireEvent.click(button(container, 'Save'))
    expect(setConsent).toHaveBeenCalledTimes(1)
    expect(setConsent).toHaveBeenCalledWith({ analytics: true, advertising: true })
  })

  it('sits above the engine’s language strip (scroll-padding-bottom on the document)', () => {
    document.documentElement.style.setProperty('scroll-padding-bottom', '64px')
    const { container } = render(el({}, { consentCategories: ['analytics'], consent: {} }))
    const box = dialog(container)!
    const layer = box.parentElement as HTMLElement
    expect(parseFloat(layer.style.bottom)).toBeGreaterThan(64)
  })

  it('writes no word of its own: with no props it draws empty buttons', () => {
    const Comp = ConsentBannerBlock as unknown as React.FC<Record<string, unknown>>
    const { container } = render(
      <Comp props={applied('consent-banner', {})} block={{ id: 'cb', type: 'consent-banner', props: {}, layout: {} }} context={{ consentCategories: ['analytics'], consent: {} }} />,
    )
    container.querySelectorAll('style').forEach((n) => n.remove())
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0)
    expect(container.textContent).toBe('')
  })

  it('the settings button takes the ink it is given', () => {
    const { container } = render(el({ settingsInk: 'var(--pw-color-text-muted)' }, { consentCategories: ['analytics'], consent: { analytics: true } }))
    expect(button(container, 'Cookie settings').style.color).toBe('var(--pw-color-text-muted)')
  })
})
