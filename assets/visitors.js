// The visitor counter in the header. GoatCounter does the counting (its script is in
// each page); this only shows the total it publishes.
{
  const TOTAL = 'https://luminexrecon.goatcounter.com/counter/TOTAL.json'

  // Blocked, offline or no usable number: the header simply has no badge.
  fetch(TOTAL)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      // The number arrives as text with GoatCounter's own thousands separator.
      const digits = String(data?.count ?? '').replace(/\D/g, '')
      if (!digits) return
      document.querySelector('.top .saweria').after(
        el('span', { className: 'visits', title: 'Jumlah kunjungan', lang: 'id' },
          el('span', { textContent: 'Pengunjung' }),
          el('span', { textContent: format(Number(digits)) })))
    })
    .catch(() => {})
}
