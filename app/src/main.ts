import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import './styles.css'
import { startRouter, type View } from './router'
import { getToken, clearToken } from './ha'
import { tabbar } from './ui/tabbar'
import { home } from './views/home'
import { device } from './views/device'
import { reading } from './views/reading'
import { staticScreen } from './views/staticScreen'
import { showTokenPrompt } from './views/tokenPrompt'

const root = document.querySelector<HTMLDivElement>('#app')!

// Placeholders until Tasks 6-8 replace them.
const placeholder = (title: string, tab: 'home' | null): View => (el) => {
  const h = document.createElement('h1')
  h.className = 'placeholder'
  h.textContent = title
  el.append(h, tabbar(tab))
}

const D = './design/'
// Fractions of each PNG (390 px wide). Profile icon: top-right on map/discover.
const profileIcon = (y: number, h: number) => ({ x: 0.83, y, w: 0.09, h, href: '#/profile' })

const forgetToken: View = (el) => {
  if (import.meta.env.DEV) return
  const a = document.createElement('a')
  a.className = 'forget-token'
  a.href = '#/profile'
  a.textContent = 'Forget token'
  a.addEventListener('click', (e) => {
    e.preventDefault()
    clearToken()
    location.reload()
  })
  el.append(a)
}

const profile: View = (el, p) => {
  staticScreen(D + 'profile.png', [
    { x: 0.06, y: 0.054, w: 0.09, h: 0.028, href: '#/' },
    { x: 0.06, y: 0.3165, w: 0.88, h: 0.0614, href: '#/device' },
  ], null)(el, p)
  return forgetToken(el, p)
}

// Easy to edit: route table.
const routes: Record<string, View> = {
  '/': home,
  '/reading/:key': reading,
  '/device': device,
  '/profile': profile,
  '/sensor-info': staticScreen(D + 'sensor-info.png', [
    { x: 0.06, y: 0.0447, w: 0.09, h: 0.0223, href: '#/device' },
  ], null),
  '/map': staticScreen(D + 'map.png', [
    { x: 0.675, y: 0.373, w: 0.077, h: 0.036, href: '#/' },
    profileIcon(0.091, 0.038),
  ], 'map'),
  '/discover': staticScreen(D + 'discover.png', [
    { x: 0.1, y: 0.832, w: 0.31, h: 0.04, href: '#/survey' },
    profileIcon(0.069, 0.038),
  ], 'discover'),
  '/survey': staticScreen(D + 'survey.png', [
    { x: 0.06, y: 0.069, w: 0.09, h: 0.038, href: '#/discover' },
    profileIcon(0.069, 0.038),
  ], 'discover'),
}

function begin() {
  if (!import.meta.env.DEV && !getToken()) showTokenPrompt()
  else startRouter(root, routes)
}

const splash = document.createElement('img')
splash.className = 'splash'
splash.src = D + 'splash.png'
splash.alt = ''
root.append(splash)
setTimeout(() => {
  root.replaceChildren()
  begin()
}, 1200)
