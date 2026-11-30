// The account page: register, sign in, forgot and new password, forum nick, rules.
const PASSWORD_MIN = 8
const NICK_MIN = 3
const NICK_MAX = 20
const NICK_PATTERN = /^[\][A-Za-z0-9_.-]{3,20}$/
const main = $('main')
const params = new URLSearchParams(location.search)
const looksLikeEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim())

// The forum page to go back to. Only addresses of the forum itself are accepted.
const forumPage = (text) => (/^discussion(\?[A-Za-z0-9=&_%+.-]*)?$/.test(text || '') ? text : '')
let next = forumPage(params.get('next'))
// "account?page=forgot"
function address(page) {
  const query = new URLSearchParams({ ...(page && { page }), ...(next && { next }) })
  return query.size ? `account?${query}` : 'account'
}
const textLink = (text, page) => el('a', { href: address(page), textContent: text })
const note = (text) => el('p', { className: 'count-text', textContent: text })

function showPage(title, ...content) {
  document.title = `${title} - Atlantica Eternal Wiki`
  main.replaceChildren(el('div', { className: 'account-page' }, el('h1', { textContent: title }), ...content))
}
const card = (...content) => el('div', { className: 'account-card' }, ...content)
const answer = (title, ...content) => card(el('h2', { textContent: title }), ...content)

function button(text, onClick, className = 'plain') {
  const node = el('button', { type: 'button', className, textContent: text })
  node.addEventListener('click', onClick)
  return node
}

function field(id, label, input, hint) {
  input.id = id
  return el('div', { className: 'field' },
    el('label', { htmlFor: id, textContent: label }), input, ...(hint ? [note(hint)] : []))
}
const emailInput = () => el('input', { type: 'email', autocomplete: 'email', spellcheck: false })
const passwordInput = (autocomplete) => el('input', { type: 'password', autocomplete })

function showPasswords(...inputs) {
  const box = el('input', { type: 'checkbox' })
  box.addEventListener('change', () => { for (const input of inputs) input.type = box.checked ? 'text' : 'password' })
  return el('label', { className: 'check' }, box, el('span', { textContent: 'Show password' }))
}

// Cloudflare's "are you human" box. Its token works once.
let turnstileScript
function loadTurnstile() {
  turnstileScript ||= new Promise((done, fail) => {
    const script = el('script', {
      src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true,
    })
    script.addEventListener('load', () => done(window.turnstile))
    script.addEventListener('error', () => {
      turnstileScript = null
      script.remove()
      fail(new Error('blocked'))
    })
    document.head.append(script)
  })
  return turnstileScript
}

function humanCheck(changed) {
  const node = el('div', { className: 'human-box' })
  let token = ''
  let widget
  let failed = ''
  const set = (value, problem = '') => { token = value; failed = problem; changed() }
  // The box needs its place on the page before it is drawn.
  queueMicrotask(async () => {
    try {
      const turnstile = await loadTurnstile()
      widget = turnstile.render(node, {
        sitekey: TURNSTILE_SITE_KEY, theme: 'dark',
        callback: (value) => set(value),
        'expired-callback': () => set(''),
        'error-callback': () => { set('', 'The human check could not run. Reload the page.'); return true },
      })
    } catch {
      set('', 'The human check could not load. Turn off blockers for this page, then reload.')
    }
  })
  return {
    node,
    token: () => token,
    problem: () => failed || (!token && 'Complete the human check.') || '',
    reset: () => { token = ''; if (widget !== undefined) window.turnstile.reset(widget) },
  }
}

// A form whose button opens once "missing" has nothing left to ask for. "send" does the work.
function accountForm({ fields, submit, missing, send, captcha }) {
  const hint = el('p', { className: 'count-text' })
  const problem = el('p', { className: 'media-problem' })
  problem.setAttribute('role', 'alert')
  const go = el('button', { type: 'submit', className: 'button', textContent: submit })
  let busy = false
  const check = captcha ? humanCheck(() => refresh()) : null
  const form = el('form', { className: 'account-card', noValidate: true },
    ...fields, ...(check ? [check.node] : []), hint, problem, go)
  function refresh() {
    hint.textContent = missing() || check?.problem() || ''
    hint.hidden = !hint.textContent
    go.disabled = busy || !!hint.textContent
    go.textContent = busy ? 'Please wait...' : submit
  }
  form.addEventListener('input', () => { problem.textContent = ''; refresh() })
  form.addEventListener('change', refresh)
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (go.disabled) return
    busy = true
    problem.textContent = ''
    const token = check?.token()
    refresh()
    try {
      await send(token, form)
    } catch (error) {
      console.error(error)
      problem.textContent = error.message
      form.dispatchEvent(new CustomEvent('refused', { detail: error }))
    }
    busy = false
    // A form that was replaced by its answer has no box to renew.
    if (form.isConnected) check?.reset()
    refresh()
  })
  refresh()
  return form
}

// ---------------------------------------------------------------- pages

// What the account server offers; null when it cannot be asked.
let offered
const settings = () => (offered ||= auth.settings().catch(() => null))

// The Discord button, shown only when Discord sign in is switched on.
function discordBlock() {
  const box = el('div', { className: 'or-discord', hidden: true })
  settings().then((found) => {
    if (!found?.external?.discord) return
    box.append(el('span', { textContent: 'or' }),
      button('Continue with Discord', () => startDiscord(next).catch(broken), 'discord'),
      note('The first time, you choose a forum nick and agree to the rules.'))
    box.hidden = false
  })
  return box
}

function signInPage(message) {
  const email = emailInput()
  const password = passwordInput('current-password')
  const form = accountForm({
    captcha: true,
    fields: [field('email', 'Email', email), field('password', 'Password', password), showPasswords(password),
      el('p', {}, textLink('Forgot your password?', 'forgot'))],
    submit: 'Sign in',
    missing: () => (!looksLikeEmail(email.value) && 'Write your email address.') || (!password.value && 'Write your password.') || '',
    async send(captcha) {
      await auth.signIn(email.value.trim(), password.value, captcha)
      location.assign(address())
    },
  })
  const again = el('p', { className: 'account-switch', hidden: true }, 'No email? ', textLink('Send the confirmation again', 'resend'))
  form.addEventListener('refused', (event) => { again.hidden = event.detail.code !== 'email_not_confirmed' })
  showPage('Sign in', ...(message ? [el('p', { className: 'log-note', textContent: message })] : []), form, again,
    discordBlock(),
    el('p', { className: 'account-switch' }, 'No account yet? ', textLink('Register', 'register')))
}

function registerPage() {
  const email = emailInput()
  const nick = el('input', { type: 'text', maxLength: NICK_MAX, autocomplete: 'nickname', spellcheck: false })
  const password = passwordInput('new-password')
  const repeat = passwordInput('new-password')
  const agree = el('input', { type: 'checkbox' })
  showPage('Register',
    accountForm({
      captcha: true,
      fields: [
        field('email', 'Email', email, 'Never shown to other members.'),
        field('nick', 'Forum nick', nick, `${NICK_MIN} to ${NICK_MAX} letters, numbers or [ ] _ . - This is the name others see.`),
        field('password', 'Password', password, `At least ${PASSWORD_MIN} characters.`),
        field('repeat', 'Repeat password', repeat), showPasswords(password, repeat),
        el('label', { className: 'check' }, agree, el('span', {}, 'I agree to the ',
          el('a', { href: address('rules'), target: '_blank', textContent: 'forum rules and privacy notes' }), '.')),
      ],
      submit: 'Create account',
      missing: () => (!looksLikeEmail(email.value) && 'Write your email address.')
        || (!NICK_PATTERN.test(nick.value.trim()) && `Choose a nick of ${NICK_MIN} to ${NICK_MAX} letters, numbers or [ ] _ . -`)
        || (password.value.length < PASSWORD_MIN && `Write a password of at least ${PASSWORD_MIN} characters.`)
        || (password.value !== repeat.value && 'The two passwords differ.')
        || (!agree.checked && 'Agree to the rules to continue.') || '',
      async send(captcha, form) {
        if (!await forum('forum_nick_free', { p_nick: nick.value.trim() })) throw new Error('That nick is already used or not allowed.')
        await auth.signUp(email.value.trim(), password.value, nick.value.trim(), captcha)
        // The same answer whether or not the address already has an account.
        form.replaceWith(answer('Check your email',
          el('p', { textContent: `If ${email.value.trim()} can be registered, a confirmation link is on its way. Open it to finish.` }),
          el('p', {}, textLink('No email? Send it again', 'resend'))))
      },
    }),
    discordBlock(),
    el('p', { className: 'account-switch' }, 'Already registered? ', textLink('Sign in', 'signin')))
}

const closedPage = () => showPage('Register',
  answer('Registration is not open yet',
    el('p', { textContent: 'You can read the forum now. New accounts open later.' }),
    el('p', {}, el('a', { href: 'discussion', textContent: 'Go to Discussion' }))),
  el('p', { className: 'account-switch' }, 'Already registered? ', textLink('Sign in', 'signin')))

// "forgot" and "resend" ask for an address only, and answer the same for every address.
function emailOnlyPage({ title, text, submit, call, sent }) {
  const email = emailInput()
  showPage(title,
    accountForm({
      captcha: true,
      fields: [el('p', { textContent: text }), field('email', 'Email', email)],
      submit,
      missing: () => (!looksLikeEmail(email.value) ? 'Write your email address.' : ''),
      async send(captcha, form) {
        await call(email.value.trim(), captcha)
        form.replaceWith(answer('Check your email', el('p', { textContent: sent })))
      },
    }),
    el('p', { className: 'account-switch' }, textLink('Back to sign in', 'signin')))
}

const forgotPage = () => emailOnlyPage({
  title: 'Forgot password', submit: 'Send reset link', call: auth.sendReset,
  text: 'Write the email of your account. We send a link to choose a new password.',
  sent: 'If an account uses this address, a reset link is on its way.',
})
const resendPage = () => emailOnlyPage({
  title: 'Confirmation email', submit: 'Send again', call: auth.resend,
  text: 'Write the email you registered with. We send the confirmation link again.',
  sent: 'If this address is waiting for confirmation, a new link is on its way.',
})

function resetPage(user) {
  const password = passwordInput('new-password')
  const repeat = passwordInput('new-password')
  showPage('New password',
    accountForm({
      // The address is shown, so a link that signs in to another account is noticed.
      fields: [el('p', {}, 'Account: ', el('strong', { textContent: user.email })),
        field('password', 'New password', password, `At least ${PASSWORD_MIN} characters.`),
        field('repeat', 'Repeat new password', repeat), showPasswords(password, repeat)],
      submit: 'Save password',
      missing: () => (password.value.length < PASSWORD_MIN && `Write a password of at least ${PASSWORD_MIN} characters.`)
        || (password.value !== repeat.value && 'The two passwords differ.') || '',
      async send(captcha, form) {
        await auth.newPassword(password.value)
        form.replaceWith(answer('Password saved', el('p', {}, textLink('Continue to your account'))))
      },
    }))
}

const signOutButton = () => button('Sign out', async () => {
  await auth.signOut().catch((error) => console.error(error))
  location.assign(address('signin'))
})

// A first idea for the nick: the one typed at registration, or the name on Discord.
function suggestedNick({ user_metadata: data = {} }) {
  const found = [data.nick, data.custom_claims?.global_name, data.full_name, data.name]
    .map((name) => String(name || '').replace(/#0$/, '').replace(/[^\][A-Za-z0-9_.-]/g, '').slice(0, NICK_MAX))
    .find((name) => name.length >= NICK_MIN)
  return found || ''
}

// Signed in but without a forum nick yet.
function joinPage(user) {
  const nick = el('input', { type: 'text', maxLength: NICK_MAX, autocomplete: 'nickname', spellcheck: false,
    value: suggestedNick(user) })
  const agree = el('input', { type: 'checkbox' })
  showPage('Choose your forum nick',
    accountForm({
      fields: [
        field('nick', 'Forum nick', nick, `${NICK_MIN} to ${NICK_MAX} letters, numbers or [ ] _ . - It cannot be changed later.`),
        el('label', { className: 'check' }, agree, el('span', {}, 'I agree to the ',
          el('a', { href: address('rules'), target: '_blank', textContent: 'forum rules and privacy notes' }), '.')),
      ],
      submit: 'Join the forum',
      missing: () => (!NICK_PATTERN.test(nick.value.trim()) && `Choose a nick of ${NICK_MIN} to ${NICK_MAX} letters, numbers or [ ] _ . -`)
        || (!agree.checked && 'Agree to the rules to continue.') || '',
      async send() {
        await forum('forum_join', { p_nick: nick.value.trim(), p_agree: true })
        location.assign(address())
      },
    }),
    el('p', { className: 'account-switch' }, `Signed in as ${user.email}. `, signOutButton()))
}

const ROLE_NAMES = { admin: 'Admin', moderator: 'Moderator', member: 'Member' }

function accountHome(user, me) {
  showPage('Your account',
    card(
      el('p', { className: 'post-meta' }, el('strong', { textContent: me.nick }),
        el('span', { className: `role role-${me.role}`, textContent: ROLE_NAMES[me.role] })),
      note(`Signed in as ${user.email}`),
      ...(me.banned ? [el('p', { className: 'media-problem', textContent: 'This account is banned. You can read, but not post.' })] : []),
      el('p', {}, textLink('Change password', 'reset')),
      el('a', { className: 'button', href: next || 'discussion', textContent: 'Go to Discussion' }),
      signOutButton()))
}

function rulesPage() {
  showPage('Forum rules and privacy',
    ...RULE_PAGE.map(([title, lines]) => el('section', { className: 'rule-section', lang: 'id' },
      el('h2', { textContent: title }), el('ul', {}, ...lines.map((line) => el('li', { textContent: line }))))))
  main.querySelector('.account-page').classList.add('wide')
}

function broken(error) {
  console.error(error)
  showPage('Account', card(el('p', { textContent: error.message }), button('Try again', () => location.reload())))
}

async function start() {
  const discord = await takeDiscordReturn()
  if (discord) next = forumPage(discord.next)
  const link = discord ? { error: discord.error } : takeEmailLink()
  // A password link and an invitation both continue with choosing a password.
  const choosing = link?.type === 'recovery' || link?.type === 'invite'
  if (choosing) history.replaceState(null, '', address('reset'))
  const page = choosing ? 'reset' : link ? '' : params.get('page')
  if (page === 'rules') return rulesPage()
  if (page === 'register') {
    // When the setting cannot be read, the form is shown and the server answers.
    return (await settings())?.disable_signup ? closedPage() : registerPage()
  }
  if (page === 'forgot') return forgotPage()
  if (page === 'resend') return resendPage()
  main.replaceChildren(note('Loading...'))
  const user = await auth.user().catch((error) => {
    if (error.status === 401 || error.status === 403) return null
    throw error
  })
  if (!user) {
    forgetSession()
    return signInPage(link?.error)
  }
  if (page === 'reset') return resetPage(user)
  const me = await forum('forum_me')
  if (!me) return joinPage(user)
  // Signed in from the forum: go straight back to it.
  if (next && !page) return location.replace(next)
  return accountHome(user, me)
}

start().catch(broken)
