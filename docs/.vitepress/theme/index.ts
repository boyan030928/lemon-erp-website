import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import HomeShowcase from './components/HomeShowcase.vue'
import ScreenshotViewer from './components/ScreenshotViewer.vue'
import { h } from 'vue'
import './style.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'layout-bottom': () => h(ScreenshotViewer) }),
  enhanceApp({ app }) { app.component('HomeShowcase', HomeShowcase) }
} satisfies Theme
