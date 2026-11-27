const $ = (id) => document.getElementById(id)
const format = (n) => n.toLocaleString('en-US')
const join = (...parts) => parts.filter(Boolean).join(' · ')

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

function highlight(text, terms) {
  if (!terms.length) return [text]
  const pattern = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return text.split(new RegExp(`(${pattern})`, 'gi'))
    .map((part, i) => (i % 2 ? el('mark', { textContent: part }) : part))
}

// "/" focuses the page's search box, Escape clears it.
function bindSearchKeys(input, onChange) {
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && input.isConnected && document.activeElement !== input) {
      event.preventDefault()
      input.focus()
    } else if (event.key === 'Escape' && document.activeElement === input) {
      input.value = ''
      onChange()
    }
  })
}

// A dropdown of checkboxes with its own Clear button.
function multiSelect(name, label, options, chosen, onChange) {
  const boxes = options.map(([value, text]) =>
    el('input', { type: 'checkbox', value, checked: chosen.includes(value) }))
  const values = () => boxes.filter((b) => b.checked).map((b) => b.value)
  const current = el('span', { className: 'multi-value' })
  const summary = el('summary', {}, current)
  const clear = el('button', { type: 'button', className: 'multi-clear', textContent: 'Clear' })
  const details = el('details', { className: 'multi', id: `filter-${name}` },
    summary,
    el('div', { className: 'multi-panel' },
      el('div', { className: 'multi-head' }, el('strong', { textContent: label }), clear),
      el('div', { className: 'multi-options' },
        ...options.map(([, text], i) => el('label', {}, boxes[i], el('span', { textContent: text }))))))

  function refresh() {
    const picked = options.filter((_, i) => boxes[i].checked).map(([, text]) => text)
    current.textContent = picked.length > 1 ? `${picked.length} selected` : picked[0] || 'All'
    summary.setAttribute('aria-label', `${label}: ${picked.join(', ') || 'All'}`)
    clear.disabled = !picked.length
  }
  const changed = () => { refresh(); onChange() }

  details.addEventListener('change', changed)
  clear.addEventListener('click', () => {
    for (const box of boxes) box.checked = false
    // The button is about to be disabled, so keep keyboard focus inside the dropdown.
    boxes[0].focus()
    changed()
  })
  // Close on Escape, on a click elsewhere, or when focus moves away.
  details.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && details.open) {
      details.open = false
      summary.focus()
    }
  })
  document.addEventListener('pointerdown', (event) => {
    if (!details.contains(event.target)) details.open = false
  })
  details.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !details.contains(event.relatedTarget)) details.open = false
  })

  refresh()
  const node = el('div', { className: 'filter' },
    el('span', { className: 'filter-label', textContent: label }), details)
  return { name, values, node }
}

// Shows "Loading" in "box" until the data arrives, or a retry button if it does not.
function loadInto(box, loader, render) {
  const note = el('p', { className: 'empty', textContent: 'Loading data...' })
  note.setAttribute('role', 'status')
  box.append(note)
  loader().then((loaded) => {
    note.remove()
    render(loaded)
  }, (error) => {
    console.error(error)
    const retry = el('button', { type: 'button', className: 'retry', textContent: 'Try again' })
    retry.addEventListener('click', () => location.reload())
    note.replaceChildren('The data could not be loaded. Check your connection. ', retry)
  })
}
