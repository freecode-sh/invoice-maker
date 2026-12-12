const get = (id) => document.getElementById(id)
const fields = ['number', 'issued', 'due', 'from', 'to', 'note', 'currency', 'tax']
const key = 'folio-invoice-v1'
const date = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('sv-SE')
}
const colors = document.querySelectorAll('[data-color]')
let accent = colors[0].dataset.color
function addLine(values) {
  const row = document.querySelector('template').content.firstElementChild.cloneNode(true)
  row.querySelectorAll('input').forEach((input, i) => (input.value = values[i]))
  row.querySelector('button').onclick = () => {
    row.remove()
    if (!get('lines').children.length) addLine(['', 1, 0])
    update()
  }
  get('lines').append(row)
}

function update() {
  const draft = { accent, lines: [] }
  for (const id of fields) draft[id] = get(id).value
  get('due').min = draft.issued
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: draft.currency })
  const format = (cents) => money.format(cents / 100)
  let subtotal = 0
  for (const row of get('lines').children) {
    const values = Array.from(row.querySelectorAll('input'), (input) => input.value)
    draft.lines.push(values)
    const cents = Math.round(values[1] * Math.round(values[2] * 100))
    row.querySelector('span').textContent = format(cents)
    subtotal += cents
  }
  const tax = Math.round((subtotal * Number(draft.tax)) / 100)
  get('sub').textContent = format(subtotal)
  get('taxlabel').textContent = 'Tax (' + Number(draft.tax) + '%)'
  get('taxamount').textContent = format(tax)
  get('total').textContent = get('amount').textContent = format(subtotal + tax)
  document.documentElement.style.setProperty('--accent', accent)
  for (const button of colors)
    button.setAttribute('aria-pressed', String(button.dataset.color === accent))
  try {
    localStorage.setItem(key, JSON.stringify(draft))
    get('status').textContent = 'Saved on this device'
  } catch {
    get('status').textContent = 'Storage unavailable. Print before leaving.'
  }
}
let saved
try {
  saved = JSON.parse(localStorage.getItem(key))
} catch {}
get('issued').value = date(0)
get('due').value = date(14)
if (saved) {
  for (const id of fields) get(id).value = saved[id]
  accent = saved.accent
}
for (const line of saved?.lines ?? [
  ['Brand identity', 1, 1200],
  ['Website design', 8, 95],
  ['Icon set', 1, 240],
])
  addLine(line)
for (const button of colors) {
  button.style.background = button.dataset.color
  button.onclick = () => {
    accent = button.dataset.color
    update()
  }
}
get('add').onclick = () => {
  addLine(['', 1, 0])
  get('lines').lastElementChild.querySelector('input').focus()
  update()
}
get('print').onclick = () => {
  if (document.querySelector('form').reportValidity() && get('tax').reportValidity()) window.print()
}
get('clear').onclick = () => {
  if (!confirm('Clear this invoice and start a blank one?')) return
  for (const id of ['number', 'from', 'to', 'note']) get(id).value = ''
  get('issued').value = date(0)
  get('due').value = date(14)
  get('tax').value = 0
  get('lines').replaceChildren()
  addLine(['', 1, 0])
  update()
}
document.addEventListener('input', update)
document.querySelector('form').onsubmit = (event) => event.preventDefault()
update()
