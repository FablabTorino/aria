import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import './styles.css'
import { startRouter, type View } from './router'
import { getToken } from './ha'
import { tabbar, type Tab } from './ui/tabbar'
import { home } from './views/home'
import { device } from './views/device'
import { reading } from './views/reading'
import { sensorInfo } from './views/sensorInfo'
import { profile } from './views/profile'
import { notifications } from './views/notifications'
import { connect, noAiro, welcome, welcomed } from './views/onboarding'
import { mapView, place, search } from './views/map'
import { discover, survey } from './views/discover'
import { showTokenPrompt } from './views/tokenPrompt'

const root = document.querySelector<HTMLDivElement>('#app')!

/** Adds the bottom bar. `null`: bar with no tab active. */
const withTab = (view: View, tab: Tab | null): View => (el, params) => {
  const cleanup = view(el, params)
  el.append(tabbar(tab))
  return cleanup
}

// Easy to edit: route table. Live (Home Assistant): home, reading, device,
// sensor info, profile's first device, place. Everything else is mock.
const routes: Record<string, View> = {
  '/': withTab(home, 'home'),
  '/reading/:key': withTab(reading, 'home'),
  '/device': withTab(device, null),
  '/sensor/:id': withTab(sensorInfo, null),
  '/profile': withTab(profile, null),
  '/notifications': withTab(notifications, null),
  '/welcome': welcome,
  '/connect': withTab(connect, 'home'),
  '/no-airo': withTab(noAiro, 'home'),
  '/map': withTab(mapView, 'map'),
  '/search': search,
  '/place': withTab(place, 'map'),
  '/discover': withTab(discover, 'discover'),
  '/survey': withTab(survey, 'discover'),
}

if (!import.meta.env.DEV && !getToken()) showTokenPrompt()
else {
  // First launch: the mock onboarding. "Log out" in the profile shows it again.
  if (!welcomed() && (location.hash === '' || location.hash === '#/')) location.replace('#/welcome')
  startRouter(root, routes)
}

// Installable as an app (Add to Home Screen opens without the browser bar).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
}
