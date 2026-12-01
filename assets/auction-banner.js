// The home page strip that shows only while an auction is running.
;(() => {
  const live = window.AuctionLive
  const name = el('strong', { className: 'banner-item' })
  const price = el('span')
  const time = el('span', { className: 'banner-time' })
  const banner = el('a', { className: 'auction-banner wrap', href: 'auction', hidden: true },
    el('span', { className: 'banner-live', textContent: 'Live auction' }),
    name, price, time,
    el('span', { className: 'banner-go', textContent: 'Bid now' }))
  $('main').before(banner)

  let auction = null
  let ticking = 0
  function draw() {
    banner.hidden = !live.running(auction)
    if (banner.hidden) {
      clearInterval(ticking)
      ticking = 0
      return
    }
    name.textContent = auction.itemName
    price.textContent = `${format(auction.currentBid ?? auction.startingPrice)} Ginseng`
    time.textContent = live.clock(auction.endsAt - live.now())
    ticking ||= setInterval(draw, 1000)
  }
  // Also sets the clock against the server, so the time left is right on any computer.
  live.call('config').then(draw)
  // If the stream server is off, the strip simply stays hidden.
  live.watch((state) => { auction = state.auction; draw() }, () => { auction = null; draw() })
})()
