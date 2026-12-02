"use client"

import { Button } from "@/components/Button"
import {
  DEFAULT_EXPORT_COLUMNS,
  EXPORT_COLUMNS,
  ExportColumn,
  ExportScope,
} from "@/lib/csv"
import * as Dialog from "@radix-ui/react-dialog"
import { Download } from "lucide-react"
import { useEffect, useState } from "react"

const LABELS: Record<ExportColumn, string> = {
  id: "Payment ID",
  created_at: "Created",
  merchant: "Merchant",
  description: "Description",
  status: "Status",
  method: "Method",
  card_brand: "Card brand",
  last4: "Card last four",
  amount: "Amount",
  currency: "Currency",
}

const SCOPE_LABELS: Record<ExportScope, string> = {
  filter: "Current filter",
  all: "All payments",
}

type Counts = Record<ExportScope, number | null>

/**
 * The Export button and its options dialog. `filterQuery` is the page's current
 * query string, so the filter scope matches what is on screen. Card last four
 * starts unchecked, and Download stays disabled with no columns selected.
 */
export function ExportDialog({ filterQuery }: { filterQuery: string }) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<Set<ExportColumn>>(
    () => new Set(DEFAULT_EXPORT_COLUMNS),
  )
  const [scope, setScope] = useState<ExportScope>("filter")
  const [counts, setCounts] = useState<Counts>({ filter: null, all: null })
  const [countFailed, setCountFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    let active = true
    setCounts({ filter: null, all: null })
    setCountFailed(false)
    const filterParams = new URLSearchParams(filterQuery)
    filterParams.delete("page")

    Promise.all([
      fetch(`/api/payments?${filterParams}`).then((r) => r.json()),
      fetch("/api/payments").then((r) => r.json()),
    ])
      .then(([filtered, everything]) => {
        if (active) setCounts({ filter: filtered.total, all: everything.total })
      })
      .catch(() => {
        if (active) setCountFailed(true)
      })
    return () => {
      active = false
    }
  }, [open, filterQuery])

  // Keep the file's columns in the canonical order, whatever order they were ticked in.
  const chosen = EXPORT_COLUMNS.filter((column) => selected.has(column))

  const params = new URLSearchParams(filterQuery)
  params.delete("page")
  params.set("columns", chosen.join(","))
  params.set("scope", scope)
  const exportHref = `/api/payments/export?${params.toString()}`

  const count = counts[scope]

  const toggle = (column: ExportColumn) => {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(column)) next.delete(column)
      else next.add(column)
      return next
    })
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="secondary" className="w-full gap-2 py-1.5 sm:w-fit">
          <Download
            className="-ml-0.5 size-4 shrink-0 text-gray-400 dark:text-gray-600"
            aria-hidden="true"
          />
          Export
        </Button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-gray-950/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-gray-200 bg-white p-6 shadow-lg dark:border-gray-800 dark:bg-gray-950">
          <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-gray-50">
            Export payments
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-gray-500">
            Choose the columns and the rows in the file.
          </Dialog.Description>

          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Columns
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {EXPORT_COLUMNS.map((column) => (
                <label key={column} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={selected.has(column)}
                    onChange={() => toggle(column)}
                    className="size-4 rounded border-gray-300 text-blue-600"
                  />
                  {LABELS[column]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Scope
            </legend>
            <div className="mt-2 flex flex-col gap-2">
              {(Object.keys(SCOPE_LABELS) as ExportScope[]).map((option) => (
                <label key={option} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="radio"
                    name="export-scope"
                    value={option}
                    checked={scope === option}
                    onChange={() => setScope(option)}
                    className="size-4 border-gray-300 text-blue-600"
                  />
                  {SCOPE_LABELS[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <p className="mt-5 text-sm text-gray-500" aria-live="polite">
            {countFailed
              ? "Could not count payments"
              : count === null
                ? "Counting payments…"
                : `${count.toLocaleString()} payments will be exported`}
          </p>

          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button variant="secondary" className="py-1.5">
                Cancel
              </Button>
            </Dialog.Close>
            {chosen.length === 0 ? (
              <Button variant="primary" className="py-1.5" disabled>
                Download
              </Button>
            ) : (
              <Button variant="primary" className="py-1.5" asChild>
                <a href={exportHref} onClick={() => setOpen(false)}>
                  Download
                </a>
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
