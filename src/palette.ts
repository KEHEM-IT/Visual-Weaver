const PALETTE = [
  ['#000000', 'Black'], ['#434343', 'Charcoal'], ['#666666', 'Dark Gray'], ['#999999', 'Gray'],
  ['#cccccc', 'Silver Gray'], ['#eeeeee', 'Light Gray'], ['#f3f3f3', 'Off White'], ['#ffffff', 'White'],
  ['#800000', 'Maroon'], ['#dc143c', 'Crimson'], ['#ff0000', 'Red'], ['#ff7f50', 'Coral'],
  ['#ffa500', 'Orange'], ['#ffd700', 'Gold'], ['#ffff00', 'Yellow'], ['#808000', 'Olive'],
  ['#008000', 'Green'], ['#006400', 'Dark Green'], ['#2e8b57', 'Sea Green'], ['#008080', 'Teal'],
  ['#40e0d0', 'Turquoise'], ['#87ceeb', 'Sky Blue'], ['#4169e1', 'Royal Blue'], ['#000080', 'Navy'],
  ['#4b0082', 'Indigo'], ['#800080', 'Purple'], ['#da70d6', 'Orchid'], ['#ff69b4', 'Hot Pink'],
  ['#ffc0cb', 'Pink'], ['#e6e6fa', 'Lavender'], ['#f5f5dc', 'Beige'], ['#a52a2a', 'Brown'],
  ['#f44336', 'Bright Red'], ['#e91e63', 'Raspberry'], ['#9c27b0', 'Violet Purple'], ['#673ab7', 'Deep Purple'],
  ['#3f51b5', 'Indigo Blue'], ['#2196f3', 'Bright Blue'], ['#03a9f4', 'Light Blue'], ['#00bcd4', 'Cyan Blue'],
  ['#009688', 'Bright Teal'], ['#4caf50', 'Leaf Green'], ['#8bc34a', 'Light Green'], ['#cddc39', 'Lime Yellow'],
  ['#ffeb3b', 'Lemon Yellow'], ['#ffc107', 'Amber'], ['#ff9800', 'Bright Orange'], ['#ff5722', 'Deep Orange'],
  ['#795548', 'Earth Brown'], ['#607d8b', 'Blue Gray'], ['#fff59d', 'Pastel Yellow'], ['#b9f6ca', 'Mint Green'],
  ['#b3e5fc', 'Ice Blue'], ['#ffd1dc', 'Pastel Pink'], ['#ffdab9', 'Peach'], ['#d8bfd8', 'Thistle']
] as const

/** Keep the existing public palette API: entries are CSS color strings. */
export const DEFAULT_COLORS: string[] = PALETTE.map(([value]) => value)
const names = new Map<string, string>(PALETTE)

export function colorLabel(value: string): string {
  const input = value.trim()
  const lower = input.toLowerCase()
  const hex = /^#[0-9a-f]{3}$/.test(lower) ? `#${Array.from(lower.slice(1), ch => ch + ch).join('')}` : lower
  const name = names.get(hex)
  if (name) return `${name} (${hex.toUpperCase()})`
  // User-defined CSS color keywords are already names; avoid inventing names for arbitrary values.
  if (/^[a-z]+$/i.test(input)) return input.charAt(0).toUpperCase() + input.slice(1)
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex.toUpperCase() : input
}
