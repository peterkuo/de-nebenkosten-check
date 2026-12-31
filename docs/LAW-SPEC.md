# LAW-SPEC: Germany Operating Cost Statement Audit (Nebenkostenabrechnung — § 556 BGB & BetrKV) (`de-nebenkosten-check`)

## 1. Metadata & Effective Window
- **App Slug**: `de-nebenkosten-check`
- **Jurisdiction**: Germany (DE — BGB & Betriebskostenverordnung)
- **Statute / Scheme**: BGB § 556 Abs. 3 (12-Month Landlord Billing Preclusion Deadline & 12-Month Tenant Objection Deadline) & BetrKV § 1–2 (Allocable vs Non-Allocable Administration/Maintenance Costs)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€) & exact calendar dates (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Gesetze im Internet (BMJ Germany) | § 556 BGB — Vereinbarungen über Betriebskosten (Abs. 3: 12 Monate Abrechnungsfrist & 12 Monate Einwendungsfrist) | https://www.gesetze-im-internet.de/bgb/__556.html |
| S2 | Gesetze im Internet (BMJ Germany) | Betriebskostenverordnung (BetrKV §§ 1–2 — Umlagefähige vs. nicht umlagefähige Verwaltungs- und Instandhaltungskosten) | https://www.gesetze-im-internet.de/betrkv/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `periodEndDate` | date | `YYYY-MM-DD` | `2025-12-31` | End of annual operating cost billing period (landlord deadline = `+12 months`). |
| `statementReceivedDate` | date | `YYYY-MM-DD` | `2026-06-01` | Date tenant receives statement (tenant objection deadline = `+12 months`). |
| `billedBalanceEur` | number | any | `300` | Positive = landlord back-payment claim (*Nachzahlung*); negative = tenant credit (*Guthaben*). |
| `nonAllocableCostsBilledEur` | number | `>= 0` | `0` | Landlord admin (*Verwaltung*) or repair/maintenance (*Instandhaltung*) improperly included. |

### 3.2 Core Statutory Rules (§ 556 Abs. 3 BGB / BetrKV, S1, S2)
1. **Landlord Billing Deadline**: `landlordDeadline = addMonths(periodEndDate, 12)`. If `statementReceivedDate > landlordDeadline`, any landlord *Nachzahlung* (`> 0`) is statutorily precluded (`€0` payable), while any tenant *Guthaben* (`< 0`) remains legally enforceable!
2. **Tenant Objection Deadline**: `tenantObjectionDeadline = addMonths(statementReceivedDate, 12)`.
3. **Non-Allocable Costs (BetrKV § 1 Abs. 2)**: Administration and maintenance/repair costs are strictly **`€0`** allocable and deducted from `billedBalanceEur`.

### 3.3 Exact Calculation Algorithm
```text
landlordDeadline = addMonths(periodEndDate, 12)
isLate = (statementReceivedDate > landlordDeadline)
adjustedBalance = round2(billedBalanceEur - nonAllocableCostsBilledEur)
enforceableLandlordClaimEur = (isLate and adjustedBalance > 0) ? 0 : adjustedBalance
tenantObjectionDeadline = addMonths(statementReceivedDate, 12)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Period end 2025-12-31, received 2026-12-31 on time, €300 Nachzahlung -> valid €300.00)**: `periodEndDate=2025-12-31, statementReceivedDate=2026-12-31, billedBalanceEur=300, isLate=false, enforceableLandlordClaimEur=300` (S1).
2. **Case 2 (Period end 2025-12-31, received 2027-01-05 late, €300 Nachzahlung -> precluded €0.00)**: `periodEndDate=2025-12-31, statementReceivedDate=2027-01-05, billedBalanceEur=300, isLate=true, enforceableLandlordClaimEur=0` (S1).
3. **Case 3 (Period end 2025-12-31, received 2027-01-05 late, -€200 Guthaben -> tenant refund -€200.00 still valid)**: `periodEndDate=2025-12-31, statementReceivedDate=2027-01-05, billedBalanceEur=-200, isLate=true, enforceableLandlordClaimEur=-200` (S1).
4. **Case 4 (Received 2026-06-01 -> 12-month tenant objection deadline 2027-06-01 / end of 12th month)**: `statementReceivedDate=2026-06-01, tenantObjectionDeadline=2027-06-01` (S1).
5. **Case 5 (€300 Nachzahlung includes €150 non-allocable repair/admin fees -> reduced to €150.00)**: `billedBalanceEur=300, nonAllocableCostsBilledEur=150, enforceableLandlordClaimEur=150` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Germany § 556 Abs. 3 BGB (12-mo landlord/tenant deadlines, Guthaben exception) and BetrKV non-allocable cost exclusions across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B7 DE | `verified-enacted-in-force` | MATCH (LOW): app.js evaluateAudit matches all 2026 § 556 Abs. 3 BGB / BetrKV rules and all 5 spot checks. | S1, S2 |
