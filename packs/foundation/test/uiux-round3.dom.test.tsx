/**
 * The third UI/UX round, from the lab's experiment E (33 apps on engine r3,
 * foundation 3.5.0) and the after-arm builds. Each block of tests names the
 * finding it closes; "SIDE EFFECT" means builders removed a feature to pass
 * the check because the block itself fell short.
 */
import { describe, it, expect, afterEach } from 'vitest'
import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { render, cleanup, act } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BehaviorSurfaceProvider } from '@pwfabric/runtime'
import { TableBlock, TABLE_TOUCH_CSS } from '../atoms/blocks/data/table/component.js'
import { FormBlock } from '../atoms/blocks/form/form/component.js'
import { ButtonBlock } from '../atoms/blocks/control/button/component.js'
import { applied } from '../../../tools/test-support/applied-props.js'

afterEach(cleanup)
type AnyBlock = React.FC<Record<string, unknown>>

function node(C: unknown, type: string, props: Record<string, unknown>, context: Record<string, unknown> = {}, id = 'b', children?: React.ReactNode): React.ReactElement {
  const Comp = C as AnyBlock
  return (
    <div key={id} data-block-wrapper={id}>
      <Comp props={applied(type, props)} block={{ id, type, props, layout: {} }} context={{ interactionMode: 'live', ...context }}>
        {children}
      </Comp>
    </div>
  )
}
function wrap(el: React.ReactElement): React.ReactElement {
  return <BehaviorSurfaceProvider surfaceId="t" onEvent={() => {}}>{el}</BehaviorSurfaceProvider>
}
function html(C: unknown, type: string, props: Record<string, unknown>, context: Record<string, unknown> = {}, children?: React.ReactNode): string {
  return renderToString(wrap(node(C, type, props, context, 'b', children)))
}
function dom(C: unknown, type: string, props: Record<string, unknown>, context: Record<string, unknown> = {}, children?: React.ReactNode): HTMLElement {
  return render(wrap(node(C, type, props, context, 'b', children))).container
}
export const MANIFEST = (rel: string) => JSON.parse(readFileSync(join(__dirname, '..', 'atoms', 'blocks', rel, 'manifest.json'), 'utf8'))
export const PATTERN = (name: string) => JSON.parse(readFileSync(join(__dirname, '..', 'atoms', 'patterns', `${name}.json`), 'utf8'))
export { html, dom }

describe('1 table on touch (SIDE EFFECT ×8: sort or search removed to pass touch44)', () => {
  const rows = [{ ad: 'Ada', dosya: 'rapor-2026.pdf', url: '/f/1' }, { ad: 'Bora', dosya: 'not.pdf', url: '/f/2' }]
  const columns = [
    { key: 'ad', header: 'Ad' },
    { key: 'dosya', header: 'Dosya', type: 'link', hrefKey: 'url', linkLabel: 'İndir' },
  ]

  it('sort buttons, the filter box and link cells are their own 44px box on a phone or touch, 24px elsewhere', () => {
    expect(TABLE_TOUCH_CSS).toContain('@media (max-width: 640px), (pointer: coarse) { [data-pw-table-sort], [data-pw-table-link], [data-pw-table-filter] { min-height: 44px !important; }')
    const c = dom(TableBlock, 'table', { sortable: true, filterable: true, filterPlaceholder: 'Ara', columns, data: rows })
    expect(c.querySelector('style')!.textContent).toContain(TABLE_TOUCH_CSS)
    const sorts = c.querySelectorAll<HTMLButtonElement>('th button[data-pw-table-sort]')
    expect(sorts).toHaveLength(2)
    for (const b of sorts) expect(b.style.minHeight).toBe('24px')
    const filter = c.querySelector<HTMLInputElement>('input[type="search"][data-pw-table-filter]')!
    expect(filter.style.minHeight).toBe('24px')
    const links = c.querySelectorAll<HTMLAnchorElement>('a[data-pw-table-link]')
    expect(links).toHaveLength(2)
    for (const a of links) {
      expect(a.style.minHeight).toBe('24px')
      expect(a.style.display).toBe('inline-flex')
    }
  })

  it('link cells answer hover (a thicker underline) and focus (the theme ring)', () => {
    expect(TABLE_TOUCH_CSS).toMatch(/@media \(hover: hover\) \{ \[data-pw-table-link\]:hover \{ text-decoration-thickness: 3px !important; \} \}/)
    expect(TABLE_TOUCH_CSS).toMatch(/\[data-pw-table-link\]:focus-visible \{ outline: var\(--pw-focus-ring-width, 2px\) solid/)
  })

  it('linkLabel: every row shows the same word, a screen reader hears it with the row value', () => {
    const c = dom(TableBlock, 'table', { columns, data: rows })
    const links = [...c.querySelectorAll<HTMLAnchorElement>('a[data-pw-table-link]')]
    expect(links.map((a) => a.textContent)).toEqual(['İndir', 'İndir'])
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual(['İndir: rapor-2026.pdf', 'İndir: not.pdf'])
    expect(links[0]!.getAttribute('href')).toBe('/f/1')
    // Without it the cell value is the link text, unchanged.
    const plain = dom(TableBlock, 'table', { columns: [{ key: 'dosya', header: 'Dosya', type: 'link', hrefKey: 'url' }], data: rows })
    expect(plain.querySelector('a[data-pw-table-link]')!.textContent).toBe('rapor-2026.pdf')
    expect(plain.querySelector('a[data-pw-table-link]')!.hasAttribute('aria-label')).toBe(false)
    expect(MANIFEST('data/table').definition.props.find((p: { name: string }) => p.name === 'columns').jsonSchema.items.properties.linkLabel.type).toBe('string')
  })

  it('a table that scrolls sideways (phoneLayout rows) is a named keyboard stop; one that fits is not', () => {
    const sw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth')
    const cw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    let wide = 900
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return (this as HTMLElement).hasAttribute('data-pw-table-scroll') ? wide : 0 } })
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return (this as HTMLElement).hasAttribute('data-pw-table-scroll') ? 390 : 0 } })
    try {
      const c = dom(TableBlock, 'table', { phoneLayout: 'rows', label: 'Saatlik tahmin', columns, data: rows })
      const box = c.querySelector<HTMLElement>('[data-pw-table-scroll]')!
      expect(box.getAttribute('tabindex')).toBe('0')
      expect(box.getAttribute('role')).toBe('region')
      expect(box.getAttribute('aria-label')).toBe('Saatlik tahmin')
      expect(c.querySelector('table')!.getAttribute('aria-label')).toBe('Saatlik tahmin')
      cleanup()
      // No label: the region is named by the column headers.
      const d = dom(TableBlock, 'table', { phoneLayout: 'rows', columns, data: rows })
      expect(d.querySelector('[data-pw-table-scroll]')!.getAttribute('aria-label')).toBe('Ad, Dosya')
      cleanup()
      wide = 390
      const e = dom(TableBlock, 'table', { phoneLayout: 'rows', columns, data: rows })
      const fits = e.querySelector<HTMLElement>('[data-pw-table-scroll]')!
      expect(fits.hasAttribute('tabindex')).toBe(false)
      expect(fits.hasAttribute('role')).toBe(false)
    } finally {
      if (sw) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', sw)
      if (cw) Object.defineProperty(HTMLElement.prototype, 'clientWidth', cw)
    }
    void act
  })
})

describe('2 form: its own buttons wrap a long label (A15, 5 apps)', () => {
  const long = 'Başvurumuzutamamlayıpgönderiyorumgerçekten'
  it('submit, secondary and reset wrap inside the row and grow taller, like the button block', () => {
    const c = dom(FormBlock, 'form', { submitLabel: long, secondaryLabel: long, showReset: true, resetLabel: long })
    const submit = c.querySelector<HTMLButtonElement>('button[type="submit"]')!
    const second = c.querySelector<HTMLButtonElement>('button[type="button"]')!
    const reset = c.querySelector<HTMLButtonElement>('button[type="reset"]')!
    for (const b of [submit, second, reset]) {
      expect(b.style.whiteSpace).toBe('normal')
      expect(b.style.overflowWrap).toBe('anywhere')
      expect(b.style.maxWidth).toBe('100%')
      expect(['0', '0px']).toContain(b.style.minWidth)
      expect(b.style.minHeight).toBe('44px')
      expect(b.style.height).toBe('')
    }
    expect((submit.parentElement as HTMLElement).style.flexWrap).toBe('wrap')
  })
  it('the browser-labelled submit (no submitLabel) wraps too', () => {
    const c = dom(FormBlock, 'form', {})
    const input = c.querySelector<HTMLInputElement>('input[type="submit"]')!
    expect(input.style.whiteSpace).toBe('normal')
  })
})

describe('3 icon-only button: always an accessible name (e4d)', () => {
  it('ariaLabel names it', () => {
    const c = dom(ButtonBlock, 'button', { icon: 'shopping-cart', ariaLabel: 'Sepete ekle' })
    expect(c.querySelector('button')!.getAttribute('aria-label')).toBe('Sepete ekle')
    const a = dom(ButtonBlock, 'button', { icon: 'shopping-cart', ariaLabel: 'Sepet', href: '/sepet' })
    expect(a.querySelector('a')!.getAttribute('aria-label')).toBe('Sepet')
  })
  it('without ariaLabel an icon-only button still has a name (the icon name), never none', () => {
    const c = dom(ButtonBlock, 'button', { icon: 'shopping-cart' })
    expect(c.querySelector('button')!.getAttribute('aria-label')).toBe('shopping cart')
  })
  it('a labelled button keeps its label as its name unless ariaLabel adds to it', () => {
    const c = dom(ButtonBlock, 'button', { label: 'Seç' })
    expect(c.querySelector('button')!.hasAttribute('aria-label')).toBe(false)
    const d = dom(ButtonBlock, 'button', { label: 'Seç', ariaLabel: 'Seç: Pazartesi' })
    expect(d.querySelector('button')!.getAttribute('aria-label')).toBe('Seç: Pazartesi')
  })
  it('the manifest declares ariaLabel and the knowledge says an icon-only button needs it', () => {
    const m = MANIFEST('control/button')
    expect(m.definition.props.some((p: { name: string }) => p.name === 'ariaLabel')).toBe(true)
    expect(m.knowledge.antiPatterns.join(' ')).toMatch(/icon-only button .* without ariaLabel/)
  })
})
