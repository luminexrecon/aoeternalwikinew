// Accounts and forum calls: Supabase Auth and the forum_* database functions, with plain fetch.
// Both keys are public. What an account may do is decided by the database.
const TURNSTILE_SITE_KEY = '0x4AAAAAAGZpfW2Tu1H7khUs'
const SESSION_KEY = 'wiki-session'

// Messages for the answers of Supabase Auth; anything else is shown as it comes.
const AUTH_MESSAGES = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Confirm your email first. Open the link we sent you.',
  signup_disabled: 'Registration is not open yet.',
  captcha_failed: 'The human check failed. Try again.',
  weak_password: 'That password is too weak. Use a longer one.',
  same_password: 'Choose a password different from the old one.',
  user_banned: 'This account is blocked.',
  over_email_send_rate_limit: 'Too many emails were sent. Try again later.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes.',
}

class ForumError extends Error {
  constructor(message, code, status) {
    super(message)
    this.code = code
    this.status = status
  }
}

async function request(path, { method = 'POST', body, token } = {}) {
  const { url, key } = window.WIKI_CONFIG
  let response
  try {
    response = await fetch(url + path, {
      method,
      headers: {
        apikey: key,
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ForumError('No connection. Check your internet and try again.', 'offline', 0)
  }
  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // A gateway may answer with a plain page; the status below says enough.
  }
  if (response.ok) return data
  const code = data?.error_code || data?.code || ''
  throw new ForumError(AUTH_MESSAGES[code] || data?.msg || data?.message || data?.error_description
    || `The request failed (${response.status}). Try again.`, code, response.status)
}

// ---------------------------------------------------------------- the session in this browser

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY))
    return session?.access_token && session?.refresh_token ? session : null
  } catch {
    return null
  }
}

function saveSession(data) {
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Number(data.expires_at) || Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600),
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

const forgetSession = () => localStorage.removeItem(SESSION_KEY)

// A usable access token, renewed when it is about to end. One tab at a time may renew it.
async function accessToken() {
  const fresh = (s) => s && s.expires_at - 60 > Date.now() / 1000
  if (fresh(readSession())) return readSession().access_token
  const renew = async () => {
    const session = readSession()
    if (!session) return null
    if (fresh(session)) return session.access_token
    try {
      return saveSession(await request('/auth/v1/token?grant_type=refresh_token', {
        body: { refresh_token: session.refresh_token },
      })).access_token
    } catch (error) {
      // Refused by the server: the session is over. Without a connection it is kept.
      if (error.status >= 400 && error.status < 500) {
        forgetSession()
        return null
      }
      throw error
    }
  }
  return navigator.locks ? navigator.locks.request(SESSION_KEY, renew) : renew()
}

// An email link comes back with the session, or an error, behind "#". It is read once and removed.
function takeEmailLink() {
  const values = new URLSearchParams(location.hash.slice(1))
  if (!values.has('access_token') && !values.has('error')) return null
  history.replaceState(null, '', location.pathname + location.search)
  if (values.has('error')) {
    return { error: values.get('error_code') === 'otp_expired'
      ? 'That link has expired or was already used. Ask for a new one.'
      : values.get('error_description') || 'That link did not work.' }
  }
  saveSession(Object.fromEntries(values))
  return { type: values.get('type') || '' }
}

// ---------------------------------------------------------------- calls

const back = () => `redirect_to=${encodeURIComponent(`${location.origin}${location.pathname}`)}`
const human = (captcha) => ({ gotrue_meta_security: { captcha_token: captcha } })

const auth = {
  settings: () => request('/auth/v1/settings', { method: 'GET' }),
  async signIn(email, password, captcha) {
    saveSession(await request('/auth/v1/token?grant_type=password', { body: { email, password, ...human(captcha) } }))
  },
  signUp: (email, password, nick, captcha) =>
    request(`/auth/v1/signup?${back()}`, { body: { email, password, data: { nick }, ...human(captcha) } }),
  resend: (email, captcha) =>
    request(`/auth/v1/resend?${back()}`, { body: { type: 'signup', email, ...human(captcha) } }),
  sendReset: (email, captcha) => request(`/auth/v1/recover?${back()}`, { body: { email, ...human(captcha) } }),
  async user() {
    const token = await accessToken()
    return token ? request('/auth/v1/user', { method: 'GET', token }) : null
  },
  async newPassword(password) {
    const token = await accessToken()
    if (!token) throw new ForumError('Your session has ended. Ask for a new link.', 'no_session', 401)
    await request('/auth/v1/user', { method: 'PUT', token, body: { password } })
  },
  async signOut() {
    try {
      const token = await accessToken()
      if (token) await request('/auth/v1/logout?scope=local', { token })
    } finally {
      forgetSession()
    }
  },
}

// Hands one prepared picture to the upload function and returns its number.
async function uploadPicture(blob) {
  const { url, key } = window.WIKI_CONFIG
  const token = await accessToken()
  if (!token) throw new ForumError('Your session has ended. Sign in again.', 'signed_out', 401)
  let response
  try {
    response = await fetch(`${url}/functions/v1/forum-upload`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'image/webp' },
      body: blob,
    })
  } catch {
    throw new ForumError('The picture could not be sent. Check your connection.', 'offline', 0)
  }
  const data = await response.json().catch(() => null)
  if (response.ok && data?.id) return data.id
  throw new ForumError((response.status === 404 && 'Adding pictures is not set up yet.') || data?.message
    || `The picture could not be sent (${response.status}).`, 'upload', response.status)
}

// A database function, as the signed-in account when there is one.
async function forum(name, args = {}) {
  try {
    return await request(`/rest/v1/rpc/${name}`, { body: args, token: await accessToken() })
  } catch (error) {
    // Refused as a visitor: the session ended while the page was open.
    if (/permission denied for function/.test(error.message)) {
      throw new ForumError('Your session has ended. Sign in again.', 'signed_out', 401)
    }
    throw error
  }
}
