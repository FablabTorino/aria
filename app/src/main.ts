import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import './styles.css'
import { startRouter, type View } from './router'
import { getToken } from './ha'
import { home } from './views/home'
import { device } from './views/device'
import { reading } from './views/reading'
import { showTokenPrompt } from './views/tokenPrompt'

const root = document.querySelector<HTMLDivElement>('#app')!

// Easy to edit: route table.
const routes: Record<string, View> = {
  '/': home,
  '/reading/:key': reading,
  '/device': device,
}

if (!import.meta.env.DEV && !getToken()) showTokenPrompt()
else startRouter(root, routes)
