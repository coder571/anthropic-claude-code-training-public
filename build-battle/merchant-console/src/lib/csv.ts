import { merchantById } from "@/data/merchants"
import { Payment, PaymentFilters } from "@/data/types"
import { formatMoney } from "./money"

/**
 * CSV export for the payments table.
 *
 * Ops chooses the columns and the scope (NWP-101). The column allowlist lives
 * here, and every column name from the client is checked against it before a
 * cell is written. Card last four is opt-in and off by default.
 */

export const EXPORT_COLUMNS = [
  "id",
  "created_at",
  "merchant",
  "description",
  "status",
  "method",
  "card_brand",
  "last4",
  "amount",
  "currency",
] as const

export type ExportColumn = (typeof EXPORT_COLUMNS)[number]

export const DEFAULT_EXPORT_COLUMNS: readonly ExportColumn[] = EXPORT_COLUMNS.filter(
  (column) => column !== "last4",
)

export const EXPORT_SCOPES = ["filter", "all"] as const
export type ExportScope = (typeof EXPORT_SCOPES)[number]

export class ExportOptionError extends Error {}

/**
 * Parses the `columns` query param. Missing means the default set. An empty
 * value or an unknown name is rejected. Requested order is kept, and repeats
 * after the first are dropped.
 */
export function parseExportColumns(raw: string | null): ExportColumn[] {
  if (raw === null) return [...DEFAULT_EXPORT_COLUMNS]
  if (raw.trim() === "") {
    throw new ExportOptionError("Choose at least one column to export")
  }

  const requested = raw.split(",").map((name) => name.trim())
  const picked: ExportColumn[] = []
  for (const name of requested) {
    if (!(EXPORT_COLUMNS as readonly string[]).includes(name)) {
      throw new ExportOptionError(`Unknown export column: ${name || "(empty)"}`)
    }
    const column = name as ExportColumn
    if (!picked.includes(column)) picked.push(column)
  }

  if (picked.length === 0) {
    throw new ExportOptionError("Choose at least one column to export")
  }
  return picked
}

export function parseExportScope(raw: string | null): ExportScope {
  if (raw === null || raw === "filter") return "filter"
  if (raw === "all") return "all"
  throw new ExportOptionError(`Unknown export scope: ${raw}`)
}

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function cell(payment: Payment, column: ExportColumn): string {
  switch (column) {
    case "id":
      return payment.id
    case "created_at":
      return payment.createdAt
    case "merchant":
      return merchantById(payment.merchantId)?.name ?? payment.merchantId
    case "description":
      return payment.description
    case "status":
      return payment.status
    case "method":
      return payment.method
    case "card_brand":
      return payment.cardBrand ?? ""
    case "last4":
      return payment.last4 ?? ""
    case "amount":
      return formatMoney(payment.amount, payment.currency)
    case "currency":
      return payment.currency
  }
}

export function toCsv(
  payments: Payment[],
  columns: readonly ExportColumn[] = DEFAULT_EXPORT_COLUMNS,
): string {
  if (columns.length === 0) {
    throw new ExportOptionError("toCsv needs at least one column")
  }
  const header = columns.join(",")
  const rows = payments.map((payment) =>
    columns.map((column) => escapeCell(cell(payment, column))).join(","),
  )
  return [header, ...rows].join("\n")
}

/** The name part of the file: `all`, a status such as `disputed`, or `filtered`. */
export function exportScopeLabel(scope: ExportScope, filters: PaymentFilters): string {
  if (scope === "all") return "all"
  if (filters.status && filters.status !== "all") return filters.status
  if (filters.merchantId || filters.search || filters.from || filters.to) {
    return "filtered"
  }
  return "all"
}

/** `payments-<label>-YYYY-MM-DD.csv`, with the UTC date. The label is optional. */
export function exportFilename(date = new Date(), label?: string): string {
  const day = date.toISOString().slice(0, 10)
  return label ? `payments-${label}-${day}.csv` : `payments-${day}.csv`
}
