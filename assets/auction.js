// Auction page: watches the live auction and bids as the visitor's YouTube channel.
// The stream server decides everything; this page only shows it and asks.
;(() => {
  const live = window.AuctionLive
  const SESSION = 'wiki-auction-session'
  const PENDING = 'wiki-auction-sign-in'
  const JUST_ENDED_MS = 60 * 60 * 1000

  let config = null // from the server; null until it answers
  let auction = null
  let history = []
  let heard = false // an auction state has arrived at least once
  let connected = false
  let down = false // the server did not answer or dropped the connection
  let token = localStorage.getItem(SESSION)
  let me = null
  let working = false
  let confirming = false
  let ledAuction = null // createdAt of the auction the visitor was leading

  const ginseng = (n) => `${format(n)} Ginseng`
  const amountBox = $('amount')

  // Digits, or digits grouped in thousands such as 1.200 or 1,200.
  const readAmount = () => {
    const text = amountBox.value.trim()
    return /^(\d+|\d{1,3}([.,]\d{3})+)$/.test(text) ? Number(text.replace(/[.,]/g, '')) : null
  }

  function say(text, problem = false) {
    $('message').textContent = text
    $('message').classList.toggle('is-problem', problem)
  }

  const REFUSALS = {
    no_active_auction: () => 'The auction has ended.',
    already_joined: () => 'You have already joined this auction.',
    not_joined: () => 'Join the auction first.',
    insufficient_funds: () => 'Not enough Ginseng.',
    below_minimum: (r) => `Someone bid first. The minimum is now ${ginseng(r.minRequired)}.`,
    unknown_user: () => 'This channel has no Ginseng yet.',
    too_fast: () => 'Wait a second and try again.',
    storage_error: () => 'The server could not save that. Check your balance and the highest bid before trying again.',
    network: () => 'Could not reach the server. Check the highest bid before trying again.',
  }
  const SIGN_IN_PROBLEMS = {
    no_channel: 'That account has no YouTube channel.',
    too_fast: 'Too many sign ins right now. Try again in a minute.',
    network: 'Could not reach the auction server. Try again.',
  }

  // ---- the visitor ------------------------------------------------------------

  function signOut(text = '') {
    localStorage.removeItem(SESSION)
    token = me = ledAuction = null
    confirming = false
    say(text, !!text)
    draw()
  }

  // One request at a time; a change that arrives meanwhile asks once more afterwards.
  let refreshing = false
  let again = false
  async function refreshMe() {
    if (!token) return
    if (refreshing) { again = true; return }
    refreshing = true
    const asked = token
    const reply = await live.call('me', { token })
    refreshing = false
    if (token !== asked) return
    if (reply.ok) me = reply
    else if (reply.reason === 'signed_out') return signOut('Your sign in has ended. Sign in again.')
    draw()
    if (again) { again = false; refreshMe() }
  }

  const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const random = (length) => base64url(crypto.getRandomValues(new Uint8Array(length)))

  async function signIn() {
    const pending = { state: random(16), verifier: random(32) }
    const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pending.verifier))))
    sessionStorage.setItem(PENDING, JSON.stringify(pending))
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: `${location.origin}/auction`,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.readonly',
      access_type: 'online',
      prompt: 'select_account',
      state: pending.state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    }))
  }

  // Back from Google with ?code or ?error in the address.
  async function finishSignIn() {
    const params = new URLSearchParams(location.search)
    const code = params.get('code')
    const refused = params.get('error')
    if (!code && !refused) return
    window.history.replaceState(null, '', location.pathname)
    let pending = null
    try { pending = JSON.parse(sessionStorage.getItem(PENDING)) } catch { /* treated as no sign in */ }
    sessionStorage.removeItem(PENDING)
    if (refused) return say('Sign in was cancelled.', true)
    if (!pending || params.get('state') !== pending.state) return say('That sign in could not be checked. Try again.', true)
    working = true
    say('Signing in...')
    draw()
    const reply = await live.call('session', { method: 'POST', body: { code, verifier: pending.verifier } })
    working = false
    if (reply.ok) {
      token = reply.token
      localStorage.setItem(SESSION, token)
      me = reply
      say('')
    } else say(SIGN_IN_PROBLEMS[reply.reason] ?? 'YouTube sign in did not work. Try again.', true)
    draw()
  }

  // ---- drawing ----------------------------------------------------------------

  function drawClock() {
    if (live.running(auction)) $('lot-time').textContent = live.clock(auction.endsAt - live.now())
  }

  function drawIdle() {
    const a = auction
    let title = 'No auction is running'
    let text = 'Auctions open during [CC]AfterMath live streams. This page updates by itself when one starts.'
    if (!heard) {
      title = down ? 'The auction server is not answering' : 'Connecting...'
      text = down ? 'Trying again by itself. During a stream you can always bid with !bid in the live chat.' : ''
    } else if (a?.status === 'active') {
      title = 'Time is up'
      text = `Waiting for the result of ${a.itemName}.`
    } else if (a?.status === 'closed' && live.now() - a.endsAt < JUST_ENDED_MS) {
      title = 'Auction ended'
      text = a.currentBid == null ? `${a.itemName} received no bids.`
        : `${a.currentBidderName} won ${a.itemName} for ${ginseng(a.currentBid)}.`
    }
    $('idle-title').textContent = title
    $('idle-text').textContent = text
  }

  function drawPast() {
    $('past').hidden = !history.length
    $('past-rows').replaceChildren(...history.slice(0, 5).map((h) => el('tr', {},
      el('td', { textContent: h.itemName }),
      el('td', { textContent: h.finalBid == null ? 'No bids' : h.winnerName }),
      el('td', { className: 'amount', textContent: h.finalBid == null ? '-' : ginseng(h.finalBid) }),
      el('td', { textContent: new Date(h.closedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }))))
  }

  // Updates what is on screen without rebuilding it, so typing and focus survive.
  function draw() {
    const on = heard && live.running(auction)
    const a = auction

    $('who').hidden = !me
    $('who-name').textContent = me?.name ?? ''
    $('lot').hidden = !on
    $('idle').hidden = on
    if (!on) drawIdle()
    $('offline').hidden = !on || connected

    // the visitor
    const closed = config?.enabled === false
    $('signed-out').hidden = !!token
    $('sign-in').hidden = closed
    $('sign-in').disabled = working || !config?.enabled
    $('not-open').hidden = !closed
    $('checking').hidden = !token || !!me
    $('no-ginseng').hidden = !me || me.found
    const wallet = !!me?.found
    const leading = on && wallet && a.currentBidderChannelId === me.channelId
    $('wallet').hidden = !wallet
    if (wallet) $('balance').textContent = ginseng(me.balance)
    $('held').textContent = leading ? `${ginseng(a.currentBid)} held in your bid` : ''
    $('waiting').hidden = !wallet || on

    if (!on) {
      confirming = false
      ledAuction = null
      $('join-step').hidden = $('bid-step').hidden = true
      return
    }

    const joined = wallet && a.joinedChannelIds.includes(me.channelId)
    const minimum = live.minNext(a)
    const image = live.picture(a.pictureUrl)

    $('lot-picture').hidden = !image
    if (image && $('lot-picture').src !== image) $('lot-picture').src = image
    $('lot').classList.toggle('no-picture', !image)
    $('lot-name').textContent = a.itemName
    $('lot-bid-label').textContent = a.currentBid == null ? 'Starting price' : 'Highest bid'
    $('lot-bid').textContent = ginseng(a.currentBid ?? a.startingPrice)
    $('lot-bidder').textContent = a.currentBid == null ? 'No bids yet' : leading ? 'You' : a.currentBidderName
    $('lot-fee').textContent = a.entryFee > 0 ? `Entry fee ${ginseng(a.entryFee)}` : 'No entry fee'
    drawClock()

    $('join-step').hidden = !wallet || joined
    const fee = a.entryFee || 0
    const short = wallet && me.balance < fee
    $('join').hidden = confirming
    $('join').disabled = working || !connected || short
    $('join').textContent = short ? 'Not enough Ginseng to join' : fee > 0 ? `Join for ${ginseng(fee)}` : 'Join this auction'
    $('join-confirm').hidden = !confirming
    $('join-question').textContent = `Pay ${ginseng(fee)} to join? The entry fee is not returned.`
    $('join-yes').disabled = working || !connected

    $('bid-step').hidden = !joined
    if (ledAuction === a.createdAt && !leading) say('You were outbid. Your Ginseng has been returned.', true)
    ledAuction = leading ? a.createdAt : null
    $('standing').hidden = !leading
    const cannot = wallet && me.balance < minimum
    $('quick').disabled = working || !connected || leading || cannot
    $('quick').textContent = working ? 'Sending...' : leading ? 'You are leading'
      : cannot ? `Not enough Ginseng for ${format(minimum)}` : `Bid ${ginseng(minimum)}`
    $('quick').dataset.amount = minimum
    amountBox.placeholder = `${format(minimum)} or more`
    const typed = readAmount()
    $('place').textContent = typed ? `Bid ${format(typed)}` : 'Place bid'
    $('place').disabled = working || !connected
  }

  // ---- actions ----------------------------------------------------------------

  async function send(path, body, done) {
    if (working) return
    working = true
    say('')
    draw()
    const reply = await live.call(path, { method: 'POST', token, body })
    working = false
    if (reply.reason === 'signed_out') return signOut('Your sign in has ended. Sign in again.')
    if (reply.balance != null && me) me.balance = reply.balance
    // Redraw first: it may report "outbid", and the answer to this click is more precise.
    draw()
    if (reply.ok) done(reply)
    else say((REFUSALS[reply.reason] ?? (() => 'That did not work. Try again.'))(reply), true)
    refreshMe()
  }

  const bidNow = (amount) => send('bid', { amount }, () => {
    amountBox.value = ''
    draw()
    // The new state may already show that someone else went higher.
    if (auction?.currentBidderChannelId === me?.channelId || auction?.currentBid < amount) say(`Your bid of ${ginseng(amount)} was accepted.`)
  })

  const joinNow = () => send('join', {}, () => {
    confirming = false
    draw()
    say('You joined this auction. You can bid now.')
  })

  $('sign-in').addEventListener('click', signIn)
  $('sign-out').addEventListener('click', () => signOut())
  $('join').addEventListener('click', () => {
    if (auction.entryFee > 0) { confirming = true; draw(); $('join-yes').focus() } else joinNow()
  })
  $('join-yes').addEventListener('click', joinNow)
  $('join-no').addEventListener('click', () => { confirming = false; draw(); $('join').focus() })
  // Sends the number written on the button, never a higher one.
  $('quick').addEventListener('click', () => bidNow(Number($('quick').dataset.amount)))
  amountBox.addEventListener('input', draw)
  $('custom').addEventListener('submit', (event) => {
    event.preventDefault()
    if (working || !connected) return
    const amount = readAmount()
    const minimum = live.minNext(auction)
    if (amount == null) return say('Enter a whole number.', true)
    if (amount < minimum) return say(`The minimum bid is ${ginseng(minimum)}.`, true)
    if (amount > me.balance) {
      return say(auction.currentBidderChannelId === me.channelId
        ? 'Not enough Ginseng. Raising your own bid needs the full new amount in your balance.'
        : 'Not enough Ginseng.', true)
    }
    bidNow(amount)
  })

  // Signing out in another tab signs out here too.
  addEventListener('storage', (event) => {
    if (event.key !== SESSION) return
    token = localStorage.getItem(SESSION)
    me = ledAuction = null
    draw()
    refreshMe()
  })

  async function loadConfig() {
    const reply = await live.call('config')
    if (reply.enabled === undefined) return setTimeout(loadConfig, 10000)
    config = reply
    draw()
  }

  live.watch((state) => {
    const first = !heard
    const changed = JSON.stringify(state.auction) !== JSON.stringify(auction)
    auction = state.auction
    history = state.auctionHistory
    heard = connected = true
    down = false
    drawPast()
    draw()
    if (changed || first) refreshMe()
  }, () => {
    connected = false
    down = true
    draw()
  })

  draw()
  loadConfig()
  finishSignIn()
  // Chat messages earn Ginseng, so the balance is asked again now and then.
  setInterval(() => { if (!document.hidden) refreshMe() }, 30000)
  let wasRunning = false
  setInterval(() => {
    const running = live.running(auction)
    if (running !== wasRunning) draw()
    else drawClock()
    wasRunning = running
  }, 250)
})()
