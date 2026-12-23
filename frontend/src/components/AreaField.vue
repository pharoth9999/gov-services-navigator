<script setup lang="ts">
// Text box for an area in m². Keeps exactly what was typed (Khmer digits too)
// and says so when it is not a number above 0.
import { computed, useId } from 'vue'
import { useText } from '@/composables/useText'
import { isInvalidArea } from '@/utils/guided'

defineProps<{ label: string; hideLabel?: boolean }>()
const model = defineModel<string>({ required: true })
const { t } = useText()
const id = useId()
const invalid = computed(() => isInvalidArea(model.value))
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <label :for="id" :class="{ 'sr-only': hideLabel }">{{ label }} <span class="sr-only">(m²)</span></label>
    <span class="relative block">
      <input
        :id="id"
        v-model="model"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        maxlength="12"
        class="min-h-14 w-full rounded-[9px] border bg-white py-2 pr-14 pl-4 text-lg"
        :class="invalid ? 'border-2 border-warn-600' : 'border-field'"
        :aria-invalid="invalid"
        :aria-describedby="invalid ? `${id}-error` : undefined"
      />
      <span aria-hidden="true" class="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted">m²</span>
    </span>
    <p v-if="invalid" :id="`${id}-error`" role="alert" class="text-[15px] font-bold text-warn-700">{{ t('size.invalid') }}</p>
  </div>
</template>
