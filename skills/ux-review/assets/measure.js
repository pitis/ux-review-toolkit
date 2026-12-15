(probe) => {
  // Page measurement for ux-review. Pass this whole file as the function of the browser's evaluate tool and save
  // the result as metrics.json. Read-only: it changes nothing on the page. Called with a truthy argument (the Node
  // test does this) it returns the pure helpers instead of touching the DOM.
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
  const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return +((hi + 0.05) / (lo + 0.05)).toFixed(2) }
  const over = (top, under) => [0, 1, 2].map((i) => Math.round(top[i] * (top[3] ?? 1) + under[i] * (1 - (top[3] ?? 1)))) // top composited on an opaque colour
  if (probe) return { contrast, over }

  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const parsed = new Map()
  const rgba = (css) => { // any CSS colour (oklch, color-mix, named) to [r, g, b, a], by the browser's own parser
    if (!parsed.has(css)) {
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1)
      const p = ctx.getImageData(0, 0, 1, 1).data
      parsed.set(css, [p[0], p[1], p[2], +(p[3] / 255).toFixed(3)])
    }
    return parsed.get(css)
  }
  const hex = (c) => '#' + c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')
  // Text colour and the colour actually behind it: background layers up the tree until an opaque one.
  // shortcut: the page canvas is taken as white and opacity is applied to the text only; a background image
  // or gradient gives contrast null (not measurable), upgrade to pixel sampling if that hides real failures.
  const colours = (el, fgCss) => {
    const layers = []; let image = false, opacity = 1
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n), bg = rgba(s.backgroundColor)
      opacity *= +s.opacity
      if (s.backgroundImage !== 'none') { image = true; break }
      if (bg[3] > 0) layers.push(bg)
      if (bg[3] === 1) break
    }
    const bg = layers.reverse().reduce((under, l) => over(l, under), [255, 255, 255])
    const f = rgba(fgCss), fg = over([f[0], f[1], f[2], f[3] * opacity], bg)
    return { color: hex(fg), bg: image ? null : hex(bg), contrast: image ? null : contrast(fg, bg) }
  }

  const CONTROL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch],[role=combobox],[tabindex],[contenteditable]:not([contenteditable=false])'
  const REGION = 'h1,h2,h3,h4,h5,h6,header,nav,main,aside,footer,form,fieldset,table,dialog,img,[role=dialog],[role=alert],[role=status],[role=region],[role=banner],[role=navigation],[role=main]'
  const d = document.documentElement, W = d.scrollWidth, H = d.scrollHeight
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim().slice(0, 60)
  const selector = (el) => {
    const parts = []
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const id = n.getAttribute('id') // not n.id: a form field named "id" or "title" shadows the form's own property
      if (id) { parts.unshift('#' + CSS.escape(id)); break }
      const same = [...n.parentElement.children].filter((c) => c.tagName === n.tagName)
      parts.unshift(n.tagName.toLowerCase() + (same.length > 1 ? `:nth-of-type(${same.indexOf(n) + 1})` : ''))
    }
    return parts.join(' > ')
  }
  const place = (el, r) => { // box in page px, and the pin: centre of the element's content, in percent of the full page
    const rg = document.createRange(); rg.selectNodeContents(el)
    const t = rg.getBoundingClientRect()
    // The part of the content that is inside the element's own box: clipped text and off-screen children do not move the pin.
    let [x1, x2, y1, y2] = [Math.max(t.left, r.left), Math.min(t.right, r.right), Math.max(t.top, r.top), Math.min(t.bottom, r.bottom)]
    if (x2 <= x1 || y2 <= y1) [x1, x2, y1, y2] = [r.left, r.right, r.top, r.bottom]
    return { box: [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round),
      pin: [+(((x1 + x2) / 2 + scrollX) / W * 100).toFixed(2), +(((y1 + y2) / 2 + scrollY) / H * 100).toFixed(2)] }
  }

  const elements = [], low = new Map(), stops = []
  let checked = 0, unmeasured = 0, collapsed = 0
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('script,style,noscript,template') || el.parentElement.closest('svg')) continue
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    if (!r.width || !r.height || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const control = el.matches(CONTROL)
    // A click target the accessibility tree does not know about: an onclick or a pointer cursor on something that is not a control.
    const clickOnly = !control && !el.closest(CONTROL) && (el.hasAttribute('onclick') || (s.cursor === 'pointer' && getComputedStyle(el.parentElement).cursor !== 'pointer'))
    const field = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/^(checkbox|radio|range|color|file)$/.test(el.type)
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    const size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5

    let entry = null
    if (control || clickOnly || el.matches(REGION)) {
      // A long table or list: measure its first three rows, count the rest.
      const row = el.closest('tr,li,[role=row],[role=listitem],[role=option]')
      const rows = row ? [...row.parentElement.children].filter((c) => c.tagName === row.tagName) : []
      if (rows.length > 12 && rows.indexOf(row) > 2) collapsed++
      else {
        const labels = [...(el.labels || [])]
        // No undefined values anywhere in the result: the evaluate tools only write plain JSON as JSON.
        entry = { id: 'm' + (elements.length + 1), tag: el.tagName.toLowerCase(), ...(el.getAttribute('role') && { role: el.getAttribute('role') }),
          kind: control ? 'control' : clickOnly ? 'clickable-not-control' : 'region',
          name: clean(el.getAttribute('aria-label') || labels.map((l) => l.innerText).join(' ') || el.querySelector(':scope > legend, :scope > caption')?.innerText
            || (control || clickOnly || ownText ? el.innerText : '') || el.getAttribute('alt') || el.getAttribute('title')),
          sel: selector(el), ...place(el, r) }
        if (control || clickOnly) {
          // The pointer target includes the labels that activate the control (a 13px radio inside a full-width label is not small).
          const hit = [r, ...labels.map((l) => l.getBoundingClientRect())]
          const w = Math.max(...hit.map((b) => b.right)) - Math.min(...hit.map((b) => b.left)), h = Math.max(...hit.map((b) => b.bottom)) - Math.min(...hit.map((b) => b.top))
          entry.focusable = el.tabIndex >= 0 && !el.disabled
          if (el.tabIndex > 0) entry.tabindex = el.tabIndex
          if (Math.min(w, h) < 24) entry.small = true
          if (s.display === 'inline') entry.inline = true
          if (!entry.name) entry.unnamed = true // no label, text, aria-label, alt or title; a placeholder is not a name
          if (el.placeholder) entry.placeholder = clean(el.placeholder)
        }
        if (s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1 && !field) entry.clipped = true // its text is cut off
        elements.push(entry)
      }
      if ((control || clickOnly) && el.tabIndex >= 0 && !el.disabled) stops.push({ t: el.tabIndex, label: `${entry ? entry.id : '·'} ${entry?.name || clean(el.getAttribute('placeholder') || el.innerText) || el.tagName.toLowerCase()}` })
    }

    // Field values never leave the page: a typed or autofilled value (a password, a card number) is reported as "[type value]".
    for (const [shown, css] of [[ownText || (field && el.value), s.color], [field && el.placeholder && !el.value, getComputedStyle(el, '::placeholder').color]]) {
      if (!shown) continue
      const c = colours(el, css); checked++
      if (entry && css === s.color) Object.assign(entry, c, { fontSize: size, need })
      if (c.contrast == null) unmeasured++
      else if (c.contrast < need) {
        const key = c.color + c.bg + need, g = low.get(key) || { id: entry ? entry.id : 't' + (low.size + 1), ...c, need, fontSize: size, count: 0,
          sample: clean(css === s.color ? (ownText ? el.innerText : `[${el.type || el.tagName.toLowerCase()} value]`) : 'placeholder: ' + el.placeholder), sel: selector(el), ...place(el, r) }
        g.count++; low.set(key, g)
      }
    }
  }

  const nav = performance.getEntriesByType('navigation')[0]
  stops.sort((a, b) => (a.t > 0 ? a.t : Infinity) - (b.t > 0 ? b.t : Infinity)) // positive tabindex first, then page order (the sort is stable)
  return {
    page: { url: location.href, title: document.title, lang: d.lang || null, viewport: [innerWidth, innerHeight], document: [W, H],
      overflowX: W > innerWidth, dark: matchMedia('(prefers-color-scheme: dark)').matches,
      loadMs: !nav ? null : { ttfb: Math.round(nav.responseStart), domContentLoaded: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) } },
    text: { checked, failing: [...low.values()].reduce((n, g) => n + g.count, 0), unmeasured },
    collapsed,
    lowContrast: [...low.values()],
    elements,
    tabStops: stops.length,
    tabOrder: stops.slice(0, 40).map((x) => x.label),
  }
}
