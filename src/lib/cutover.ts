// Both GitHub Pages projects share the former origin, its storage, and one rollback switch.
const HOME = 'https://bichum.net'
// Global navigation leaves the product router, even on a preview or Pages host.
export const BICHUM_HOME = HOME + '/'
const MIGRATE = '/picbook/migrate/'
export type CutoverFlag = { enabled: boolean; redirect: boolean; origin: string }

export function parseCutoverFlag(raw: unknown, env = import.meta.env.VITE_PAGES_CUTOVER as string | undefined): CutoverFlag {
  const mode = (env ?? '').trim().toLowerCase()
  const flag = raw as Partial<CutoverFlag> | null
  if (mode === 'redirect') return { enabled: true, redirect: true, origin: HOME }
  if (['1', 'banner', 'yes'].includes(mode)) return { enabled: true, redirect: false, origin: HOME }
  return { enabled: flag?.enabled === true, redirect: flag?.redirect === true, origin: HOME }
}

// Do not let query parameters or a modified JSON file select the recipient.
export function officialUrl(path = location.pathname, search = '', hash = '', origin = HOME) {
  if (origin !== HOME || !/^\/(picbook|wordverse)(\/|$)/.test(path)) return HOME + '/'
  const target = new URL(path + search + hash, HOME)
  return target.origin === HOME && /^\/(picbook|wordverse)(\/|$)/.test(target.pathname)
    ? target.href : HOME + '/'
}

export function recordState(storage: Storage): 'pending' | 'guest' | 'clear' {
  for (let i = 0; i < storage.length; i++) {
    if (storage.key(i)?.startsWith('malbit:pending:1:')) return 'pending'
  }
  if (!storage.getItem('malbit:guest-linked:1') &&
      ['malbit:week:1', 'malbit:discovery:v1', 'malbit:treasures:1'].some(k => storage.getItem(k))) return 'guest'
  const finds = storage.getItem('picbook.discoveries.v1.guest')
  return finds && finds !== '{}' ? 'guest' : 'clear'
}

async function readCutoverFlag() {
  const configured = parseCutoverFlag(null)
  if (configured.enabled) return configured
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3500)
  try {
    const response = await fetch('/picbook/cutover.json', {
      cache: 'no-store', credentials: 'omit', signal: controller.signal, referrerPolicy: 'no-referrer',
    })
    return parseCutoverFlag(response.ok ? await response.json() : null, '')
  } finally {
    clearTimeout(timer)
  }
}

// A bad certificate or an outage must not strand people on a broken site.
function homeIsReady() {
  return new Promise<boolean>((resolve) => {
    const image = new Image()
    const timer = setTimeout(() => resolve(false), 4000)
    image.onload = image.onerror = () => {
      clearTimeout(timer)
      resolve(image.naturalWidth > 0)
    }
    image.referrerPolicy = 'no-referrer'
    image.src = HOME + '/picbook/bichum-home-qr.png'
  })
}

export let bannerUrl = ''

export async function startPagesCutover(): Promise<boolean> {
  if (!location.hostname.endsWith('.github.io') || /^\/picbook\/migrate\/?$/.test(location.pathname)) return false
  try {
    const flag = await readCutoverFlag()
    if (!flag.enabled || !(await homeIsReady())) return false
    const next = officialUrl(location.pathname, location.search, location.hash)
    if (!flag.redirect) {
      bannerUrl = next
      return false
    }
    const state = recordState(localStorage)
    if (state === 'pending') {
      // Recover the original outbox using the signed-in parent's normal sync flow.
      if (!location.pathname.startsWith('/wordverse/') || location.search) {
        location.replace('/wordverse/')
        return true
      }
      const notice = document.createElement('aside')
      notice.setAttribute('role', 'status')
      notice.style.cssText = 'position:fixed;inset:auto 8px 8px;z-index:10000;max-width:540px;margin:auto;background:#152045;color:white;padding:12px 16px;border-radius:14px;font:15px/1.55 system-ui;word-break:keep-all'
      const link = document.createElement('a')
      link.style.color = '#ffe3a0'
      link.href = next
      link.textContent = '비춤넷으로 이동'
      notice.append('이 기기에 저장을 기다리는 기록이 있어요. 원래 계정으로 로그인하고 저장 완료를 확인해 주세요. ', link)
      document.body.append(notice)
      return false
    }
    if (state === 'guest') {
      // Keep the original address local until the visitor decides how to continue.
      sessionStorage.setItem('bichum:continue', next)
      location.replace(MIGRATE)
    } else {
      location.replace(next)
    }
    return true
  } catch {
    // Storage blocked, offline, or flag missing. Keep the previous app usable.
    return false
  }
}
