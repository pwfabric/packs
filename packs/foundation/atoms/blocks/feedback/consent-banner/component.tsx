import * as React from 'react'
import type { BlockDefinition } from '@pwfabric/core'
import type { BlockComponent } from '../../../lib/component-types.js'
import { PRESS_CSS, safeHref, textOf } from '../../../lib/_shared-utils.js'

/**
 * consent-banner: asks the visitor for consent to the app's scripts of one
 * category, or of several, and records the answer (envelope §2.2).
 *
 * The engine loads a script of `app/plan.json` `scripts` only after consent to
 * its category and draws no banner; this block asks and answers through
 * `context.setConsent`. It draws nothing when the app's scripts name none of
 * the categories it asks about: there is nothing to ask.
 *
 * One category (`category`): two answers, accept and reject, one click each.
 * Several (`choices`): accept all and reject all stay one click each; a third
 * button opens one switch per category, each starting at the visitor's own
 * earlier answer (off without one), and the save button records exactly what
 * is ticked. Every word is a prop.
 */
export interface ConsentChoice {
  readonly category: string
  readonly label: string
  readonly text?: string
}

export interface ConsentBannerProps {
  readonly category?: string
  readonly choices?: readonly ConsentChoice[]
  readonly title?: string
  readonly message?: string
  readonly detailsLabel?: string
  readonly detailsHref?: string
  readonly acceptLabel?: string
  readonly rejectLabel?: string
  readonly preferencesLabel?: string
  readonly saveLabel?: string
  readonly settingsLabel?: string
  readonly dialogLabel?: string
  readonly settingsInk?: string
}

export const consentBannerDefinition: BlockDefinition = {
  type: 'consent-banner',
  name: 'Consent banner',
  category: 'feedback',
  icon: '◪',
  defaultProps: { category: 'analytics' },
  canHaveChildren: false,
}

const FOCUS =
  'outline: var(--pw-focus-ring-width, 2px) solid var(--pw-focus-ring-color, var(--pw-color-primary)); outline-offset: var(--pw-focus-ring-offset, 2px);'

const CSS =
  '[data-pw-consent-settings] { appearance: none; background: none; border: 0; padding: 0; margin: 0; font: inherit; font-size: var(--pw-font-size-sm);' +
  ' color: inherit; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }' +
  `[data-pw-consent] a:focus-visible, [data-pw-consent] input:focus-visible { ${FOCUS} }` +
  '[data-pw-consent] { position: fixed; left: 0; right: 0; bottom: 16px; z-index: var(--pw-z-toast, 60); display: flex; justify-content: center;' +
  ' padding: 0 16px env(safe-area-inset-bottom); pointer-events: none; }' +
  '[data-pw-consent-box] { pointer-events: auto; box-sizing: border-box; width: 100%; max-width: 48rem; max-height: calc(100vh - 32px); overflow: auto;' +
  ' display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 20px; background: var(--pw-color-card); color: var(--pw-color-text);' +
  ' border: 1px solid var(--pw-color-border); border-radius: var(--pw-border-radius-lg); padding: 20px 24px; box-shadow: var(--pw-shadow-lg);' +
  ' text-align: start; font-family: var(--pw-font-family); }' +
  '[data-pw-consent-copy] { flex: 1 1 20rem; min-width: 0; }' +
  '[data-pw-consent-title] { margin: 0; font-size: var(--pw-font-size-base); font-weight: 700; line-height: 1.4; }' +
  '[data-pw-consent-message] { margin: 6px 0 0; font-size: var(--pw-font-size-sm); line-height: 1.6; color: var(--pw-color-text-muted); }' +
  '[data-pw-consent-message] a { color: var(--pw-color-primary-ink, var(--pw-color-primary)); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }' +
  '[data-pw-consent-prefs] { flex: 1 1 100%; display: grid; gap: 12px; margin: 0; padding: 0; border: 0; min-width: 0; }' +
  '[data-pw-consent-pref] { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border: 1px solid var(--pw-color-border);' +
  ' border-radius: var(--pw-border-radius); cursor: pointer; }' +
  '[data-pw-consent-pref] input { width: 18px; height: 18px; margin: 2px 0 0; flex: 0 0 auto; accent-color: var(--pw-color-primary); cursor: pointer; }' +
  '[data-pw-consent-pref-label] { display: block; font-size: var(--pw-font-size-sm); font-weight: 700; line-height: 1.4; }' +
  '[data-pw-consent-pref-text] { display: block; margin-top: 2px; font-size: var(--pw-font-size-xs); line-height: 1.55; color: var(--pw-color-text-muted); }' +
  '[data-pw-consent-actions] { display: flex; flex-wrap: wrap; gap: 8px; flex: 0 0 auto; align-self: center; }' +
  '[data-pw-consent-btn] { appearance: none; cursor: pointer; font: inherit; font-size: var(--pw-font-size-sm); font-weight: 600; line-height: 1.2;' +
  ' white-space: nowrap; padding: 10px 16px; border-radius: var(--pw-border-radius); border: 1.5px solid var(--pw-color-primary);' +
  ' background: var(--pw-color-card); color: var(--pw-color-primary-ink, var(--pw-color-primary)); }' +
  '[data-pw-consent-btn="accept"] { background: var(--pw-color-primary); color: var(--pw-color-text-on-primary); }' +
  '@media (max-width: 640px) { [data-pw-consent] { bottom: 8px; padding: 0 8px; } [data-pw-consent-box] { padding: 16px; }' +
  ' [data-pw-consent-actions] { width: 100%; } [data-pw-consent-btn] { flex: 1 1 0; min-height: 44px; } }'

const CATEGORY = /^[a-z][a-z0-9-]*$/

/** The choices asked about: `choices`, or the one `category` (no label: no preferences step). */
export function consentChoicesOf(props: ConsentBannerProps): ConsentChoice[] {
  const list = Array.isArray(props.choices)
    ? props.choices.filter((c) => c && typeof c === 'object' && CATEGORY.test(textOf(c.category)))
    : []
  if (list.length) return list.map((c) => ({ category: c.category, label: textOf(c.label), text: textOf(c.text) }))
  const one = textOf(props.category)
  return CATEGORY.test(one) ? [{ category: one, label: '' }] : []
}

/** The height the engine's language strip publishes as the document's scroll-padding-bottom (envelope §2.3). */
function stripHeight(): number {
  const root = document.documentElement
  const v = getComputedStyle(root).getPropertyValue('scroll-padding-bottom') || root.style.getPropertyValue('scroll-padding-bottom')
  return parseFloat(v) || 0
}

export const ConsentBannerBlock: BlockComponent = ({ props, block, context }) => {
  const p = props as unknown as ConsentBannerProps
  // Only the categories the app's scripts name: a choice with no script has nothing to consent to.
  const declared = context?.consentCategories ?? []
  const choices = consentChoicesOf(p).filter((c) => declared.includes(c.category))
  const categories = choices.map((c) => c.category)
  const key = categories.join(' ')
  const [open, setOpen] = React.useState(false)
  const [prefs, setPrefs] = React.useState<Record<string, boolean> | null>(null)
  // The first frame is drawn with no consent context, so it holds nothing
  // here; the first client render must hold nothing too, or hydration fails.
  // The settings button appears once the block has mounted.
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  // The answers the runtime hands in, read through a ref so the effect below
  // sees the latest.
  const answers = React.useRef(context?.consent)
  answers.current = context?.consent

  // The stored answers arrive in the update after hydration, the same update
  // that re-renders this block with `mounted` set. This effect runs after that
  // render, so a returning visitor's answer is already in hand: the dialog
  // opens only while a category asked about is unanswered (one added later too).
  React.useEffect(() => {
    if (!mounted || !key) return
    if (key.split(' ').some((c) => answers.current?.[c] === undefined)) setOpen(true)
  }, [mounted, key])

  // The engine's language suggestion is a strip fixed at the bottom too; while
  // it shows, the document's scroll-padding-bottom is its height. The banner
  // sits above it instead of under it.
  const [lift, setLift] = React.useState(0)
  React.useEffect(() => {
    if (!open) return
    const read = (): void => setLift(stripHeight())
    read()
    const watch = new MutationObserver(read)
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
    return () => watch.disconnect()
  }, [open])

  if (!key || !mounted) return null

  const decide = (picked: Readonly<Record<string, boolean>>): void => {
    // The runtime dispatches pw:consent; a script already loaded may listen.
    context?.setConsent?.(picked)
    setOpen(false)
    setPrefs(null)
  }
  const all = (yes: boolean): Record<string, boolean> => Object.fromEntries(categories.map((c) => [c, yes]))
  const openPrefs = (): void => setPrefs(Object.fromEntries(categories.map((c) => [c, answers.current?.[c] === true])))

  const title = textOf(p.title)
  const titleId = `${block.id}-title`
  const msgId = `${block.id}-msg`
  const detailsHref = safeHref(textOf(p.detailsHref))
  const detailsLabel = textOf(p.detailsLabel)
  const ink = textOf(p.settingsInk)
  const prefsLabel = textOf(p.preferencesLabel)
  const canChoose = choices.length > 1 && Boolean(prefsLabel) && choices.every((c) => c.label)

  return (
    <span data-block-id={block.id} data-block-type="consent-banner" style={block.style as React.CSSProperties | undefined}>
      <style>{PRESS_CSS + CSS}</style>
      <button type="button" data-pw-press="" data-pw-consent-settings="" style={ink ? { color: ink } : undefined} onClick={() => setOpen(true)}>
        {textOf(p.settingsLabel)}
      </button>
      {open ? (
        <div data-pw-consent="" style={lift ? { bottom: `${lift + 8}px` } : undefined}>
          <div
            data-pw-consent-box=""
            role="dialog"
            aria-modal="false"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : textOf(p.dialogLabel) || undefined}
            aria-describedby={msgId}
          >
            <div data-pw-consent-copy="">
              {title ? (
                <p data-pw-consent-title="" id={titleId}>
                  {title}
                </p>
              ) : null}
              <p data-pw-consent-message="" id={msgId}>
                {textOf(p.message)}
                {detailsLabel && detailsHref ? (
                  <>
                    {' '}
                    <a href={detailsHref}>{detailsLabel}</a>
                  </>
                ) : null}
              </p>
            </div>
            {canChoose && prefs ? (
              <fieldset data-pw-consent-prefs="">
                {choices.map((c) => (
                  <label key={c.category} data-pw-consent-pref="">
                    <input
                      type="checkbox"
                      name={c.category}
                      checked={prefs[c.category] === true}
                      onChange={(e) => setPrefs({ ...prefs, [c.category]: e.currentTarget.checked })}
                    />
                    <span>
                      <span data-pw-consent-pref-label="">{c.label}</span>
                      {c.text ? <span data-pw-consent-pref-text="">{c.text}</span> : null}
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : null}
            <div data-pw-consent-actions="">
              <button type="button" data-pw-press="sink" data-pw-consent-btn="accept" onClick={() => decide(all(true))}>
                {textOf(p.acceptLabel)}
              </button>
              <button type="button" data-pw-press="sink" data-pw-consent-btn="reject" onClick={() => decide(all(false))}>
                {textOf(p.rejectLabel)}
              </button>
              {canChoose ? (
                prefs ? (
                  <button type="button" data-pw-press="sink" data-pw-consent-btn="save" onClick={() => decide(prefs)}>
                    {textOf(p.saveLabel)}
                  </button>
                ) : (
                  <button type="button" data-pw-press="sink" data-pw-consent-btn="preferences" onClick={openPrefs}>
                    {prefsLabel}
                  </button>
                )
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </span>
  )
}

Object.assign(ConsentBannerBlock, { sizing: 'intrinsic' })
