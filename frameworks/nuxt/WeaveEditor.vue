<!--
  WeaveEditor for Nuxt 3 — copy into components/WeaveEditor.vue
  Requires: npm install weave-editor
  CSS: add to nuxt.config.ts css: ['weave-editor/dist/weave-editor.css']

  Usage:
    <WeaveEditor v-model="html" :height="320" />
-->
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import WeaveEditor from 'weave-editor'
import type { WeaveEditorOptions } from 'weave-editor'

const props = withDefaults(defineProps<{
  modelValue?: string
  height?: number | string
  placeholder?: string
  variant?: 'full' | 'lite'
  mode?: 'top' | 'floating' | 'both'
  theme?: 'light' | 'dark' | 'auto'
  options?: WeaveEditorOptions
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
let editor: WeaveEditor | null = null

onMounted(() => {
  if (!container.value) return
  editor = new WeaveEditor(container.value, {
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
