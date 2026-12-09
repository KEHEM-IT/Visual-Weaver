/** Map rendered columns to physical cells; spans occupy multiple logical slots. */
function grid(table: HTMLTableElement) {
  const rows = Array.from(table.rows)
  const slots: HTMLTableCellElement[][] = rows.map(() => [])
  const positions = new Map<HTMLTableCellElement, { row: number; end: number; col: number }>()
  rows.forEach((row, r) => {
    let limit = r + 1
    while (limit < rows.length && rows[limit].parentElement === row.parentElement) limit++
    let c = 0
    for (const cell of Array.from(row.cells)) {
      while (slots[r][c]) c++
      const end = cell.rowSpan === 0 ? limit : Math.min(limit, r + cell.rowSpan)
      positions.set(cell, { row: r, end, col: c })
      for (let y = r; y < end; y++) for (let x = c; x < c + cell.colSpan; x++) slots[y][x] = cell
      c += cell.colSpan
    }
  })
  return { rows, slots, positions, width: Math.max(1, ...slots.map(row => row.length)) }
}

function blank(header: boolean): HTMLTableCellElement {
  const cell = document.createElement(header ? 'th' : 'td')
  cell.append(document.createElement('br'))
  return cell
}

export function addTableRow(table: HTMLTableElement, cell: HTMLTableCellElement): HTMLTableCellElement | null {
  const { rows, slots, positions, width } = grid(table)
  const current = positions.get(cell)
  if (!current) return null
  const row = rows[current.row]
  const at = current.row + 1
  const covered = new Set<number>()
  for (const [item, pos] of positions) {
    if (pos.row >= at || rows[pos.row].parentElement !== row.parentElement) continue
    if (pos.end <= at && item.rowSpan !== 0) continue
    if (item.rowSpan !== 0) item.rowSpan++
    for (let col = pos.col; col < pos.col + item.colSpan; col++) covered.add(col)
  }
  const newRow = document.createElement('tr')
  let focus: HTMLTableCellElement | null = null
  for (let col = 0; col < width; col++) {
    if (covered.has(col)) continue
    const added = blank(row.parentElement?.tagName === 'THEAD' || slots[current.row][col]?.tagName === 'TH')
    newRow.append(added)
    if (!focus || col === current.col) focus = added
  }
  row.after(newRow)
  return focus ?? cell
}

export function addTableColumn(table: HTMLTableElement, cell: HTMLTableCellElement): HTMLTableCellElement | null {
  const { rows, slots, positions } = grid(table)
  const current = positions.get(cell)
  if (!current) return null
  const at = current.col + cell.colSpan
  const extended = new Set<HTMLTableCellElement>()
  let focus: HTMLTableCellElement | null = null
  rows.forEach((row, r) => {
    const left = slots[r][at - 1]
    if (left && slots[r][at] === left) {
      if (!extended.has(left)) { left.colSpan++; extended.add(left) }
      return
    }
    const before = Array.from(row.cells).find(item => (positions.get(item)?.col ?? 0) >= at)
    const added = blank(row.parentElement?.tagName === 'THEAD' || left?.tagName === 'TH')
    row.insertBefore(added, before ?? null)
    if (r === current.row) focus = added
  })
  return focus ?? cell
}
