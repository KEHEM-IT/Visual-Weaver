<!--
  VisualWeaver for Nuxt 3 — copy into components/VisualWeaver.vue
  Requires: npm install visual-weaver
  CSS: add to nuxt.config.ts css: ['visual-weaver/dist/visual-weaver.css']

  Usage:
    <VisualWeaver v-model="html" :height="320" />
-->
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import VisualWeaver from 'visual-weaver'
import type { VisualWeaverOptions } from 'visual-weaver'

const props = withDefaults(defineProps<{
  modelValue?: string
  height?: number | string
  placeholder?: string
  variant?: 'full' | 'lite'
  mode?: 'top' | 'floating' | 'both'
  theme?: 'light' | 'dark' | 'auto'
  options?: VisualWeaverOptions
}>(), {
  height: 300,
  placeholder: 'Write something…',
  theme: 'light'
})

const emit = defineEmits<{
  'update:modelValue': [html: string]
  change: [html: string, text: string]
}>()

const container = ref<HTMLElement | null>(null)
let editor: VisualWeaver | null = null

onMounted(() => {
  if (!container.value) return
  editor = new VisualWeaver(container.value, {
    ...props.options,
    height: props.height,
    placeholder: props.placeholder,
    ...(props.variant ? { variant: props.variant } : {}),
    ...(props.mode ? { mode: props.mode } : {}),
    theme: props.theme,
    value: props.modelValue,
    onChange: (html, text) => {
      emit('update:modelValue', html)
      emit('change', html, text)
    }
  })
})

watch(() => props.modelValue, (val) => {
  if (editor && val !== undefined && editor.getValue() !== val) editor.setValue(val)
})

onBeforeUnmount(() => editor?.destroy())
</script>

<template>
  <div ref="container" />
</template>
