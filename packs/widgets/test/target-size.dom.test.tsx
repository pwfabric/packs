/**
 * WCAG 2.5.8: the widgets' small targets — a rating's stars take the shared
 * hit area (24px everywhere, 44px on touch); a command palette's options are
 * 44px tall on touch.
 */
import { describe, it, expect } from 'vitest'
import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { BehaviorSurfaceProvider } from '@pwfabric/runtime'
import { RatingBlock } from '../atoms/blocks/data/rating/component.js'
import { CommandPaletteBlock } from '../atoms/blocks/overlay/command-palette/component.js'
import { applied } from '../../../tools/test-support/applied-props.js'

type AnyBlock = React.FC<Record<string, unknown>>
function html(C: unknown, type: string, props: Record<string, unknown>) {
  const Comp = C as AnyBlock
  return renderToString(
    <BehaviorSurfaceProvider surfaceId="t" onEvent={() => {}}>
      <Comp props={applied(type, props)} block={{ id: 'b', type, props, layout: {} }} context={{ interactionMode: 'live' }} />
    </BehaviorSurfaceProvider>,
  )
}

describe('widget targets', () => {
  it('rating stars carry the hit area', () => {
    const out = html(RatingBlock, 'rating', { value: 3, max: 5, readonly: false, label: 'Rate' })
    expect(out).toMatch(/<button[^>]*data-pw-hit=""/)
    expect(out).toContain('width: max(100%, 24px); height: max(100%, 24px)')
  })
  it('command palette options are 44px on touch', () => {
    const out = html(CommandPaletteBlock, 'command-palette', { items: [{ id: 'a', label: 'Open' }], open: true })
    expect(out).toContain('[data-pw-command-option] { min-height: 44px;')
  })
})
