import { createApp } from 'vue'
// Fonts (OFL), served from our own build: no request to Google Fonts.
// Google Sans for Latin text and Kantumruy Pro for Khmer (both changed on request, 24 December 2026). Each
// browser downloads only the character ranges a page uses.
import '@/assets/fonts.css'
import '@fontsource-variable/kantumruy-pro/wght.css'
import '@/assets/main.css'
import App from '@/App.vue'
import { i18n } from '@/i18n'
import { createAppRouter } from '@/router'

createApp(App).use(i18n).use(createAppRouter()).mount('#app')
