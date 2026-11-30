// The forum: topics and comments from the database. Every rule is checked there; this page only
// offers what the account may try. Text written by people is always shown as plain text.
const main = $('main')
const params = new URLSearchParams(location.search)
const TOPICS_AT_ONCE = 30
const COMMENT_MAX = 2000
const TITLE_MIN = 5
const TITLE_MAX = 100
const BODY_MAX = 5000
const REASON_MAX = 300

// Who is here: "me" is the forum nick of the signed-in account, if it has one.
let me = null
let signedIn = false
let categories = []

const active = () => !!me && !me.banned
const staff = () => active() && me.role !== 'member'
const plural = (n, word) => `${format(n)} ${word}${n === 1 ? '' : 's'}`
const categoryName = (id) => categories.find((c) => c.id === id)?.name || 'Category'
const canPost = (category) => !category.hidden && (!category.staff_only || staff())

// "discussion?topic=2"
function address(changes = {}) {
  const next = new URLSearchParams(changes)
  return next.size ? `discussion?${next}` : 'discussion'
}
// The account page, which comes back here afterwards.
const accountAddress = (page) =>
  `account?${new URLSearchParams({ ...(page && { page }), next: `discussion${location.search}` })}`
const rulesLink = () => el('a', { href: 'account?page=rules', target: '_blank', textContent: 'Forum rules and privacy' })

function button(text, onClick, className = 'link-button') {
  const node = el('button', { type: 'button', className, textContent: text })
  node.addEventListener('click', onClick)
  return node
}

const notice = el('p', { className: 'toast', hidden: true })
notice.setAttribute('role', 'status')
let noticeTimer
function say(text) {
  notice.textContent = text
  notice.hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.hidden = true }, 4500)
}

// Runs a change once at a time and tells what the database answered when it refuses.
let working = false
async function run(work, done) {
  if (working) return false
  working = true
  document.body.classList.add('is-working')
  try {
    await work()
    if (done) say(done)
    return true
  } catch (error) {
    console.error(error)
    say(error.message)
    return false
  } finally {
    working = false
    document.body.classList.remove('is-working')
  }
}

const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
function ago(iso) {
  const seconds = (new Date(iso) - Date.now()) / 1000
  for (const [unit, size] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(seconds) >= size) return RELATIVE.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}
const when = (iso) => el('time', { dateTime: iso, title: new Date(iso).toLocaleString('en-GB'), textContent: ago(iso) })

function avatar(nick) {
  const tone = [...nick].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4
  // "[CC]AfterMath" shows A: the guild tag is skipped.
  const letter = (nick.replace(/^\[[^\]]*\]/, '').match(/[A-Za-z0-9]/) || nick.match(/[A-Za-z0-9]/) || ['?'])[0]
  const node = el('span', { className: `avatar tone-${tone}`, textContent: letter.toUpperCase() })
  node.setAttribute('aria-hidden', 'true')
  return node
}

function author({ nick, role }) {
  return [el('strong', { textContent: nick }),
    ...(role === 'member' || nick === 'Deleted user' ? []
      : [el('span', { className: `role role-${role}`, textContent: role === 'admin' ? 'Admin' : 'Moderator' })])]
}

// Whether this account may ban that one, as the database decides it.
const canBan = (other) => staff() && !!other.id && other.nick !== me.nick && other.nick !== 'Deleted user'
  && other.role !== 'admin' && (me.role === 'admin' || other.role === 'member')

const signInLinks = () => el('div', { className: 'sign-in' },
  el('a', { href: accountAddress('signin'), className: 'plain', textContent: 'Sign in' }),
  el('a', { href: accountAddress('register'), className: 'register', textContent: 'Register' }))

function accountArea() {
  if (me) {
    return el('p', { className: 'account' }, avatar(me.nick),
      el('span', {}, 'Signed in as ', el('strong', { textContent: me.nick })),
      el('a', { href: 'account', textContent: 'Account' }))
  }
  if (signedIn) return el('a', { href: accountAddress(), className: 'plain', textContent: 'Choose your forum nick' })
  return signInLinks()
}

// Why this visitor cannot write, with the way forward.
function closedNote(guestText) {
  if (me?.banned) return el('p', { className: 'closed', textContent: 'This account is banned. You can read, but not post.' })
  return el('div', { className: 'closed' },
    el('p', { textContent: signedIn ? 'Choose a forum nick before you post.' : guestText }),
    signedIn ? el('a', { href: accountAddress(), className: 'plain', textContent: 'Choose your forum nick' }) : signInLinks())
}

const unavailable = (title, text) => main.replaceChildren(
  el('p', { className: 'crumb' }, el('a', { href: address(), textContent: 'Discussion' })),
  el('h1', { textContent: title }), el('p', { className: 'closed composer-closed', textContent: text }))

// ---------------------------------------------------------------- the list of topics

function listPage() {
  const category = categories.some((c) => c.id === Number(params.get('category'))) ? Number(params.get('category')) : null
  const input = el('input', {
    id: 'search', type: 'search', autocomplete: 'off', spellcheck: false, maxLength: 100,
    value: params.get('q') || '', placeholder: 'Search topics',
  })
  const list = el('ul', { className: 'topic-list' })
  const status = el('p', { className: 'list-status' })
  status.setAttribute('role', 'status')
  const more = button('Show more topics', () => load(true), 'plain more')
  more.hidden = true

  // A hidden category has no tab; its topics are still under All.
  const all = categories.reduce((sum, c) => sum + c.topics, 0)
  const tabs = el('nav', { className: 'tabs' },
    ...[{ id: null, name: 'All', topics: all }, ...categories.filter((c) => !c.hidden)].map((c) => {
      const link = el('a', { href: address(c.id ? { category: c.id } : {}) }, c.name,
        el('span', { textContent: format(c.topics) }))
      if (c.id === category) link.setAttribute('aria-current', 'page')
      return link
    }))
  tabs.setAttribute('aria-label', 'Category')

  function row(topic, terms) {
    const marks = [topic.pinned && 'Pinned', topic.locked && 'Locked', topic.hidden && 'Hidden'].filter(Boolean)
    return el('li', {}, el('a', { href: address({ topic: topic.id }) },
      avatar(topic.author.nick),
      el('span', { className: 'what' },
        el('span', {}, el('strong', {}, ...highlight(topic.title, terms)),
          ...marks.map((mark) => el('em', { className: 'tag', textContent: mark }))),
        el('span', {}, `${join(categoryName(topic.category_id), `by ${topic.author.nick}`)} · `, when(topic.created_at))),
      el('span', { className: 'replies' },
        el('strong', { textContent: format(topic.comments) }),
        el('span', { textContent: topic.comments === 1 ? 'comment' : 'comments' })),
      el('span', { className: 'latest' },
        ...(topic.last ? [el('span', { textContent: `Last by ${topic.last.author.nick}` }), el('span', {}, when(topic.last.at))]
          : [el('span', { textContent: 'No comment yet' })]))))
  }

  // Only the answer to the latest question is shown.
  let asked = 0
  async function load(add) {
    const mine = ++asked
    const search = input.value.trim()
    more.disabled = true
    try {
      const found = await forum('forum_list', {
        p_category: category, p_search: search, p_limit: TOPICS_AT_ONCE, p_offset: add ? list.children.length : 0,
      })
      if (mine !== asked) return
      const terms = search.toLowerCase().split(/\s+/).filter(Boolean)
      const rows = found.topics.map((t) => row(t, terms))
      if (add) list.append(...rows)
      else list.replaceChildren(...rows)
      list.hidden = !list.children.length
      more.hidden = list.children.length >= found.total
      status.textContent = found.total ? plural(found.total, 'topic')
        : search ? 'No topic matches. Try a shorter word.' : 'No topic yet.'
    } catch (error) {
      if (mine !== asked) return
      console.error(error)
      status.replaceChildren(`${error.message} `, button('Try again', () => load(add)))
    }
    more.disabled = false
  }

  let typing
  const search = () => {
    clearTimeout(typing)
    typing = setTimeout(() => {
      const q = input.value.trim()
      history.replaceState(null, '', address({ ...(category && { category }), ...(q && { q }) }))
      load(false)
    }, 300)
  }
  input.addEventListener('input', search)
  bindSearchKeys(input, search)

  main.replaceChildren(
    el('div', { className: 'page-head' },
      el('h1', { textContent: 'Discussion' }),
      el('div', { className: 'search' },
        el('label', { className: 'visually-hidden', htmlFor: 'search', textContent: 'Search topics' }), input)),
    el('div', { className: 'forum-tools' }, tabs,
      el('div', { className: 'forum-account' }, accountArea(),
        staff() ? el('a', { href: address({ page: 'dashboard' }), className: 'plain', textContent: 'Dashboard' }) : '',
        active() ? el('a', {
          href: address({ new: 1, ...(category && { category }) }), className: 'button', textContent: 'New topic',
        }) : '')),
    status, list, more,
    el('p', { className: 'forum-foot' }, rulesLink()))
  load(false)
}

// ---------------------------------------------------------------- one topic

async function topicPage(id) {
  let topic = await forum('forum_topic', { p_id: id })
  if (!topic) return unavailable('Topic not found', 'It does not exist, or it is not shown any more.')

  const head = el('div', { className: 'topic-head' })
  const tools = el('div', { className: 'topic-tools' })
  const opening = el('div', { className: 'opening' })
  const heading = el('h2', { className: 'comments-head' })
  const comments = el('ul', { className: 'comments' })
  const reply = el('section', { className: 'reply' })
  const crumb = el('p', { className: 'crumb' })
  const media = mediaPicker(COMMENT_PICTURES)
  let quoted = null
  let draft = ''
  // The one open question under a post: { kind, key }.
  let open = null

  async function reload() {
    const fresh = await forum('forum_topic', { p_id: id })
    if (!fresh) return location.assign(address())
    topic = fresh
    draw()
  }
  const change = (name, args, done) => run(async () => {
    await forum(name, args)
    open = null
    await reload()
  }, done)

  // A short form under a post: an optional text, a confirm button and Cancel.
  function question({ label, input, confirm, check, send }) {
    const go = el('button', { type: 'submit', className: 'button', textContent: confirm })
    const form = el('form', { className: 'ask' },
      el('label', {}, el('span', { textContent: label }), ...(input ? [input] : [])),
      go, button('Cancel', () => { open = null; draw() }))
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const problem = check?.()
      if (problem) return say(problem)
      send()
    })
    queueMicrotask(() => (input || go).focus())
    return form
  }

  const reasonInput = (placeholder) => el('input', { type: 'text', maxLength: REASON_MAX, autocomplete: 'off', placeholder })

  function questionFor(post, isTopic) {
    const target = isTopic ? { p_topic: topic.id, p_comment: null } : { p_topic: topic.id, p_comment: post.id }
    if (open.kind === 'report') {
      const input = reasonInput('Which rule is broken?')
      return question({
        label: 'Why do you report this?', input, confirm: 'Send report',
        check: () => (input.value.trim().length < 5 ? 'Write at least 5 characters.' : ''),
        send: () => change('forum_report', { ...target, p_reason: input.value }, 'Report sent to the moderators.'),
      })
    }
    if (open.kind === 'ban') {
      const input = reasonInput('Which rule was broken?')
      return question({
        label: `Reason for banning ${post.author.nick}`, input, confirm: 'Ban',
        check: () => (input.value.trim().length < 3 ? 'Write the reason first.' : ''),
        send: () => change('forum_set_banned', { p_member: post.author.id, p_banned: true, p_reason: input.value },
          `${post.author.nick} is banned.`),
      })
    }
    return question({
      label: isTopic ? 'Delete this topic?' : 'Delete this comment?', confirm: 'Delete',
      send: () => (isTopic
        ? run(async () => { await forum('forum_delete_topic', { p_id: topic.id }); location.assign(address()) })
        : change('forum_delete_comment', { p_id: post.id }, 'Comment deleted.')),
    })
  }

  function editForm(post, isTopic) {
    const title = isTopic ? el('input', { type: 'text', maxLength: TITLE_MAX, value: topic.title, autocomplete: 'off' }) : null
    const body = el('textarea', { rows: 4, maxLength: isTopic ? BODY_MAX : COMMENT_MAX, value: post.body })
    title?.setAttribute('aria-label', 'Title')
    body.setAttribute('aria-label', 'Text')
    const form = el('form', { className: 'edit' }, ...(title ? [title] : []), body,
      el('div', { className: 'edit-foot' }, el('button', { type: 'submit', className: 'button', textContent: 'Save' }),
        button('Cancel', () => { open = null; draw() })))
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      if (isTopic) change('forum_edit_topic', { p_id: topic.id, p_title: title.value, p_body: body.value }, 'Topic saved.')
      else change('forum_edit_comment', { p_id: post.id, p_body: body.value }, 'Comment saved.')
    })
    queueMicrotask(() => body.focus())
    return form
  }

  function actions(post, isTopic, key) {
    const intact = !post.hidden && !post.deleted
    const writable = active() && !topic.locked && !topic.hidden
    const own = post.mine && active() && intact
    const ask = (kind) => () => { open = { kind, key }; draw() }
    const items = []
    if (writable && intact) {
      items.push(button('Quote', () => {
        quoted = { id: isTopic ? null : post.id, author: post.author, body: post.body || 'Picture or video' }
        drawReply(true)
      }))
    }
    if (own && writable) items.push(button('Edit', ask('edit')))
    // A topic that others answered stays; only a moderator can hide it.
    const answered = isTopic && topic.comments.some((c) => !c.mine && !c.deleted)
    if (own && (!isTopic || (writable && !answered))) items.push(button('Delete', ask('delete')))
    if (active() && !staff() && !post.mine && intact) items.push(button('Report', ask('report')))
    if (staff() && !isTopic && !post.deleted) {
      const pinned = topic.pinned_comment_id === post.id
      if (intact) {
        items.push(button(pinned ? 'Unpin comment' : 'Pin comment',
          () => change('forum_pin_comment', { p_topic: topic.id, p_comment: pinned ? null : post.id }), 'link-button mod'))
      }
      items.push(button(post.hidden ? 'Restore' : 'Hide',
        () => change('forum_hide_comment', { p_id: post.id, p_hidden: !post.hidden }), 'link-button mod'))
    }
    if (canBan(post.author)) items.push(button('Ban user', ask('ban'), 'link-button mod'))
    return items.length ? el('div', { className: 'actions' }, ...items) : ''
  }

  function quoteBlock(quote) {
    if (quote.removed) return el('blockquote', {}, el('p', { textContent: 'The quoted comment is not shown any more.' }))
    return el('blockquote', {}, el('strong', { textContent: quote.author.nick }),
      el('p', { textContent: quote.body || 'Picture or video' }))
  }

  function postNode(post, isTopic) {
    // Without an author the database sent nothing but the fact that it is gone.
    if (!post.author) {
      return el('p', { className: 'removed', textContent: post.deleted
        ? 'This comment was deleted by its author.' : 'A moderator hid this comment.' })
    }
    const key = isTopic ? 'topic' : post.id
    const pinned = !isTopic && topic.pinned_comment_id === post.id
    const mine = open?.key === key ? open.kind : ''
    return el('article', { className: ['post', (post.hidden || post.deleted) && !isTopic && 'is-hidden', pinned && 'is-pinned'].filter(Boolean).join(' ') },
      avatar(post.author.nick),
      el('div', { className: 'post-body' },
        el('p', { className: 'post-meta' }, ...author(post.author), el('span', {}, when(post.created_at)),
          ...(post.edited_at ? [el('span', { textContent: 'edited' })] : []),
          ...(pinned ? [el('em', { className: 'tag', textContent: 'Pinned' })] : []),
          ...(post.hidden ? [el('em', { className: 'tag', textContent: 'Hidden from others' })] : []),
          ...(post.deleted ? [el('em', { className: 'tag', textContent: 'Deleted by author' })] : [])),
        ...(post.quote ? [quoteBlock(post.quote)] : []),
        ...(mine === 'edit' ? [editForm(post, isTopic)] : [
          ...(post.body ? [el('p', { className: 'post-text', textContent: post.body })] : []),
          ...postMedia(post),
          actions(post, isTopic, key),
        ]),
        ...(mine && mine !== 'edit' ? [questionFor(post, isTopic)] : [])))
  }

  function drawReply(focus) {
    if (topic.locked || topic.hidden) {
      reply.replaceChildren(el('p', { className: 'closed', textContent: topic.locked
        ? 'This topic is locked. No new comments.' : 'This topic is hidden. No new comments.' }))
      return
    }
    if (!active()) {
      reply.replaceChildren(closedNote('Sign in to join the discussion.'))
      return
    }
    const box = el('textarea', { id: 'comment', maxLength: COMMENT_MAX, rows: 4, value: draft, placeholder: 'Write your comment' })
    const count = el('span', { className: 'count-text' })
    const send = el('button', { type: 'submit', className: 'button', textContent: 'Post comment' })
    const refresh = () => {
      draft = box.value
      count.textContent = `${format(box.value.length)} / ${format(COMMENT_MAX)}`
      send.disabled = !!media.problem() || !(box.value.trim() || media.has())
    }
    const form = el('form', {},
      el('label', { htmlFor: 'comment', textContent: 'Add a comment' }),
      ...(quoted ? [el('blockquote', {},
        el('strong', { textContent: quoted.author.nick }), el('p', { textContent: quoted.body }),
        button('Remove quote', () => { quoted = null; drawReply(true) }))] : []),
      box, media.node, el('div', { className: 'reply-foot' }, count, send))
    box.addEventListener('input', refresh)
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      if (send.disabled) return
      send.textContent = media.has() ? 'Sending...' : 'Post comment'
      run(async () => {
        const created = await forum('forum_create_comment', {
          p_topic: topic.id, p_body: box.value,
          p_quote_comment: quoted?.id ?? null, p_quote_topic: !!quoted && quoted.id === null,
          ...await media.take(),
        })
        quoted = null
        // Clearing the link redraws the old form, which would copy its text back.
        media.clear()
        draft = ''
        await reload()
        comments.querySelector(`[data-id="${Number(created)}"]`)?.scrollIntoView({ block: 'center' })
      }).then(() => { send.textContent = 'Post comment' })
    })
    reply.replaceChildren(form)
    media.onChange(refresh)
    refresh()
    if (focus) box.focus()
  }

  function draw() {
    document.title = `${topic.title} - Atlantica Eternal Wiki`
    crumb.replaceChildren(el('a', { href: address(), textContent: 'Discussion' }), ' / ',
      el('a', { href: address({ category: topic.category_id }), textContent: categoryName(topic.category_id) }))
    head.replaceChildren(el('h1', { textContent: topic.title }),
      ...[topic.pinned && 'Pinned', topic.locked && 'Locked', topic.hidden && 'Hidden from others'].filter(Boolean)
        .map((mark) => el('em', { className: 'tag', textContent: mark })))
    tools.hidden = !staff()
    if (staff()) {
      const flag = (name, on, off) => button(topic[name] ? off : on,
        () => change('forum_set_topic', { p_id: topic.id, p_flag: name, p_value: !topic[name] }), 'plain')
      tools.replaceChildren(el('span', { textContent: me.role === 'admin' ? 'Admin' : 'Moderator' }),
        flag('pinned', 'Pin topic', 'Unpin topic'), flag('locked', 'Lock topic', 'Unlock topic'),
        flag('hidden', 'Hide topic', 'Restore topic'))
    }
    const visible = topic.comments.filter((c) => !c.hidden && !c.deleted).length
    heading.textContent = visible ? plural(visible, 'comment') : 'No comment yet'
    opening.replaceChildren(postNode(topic, true))
    const ordered = [...topic.comments].sort((a, b) => Number(b.id === topic.pinned_comment_id) - Number(a.id === topic.pinned_comment_id))
    comments.replaceChildren(...ordered.map((c) => {
      const item = el('li', {}, postNode(c, false))
      item.dataset.id = c.id
      return item
    }))
    comments.hidden = !topic.comments.length
    drawReply()
  }

  main.replaceChildren(crumb, head, tools, opening, heading, comments, reply)
  draw()
}

// ---------------------------------------------------------------- a new topic

function composerPage() {
  document.title = 'New topic - Atlantica Eternal Wiki'
  main.replaceChildren(
    el('p', { className: 'crumb' }, el('a', { href: address(), textContent: 'Discussion' }), ' / New topic'),
    el('h1', { textContent: 'New topic' }))
  if (!active()) {
    const closed = closedNote('Sign in to start a topic.')
    closed.classList.add('composer-closed')
    main.append(closed)
    return
  }

  const open = categories.filter(canPost)
  const choices = open.map((c) => el('input', {
    type: 'radio', name: 'category', value: c.id, checked: c.id === Number(params.get('category')),
  }))
  const title = el('input', {
    id: 'title', type: 'text', maxLength: TITLE_MAX, autocomplete: 'off', placeholder: 'What is your question or subject?',
  })
  const body = el('textarea', { id: 'body', maxLength: BODY_MAX, rows: 7, placeholder: 'Explain it here' })
  const titleCount = el('span', { className: 'count-text' })
  const bodyCount = el('span', { className: 'count-text' })
  const hint = el('p', { className: 'count-text' })
  const send = el('button', { type: 'submit', className: 'button', textContent: 'Post topic' })
  const media = mediaPicker(TOPIC_PICTURES)
  const field = (name, label, control, count) => el('div', { className: 'field' },
    el('div', { className: 'field-head' }, el('label', { htmlFor: name, textContent: label }), count), control)

  const form = el('form', { className: 'composer' },
    el('fieldset', { className: 'field' },
      el('legend', { textContent: 'Category' }),
      el('div', { className: 'choices' }, ...open.map((c, i) =>
        el('label', {}, choices[i], el('span', { textContent: c.name }))))),
    field('title', 'Title', title, titleCount),
    field('body', 'Message', body, bodyCount),
    el('div', { className: 'field' }, el('strong', { textContent: 'Pictures and video' }), media.node),
    el('div', { className: 'composer-foot' }, hint,
      el('a', { href: address(), className: 'cancel', textContent: 'Cancel' }), send))

  const chosen = () => choices.find((c) => c.checked)?.value
  // The first thing still missing, or nothing when the topic can be posted.
  const missing = () => (!chosen() && 'Choose a category.')
    || (title.value.trim().length < TITLE_MIN && `Write a title of at least ${TITLE_MIN} characters.`)
    || (!body.value.trim() && 'Write your message.') || media.problem()
  function refresh() {
    titleCount.textContent = `${format(title.value.length)} / ${format(TITLE_MAX)}`
    bodyCount.textContent = `${format(body.value.length)} / ${format(BODY_MAX)}`
    hint.textContent = missing() || 'Ready to post.'
    send.disabled = !!missing()
  }
  form.addEventListener('input', refresh)
  media.onChange(refresh)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (missing()) return
    run(async () => {
      send.disabled = true
      send.textContent = 'Sending...'
      const id = await forum('forum_create_topic', {
        p_category: Number(chosen()), p_title: title.value, p_body: body.value, ...await media.take(),
      })
      location.assign(address({ topic: id }))
    }).then(() => { send.textContent = 'Post topic'; refresh() })
  })

  const rules = el('aside', { className: 'rules' },
    el('h2', { textContent: 'Before you post' }),
    el('ul', { lang: 'id' }, ...RULE_PAGE[0][1].map((line) => el('li', { textContent: line }))),
    rulesLink())
  main.append(el('div', { className: 'compose-layout' }, form, rules))
  refresh()
}

// ---------------------------------------------------------------- start

async function loadForum() {
  signedIn = !!await accessToken()
  try {
    ;[categories, me] = await Promise.all([forum('forum_categories_list'), signedIn ? forum('forum_me') : null])
  } catch (error) {
    // A session the database no longer accepts: carry on as a visitor.
    if (!signedIn || error.status !== 401) throw error
    forgetSession()
    signedIn = false
    categories = await forum('forum_categories_list')
    me = null
  }
}

async function start() {
  main.replaceChildren(el('p', { className: 'empty', textContent: 'Loading data...' }))
  await loadForum()
  document.body.append(notice)
  if (params.get('page') === 'dashboard') return dashboardPage()
  if (params.has('new')) return composerPage()
  if (params.has('topic')) return topicPage(Number(params.get('topic')) || 0)
  return listPage()
}

start().catch((error) => {
  console.error(error)
  main.replaceChildren(el('p', { className: 'empty' }, `${error.message} `,
    button('Try again', () => location.reload())))
})
