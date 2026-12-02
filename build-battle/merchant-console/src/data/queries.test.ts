import { describe, expect, it } from "vitest"
import { allPaymentsFilters, sortPayments } from "./queries"
import { Payment, PaymentFilters } from "./types"

const payment = (id: string, amount: number): Payment => ({
  id,
  merchantId: "mch_01",
  amount,
  currency: "USD",
  status: "captured",
  method: "card",
  cardBrand: "visa",
  last4: "4242",
  createdAt: "2026-03-14T10:15:00.000Z",
  description: "Order",
})

describe("sortPayments by amount", () => {
  const rows = [payment("pay_10000", 10000), payment("pay_9000", 9000)]

  it("sorts 9000 before 10000 ascending, comparing numbers not text", () => {
    expect(sortPayments(rows, "amount", "asc").map((p) => p.id)).toEqual([
      "pay_9000",
      "pay_10000",
    ])
  })

  it("sorts 10000 before 9000 descending", () => {
    expect(sortPayments(rows, "amount", "desc").map((p) => p.id)).toEqual([
      "pay_10000",
      "pay_9000",
    ])
  })
})

describe("allPaymentsFilters", () => {
  it("clears every filter but keeps sort and direction", () => {
    const filters: PaymentFilters = {
      status: "disputed",
      merchantId: "mch_01",
      search: "rush",
      from: "2026-01-01",
      to: "2026-02-01",
      page: 3,
      sort: "amount",
      direction: "asc",
    }
    expect(allPaymentsFilters(filters)).toEqual({
      status: "all",
      merchantId: undefined,
      search: undefined,
      from: undefined,
      to: undefined,
      page: 3,
      sort: "amount",
      direction: "asc",
    })
  })
})
