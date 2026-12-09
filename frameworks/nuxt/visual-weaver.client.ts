/**
 * Nuxt 3 plugin — plugins/visual-weaver.client.ts
 * Provides $visualWeaver() helper for imperative use.
 * CSS: add 'visual-weaver/dist/visual-weaver.css' to nuxt.config css array.
 */
import VisualWeaver from 'visual-weaver'
import type { VisualWeaverOptions } from 'visual-weaver'

export default defineNuxtPlugin(() => {
  return {
    provide: {
      visualWeaver: (target: string | HTMLElement, options: VisualWeaverOptions = {}) => {
        return new VisualWeaver(target, options)
      }
    }
  }
})

declare module '#app' {
  interface NuxtApp {
    $visualWeaver: (target: string | HTMLElement, options?: VisualWeaverOptions) => VisualWeaver
  }
}
