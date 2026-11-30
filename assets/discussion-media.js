// Pictures and video links of the forum. A picture is checked and redrawn in the browser, to send
// little data; the upload function on the server checks and redraws it again before saving.
const PICTURE_FOLDER = '/storage/v1/object/public/forum-pictures/'
const PICTURE_TYPES = 'image/jpeg,image/png,image/webp'
const PICTURE_MAX_FILE = 5 * 1024 * 1024
const PICTURE_MAX_PIXELS = 20e6
const PICTURE_MAX_STORED = 400 * 1024
const PICTURE_THUMB_SIDE = 480
const TOPIC_PICTURES = 3
const COMMENT_PICTURES = 1
// [longest side, quality], tried in order until the picture is small enough.
const PICTURE_STEPS = [[1600, .85], [1600, .7], [1280, .7], [960, .65]]

const fileSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

// The file's first bytes decide what it is, not its name.
async function isPicture(file) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const starts = (at, ...bytes) => bytes.every((b, i) => head[at + i] === b)
  return starts(0, 0xff, 0xd8, 0xff)
    || starts(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
    || (starts(0, 0x52, 0x49, 0x46, 0x46) && starts(8, 0x57, 0x45, 0x42, 0x50))
}

// Draws only the pixels onto a new picture, so anything else packed into the file is left behind.
async function redraw(bitmap, side, quality) {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
  const canvas = el('canvas', {
    width: Math.max(1, Math.round(bitmap.width * scale)), height: Math.max(1, Math.round(bitmap.height * scale)),
  })
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/webp', quality))
  // Some browsers hand back another kind of picture instead of WebP.
  if (blob?.type !== 'image/webp') throw new Error('This browser cannot prepare pictures. Use Chrome, Edge or Firefox.')
  return blob
}

async function preparePicture(file) {
  if (file.size > PICTURE_MAX_FILE) throw new Error(`The file is ${fileSize(file.size)}. The limit is ${fileSize(PICTURE_MAX_FILE)}.`)
  if (!await isPicture(file)) throw new Error('Only JPG, PNG and WebP pictures can be added.')
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This picture is damaged or cannot be read.') })
  try {
    if (bitmap.width * bitmap.height > PICTURE_MAX_PIXELS) throw new Error('The picture has too many pixels. Make it smaller first.')
    for (const [side, quality] of PICTURE_STEPS) {
      const blob = await redraw(bitmap, side, quality)
      if (blob.size > PICTURE_MAX_STORED) continue
      const thumb = await redraw(bitmap, PICTURE_THUMB_SIDE, .75)
      return { blob, url: URL.createObjectURL(blob), thumb: URL.createObjectURL(thumb), before: file.size, after: blob.size }
    }
    throw new Error('The picture stays too large. Crop it or make it smaller first.')
  } finally {
    bitmap.close()
  }
}

// Only the video's number is taken from the link; the player address is built here.
function videoFrom(text) {
  let link
  try {
    link = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`)
  } catch {
    return null
  }
  const host = link.hostname.replace(/^(www|m)\./, '')
  const path = link.pathname.split('/').filter(Boolean)
  let id = ''
  if (host === 'youtu.be') id = path[0]
  else if (host === 'youtube.com') id = path[0] === 'watch' ? link.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(path[0]) && path[1]
  if (/^[\w-]{11}$/.test(id || '')) return { site: 'youtube', id }
  if (host === 'tiktok.com' && path[0]?.startsWith('@') && path[1] === 'video' && /^\d{15,25}$/.test(path[2] || '')) {
    return { site: 'tiktok', id: path[2] }
  }
  return null
}

const VIDEO_SITES = {
  youtube: {
    name: 'YouTube',
    player: (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
    page: (id) => `https://www.youtube.com/watch?v=${id}`,
    picture: (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  },
  tiktok: {
    name: 'TikTok',
    player: (id) => `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0`,
    page: (id) => `https://www.tiktok.com/@_/video/${id}`,
  },
}

// The player of the video site is loaded only after the visitor presses play.
function videoBox({ site, id }) {
  const source = VIDEO_SITES[site]
  const frame = el('div', { className: `video-frame is-${site}` })
  const play = el('button', { type: 'button', className: 'video-play' },
    ...(source.picture ? [el('img', { src: source.picture(id), alt: '', loading: 'lazy' })] : []),
    el('span', { textContent: `Play ${source.name} video` }))
  play.addEventListener('click', () => {
    const player = el('iframe', { src: source.player(id), title: `${source.name} video`, allowFullscreen: true })
    player.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture')
    player.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-presentation')
    player.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.replaceChildren(player)
  })
  frame.append(play)
  return el('figure', { className: 'video' }, frame,
    el('figcaption', {}, el('a', { href: source.page(id), target: '_blank', rel: 'noopener noreferrer', textContent: `Open on ${source.name}` })))
}

function showPicture(url) {
  const close = el('button', { type: 'button', className: 'plain', textContent: 'Close' })
  const box = el('dialog', { className: 'lightbox' }, el('img', { src: url, alt: 'Attached picture' }), close)
  box.addEventListener('click', () => box.close())
  box.addEventListener('close', () => box.remove())
  document.body.append(box)
  box.showModal()
}

// The pictures and the video of a topic or a comment. Only the small copy loads until it is opened.
function postMedia(post) {
  const file = (path) => `${window.WIKI_CONFIG.url}${PICTURE_FOLDER}${path}`
  const pictures = (post.pictures || []).map((picture, i) => {
    const node = el('button', { type: 'button', className: 'picture' },
      el('img', { src: file(picture.thumb), alt: `Picture ${i + 1} from ${post.author.nick}`, loading: 'lazy' }))
    node.addEventListener('click', () => showPicture(file(picture.path)))
    return node
  })
  return [...(pictures.length ? [el('div', { className: 'pictures' }, ...pictures)] : []),
    ...(post.video ? [videoBox(post.video)] : [])]
}

// "Add picture" and the video link field of a form. It keeps its content while the form is redrawn.
function mediaPicker(limit) {
  const images = []
  let busy = false
  let changed = () => {}
  const file = el('input', { type: 'file', accept: PICTURE_TYPES, multiple: limit > 1, hidden: true })
  const add = el('button', { type: 'button', className: 'plain', textContent: 'Add picture' })
  const note = el('p', { className: 'count-text', textContent: `JPG, PNG or WebP, up to ${fileSize(PICTURE_MAX_FILE)}. ${plural(limit, 'picture')} at most, 10 a day.` })
  const problemText = el('p', { className: 'media-problem' })
  problemText.setAttribute('role', 'alert')
  const list = el('ul', { className: 'attached' })
  const link = el('input', { type: 'text', autocomplete: 'off', spellcheck: false, placeholder: 'YouTube or TikTok link (optional)' })
  link.setAttribute('aria-label', 'Video link')
  const linkNote = el('p', { className: 'count-text', hidden: true })
  const video = () => videoFrom(link.value)

  function draw() {
    list.replaceChildren(...images.map((picture, i) => el('li', {},
      el('img', { src: picture.thumb, alt: '' }),
      el('span', { className: 'count-text', textContent: `${fileSize(picture.before)} → ${fileSize(picture.after)}` }),
      button('Remove', () => {
        const [gone] = images.splice(i, 1)
        URL.revokeObjectURL(gone.url)
        URL.revokeObjectURL(gone.thumb)
        draw()
      }))))
    list.hidden = !images.length
    add.disabled = busy || images.length >= limit
    add.textContent = busy ? 'Preparing...' : 'Add picture'
    changed()
  }

  add.addEventListener('click', () => file.click())
  file.addEventListener('change', async () => {
    const chosen = [...file.files]
    file.value = ''
    problemText.textContent = chosen.length > limit - images.length ? `Only ${plural(limit, 'picture')} can be added.` : ''
    busy = true
    draw()
    for (const one of chosen.slice(0, limit - images.length)) {
      try {
        images.push(await preparePicture(one))
      } catch (error) {
        problemText.textContent = error.message
      }
    }
    busy = false
    draw()
  })
  link.addEventListener('input', () => {
    const found = video()
    linkNote.hidden = !link.value.trim()
    linkNote.textContent = found ? `${VIDEO_SITES[found.site].name} video found.`
      : 'Use a full YouTube or TikTok video link.'
    changed()
  })

  const node = el('div', { className: 'media-picker' },
    el('div', { className: 'media-row' }, add, file, note), problemText, list, link, linkNote)
  draw()

  return {
    node,
    onChange: (callback) => { changed = callback },
    problem: () => (busy && 'Wait, the picture is being prepared.')
      || (link.value.trim() && !video() && 'Fix or remove the video link.') || '',
    has: () => !!(images.length || video()),
    // Sends the pictures, then gives what the database needs with the post. A picture already sent
    // keeps its number, so trying again after a refusal does not send it twice.
    take: async () => {
      for (const picture of images) picture.id ||= await uploadPicture(picture.blob)
      const found = video()
      return {
        ...(images.length && { p_pictures: images.map((picture) => picture.id) }),
        ...(found && { p_video_site: found.site, p_video_id: found.id }),
      }
    },
    clear: () => {
      images.length = 0
      link.value = ''
      linkNote.hidden = true
      problemText.textContent = ''
      draw()
    },
  }
}
