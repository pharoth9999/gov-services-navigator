import { createApp } from 'vue'
// Fonts (OFL), served from our own build: no request to Google Fonts.
// Battambang for Khmer (regular and bold; medium shows as regular, semibold as bold).
// Google Sans (variable, weights 400-700) for English. Each browser downloads only
// the character ranges a page uses.
import '@fontsource/battambang/400.css'
import '@fontsource/battambang/700.css'
import '@fontsource-variable/google-sans/wght.css'
import '@/assets/main.css'
import App from '@/App.vue'
import { i18n } from '@/i18n'

createApp(App).use(i18n).mount('#app')
