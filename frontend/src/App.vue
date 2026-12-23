<script setup lang="ts">
// The frame of every screen: header, footer, and the current route between them.
import { computed, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterView, useRoute, useRouter } from 'vue-router'
import AlertMessage from '@/components/AlertMessage.vue'
import AppFooter from '@/components/AppFooter.vue'
import AppHeader from '@/components/AppHeader.vue'
import CopyPreview from '@/components/CopyPreview.vue'
import { provideCase } from '@/composables/useCase'
import { useText } from '@/composables/useText'

const { t, lang } = useText()
const { locale } = useI18n()
const route = useRoute()
const { referenceError, previewing, summaryText, copyState, copySummary } = provideCase()

// Keeps <html lang> in step so screen readers and the Khmer line height follow the switch.
watchEffect(() => {
  document.documentElement.lang = lang.value
  document.title = [route.meta.title && t(route.meta.title), t('app.title')].filter(Boolean).join(' · ')
})
function toggleLanguage() {
  // Labels only: facts, confirmation, choices and the result stay; no new request.
  locale.value = lang.value === 'en' ? 'km' : 'en'
}

/** "How to use" and "Data sources" lie beside the services: the menu leads back to where the citizen was. */
const lastService = ref('/')
useRouter().afterEach((to) => {
  if (!to.meta.info) lastService.value = to.path
})
const services = computed(() => (route.meta.info ? lastService.value : '/'))

/**
 * The guided questions fill the window like a chat: the header stays at the top, the
 * footer at the bottom, and only the conversation between them scrolls. Every other
 * screen scrolls as a whole page, under a header that sticks to the top.
 */
const chatFrame = computed(() => route.name === 'questions')
const main = ref<HTMLElement | null>(null)

/** A new screen starts at its top, with the keyboard and screen reader on its heading. */
function scrollToTop() {
  window.scrollTo(0, 0)
  main.value?.scrollTo?.(0, 0)
}
function focusHeading(el: Element) {
  if (el.contains(document.activeElement)) return
  const heading = el.querySelector<HTMLElement>('h1')
  heading?.setAttribute('tabindex', '-1')
  heading?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="flex flex-col" :class="chatFrame ? 'h-dvh overflow-hidden print:h-auto print:overflow-visible' : 'min-h-dvh'" :data-frame="chatFrame ? 'chat' : 'page'">
    <AppHeader :services="services" @toggle-language="toggleLanguage" />
    <main
      ref="main"
      :lang="lang"
      class="flex flex-1 flex-col print:block"
      :class="{ 'min-h-0 overflow-y-auto overscroll-contain print:overflow-visible': chatFrame }"
    >
      <div v-if="referenceError" class="content-width pt-4 print:hidden">
        <AlertMessage tone="warning">{{ t(`errors.${referenceError}`) }}</AlertMessage>
      </div>
      <RouterView v-slot="{ Component }">
        <!-- A short fade and lift between screens (none with "reduce motion"). The first one just appears. -->
        <Transition v-if="Component" name="screen" mode="out-in" @before-enter="scrollToTop" @after-enter="focusHeading">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
    <AppFooter />
    <CopyPreview v-if="previewing" :text="summaryText" :state="copyState" @copy="copySummary" @close="previewing = false" />
  </div>
</template>
