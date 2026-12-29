const css = `
button[data-local-disband] {color:#f2bd88;cursor:pointer}
.mil__acts button[data-local-disband] {width:100%;min-height:26px}
#local-disband {
  color-scheme:dark; background:#15202a; color:#edf3f6; border:1px solid #50626f;
  border-radius:8px; width:min(540px,92vw); max-width:94vw; max-height:90vh;
  margin:auto; padding:0; box-sizing:border-box; box-shadow:0 14px 60px #050b12aa;
  pointer-events:auto; font:14px/1.4 system-ui,sans-serif; text-align:left;
}
#local-disband[open] {display:flex; flex-direction:column}
#local-disband::backdrop {background:#030a12a6}
#local-disband header {padding:17px 20px 14px;border-top:3px solid #eaae72}
#local-disband small {font-size:11px;letter-spacing:1.5px;font-weight:700;color:#efba80;text-transform:uppercase}
#local-disband h2 {font-size:22px;font-weight:650;margin:2px 0 6px;line-height:1.2}
#local-disband p {margin:0;color:#bacad6;font-size:13px}
#local-disband section {overflow:auto;overscroll-behavior:contain;background:#0e1820;border-block:1px solid #384b59}
#local-disband label {display:flex;gap:12px;align-items:center;padding:10px 20px;min-height:38px;cursor:pointer}
#local-disband label+label {border-top:1px solid #253643}
#local-disband label:hover {background:#1a2a36}
#local-disband label:has(:checked) {background:#2b3436;box-shadow:inset 3px 0 #eaae72}
#local-disband label:has(:disabled) {opacity:.64;cursor:default}
#local-disband input {width:17px;height:17px;margin:0;flex-shrink:0;accent-color:#f2b26e;appearance:auto;cursor:inherit}
#local-disband label span {flex:1;min-width:0;overflow-wrap:anywhere}
#local-disband b {display:block;color:#edf3f6;font-size:14px;letter-spacing:0}
#local-disband em {font:12px/1.4 system-ui,sans-serif;color:#aec1cc;display:block;margin-top:2px}
#local-disband em.block {color:#ffc991}
#local-disband footer {padding:13px 20px 16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#local-disband output {flex:1;color:#b8cad4;font-size:13px}
#local-disband button {border:1px solid #51616e;background:#22303c;color:#eef4f8;padding:8px 14px;
  font:600 13px/1.35 system-ui,sans-serif;border-radius:5px;cursor:pointer;white-space:nowrap}
#local-disband button.next {background:#a7d5da;color:#10222a;border-color:transparent}
#local-disband button.danger {background:#fab37b;color:#351908;border-color:transparent}
#local-disband button:disabled {opacity:.42;cursor:default}
#local-disband button:hover:enabled {filter:brightness(1.13)}
#local-disband :focus-visible {outline:2px solid #fff;outline-offset:2px}
@media(max-height:480px){#local-disband header,#local-disband footer{padding:8px 14px}}
`

function element(tag, text, cls) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  if (cls) el.className = cls
  return el
}

function button(text, fn, cls) {
  const el = element('button', text, cls)
  el.type = 'button'
  el.onclick = event => { event.stopPropagation(); fn() }
  return el
}

function openPanel(game, kind, snapshot, submit, warn) {
  const ship = kind === 'ship'
  const { rows, limit, message, minimum = 4 } = snapshot
  const picked = new Set()
  const dialog = element('dialog')
  dialog.id = 'local-disband'
  dialog.setAttribute('aria-labelledby', 'local-disband-title')
  const header = element('header')
  const title = element('h2')
  title.id = 'local-disband-title'
  const intro = element('p')
  header.append(element('small', ship ? 'Crew  /  Dropnauts' : 'Ground Forces  /  ' + (game.site?.name || 'Colony')), title, intro)
  const list = element('section')
  const footer = element('footer')
  const status = element('output')
  let unlockTimer
  const close = () => dialog.close()
  const cancel = button('Cancel', close)
  const back = button('Back', () => render(false))
  const review = button('Review', () => render(true), 'next')
  const confirm = button('Disband', () => {
    confirm.disabled = true
    try {
      const problem = submit(game, kind, [...picked])
      if (problem) fail(problem)
      else close()
    } catch (err) {
      warn('Disband failed', String(err))
      fail('Check the roster before trying again.')
    }
  }, 'danger')
  function fail(problem) {
    title.textContent = 'Review the roster'
    intro.textContent = problem
    list.replaceChildren()
    footer.replaceChildren(button('Close', close))
  }
  function update() {
    const n = picked.size
    status.textContent = ship ? n + ' selected  ·  ' + limit + ' max' : n + ' selected'
    review.disabled = n === 0
    for (const input of list.querySelectorAll('input:not([data-blocked])'))
      input.disabled = n >= limit && !input.checked
  }
  function render(checking) {
    clearTimeout(unlockTimer)
    const n = picked.size
    title.textContent = checking ? 'Disband ' + n + (n === 1 ? ' soldier?' : ' soldiers?') : 'Disband troops'
    intro.textContent = message || (checking
      ? (ship ? 'These Dropnauts leave their teams and rejoin the crew. Their kit returns to the armoury.' :
        'These soldiers leave the Ground Forces and stop drawing upkeep. Colony population stays the same.') +
        ' This is permanent. No refund.'
      : ship ? 'Select troops to return to the crew. At least ' + minimum + ' living Dropnauts must remain.' :
        'Select local hires to stand down. Dismount vehicle crews first.')
    list.replaceChildren()
    for (const row of checking ? picked : rows) {
      const { u, why } = row
      const label = element('label')
      if (!checking) {
        const box = element('input')
        box.type = 'checkbox'
        box.checked = picked.has(row)
        if (why) { box.disabled = true; box.dataset.blocked = '' }
        box.onchange = () => { if (box.checked) picked.add(row); else picked.delete(row); update() }
        label.append(box)
      }
      const text = element('span')
      const role = String(u.role || 'Soldier').replace(/^./, c => c.toUpperCase())
      const count = (n, word) => (n || 0) + ' ' + word + (n === 1 ? '' : 's')
      const detail = [role, ship ? row.team || 'Reserve' : null,
        ship ? count(u.deployments, 'drop') : null, count(u.kills, 'kill')].filter(Boolean)
      text.append(element('b', [u.rank, row.name].filter(Boolean).join(' ')), element('em', detail.join('  ·  ')))
      if (why && !message) text.append(element('em', why, 'block'))
      label.append(text)
      list.append(label)
    }
    list.scrollTop = 0
    if (checking) {
      status.textContent = ship ? '+' + n + ' crew' : n + ' leaving'
      footer.replaceChildren(status, cancel, back, confirm)
      // Avoid turning a double-click on Review into a dismissal.
      confirm.disabled = true
      unlockTimer = setTimeout(() => { confirm.disabled = false }, 450)
      back.focus()
    } else {
      footer.replaceChildren(status, cancel, review)
      update()
      cancel.focus()
    }
  }
  dialog.append(header, list, footer)
  dialog.addEventListener('close', () => {
    clearTimeout(unlockTimer)
    dialog.remove()
  }, { once: true })
  const onKey = event => {
    event.stopImmediatePropagation()
    if (event.key === 'Escape') { event.preventDefault(); close() }
  }
  dialog.addEventListener('close', () => window.removeEventListener('keydown', onKey, true), { once: true })
  document.body.append(dialog)
  render(false)
  dialog.showModal()
  window.addEventListener('keydown', onKey, true)
  return dialog
}

export function installButtons(api, snapshot, submit) {
  const style = element('style', css)
  document.head.append(style)
  let game, dialog
  function attach(host, kind) {
    if (!host || host.querySelector('[data-local-disband]')) return
    const trigger = button('Disband', () => {
      if (dialog?.open) return
      dialog = openPanel(game, kind, snapshot(game, kind), submit, api.warn)
    }, kind === 'ship' ? 'ui-chip' : 'ui-btn ui-btn--sm')
    trigger.dataset.localDisband = kind
    trigger.dataset.k = api.id + ':' + kind
    host.append(trigger)
  }
  // Keep the colony action with Hire and Send in the sticky controls. The
  // panel containers persist, but the game rebuilds their contents even on pause.
  const panels = [
    ['viewpanel', '.dn-quick', 'ship'],
    ['roster', '[data-militia-roster] .mil__acts', 'ground']
  ]
  function watch([id, selector, kind]) {
    const root = document.getElementById(id)
    if (!root) return
    const refresh = () => attach(root.querySelector(selector), kind)
    const observer = new MutationObserver(refresh)
    observer.observe(root, { childList: true, subtree: true })
    refresh()
    return observer
  }
  let observers = []
  return g => {
    if (game !== g && dialog?.open) dialog.close()
    game = g
    for (const observer of observers) observer?.disconnect()
    observers = panels.map(watch)
  }
}
