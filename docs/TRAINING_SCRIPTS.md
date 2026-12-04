# Futane Agro ERP — 2-Minute Screen Recording Scripts

Use these 8 step-by-step scripts to record short, role-focused training videos (1920×1080 or 1440×900 recommended, zoom 100%, clean-install or UAT sample data).

---

## Script 1: Add Daily Production Log (2:00)
- **Target Role:** `OPERATOR`, `MANAGER`, `ADMIN`
- **Screen:** `Operations → Production`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Open `Dashboard`, click **Operations → Production** in left sidebar. | "In this video, we will log a daily shift production batch in Futane Agro ERP and see how it automatically updates crate inventory." |
| `0:15–0:35` | Click **+ Add Production** (top-right emerald button). | "Click Add Production in the top right to open the batch entry form." |
| `0:35–1:15` | Select **Date**, **Crate Type** (e.g., *Export Grade A Grapes Crate*), **Shift** (*Morning Shift* / *Night Shift*). Enter **Successful Crates** (e.g., `500`) and **Rejected Crates** (e.g., `10`). | "Choose today's date, the exact crate model, and your shift. Enter the good crates passed quality check and any rejected crates. Notice the yield percentage calculates automatically." |
| `1:15–1:35` | Click **Save**. Point to the new row in the table and switch briefly to **Operations → Inventory** to show increased stock. | "Click Save. The batch appears in the table, and Inventory Available Stock increases by 500 crates immediately." |
| `1:35–1:50` | Hover over yellow **Edit** button on the row. | "Common mistake: if you chose the wrong crate type or shift, click Edit right away—never create a second duplicate entry." |
| `1:50–2:00` | Return to **Production** header. | "That's how to log daily production in under a minute." |

---

## Script 2: Create Sales Order (2:00)
- **Target Role:** `ADMIN`, `MANAGER` (or `ACCOUNTANT` if enabled)
- **Screen:** `Supply Chain → Sales`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Click **Supply Chain → Sales**. | "Let's create a commercial Sales Order, which automatically calculates GST and reserves stock." |
| `0:15–0:30` | Click **+ New Sales Order** (top-right). | "Click New Sales Order to open the order drawer." |
| `0:30–1:20` | Select **Customer / Party**, **Date**, **Crate Type**, **Material**, **Quantity**, **Unit Rate (₹)**, and **Paid Amount** (`0` for credit, or partial/full). | "Pick the buyer party, crate model, quantity, and unit rate. HSN 3923 and 18% GST apply automatically based on the party's state—CGST+SGST for Maharashtra, IGST for outside state." |
| `1:20–1:40` | Click **Save**. Click the **Eye** icon on the new row to show the Sales Order Dossier pop-card, then close it. | "Click Save. You can click the View icon anytime to inspect the Commercial Sales Contract dossier and balance due." |
| `1:40–1:55` | Point to **Inventory** note. | "Remember: saving a Sales Order deducts stock once, and creating a Dispatch later will not double-deduct." |
| `1:55–2:00` | End on Sales table. | "Your sales order is ready for invoicing and dispatch." |

---

## Script 3: Record Customer Payment (2:00)
- **Target Role:** `ACCOUNTANT`, `ADMIN`
- **Screen:** `Finance → Payment Registry`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Click **Finance → Payment Registry**. | "Here is how to record a customer payment receipt and update their outstanding balance." |
| `0:15–0:30` | Click **+ Record Payment**. | "Click Record Payment in the top-right corner." |
| `0:30–1:15` | Select **Party**, choose **Linked Sales Order** (or *General Payment (No Invoice)* for advance/on-account), enter **Amount (₹)**, **Payment Date**, **Mode** (*UPI / Bank / Cash*), and **Reference / UTR**. | "Select the customer and link the payment to an open order—or choose General Payment if it's an on-account advance. Enter the exact amount received and UTR reference." |
| `1:15–1:40` | Click **Save**. Point to updated **Status** pill (`Paid` or `Partial`) and click **View Voucher** icon. | "Once saved, the linked order's paid and remaining balance update immediately, and you can print the official receipt voucher." |
| `1:40–1:55` | Point out validation rule. | "Note: you cannot allocate more than the order's remaining balance, and future-dated payments should be avoided." |
| `1:55–2:00` | Close voucher modal. | "That completes recording a payment." |

---

## Script 4: Create Invoice & Download PDF (2:00)
- **Target Role:** `ACCOUNTANT`, `ADMIN`, `MANAGER`
- **Screen:** `Finance → Invoices`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Click **Finance → Invoices**. | "Let's inspect a GST Tax Invoice and export a print-ready PDF." |
| `0:15–0:45` | Locate the invoice row (or click **+ Create Invoice** / generate from Sales Order). Click **View Invoice**. | "Sales orders generate sequential tax invoices per financial year. Click View Invoice to open the statutory preview." |
| `0:45–1:25` | Point out: Supplier & Buyer **GSTIN**, **Place of Supply**, **HSN 3923**, **Taxable Value**, **CGST/SGST** (or **IGST**), **Round to Nearest 1**, and **QR Code**. | "Verify that the buyer's GSTIN, HSN 3923, tax split, and rounded total match your order." |
| `1:25–1:45` | Click **Download PDF** (or **Print Invoice**). Open/show the downloaded PDF briefly. | "Click Download PDF to save the A4 GST invoice for email or WhatsApp sharing." |
| `1:45–2:00` | Close preview modal. | "Never manually renumber invoices—sequential numbering is locked automatically." |

---

## Script 5: Create Dispatch & Print Delivery Challan (2:00)
- **Target Role:** `MANAGER`, `ADMIN` (or `OPERATOR` with Dispatch enabled)
- **Screen:** `Supply Chain → Dispatch` (or `Sales → Truck Icon`)

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Click **Supply Chain → Dispatch** (or click the **Truck** icon directly on a Sales row). | "Before any truck leaves the factory gate, we generate a Rule 55 Delivery Challan." |
| `0:15–1:05` | Click **+ New Dispatch**. Select **Sales Order**, **Dispatch Date**, **Vehicle Number**, **Driver Name**, **Delivery Address**, and **Status** (*Dispatched*). Click **Save**. | "Link the Sales Order, enter the vehicle number and driver, confirm the delivery address, and save." |
| `1:05–1:35` | Click the **Eye** icon on the Dispatch row to open the **Consignment Outward & Delivery Challan** pop-card. Click **Print Challan** at the bottom right. | "Click View to open the Delivery Challan dossier, then Print Challan at the bottom right for the driver's gate pass." |
| `1:35–1:55` | Show how to click **Edit** later to mark **Delivered**. | "Once the goods reach the customer, edit the status to Delivered so dispatch tracking stays accurate." |
| `1:55–2:00` | Close modal. | "Your outward dispatch is complete." |

---

## Script 6: Release Employee Salary (2:00)
- **Target Role:** `ACCOUNTANT`, `ADMIN`
- **Screen:** `Finance → Salaries`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Click **Finance → Salaries**. | "Let's release monthly staff payroll and verify it posts to the expense ledger." |
| `0:15–0:35` | Click **+ Release Salary**. | "Click Release Salary to open the payroll form." |
| `0:35–1:15` | Select **Employee**, **Month**, **Year**, verify **Salary Amount (₹)**, set **Status** (*Paid* or *Pending*) and **Paid Date**. Click **Save**. | "Choose the employee and payroll month. Note that the system blocks future months and prevents releasing the same month twice for the same employee." |
| `1:15–1:40` | Click the **View Slip** icon on the row and point to **Print Slip**. | "You can open and print the employee's salary slip directly from the Actions column." |
| `1:40–1:55` | Briefly show **Dashboard** Total Expenses note. | "Only Paid salaries count toward factory expenses in P&L." |
| `1:55–2:00` | Close slip modal. | "That completes monthly salary release." |

---

## Script 7: Add Party (Customer) or Vendor (Supplier) (2:00)
- **Target Role:** `ADMIN`, `MANAGER`
- **Screen:** `Supply Chain → Parties` or `Supply Chain → Vendors`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:15` | Click **Supply Chain → Parties** (for customers) or **Vendors** (for raw-material suppliers). | "Before creating orders or raw material purchases, we register the customer or vendor master record." |
| `0:15–0:35` | Type the name in the **Search** box first to confirm it doesn't already exist. Then click **+ Add Party** (or **+ Add Vendor**). | "Always search first to avoid duplicate entries. Then click Add." |
| `0:35–1:25` | Fill **Name**, **10-digit Mobile**, **15-character GSTIN** (e.g., `27...`), **City**, **State** (27 for Maharashtra), and **Address**. Click **Save**. | "Enter the exact 15-character GSTIN and state so CGST/SGST vs IGST calculates properly on invoices." |
| `1:25–1:45` | Click the **Eye** icon to open the Dossier card and show the **Print Official Dossier** button. | "Click the View icon anytime to inspect the party or supplier dossier." |
| `1:45–2:00` | Close modal. | "Remember: once a party has invoices or payments, it cannot be deleted." |

---

## Script 8: Monthly Close (Production, Payroll & Reconciliation) (2:00)
- **Target Role:** `MANAGER` + `ACCOUNTANT` + `SUPER_ADMIN`
- **Screen:** `Operations → Monthly Summary` → `Management → Reports` → `Administration → System Settings → Backup`

| Time | On-Screen Action | Voiceover / Narration |
|---|---|---|
| `0:00–0:20` | Open **Operations → Monthly Summary** and click **+ Add Monthly Summary**. | "At month-end, we close production electricity costs, finalize payroll, and reconcile reports." |
| `0:20–0:55` | Select **Month**, **Year**, enter **Crates Produced**, **Electricity Units**, and **Electricity Bill (₹)**. Click **Save**. | "Enter the month's total crates and electricity bill. The system ensures only one summary exists per month and year." |
| `0:55–1:30` | Open **Management → Reports**, filter by the closed month, and export **CSV / Excel / Tally XML**. | "Next, open Reports, filter to the closed month, and export Sales, Expenses, and Tally XML for final accounting sign-off." |
| `1:30–1:50` | Open **Administration → System Settings → Backup & Restore** (as `SUPER_ADMIN`) and click **Create Backup**. | "Finally, Super Admin takes a month-end database backup before locking the period." |
| `1:50–2:00` | End on Dashboard. | "Your monthly close is complete and backed up." |
