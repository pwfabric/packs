/**
 * A list that is loading holds the room its content will take, so nothing
 * under it moves when the records land (CLS): the repeater's frames take the
 * items' count, height and picture shape; the table's skeleton cells take the
 * box their column draws. Neither shows its empty text while loading.
 */
import { describe, it, expect, afterEach } from 'vitest'
import * as React from 'react'
import { render, cleanup } from '@testing-library/react'
import { BehaviorSurfaceProvider } from '@pwfabric/runtime'
import { RepeaterBlock, aspectRatioOf } from '../atoms/blocks/data/repeater/component.js'
import { TableBlock } from '../atoms/blocks/data/table/component.js'
import { applied } from '../../../tools/test-support/applied-props.js'

type AnyBlock = React.FC<Record<string, unknown>>
afterEach(cleanup)

function mount(Comp: unknown, type: string, props: Record<string, unknown>) {
  const C = Comp as AnyBlock
  return render(
    <BehaviorSurfaceProvider surfaceId="t">
      <C props={applied(type, props)} block={{ id: 'b', type, props, layout: {} }} context={{ interactionMode: 'live' }} />
    </BehaviorSurfaceProvider>,
  ).container
}

describe('aspectRatioOf', () => {
  it.each([
    [1.5, '1.5'],
    ['4/3', '4 / 3'],
    ['16 : 9', '16 / 9'],
    ['1', '1 / 1'],
    [0, undefined],
    ['wide', undefined],
    ['4/0', undefined],
  ] as const)('%s → %s', (v, out) => expect(aspectRatioOf(v)).toBe(out))
})

describe('repeater loading frame', () => {
  it('count × height: that many boxes of that height', () => {
    const c = mount(RepeaterBlock, 'repeater', { items: [], loadingWhen: true, loadingCount: 6, loadingHeight: 120, emptyText: 'Nothing yet' })
    const frames = c.querySelectorAll('[data-pw-repeater-frame]')
    expect(frames.length).toBe(6)
    expect((frames[0] as HTMLElement).style.height).toBe('120px')
    expect(c.textContent).not.toContain('Nothing yet')
  })

  it('a picture-led card: a box of the picture\'s ratio, then the text height', () => {
    const c = mount(RepeaterBlock, 'repeater', { items: [], loadingWhen: true, loadingCount: 3, loadingAspectRatio: '4/3', loadingHeight: 96 })
    const frames = c.querySelectorAll('[data-pw-repeater-frame]')
    expect(frames.length).toBe(3)
    const media = frames[0]!.querySelector('[data-pw-repeater-frame-media]') as HTMLElement
    expect(media.style.aspectRatio).toBe('4 / 3')
    expect((frames[0]!.lastElementChild as HTMLElement).style.height).toBe('96px')
  })

  it('the ratio alone is enough', () => {
    const c = mount(RepeaterBlock, 'repeater', { items: [], loadingWhen: true, loadingCount: 2, loadingAspectRatio: 1 })
    expect(c.querySelectorAll('[data-pw-repeater-frame-media]').length).toBe(2)
  })

  it('an unloaded list with no loading flag shows its empty text; a loading one never does', () => {
    expect(mount(RepeaterBlock, 'repeater', { items: [], emptyText: 'Nothing yet' }).textContent).toContain('Nothing yet')
    cleanup()
    expect(mount(RepeaterBlock, 'repeater', { items: [], loadingWhen: true, emptyText: 'Nothing yet' }).textContent).not.toContain('Nothing yet')
  })
})

describe('table loading frame', () => {
  const columns = [
    { key: 'pic', header: 'Picture', type: 'image', imageSize: 48 },
    { key: 'who', header: 'Owner', type: 'avatar' },
    { key: 'name', header: 'Name' },
    { key: 'go', header: '', type: 'button', buttonLabel: 'Open' },
  ]
  it('loadingRows rows; each cell is the box its column draws; no empty text', () => {
    const c = mount(TableBlock, 'table', { data: [], columns, loadingWhen: true, loadingRows: 5, emptyText: 'No rows' })
    const rows = c.querySelectorAll('tbody tr[aria-busy]')
    expect(rows.length).toBe(5)
    const img = rows[0]!.querySelector('[data-pw-table-skeleton="image"]') as HTMLElement
    expect(img.style.width).toBe('48px')
    expect(img.style.height).toBe('48px')
    const av = rows[0]!.querySelector('[data-pw-table-skeleton="avatar"]') as HTMLElement
    expect(av.style.height).toBe('28px')
    expect(av.style.borderRadius).toBe('50%')
    expect((rows[0]!.querySelector('[data-pw-table-skeleton="button"]') as HTMLElement).style.height).toBe('28px')
    expect((rows[0]!.querySelector('[data-pw-table-skeleton="text"]') as HTMLElement).style.height).toBe('12px')
    expect(c.textContent).not.toContain('No rows')
  })
})
