import { createApp } from 'vue'
// Fonts (OFL), served from our own build: no request to Google Fonts.
// Inter for Latin text and Noto Sans Khmer for Khmer, as in the team's mockup. Each
// browser downloads only the character ranges a page uses.
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/noto-sans-khmer/wght.css'
import '@/assets/main.css'
import App from '@/App.vue'
import { i18n } from '@/i18n'
import { createAppRouter } from '@/router'

createApp(App).use(i18n).use(createAppRouter()).mount('#app')
