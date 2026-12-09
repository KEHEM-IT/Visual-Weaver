<!--
  VisualWeaver for Vue 3 — copy this file into your project.
  Requires: npm install visual-weaver
  CSS: import 'visual-weaver/dist/visual-weaver.css'

  Usage:
    <VisualWeaver v-model="html" :height="320" placeholder="Write…" />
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
  readonly?: boolean
  disabled?: boolean
  options?: VisualWeaverOptions
}>(), {
  height: 300,
  placeholder: 'Write something…',
  theme: 'light'
})

const emit = defineEmits<{
  'update:modelValue': [html: string]
  change: [html: string, text: string]
  ready: [editor: VisualWeaver]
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
    readonly: props.readonly,
    disabled: props.disabled,
    value: props.modelValue,
    onChange: (html, text) => {
      emit('update:modelValue', html)
      emit('change', html, text)
    },
    onReady: (ed) => emit('ready', ed as unknown as VisualWeaver)
  })
})

watch(() => props.modelValue, (val) => {
  if (editor && val !== undefined && editor.getValue() !== val) {
    editor.setValue(val)
  }
})

watch(() => props.readonly, (val) => editor?.setReadonly(!!val))

onBeforeUnmount(() => {
  editor?.destroy()
  editor = null
})

defineExpose({
  getValue: () => editor?.getValue() ?? '',
  setValue: (html: string) => editor?.setValue(html),
  focus: () => editor?.focus(),
  destroy: () => editor?.destroy()
})
</script>

<template>
  <div ref="container" />
</template>
