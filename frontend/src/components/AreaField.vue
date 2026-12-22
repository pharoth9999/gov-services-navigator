<script setup lang="ts">
// Text box for an area in m². Keeps exactly what was typed (Khmer digits too)
// and says so when it is not a number above 0.
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { isInvalidArea } from '@/utils/guided'

defineProps<{ label: string }>()
const model = defineModel<string>({ required: true })
const { t } = useI18n()
const id = useId()
const invalid = computed(() => isInvalidArea(model.value))
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="id" class="text-[15px] font-medium">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      maxlength="12"
      class="min-h-12 w-full rounded-md border bg-white px-3 py-2"
      :class="invalid ? 'border-2 border-warn-600' : 'border-slate-500'"
      :aria-invalid="invalid"
      :aria-describedby="invalid ? `${id}-error` : undefined"
    />
    <p v-if="invalid" :id="`${id}-error`" role="alert" class="text-[15px] font-semibold text-warn-700">
      {{ t('guided.area.invalid') }}
    </p>
  </div>
</template>
