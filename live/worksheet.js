// Shared browser plumbing for independent, local-only estimates.
function worksheet(key, defaults, render) {
  const el = (id) => document.getElementById(id)
  const all = (selector) => [...document.querySelectorAll(selector)]
  const fields = all('[data-field]')
  const number = (x, node) =>
    Math.max(
      Number(node.min || 0),
      Math.min(
        Number(node.max || 9999),
        Math.round(Number(x) * (node.step === '1' ? 1 : 100)) / (node.step === '1' ? 1 : 100),
      ),
    )
  const state = { ...defaults }
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(key))
  } catch {}
  fields.forEach((node) => {
    const field = node.dataset.field
    const v = saved?.[field]
    if (typeof v === 'number' && Number.isFinite(v)) state[field] = number(v, node)
    if (typeof v === 'boolean' && node.type === 'checkbox') state[field] = v
    if (
      typeof v === 'string' &&
      (node.type === 'text' || [...(node.options || [])].some((o) => o.value === v))
    )
      state[field] = v.slice(0, 80)
  })
  function update(patch, editing) {
    if (
      'accepted' in defaults &&
      !('accepted' in patch) &&
      Object.keys(patch).some(
        (k) => k !== 'when' && k !== 'pickup' && k !== 'pileAt' && state[k] !== patch[k],
      )
    )
      state.accepted = false
    Object.assign(state, patch)
    fields.forEach((node) => {
      const val = state[node.dataset.field]
      if (node.type === 'checkbox') node.checked = val
      else if (node !== editing && node.value !== String(val)) node.value = val
    })
    render(state, update, el)
    el('copy').textContent = el('copy').dataset.label
    try {
      localStorage.setItem(key, JSON.stringify(state))
      el('memory').textContent = 'Saved in this browser'
    } catch {
      el('memory').textContent = 'Only in this tab'
    }
  }
  fields.forEach((node) => {
    const field = node.dataset.field
    node.addEventListener('input', () => {
      const v = node.type === 'checkbox' ? node.checked : node.value
      if (typeof defaults[field] === 'number' && v === '') return
      update({ [field]: typeof defaults[field] === 'number' ? number(v, node) : v }, node)
    })
    node.addEventListener('change', () => update({}))
    node.addEventListener('blur', () => {
      if (node.type === 'number') node.value = state[field]
    })
  })
  el('reset').onclick = () => update(defaults)
  el('reply').oninput = () => {
    el('copy').textContent = el('copy').dataset.label
  }
  el('copy').onclick = async () => {
    const message = el('reply').value
    try {
      await navigator.clipboard.writeText(message)
      if (message === el('reply').value) el('copy').textContent = 'Copied ✓'
    } catch {
      el('reply').focus()
      el('reply').select()
      el('copy').textContent = 'Selected · copy manually'
    }
  }
  update({})
}
