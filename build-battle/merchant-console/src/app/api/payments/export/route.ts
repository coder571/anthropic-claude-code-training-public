import {
  allPaymentsFilters,
  filterPayments,
  parseFilters,
  sortPayments,
} from "@/data/queries"
import {
  ExportOptionError,
  ExportScope,
  exportFilename,
  exportScopeLabel,
  parseExportColumns,
  parseExportScope,
  toCsv,
} from "@/lib/csv"
import { NextRequest } from "next/server"

/**
 * Exports the payments table as CSV.
 *
 * Query params: `columns` (comma-separated allowlist, default excludes last
 * four) and `scope` (`filter` for the current filter, `all` for every payment).
 * Filters still go through `parseFilters` and `filterPayments`; `scope=all`
 * only clears them. Nothing here paginates.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams

  let columns: ReturnType<typeof parseExportColumns>
  let scope: ExportScope
  try {
    columns = parseExportColumns(params.get("columns"))
    scope = parseExportScope(params.get("scope"))
  } catch (error) {
    if (error instanceof ExportOptionError) {
      return Response.json({ error: error.message }, { status: 400 })
    }
    throw error
  }

  const parsed = parseFilters(params)
  const filters = scope === "all" ? allPaymentsFilters(parsed) : parsed
  const rows = sortPayments(
    filterPayments(filters),
    filters.sort,
    filters.direction,
  )

  return new Response(toCsv(rows, columns), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${exportFilename(new Date(), exportScopeLabel(scope, filters))}"`,
    },
  })
}
