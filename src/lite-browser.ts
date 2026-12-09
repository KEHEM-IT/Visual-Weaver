import { VisualWeaverLite } from './lite'

declare global {
  interface Window { VisualWeaverLite: typeof VisualWeaverLite }
}
if (typeof window !== 'undefined') window.VisualWeaverLite = VisualWeaverLite
