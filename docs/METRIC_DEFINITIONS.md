# Futane Agro ERP — Canonical Metric Definitions

> **Status**: Audit Baseline (Pending Business Owner Sign-Off on Open Decisions)

## 1. Revenue & Receivables
| Metric | Canonical SQL / Formula | Current Screen Discrepancies Observed |
|---|---|---|
| **Total Sales** | `SUM(t_sal_sales.total_amount)` where `is_active = true` | Dashboard uses full SQL `SUM`; Reports previously summed only the first 100 paginated rows from `GET /api/sales`. |
| **Total Collected** | `SUM(t_fin_payment.amount_received)` where `is_active = true` (includes `invoice_no IS NULL` general payments) | `t_sal_sales.paid` excludes `2,323` general payments (`₹58,60,000.00`) that have no `invoice_no`. |
| **Outstanding Receivables** | `SUM(t_sal_sales.remaining)` where `is_active = true` (or `Total Sales - Total Collected` if unallocated general payments offset party balances) | **Dashboard/BI (`₹4,03,060`) vs Reports (`₹2,50,586`)**: Reports called paginated `getSales()` + `getPayments()` (max 100 rows) and read `p.amountReceived` instead of `salesRepository.sumRemainingAmount()`. |

## 2. Expenses & Net Profit (P&L)
| Metric | Canonical Formula (Recommended) | Current Behaviour Observed |
|---|---|---|
| **Operating Expenses Ledger** | `SUM(t_fin_expense.amount)` (`₹2,40,000.00` in current DB) | Shown on Expenses Ledger and Reports (`monthlyExpenseTotal`, filtered to current month). |
| **Dashboard Total Expenses** | `Raw Material Purchases (₹20,41,100) + Transport Rent (₹1,41,500) + Salaries (₹6,26,000)` *(currently excludes `t_fin_expense` ₹2,40,000)* | Dashboard omits `t_fin_expense`; Reports omits materials, transport, and salaries. |
| **Net Profit (P&L)** | `Total Sales - Canonical Total Expenses` | Depends on owner decision on whether `t_fin_expense` + unpaid salaries (`status != 'PAID'`) count in P&L. |

## 3. Inventory & Bank
- **Finished Goods Available**: `opening_stock + produced_stock - sold_stock` (`t_inv_inventory.current_stock`). Dispatch does not double-deduct.
- **Bank Running Balance**: `SUM(credits) - SUM(debits)` from `t_fin_transaction`. Payment Registry (`t_fin_payment`) and Bank Ledger (`t_fin_transaction`) are currently independent tables (not auto-linked, so no automatic double-count).
