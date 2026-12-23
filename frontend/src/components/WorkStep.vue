<script setup lang="ts">
// "What do you want to do with your home?" The six jobs, each one tap.
// "Help me choose" explains each job in plain words; it never picks one.
import { ref } from 'vue'
import shophouses from '@/assets/illustrations/shophouses.webp'
import AppIcon from '@/components/AppIcon.vue'
import BaseButton from '@/components/BaseButton.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import { useText } from '@/composables/useText'

const emit = defineEmits<{ home: []; choose: [action: string] }>()
const { t } = useText()
/** The mockup's order. */
const jobs = ['new_build', 'repair', 'extension', 'demolition', 'site_opening', 'site_closing'] as const
const helping = ref(false)
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-10">
    <BreadcrumbTrail :current="t('home.serviceShort')" @home="emit('home')" />
    <h1 class="mt-4 text-2xl leading-normal font-bold sm:mt-8 sm:text-[35px]">{{ t('work.heading') }}</h1>
    <p class="mt-2 text-muted sm:mt-4 sm:text-lg">{{ t('work.intro') }}</p>
    <div class="mt-4 grid items-center gap-x-6 gap-y-8 lg:grid-cols-[530px_minmax(0,1fr)]">
      <div>
        <ul>
          <li v-for="job in jobs" :key="job" class="border-b border-line">
            <button type="button" class="group flex min-h-[69px] w-full items-center gap-5 py-3 pr-4 text-left hover:bg-brand-50" @click="emit('choose', job)">
              <AppIcon :name="job" :size="28" class="text-brand-600" />
              <span class="flex-1">
                <strong class="text-[17px] sm:text-lg">{{ t(`action.${job}`) }}</strong>
                <span v-if="helping" class="block text-muted">{{ t(`work.about.${job}`) }}</span>
              </span>
              <AppIcon name="arrow" :size="20" class="text-brand-600 transition-transform motion-safe:group-hover:translate-x-1" />
            </button>
          </li>
        </ul>
        <BaseButton v-if="!helping" variant="link" class="mt-8 sm:text-[17px]" @click="helping = true">{{ t('work.help') }}</BaseButton>
        <BaseButton v-else variant="link" class="mt-8 sm:text-[17px]" @click="emit('choose', 'unsure')">{{ t('work.unsure') }}</BaseButton>
      </div>
      <img :src="shophouses" alt="" width="1220" height="813" class="w-full max-w-[609px] justify-self-center mix-blend-multiply xl:w-[609px] xl:max-w-none xl:justify-self-start" />
    </div>
  </section>
</template>
