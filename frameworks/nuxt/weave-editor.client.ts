/**
 * Nuxt 3 plugin — plugins/weave-editor.client.ts
 * Provides $weaveEditor() helper for imperative use.
 * CSS: add 'weave-editor/dist/weave-editor.css' to nuxt.config css array.
 */
import WeaveEditor from 'weave-editor'
import type { WeaveEditorOptions } from 'weave-editor'

export default defineNuxtPlugin(() => {
  return {
    provide: {
      weaveEditor: (target: string | HTMLElement, options: WeaveEditorOptions = {}) => {
        return new WeaveEditor(target, options)
      }
    }
  }
})

declare module '#app' {
  interface NuxtApp {
    $weaveEditor: (target: string | HTMLElement, options?: WeaveEditorOptions) => WeaveEditor
  }
}
