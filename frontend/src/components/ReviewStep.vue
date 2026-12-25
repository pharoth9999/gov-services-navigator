<script setup lang="ts">
// Step 3: every fact on its own row with Edit, then the confirmation. Both ways
// in end here. With something still open there is no record to look up, so
// nothing needs confirming: the citizen gets the questions to ask.
import { computed } from 'vue'
import AlertMessage from '@/components/AlertMessage.vue'
import AppIcon from '@/components/AppIcon.vue'
import BaseButton from '@/components/BaseButton.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import CheckboxField from '@/components/CheckboxField.vue'
import LikelyService from '@/components/LikelyService.vue'
import StepBar from '@/components/StepBar.vue'
import { useText } from '@/composables/useText'
import type { Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import { clarificationFields, openFields, type FactKey, type FactLine, type OpenField } from '@/utils/brief'
import { likelyService, maybeOutsidePilot } from '@/utils/likelyService'

const props = defineProps<{ crumb: string; rows: FactLine[]; facts: Facts; reference: Reference | null; busy: boolean }>()
const emit = defineEmits<{ back: []; edit: [key: FactKey]; provide: [field: OpenField]; submit: [] }>()
const confirmed = defineModel<boolean>('confirmed', { required: true })
const { t, lang, digits } = useText()
const open = computed(() => props.facts.one_building === false || props.rows.some((r) => r.open))
const likely = computed(() => likelyService(props.facts, props.reference)?.[lang.value] ?? null)
/** What is still missing, question by question. Not when more answers would not help: several buildings, or outside the pilot. */
const missing = computed(() =>
  props.facts.one_building === false || maybeOutsidePilot(props.facts) ? [] : clarificationFields(openFields(props.facts, true)),
)
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-10">
    <BreadcrumbTrail :current="crumb" />
    <StepBar :current="3" />
    <h1 class="page-title">{{ t('review.heading') }}</h1>
    <dl class="mt-4 divide-y divide-line border-b border-line sm:mt-5">
      <div v-for="r in rows" :key="r.key" class="grid grid-cols-[1fr_auto] items-center gap-x-4 py-2 sm:min-h-14 sm:grid-cols-[272px_1fr_auto] sm:py-1.5" :data-fact="r.key">
        <dt class="text-[15px] text-muted sm:pl-0.5 sm:text-[17px]">{{ r.label }}</dt>
        <dd class="col-start-1 sm:col-start-2 sm:text-[17px]">
          <strong v-if="r.value" class="sm:text-lg">{{ digits(r.value) }}</strong>
          <span v-if="r.open && !r.note" class="text-warn-700" :class="{ 'ml-3': r.value }">{{ t('project.notSure') }}</span>
          <span v-if="r.note" class="block text-sm text-muted">{{ r.note }}</span>
        </dd>
        <dd class="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1 sm:pr-8">
          <button type="button" class="action-link" :aria-label="t('review.editRow', { name: r.label })" @click="emit('edit', r.key)">
            <AppIcon name="pencil" :size="18" />{{ t('review.edit') }}
          </button>
        </dd>
      </div>
    </dl>

    <!-- With something open, the message below says what is missing, so the name stands alone. -->
    <LikelyService v-if="likely" class="mt-6" :service="likely" :next="open ? undefined : t('review.likelyNext')" />
    <section v-if="missing.length" class="mt-4 rounded-xl border border-line px-4 py-4 sm:px-5" aria-labelledby="missing-title" data-testid="targeted-clarification">
      <h2 id="missing-title" class="text-lg font-bold">{{ t('review.clarifyHeading') }}</h2>
      <ul class="mt-1 divide-y divide-line">
        <li v-for="field in missing" :key="field" class="flex flex-wrap items-center justify-between gap-x-6 py-1.5" :data-missing="field">
          <span :id="`missing-${field}`" class="sm:text-[17px]">{{ field === 'area_m2' ? t('review.areaNeeded') : t(`field.${field}`) }}</span>
          <button type="button" class="action-link" :disabled="busy" :aria-describedby="`missing-${field}`" @click="emit('provide', field)">
            <AppIcon name="pencil" :size="18" />{{ t('review.provideDetail') }}
          </button>
        </li>
      </ul>
    </section>
    <AlertMessage v-if="open" :tone="facts.one_building === false ? 'caution' : 'info'" :class="likely || missing.length ? 'mt-3' : 'mt-6'">{{ t(facts.one_building === false ? 'project.multi' : 'review.open') }}</AlertMessage>
    <CheckboxField v-else v-model="confirmed" :label="t('review.confirm')" class="mt-4 sm:mt-6 sm:text-[17px]" />

    <div class="mt-5 flex items-center justify-between gap-4 sm:mt-7">
      <BaseButton variant="link" @click="emit('back')">{{ t('nav.back') }}</BaseButton>
      <BaseButton class="sm:min-w-52" :disabled="busy || (!open && !confirmed)" @click="emit('submit')">
        {{ t(busy ? 'review.checking' : open ? 'review.questionsOnly' : 'review.seeResult') }}
      </BaseButton>
    </div>
  </section>
</template>
