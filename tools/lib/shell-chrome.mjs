// The chrome a shell snippet ACTUALLY builds, for the shell-shape gate in
// tools/check-integrity.mjs. Pure, zero dependencies; tools/test/shell-chrome.test.ts
// proves it.
//
// Detection is structural, not by name: a navbar-family block means a top
// bar; a rail-family block means a rail; `bottom-bar` means a bottom bar. Both
// a top bar and a rail means composite; none means none.
//
// A chrome block counts at the widths it is VISIBLE (its own `layout.hideOn` /
// `layout.showOn`, intersected with its ancestors'). A bottom-bar shell draws a
// navbar from md up where its bar is hidden: one navigation per screen, the
// bar's wide form, so it stays `bottombar`. A top bar and a bottom bar visible
// at the same width are two navigations, a shape the vocabulary cannot say.

const BREAKPOINTS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl']
const TOPBAR_TYPES = ['navbar', 'announcement-bar']
const RAIL_TYPES = ['tree-view', 'sidebar', 'app-rail']
const BOTTOMBAR_TYPES = ['bottom-bar']

/** The breakpoints a node's own layout leaves it visible at (showOn wins, as in the runtime). */
function visibleOwn(layout) {
  const show = Array.isArray(layout?.showOn) && layout.showOn.length > 0 ? layout.showOn : null
  if (show) return BREAKPOINTS.filter((bp) => show.includes(bp))
  const hide = Array.isArray(layout?.hideOn) ? layout.hideOn : []
  return BREAKPOINTS.filter((bp) => !hide.includes(bp))
}

export function chromeOfSnippet(snippet) {
  /** chrome → the set of breakpoints at which some block of it is visible */
  const seen = { top: new Set(), rail: new Set(), bottom: new Set() }
  const walk = (n, visible) => {
    if (Array.isArray(n)) return n.forEach((c) => walk(c, visible))
    if (!n || typeof n !== 'object') return
    const here = visible.filter((bp) => visibleOwn(n.layout).includes(bp))
    if (typeof n.type === 'string') {
      const mark = (kind) => here.forEach((bp) => seen[kind].add(bp))
      if (TOPBAR_TYPES.includes(n.type)) mark('top')
      if (RAIL_TYPES.includes(n.type)) mark('rail')
      if (BOTTOMBAR_TYPES.includes(n.type)) mark('bottom')
    }
    for (const c of n.children ?? []) walk(c, here)
  }
  walk(snippet, BREAKPOINTS)
  const has = (k) => seen[k].size > 0
  const overlaps = (a, b) => [...seen[a]].some((bp) => seen[b].has(bp))
  // The model names exactly one composite — a top bar AND a rail. A bottom bar
  // sharing a width with either is a shape the vocabulary cannot say, so it is
  // reported as itself rather than silently folded into `composite`.
  if (has('bottom')) {
    // Only the top bar can be the bar's wide form; any rail beside a bottom bar is reported.
    const top = overlaps('bottom', 'top')
    const rail = has('rail')
    if (top || rail) return `bottombar + ${top ? 'topbar' : ''}${top && rail ? ' + ' : ''}${rail ? 'rail' : ''}`
    return 'bottombar'
  }
  if (has('top') && has('rail')) return 'composite'
  if (has('rail')) return 'rail'
  if (has('top')) return 'topbar'
  return 'none'
}
