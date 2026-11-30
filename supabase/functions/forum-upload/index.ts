// Forum picture upload, deployed as the Supabase Edge Function "forum-upload".
// The browser prepares pictures, but that step can be skipped, so nothing sent here is trusted: the
// picture is read, drawn again from its pixels alone, and only that new copy is saved. The small copy
// is made here too, so it always shows the same picture.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2'
import decode, { init as initDecode } from 'npm:@jsquash/webp@1.5.0/decode.js'
import encode, { init as initEncode } from 'npm:@jsquash/webp@1.5.0/encode.js'

const MAX_BYTES = 400 * 1024
const MAX_SIDE = 1600
const THUMB_SIDE = 480
const BUCKET = 'forum-pictures'
const ORIGINS = ['https://aoeternalwiki.my.id', 'http://127.0.0.1:5199']

// The two program files of the picture library, accepted only with these exact fingerprints.
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@jsquash/webp@1.5.0/codec/'
const DECODER = ['dec/webp_dec.wasm', '30fb52fa2a80166d25ba7debf902218904ba1f05ccce9f959f722beff9e2f344']
const ENCODER = ['enc/webp_enc_simd.wasm', '39c279269ec1163b987b6d69749458e3d5b03b9585f58b6ca5455b76b504a305']

// The picture library expects the browser's ImageData, which does not exist on the server.
const scope = globalThis as any
scope.ImageData ??= class {
  constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
}

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  return (keys && JSON.parse(keys).default) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function program([file, fingerprint]: string[]) {
  const response = await fetch(LIBRARY + file)
  if (!response.ok) throw new Error(`library file ${file}: ${response.status}`)
  const bytes = await response.arrayBuffer()
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map((b) => b.toString(16).padStart(2, '0')).join('')
  if (digest !== fingerprint) throw new Error(`library file ${file} is not the expected one`)
  return await WebAssembly.compile(bytes)
}

let ready: Promise<void> | undefined
function library() {
  ready ??= (async () => {
    await initDecode(await program(DECODER))
    await initEncode(await program(ENCODER))
  })().catch((error) => {
    ready = undefined
    throw error
  })
  return ready
}

// The width and height written in a still WebP file, read before any decoding work is done.
function webpSize(bytes: Uint8Array) {
  if (bytes.length < 30) return null
  const text = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  // The length written in the file must be the whole file: nothing may follow the picture.
  if (text(0) !== 'RIFF' || text(8) !== 'WEBP' || view.getUint32(4, true) + 8 !== bytes.length) return null
  const three = (at: number) => bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16)
  const kind = text(12)
  if (kind === 'VP8 ' && three(23) === 0x2a019d) {
    return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
  }
  if (kind === 'VP8L' && bytes[20] === 0x2f) {
    const bits = view.getUint32(21, true)
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
  }
  // The extended form; 2 marks a moving picture, which is not accepted.
  if (kind === 'VP8X' && !(bytes[20] & 2)) return { width: three(24) + 1, height: three(27) + 1 }
  return null
}

// A smaller copy, each new pixel the average of the pixels it covers.
function shrink(image: ImageData, side: number): ImageData {
  const scale = Math.min(1, side / Math.max(image.width, image.height))
  if (scale === 1) return image
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    const top = Math.floor((y * image.height) / height)
    const bottom = Math.max(top + 1, Math.floor(((y + 1) * image.height) / height))
    for (let x = 0; x < width; x++) {
      const left = Math.floor((x * image.width) / width)
      const right = Math.max(left + 1, Math.floor(((x + 1) * image.width) / width))
      let r = 0, g = 0, b = 0, a = 0
      for (let row = top; row < bottom; row++) {
        for (let i = (row * image.width + left) * 4, end = (row * image.width + right) * 4; i < end; i += 4) {
          r += image.data[i]
          g += image.data[i + 1]
          b += image.data[i + 2]
          a += image.data[i + 3]
        }
      }
      const count = (bottom - top) * (right - left)
      data.set([r / count, g / count, b / count, a / count], (y * width + x) * 4)
    }
  }
  return new scope.ImageData(data, width, height)
}

// The new copy, at the first quality that keeps it under the limit.
async function redraw(image: ImageData) {
  for (const quality of [78, 62, 48]) {
    const bytes = new Uint8Array(await encode(image, { quality }))
    if (bytes.length <= MAX_BYTES) return bytes
  }
  return null
}

// Pictures uploaded but never posted are removed after a day.
async function tidy(owner: string) {
  const { data } = await admin.from('forum_pictures').select('id, path, thumb_path')
    .eq('owner_id', owner).is('topic_id', null).is('comment_id', null)
    .lt('created_at', new Date(Date.now() - 86400000).toISOString()).limit(10)
  if (!data?.length) return
  const removed = await admin.storage.from(BUCKET).remove(data.flatMap((p) => [p.path, p.thumb_path]))
  if (!removed.error) await admin.from('forum_pictures').delete().in('id', data.map((p) => p.id))
}

async function save(owner: string, picture: Uint8Array, thumb: Uint8Array) {
  const name = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}`
  const files = [[`${name}.webp`, picture], [`${name}-s.webp`, thumb]] as const
  // The database checks the account and its daily limit before anything is stored.
  const { data: id, error } = await admin.rpc('forum_register_picture', {
    p_owner: owner, p_path: files[0][0], p_thumb: files[1][0], p_bytes: picture.length,
  })
  if (error) return { error }
  for (const [path, bytes] of files) {
    const stored = await admin.storage.from(BUCKET).upload(path, bytes, {
      contentType: 'image/webp', cacheControl: '31536000',
    })
    if (stored.error) {
      await admin.storage.from(BUCKET).remove(files.map(([p]) => p))
      await admin.from('forum_pictures').delete().eq('id', id)
      throw stored.error
    }
  }
  return { id }
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin') ?? ''
  const headers = {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
  const answer = (status: number, body: unknown) => Response.json(body, { status, headers })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return answer(405, { message: 'Not allowed.' })
  try {
    // Only a signed-in account; the token is checked with the account server.
    const token = request.headers.get('authorization')?.replace(/^Bearer /i, '') ?? ''
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user || user.is_anonymous) return answer(401, { message: 'Sign in to add a picture.' })

    const length = Number(request.headers.get('content-length'))
    if (!(length > 0 && length <= MAX_BYTES)) return answer(413, { message: 'The picture is too large.' })
    const bytes = new Uint8Array(await request.arrayBuffer())
    const size = bytes.length <= MAX_BYTES ? webpSize(bytes) : null
    if (!size || !size.width || !size.height || Math.max(size.width, size.height) > MAX_SIDE) {
      return answer(400, { message: 'This is not a picture the forum accepts.' })
    }

    await library()
    let image: ImageData
    try {
      image = await decode(bytes.buffer as ArrayBuffer)
    } catch {
      return answer(400, { message: 'This picture is damaged or cannot be read.' })
    }
    if (image.width !== size.width || image.height !== size.height) {
      return answer(400, { message: 'This is not a picture the forum accepts.' })
    }
    const picture = await redraw(image)
    if (!picture) return answer(400, { message: 'The picture stays too large. Make it smaller first.' })
    const thumb = new Uint8Array(await encode(shrink(image, THUMB_SIDE), { quality: 70 }))

    const saved = await save(user.id, picture, thumb)
    if (saved.error) {
      // "P0001" is a refusal written for people, such as the daily limit.
      if (saved.error.code === 'P0001') return answer(403, { message: saved.error.message })
      throw saved.error
    }
    await tidy(user.id).catch((error) => console.error('tidy', error))
    return answer(200, { id: saved.id })
  } catch (error) {
    console.error(error)
    return answer(500, { message: 'The picture could not be saved. Try again.' })
  }
})
