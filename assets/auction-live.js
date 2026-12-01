// The live auction on the stream server, shared by the home page strip and the Auction page.
window.AuctionLive = (() => {
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname)
  // Only a local preview can be pointed elsewhere, so a link can never redirect a visitor's sign in.
  const base = local ? localStorage.getItem('auction-server') || 'http://127.0.0.1:3000' : 'https://obsoverlay.my.id'
  const BEAT_MS = 45000 // a quiet connection is cut after about two minutes
  const GRACE_MS = 4000 // a drop that mends sooner than this is not reported
  let offset = 0 // server clock minus this computer's clock

  const now = () => Date.now() + offset
  const syncClock = (serverNow) => { if (serverNow) offset = serverNow - Date.now() }
  const running = (a) => a?.status === 'active' && now() < a.endsAt
  // The same rule as the server: the starting price, then 5% above the highest bid.
  const minNext = (a) => (a.currentBid == null ? a.startingPrice : Math.ceil(a.currentBid * 1.05))

  // mm:ss, or h:mm:ss for long auctions.
  function clock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000))
    const two = (n) => String(n).padStart(2, '0')
    const hours = Math.floor(total / 3600)
    return (hours ? `${hours}:` : '') + `${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`
  }

  // Item pictures are stored on the stream server.
  function picture(address) {
    if (!address) return null
    try {
      const url = new URL(address, base)
      return /^https?:$/.test(url.protocol) ? url.href : null
    } catch {
      return null
    }
  }

  async function call(path, { method = 'GET', token, body } = {}) {
    const headers = {}
    if (token) headers.authorization = `Bearer ${token}`
    if (body) headers['content-type'] = 'application/json'
    try {
      const response = await fetch(`${base}/web/auction/${path}`, {
        method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000),
      })
      const data = await response.json()
      syncClock(data.now)
      return data
    } catch {
      return { ok: false, reason: 'network' }
    }
  }

  // Calls onState({ auction, auctionHistory }) on every change, and onDown() when the
  // server stays out of reach. Never bids over this connection; closed while the tab is hidden.
  function watch(onState, onDown = () => {}) {
    let socket = null
    let timer = 0
    let beat = 0
    let lost = 0
    let delay = 1000

    function open() {
      clearTimeout(timer)
      if (socket || document.hidden) return
      const mine = new WebSocket(`${base.replace(/^http/, 'ws')}/live-auction/ws`)
      socket = mine
      // The server ignores this message; it only shows the connection is in use.
      mine.addEventListener('open', () => {
        clearInterval(beat)
        beat = setInterval(() => { if (mine.readyState === WebSocket.OPEN) mine.send('{"type":"ping"}') }, BEAT_MS)
      })
      mine.addEventListener('message', (event) => {
        let message
        try { message = JSON.parse(event.data) } catch { return }
        if (message.type !== 'state') return
        delay = 1000
        clearTimeout(lost)
        lost = 0
        onState({ auction: message.auction || null, auctionHistory: message.auctionHistory || [] })
      })
      mine.addEventListener('close', () => {
        if (socket !== mine) return
        socket = null
        clearInterval(beat)
        lost ||= setTimeout(() => { lost = 0; onDown() }, GRACE_MS)
        timer = setTimeout(open, delay)
        delay = Math.min(delay * 2, 30000)
      })
    }

    function stop() {
      clearTimeout(timer)
      clearTimeout(lost)
      clearInterval(beat)
      lost = 0
      const old = socket
      socket = null
      old?.close()
    }

    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : open()))
    addEventListener('pagehide', stop)
    addEventListener('pageshow', open)
    open()
  }

  return { call, clock, minNext, now, picture, running, watch }
})()
