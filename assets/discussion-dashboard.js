// The dashboard for moderators and the admin. The database refuses these calls to everyone else.
const CATEGORY_MIN = 2
const CATEGORY_MAX = 24
const LOG_AT_ONCE = 100

function table(headings, rows, empty) {
  if (!rows.length) return el('p', { className: 'closed', textContent: empty })
  return el('div', { className: 'table-box' }, el('table', { className: 'dash-table' },
    el('thead', {}, el('tr', {}, ...headings.map((h) => el('th', { scope: 'col', textContent: h })))),
    el('tbody', {}, ...rows)))
}
const cells = (...content) => el('tr', {}, ...content.map((c) => el('td', {}, ...[c].flat())))

// A short question under a row: a control, a confirm button and Cancel.
function ask(label, control, confirm, onConfirm, onCancel) {
  const send = el('button', { type: 'submit', className: 'button', textContent: confirm })
  const form = el('form', { className: 'ask' }, el('label', {}, el('span', { textContent: label }), ...(control ? [control] : [])),
    send, button('Cancel', onCancel))
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    onConfirm()
  })
  return form
}

const askRow = (form) => el('tr', { className: 'ask-row' }, el('td', { colSpan: 5 }, form))

// "change" calls the database and then draws the tab again with fresh data.
function categoriesTab(data, change) {
  let open = null
  const box = el('div', { className: 'dash-panel' })

  function newForm() {
    const input = el('input', { id: 'new-category', type: 'text', maxLength: CATEGORY_MAX, autocomplete: 'off', placeholder: 'Name of the new category' })
    const form = el('form', { className: 'add-category' },
      el('label', { className: 'visually-hidden', htmlFor: 'new-category', textContent: 'New category name' }), input,
      el('button', { type: 'submit', className: 'button', textContent: 'Add category' }))
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const name = input.value.trim()
      if (name.length < CATEGORY_MIN) return say(`Write a name of at least ${CATEGORY_MIN} characters.`)
      change('forum_add_category', { p_name: name }, `Category "${name}" added.`)
    })
    return form
  }

  function question(c) {
    const cancel = () => { open = null; draw() }
    if (open.kind === 'rename') {
      const input = el('input', { type: 'text', value: c.name, maxLength: CATEGORY_MAX, autocomplete: 'off' })
      return ask('New name', input, 'Save',
        () => change('forum_update_category', { p_id: c.id, p_name: input.value }, 'Category renamed.'), cancel)
    }
    if (open.kind === 'move') {
      const targets = data.categories.filter((o) => o.id !== c.id && !o.hidden)
      const choice = el('select', {}, ...targets.map((o) => el('option', { value: o.id, textContent: o.name })))
      return ask(`Move ${plural(c.topics, 'topic')} to`, choice, 'Move topics',
        () => change('forum_move_topics', { p_from: c.id, p_to: Number(choice.value) },
          'Topics moved. The empty category can now be deleted.'), cancel)
    }
    return ask(`Delete "${c.name}"? This cannot be undone.`, null, 'Delete',
      () => change('forum_delete_category', { p_id: c.id }, 'Category deleted.'), cancel)
  }

  function row(c, index) {
    const arrow = (text, step, label) => {
      const node = button(text, () => change('forum_move_category', { p_id: c.id, p_step: step }), 'arrow')
      node.setAttribute('aria-label', `${label} ${c.name}`)
      node.disabled = index + step < 0 || index + step >= data.categories.length
      return node
    }
    const show = (kind) => () => { open = { id: c.id, kind }; draw() }
    const state = c.hidden ? ['Hidden', 'is-off'] : c.staff_only ? ['Staff only', 'is-staff'] : ['Open', 'is-on']
    return cells(
      el('span', { className: 'arrows' }, arrow('↑', -1, 'Move up'), arrow('↓', 1, 'Move down')),
      el('strong', { textContent: c.name }),
      format(c.topics),
      el('span', { className: `state ${state[1]}`, textContent: state[0] }),
      el('div', { className: 'actions' },
        button('Rename', show('rename')),
        button(c.staff_only ? 'Let members post' : 'Staff only',
          () => change('forum_update_category', { p_id: c.id, p_staff_only: !c.staff_only })),
        button(c.hidden ? 'Show' : 'Hide',
          () => change('forum_update_category', { p_id: c.id, p_hidden: !c.hidden })),
        c.topics ? button('Move topics', show('move')) : button('Delete', show('delete'), 'link-button mod')))
  }

  function draw() {
    const rows = data.categories.flatMap((c, i) => [row(c, i),
      ...(open?.id === c.id ? [askRow(question(c))] : [])])
    box.replaceChildren(newForm(),
      table(['Order', 'Category', 'Topics', 'Status', 'Actions'], rows, 'No category yet.'),
      el('p', { className: 'count-text', textContent: 'Hidden: old topics stay readable, no new topic can be started. A category with topics can only be deleted after its topics are moved. The count includes hidden and deleted topics.' }))
    box.querySelector('.ask :is(input, select, button)')?.focus()
  }
  draw()
  return box
}

function reportsTab(data, change) {
  const rows = data.reports.map((report) => {
    const kind = report.comment_id ? 'comment' : 'topic'
    return cells(
      [el('a', { href: address({ topic: report.topic_id }), textContent: report.title }),
        el('p', { className: 'count-text', textContent: `${report.comment_id ? 'Comment' : 'Topic'} by ${report.author}: ${report.body}` })],
      report.reason,
      [el('strong', { textContent: report.reporter }), el('p', { className: 'count-text' }, when(report.created_at))],
      el('div', { className: 'actions' },
        button(`Hide ${kind}`, () => change('forum_close_report', { p_id: report.id, p_hide: true },
          `The ${kind} is hidden and the report closed.`), 'link-button mod'),
        button('Dismiss', () => change('forum_close_report', { p_id: report.id, p_hide: false }, 'Report closed.'))))
  })
  return el('div', { className: 'dash-panel' }, table(['Reported post', 'Reason', 'Reported by', 'Actions'], rows, 'No open report.'))
}

function membersTab(data, change) {
  let open = null
  const box = el('div', { className: 'dash-panel' })

  function row(member) {
    const actions = []
    if (canBan(member)) {
      actions.push(member.banned
        ? button('Unban', () => change('forum_set_banned', { p_member: member.id, p_banned: false }, `${member.nick} is unbanned.`))
        : button('Ban', () => { open = member.id; draw() }, 'link-button mod'))
    }
    if (me.role === 'admin' && member.role !== 'admin' && !member.banned) {
      const moderator = member.role === 'moderator'
      actions.push(button(moderator ? 'Remove moderator' : 'Make moderator',
        () => change('forum_set_role', { p_member: member.id, p_role: moderator ? 'member' : 'moderator' })))
    }
    return cells(
      el('span', { className: 'post-meta' }, ...author(member)),
      when(member.joined),
      format(member.posts),
      el('span', { className: `state ${member.banned ? 'is-off' : 'is-on'}`, textContent: member.banned ? 'Banned' : 'Active' }),
      actions.length ? el('div', { className: 'actions' }, ...actions) : '')
  }

  function banQuestion(member) {
    const reason = el('input', { type: 'text', maxLength: 300, autocomplete: 'off', placeholder: 'Which rule was broken?' })
    return ask(`Reason for banning ${member.nick}`, reason, 'Ban', () => {
      if (reason.value.trim().length < 3) return say('Write the reason first.')
      change('forum_set_banned', { p_member: member.id, p_banned: true, p_reason: reason.value }, `${member.nick} is banned.`)
    }, () => { open = null; draw() })
  }

  function draw() {
    const rows = data.members.flatMap((m) => [row(m), ...(open === m.id ? [askRow(banQuestion(m))] : [])])
    box.replaceChildren(table(['Member', 'Joined', 'Posts', 'Status', 'Actions'], rows, 'No member yet.'),
      el('p', { className: 'count-text', textContent: me.role === 'admin'
        ? 'Email addresses are not shown here. Only you can appoint or remove moderators.'
        : 'Email addresses are not shown here. Only the admin can appoint or remove moderators.' }))
    box.querySelector('.ask input')?.focus()
  }
  draw()
  return box
}

// No buttons that change anything: the log is written by the database and kept for good.
function logTab(data) {
  const rows = data.log.map((entry) => cells(when(entry.at),
    el('span', { className: 'post-meta' }, ...author({ nick: entry.actor_nick, role: entry.actor_role || 'member' })),
    entry.action, entry.target, entry.reason || '-'))
  const older = button('Show older entries', () => run(async () => {
    const next = await forum('forum_log_list', { p_before: data.log.at(-1).id, p_limit: LOG_AT_ONCE })
    data.log.push(...next)
    data.logEnded = next.length < LOG_AT_ONCE
    box.replaceWith(logTab(data))
  }), 'plain more')
  older.hidden = data.logEnded
  const box = el('div', { className: 'dash-panel' },
    el('p', { className: 'log-note', textContent: 'Written automatically for every staff action. Entries cannot be edited or deleted, not by moderators and not by the admin.' }),
    table(['When', 'Who', 'Action', 'Target', 'Reason'], rows, 'Nothing yet.'), older)
  return box
}

async function dashboardPage() {
  document.title = 'Dashboard - Atlantica Eternal Wiki'
  const crumb = el('p', { className: 'crumb' }, el('a', { href: address(), textContent: 'Discussion' }), ' / Dashboard')
  if (!staff()) return unavailable('Dashboard', 'Only moderators and the admin can open the dashboard.')

  const TABS = [['categories', 'Categories', categoriesTab], ['reports', 'Reports', reportsTab],
    ['members', 'Members', membersTab], ['log', 'Log', logTab]]
  let tab = TABS.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'categories'
  const tabs = el('nav', { className: 'tabs dash-tabs' })
  tabs.setAttribute('aria-label', 'Dashboard')
  const panel = el('div', {})
  const data = {}

  async function load() {
    const [list, reports, members, log] = await Promise.all([
      forum('forum_categories_list'), forum('forum_open_reports'), forum('forum_members'),
      forum('forum_log_list', { p_limit: LOG_AT_ONCE }),
    ])
    categories = list
    Object.assign(data, { categories: list, reports, members, log, logEnded: log.length < LOG_AT_ONCE })
  }

  // A refused change still draws fresh data: someone else may have been faster.
  const change = (name, args, done) => run(async () => {
    try {
      await forum(name, args)
    } finally {
      await load()
      draw()
    }
  }, done)

  function draw() {
    const counts = { categories: data.categories.length, reports: data.reports.length, members: data.members.length }
    tabs.replaceChildren(...TABS.map(([key, text]) => {
      const link = el('a', { href: address({ page: 'dashboard', tab: key }) }, text,
        ...(key in counts ? [el('span', { textContent: format(counts[key]) })] : []))
      if (key === tab) link.setAttribute('aria-current', 'page')
      link.addEventListener('click', (event) => {
        event.preventDefault()
        tab = key
        history.replaceState(null, '', link.href)
        draw()
      })
      return link
    }))
    panel.replaceChildren(TABS.find(([key]) => key === tab)[2](data, change))
  }

  await load()
  main.replaceChildren(crumb,
    el('div', { className: 'topic-head' }, el('h1', { textContent: 'Dashboard' }), el('span', { className: 'post-meta' }, ...author(me))),
    tabs, panel)
  draw()
}
