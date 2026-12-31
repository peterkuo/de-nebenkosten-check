'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "de-nebenkosten-check",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D",
    "G"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "DE",
    "jurisdiction": "DE-Federal",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "BMJ Germany — Gesetze im Internet (BGB § 556 & BetrKV)",
    "officialUrl": "https://www.gesetze-im-internet.de/bgb/__556.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Berlin",
    "sources": [
      "S1: § 556 Abs. 3 BGB — 12-month landlord billing preclusion deadline & 12-month tenant objection deadline (incl. Guthaben refund exception and § 193 BGB weekend shift)",
      "S2: BetrKV §§ 1–2 — Non-allocable administration/maintenance/reserve costs and TKG 2024-07 cable TV termination"
    ],
    "exclusions": [
      "Does not model state-specific public holidays (Bundesländer) under § 193 BGB, individual lease clauses, or PDF OCR parsing",
      "Local orientation estimate only — not formal legal or tax advice"
    ],
    "assumptions": [
      "Monetary amounts are stored in exact integer euro cents (EUR minor units, 2 decimal places) using dot decimal separator in engine/storage inputs",
      "All calculations stay 100% local in the browser with zero server upload or PII sharing"
    ]
  },
  "ruleSets": [
    {
      "id": "de-bgb556-betrkv-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "de2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "periodStartDate",
      "type": "date",
      "default": "2025-01-01",
      "privacy": "private",
      "required": true
    },
    {
      "id": "periodEndDate",
      "type": "date",
      "default": "2025-12-31",
      "privacy": "private",
      "required": true
    },
    {
      "id": "statementReceivedDate",
      "type": "date",
      "default": "2026-06-01",
      "privacy": "private",
      "required": true
    },
    {
      "id": "billedBalanceEur",
      "type": "money",
      "signed": true,
      "allowGrouping": false,
      "min": "-10000000000",
      "max": "10000000000",
      "default": "300.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "nonAllocableCostsBilledEur",
      "type": "money",
      "signed": false,
      "allowGrouping": false,
      "min": "0",
      "max": "10000000000",
      "default": "0.00",
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "sample-late-with-betrkv-errors",
      "kind": "synthetic",
      "values": {
        "periodStartDate": "2024-01-01",
        "periodEndDate": "2024-12-31",
        "statementReceivedDate": "2026-02-10",
        "billedBalanceEur": "485.00",
        "nonAllocableCostsBilledEur": "485.00"
      }
    },
    {
      "id": "on-time-nachzahlung-300",
      "kind": "synthetic",
      "values": {
        "periodStartDate": "2025-01-01",
        "periodEndDate": "2025-12-31",
        "statementReceivedDate": "2026-06-01",
        "billedBalanceEur": "300.00",
        "nonAllocableCostsBilledEur": "0.00"
      }
    }
  ],
  "params": {
    "de2026": {
      "epochIso": "1900-01-01",
      "epochYear": "1900",
      "maxAmountCents": "10000000000",
      "minSignedAmountCents": "-10000000000",
      "statuteMonths": "12",
      "daysCommonYear": "365",
      "daysLeapYear": "366",
      "satShiftDays": "2",
      "sunShiftDays": "1"
    }
  },
  "nodes": [
    {
      "id": "checkedBilledCents",
      "op": "round.clamp",
      "args": [
        "$in.billedBalanceEur"
      ],
      "hardMin": "$p.minSignedAmountCents",
      "hardMax": "$p.maxAmountCents",
      "errorField": "billedBalanceEur"
    },
    {
      "id": "checkedNonAllocCents",
      "op": "round.clamp",
      "args": [
        "$in.nonAllocableCostsBilledEur"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCents",
      "errorField": "nonAllocableCostsBilledEur"
    },
    {
      "id": "billingTenure",
      "op": "date.tenure",
      "args": [
        "$in.periodStartDate",
        "$in.periodEndDate"
      ],
      "feb29Policy": "feb28",
      "errorField": "periodStartDate"
    },
    {
      "id": "billingMonthsGt12",
      "op": "logic.gt",
      "args": [
        "$n.billingTenure.fullMonths",
        "$p.statuteMonths"
      ]
    },
    {
      "id": "billingMonthsEq12",
      "op": "logic.eq",
      "args": [
        "$n.billingTenure.fullMonths",
        "$p.statuteMonths"
      ]
    },
    {
      "id": "billingRemDaysPos",
      "op": "logic.gt",
      "args": [
        "$n.billingTenure.remDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "billing12PlusDays",
      "op": "logic.and",
      "args": [
        "$n.billingMonthsEq12",
        "$n.billingRemDaysPos"
      ]
    },
    {
      "id": "periodTooLong",
      "op": "logic.or",
      "args": [
        "$n.billingMonthsGt12",
        "$n.billing12PlusDays"
      ]
    },
    {
      "id": "endTenureFromEpoch",
      "op": "date.tenure",
      "args": [
        "$p.epochIso",
        "$in.periodEndDate"
      ],
      "feb29Policy": "feb28",
      "errorField": "periodEndDate"
    },
    {
      "id": "endDaysFromEpochSpan",
      "op": "date.days",
      "args": [
        "$p.epochIso",
        "$in.periodEndDate"
      ],
      "includeStart": true,
      "includeEnd": false,
      "errorField": "periodEndDate"
    },
    {
      "id": "endDowRaw",
      "op": "math.add",
      "args": [
        {
          "int": "1"
        },
        "$n.endDaysFromEpochSpan.calendarDays"
      ]
    },
    {
      "id": "endDowWeeks",
      "op": "math.divRound",
      "args": [
        "$n.endDowRaw",
        {
          "int": "7"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endDowWeeksDays",
      "op": "math.mul",
      "args": [
        "$n.endDowWeeks",
        {
          "int": "7"
        }
      ]
    },
    {
      "id": "endDow",
      "op": "math.sub",
      "args": [
        "$n.endDowRaw",
        "$n.endDowWeeksDays"
      ]
    },
    {
      "id": "endYear",
      "op": "math.add",
      "args": [
        "$p.epochYear",
        "$n.endTenureFromEpoch.fullYears"
      ]
    },
    {
      "id": "endMonth",
      "op": "math.add",
      "args": [
        {
          "int": "1"
        },
        "$n.endTenureFromEpoch.remMonths"
      ]
    },
    {
      "id": "endDay",
      "op": "math.add",
      "args": [
        {
          "int": "1"
        },
        "$n.endTenureFromEpoch.remDays"
      ]
    },
    {
      "id": "endNextYear",
      "op": "math.add",
      "args": [
        "$n.endYear",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "endYDiv4",
      "op": "math.divRound",
      "args": [
        "$n.endYear",
        {
          "int": "4"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endYDiv4x4",
      "op": "math.mul",
      "args": [
        "$n.endYDiv4",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "endYMod4",
      "op": "math.sub",
      "args": [
        "$n.endYear",
        "$n.endYDiv4x4"
      ]
    },
    {
      "id": "endYDiv100",
      "op": "math.divRound",
      "args": [
        "$n.endYear",
        {
          "int": "100"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endYDiv100x100",
      "op": "math.mul",
      "args": [
        "$n.endYDiv100",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "endYMod100",
      "op": "math.sub",
      "args": [
        "$n.endYear",
        "$n.endYDiv100x100"
      ]
    },
    {
      "id": "endYDiv400",
      "op": "math.divRound",
      "args": [
        "$n.endYear",
        {
          "int": "400"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endYDiv400x400",
      "op": "math.mul",
      "args": [
        "$n.endYDiv400",
        {
          "int": "400"
        }
      ]
    },
    {
      "id": "endYMod400",
      "op": "math.sub",
      "args": [
        "$n.endYear",
        "$n.endYDiv400x400"
      ]
    },
    {
      "id": "endYMod4Zero",
      "op": "logic.eq",
      "args": [
        "$n.endYMod4",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "endYMod100NonZero",
      "op": "logic.ne",
      "args": [
        "$n.endYMod100",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "endYMod400Zero",
      "op": "logic.eq",
      "args": [
        "$n.endYMod400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "endYRegLeap",
      "op": "logic.and",
      "args": [
        "$n.endYMod4Zero",
        "$n.endYMod100NonZero"
      ]
    },
    {
      "id": "endYearIsLeap",
      "op": "logic.or",
      "args": [
        "$n.endYRegLeap",
        "$n.endYMod400Zero"
      ]
    },
    {
      "id": "endNYDiv4",
      "op": "math.divRound",
      "args": [
        "$n.endNextYear",
        {
          "int": "4"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endNYDiv4x4",
      "op": "math.mul",
      "args": [
        "$n.endNYDiv4",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "endNYMod4",
      "op": "math.sub",
      "args": [
        "$n.endNextYear",
        "$n.endNYDiv4x4"
      ]
    },
    {
      "id": "endNYDiv100",
      "op": "math.divRound",
      "args": [
        "$n.endNextYear",
        {
          "int": "100"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endNYDiv100x100",
      "op": "math.mul",
      "args": [
        "$n.endNYDiv100",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "endNYMod100",
      "op": "math.sub",
      "args": [
        "$n.endNextYear",
        "$n.endNYDiv100x100"
      ]
    },
    {
      "id": "endNYDiv400",
      "op": "math.divRound",
      "args": [
        "$n.endNextYear",
        {
          "int": "400"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "endNYDiv400x400",
      "op": "math.mul",
      "args": [
        "$n.endNYDiv400",
        {
          "int": "400"
        }
      ]
    },
    {
      "id": "endNYMod400",
      "op": "math.sub",
      "args": [
        "$n.endNextYear",
        "$n.endNYDiv400x400"
      ]
    },
    {
      "id": "endNYMod4Zero",
      "op": "logic.eq",
      "args": [
        "$n.endNYMod4",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "endNYMod100NonZero",
      "op": "logic.ne",
      "args": [
        "$n.endNYMod100",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "endNYMod400Zero",
      "op": "logic.eq",
      "args": [
        "$n.endNYMod400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "endNYRegLeap",
      "op": "logic.and",
      "args": [
        "$n.endNYMod4Zero",
        "$n.endNYMod100NonZero"
      ]
    },
    {
      "id": "endNextYearIsLeap",
      "op": "logic.or",
      "args": [
        "$n.endNYRegLeap",
        "$n.endNYMod400Zero"
      ]
    },
    {
      "id": "endMonthLe2",
      "op": "logic.lte",
      "args": [
        "$n.endMonth",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "endMonthGt2",
      "op": "logic.not",
      "args": [
        "$n.endMonthLe2"
      ]
    },
    {
      "id": "endIsFeb",
      "op": "logic.eq",
      "args": [
        "$n.endMonth",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "endIsDay29",
      "op": "logic.eq",
      "args": [
        "$n.endDay",
        {
          "int": "29"
        }
      ]
    },
    {
      "id": "endIsFeb29",
      "op": "logic.and",
      "args": [
        "$n.endIsFeb",
        "$n.endIsDay29"
      ]
    },
    {
      "id": "endNotFeb29",
      "op": "logic.not",
      "args": [
        "$n.endIsFeb29"
      ]
    },
    {
      "id": "endHasCurrFeb29",
      "op": "logic.and",
      "args": [
        "$n.endMonthLe2",
        "$n.endYearIsLeap",
        "$n.endNotFeb29"
      ]
    },
    {
      "id": "endHasNextFeb29",
      "op": "logic.and",
      "args": [
        "$n.endMonthGt2",
        "$n.endNextYearIsLeap"
      ]
    },
    {
      "id": "endSpanIncludesFeb29",
      "op": "logic.or",
      "args": [
        "$n.endHasCurrFeb29",
        "$n.endHasNextFeb29"
      ]
    },
    {
      "id": "rawDeadlineDaysDelta",
      "op": "logic.if",
      "args": [
        "$n.endSpanIncludesFeb29",
        "$p.daysLeapYear",
        "$p.daysCommonYear"
      ]
    },
    {
      "id": "rawDeadlineDowSum",
      "op": "math.add",
      "args": [
        "$n.endDow",
        "$n.rawDeadlineDaysDelta"
      ]
    },
    {
      "id": "rawDeadlineDowWeeks",
      "op": "math.divRound",
      "args": [
        "$n.rawDeadlineDowSum",
        {
          "int": "7"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "rawDeadlineDowWeeksDays",
      "op": "math.mul",
      "args": [
        "$n.rawDeadlineDowWeeks",
        {
          "int": "7"
        }
      ]
    },
    {
      "id": "rawDeadlineDow",
      "op": "math.sub",
      "args": [
        "$n.rawDeadlineDowSum",
        "$n.rawDeadlineDowWeeksDays"
      ]
    },
    {
      "id": "isDeadlineSat",
      "op": "logic.eq",
      "args": [
        "$n.rawDeadlineDow",
        {
          "int": "6"
        }
      ]
    },
    {
      "id": "isDeadlineSun",
      "op": "logic.eq",
      "args": [
        "$n.rawDeadlineDow",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "sunShiftDays",
      "op": "logic.if",
      "args": [
        "$n.isDeadlineSun",
        "$p.sunShiftDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "weekendShiftDays",
      "op": "logic.if",
      "args": [
        "$n.isDeadlineSat",
        "$p.satShiftDays",
        "$n.sunShiftDays"
      ]
    },
    {
      "id": "effectiveDeadlineDaysDelta",
      "op": "math.add",
      "args": [
        "$n.rawDeadlineDaysDelta",
        "$n.weekendShiftDays"
      ]
    },
    {
      "id": "receivedSpanIncl",
      "op": "date.days",
      "args": [
        "$in.periodEndDate",
        "$in.statementReceivedDate"
      ],
      "includeStart": true,
      "includeEnd": true,
      "errorField": "statementReceivedDate"
    },
    {
      "id": "rawDeadlineSpanLimit",
      "op": "math.add",
      "args": [
        "$n.rawDeadlineDaysDelta",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "effectiveDeadlineSpanLimit",
      "op": "math.add",
      "args": [
        "$n.effectiveDeadlineDaysDelta",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "isLateRaw",
      "op": "logic.gt",
      "args": [
        "$n.receivedSpanIncl.calendarDays",
        "$n.rawDeadlineSpanLimit"
      ]
    },
    {
      "id": "isLate",
      "op": "logic.gt",
      "args": [
        "$n.receivedSpanIncl.calendarDays",
        "$n.effectiveDeadlineSpanLimit"
      ]
    },
    {
      "id": "recTenureFromEpoch",
      "op": "date.tenure",
      "args": [
        "$p.epochIso",
        "$in.statementReceivedDate"
      ],
      "feb29Policy": "feb28",
      "errorField": "statementReceivedDate"
    },
    {
      "id": "recYear",
      "op": "math.add",
      "args": [
        "$p.epochYear",
        "$n.recTenureFromEpoch.fullYears"
      ]
    },
    {
      "id": "recMonth",
      "op": "math.add",
      "args": [
        {
          "int": "1"
        },
        "$n.recTenureFromEpoch.remMonths"
      ]
    },
    {
      "id": "recDay",
      "op": "math.add",
      "args": [
        {
          "int": "1"
        },
        "$n.recTenureFromEpoch.remDays"
      ]
    },
    {
      "id": "recNextYear",
      "op": "math.add",
      "args": [
        "$n.recYear",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "recYDiv4",
      "op": "math.divRound",
      "args": [
        "$n.recYear",
        {
          "int": "4"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "recYDiv4x4",
      "op": "math.mul",
      "args": [
        "$n.recYDiv4",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "recYMod4",
      "op": "math.sub",
      "args": [
        "$n.recYear",
        "$n.recYDiv4x4"
      ]
    },
    {
      "id": "recYDiv100",
      "op": "math.divRound",
      "args": [
        "$n.recYear",
        {
          "int": "100"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "recYDiv100x100",
      "op": "math.mul",
      "args": [
        "$n.recYDiv100",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "recYMod100",
      "op": "math.sub",
      "args": [
        "$n.recYear",
        "$n.recYDiv100x100"
      ]
    },
    {
      "id": "recYDiv400",
      "op": "math.divRound",
      "args": [
        "$n.recYear",
        {
          "int": "400"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "recYDiv400x400",
      "op": "math.mul",
      "args": [
        "$n.recYDiv400",
        {
          "int": "400"
        }
      ]
    },
    {
      "id": "recYMod400",
      "op": "math.sub",
      "args": [
        "$n.recYear",
        "$n.recYDiv400x400"
      ]
    },
    {
      "id": "recYMod4Zero",
      "op": "logic.eq",
      "args": [
        "$n.recYMod4",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "recYMod100NonZero",
      "op": "logic.ne",
      "args": [
        "$n.recYMod100",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "recYMod400Zero",
      "op": "logic.eq",
      "args": [
        "$n.recYMod400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "recYRegLeap",
      "op": "logic.and",
      "args": [
        "$n.recYMod4Zero",
        "$n.recYMod100NonZero"
      ]
    },
    {
      "id": "recYearIsLeap",
      "op": "logic.or",
      "args": [
        "$n.recYRegLeap",
        "$n.recYMod400Zero"
      ]
    },
    {
      "id": "recNYDiv4",
      "op": "math.divRound",
      "args": [
        "$n.recNextYear",
        {
          "int": "4"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "recNYDiv4x4",
      "op": "math.mul",
      "args": [
        "$n.recNYDiv4",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "recNYMod4",
      "op": "math.sub",
      "args": [
        "$n.recNextYear",
        "$n.recNYDiv4x4"
      ]
    },
    {
      "id": "recNYDiv100",
      "op": "math.divRound",
      "args": [
        "$n.recNextYear",
        {
          "int": "100"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "recNYDiv100x100",
      "op": "math.mul",
      "args": [
        "$n.recNYDiv100",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "recNYMod100",
      "op": "math.sub",
      "args": [
        "$n.recNextYear",
        "$n.recNYDiv100x100"
      ]
    },
    {
      "id": "recNYDiv400",
      "op": "math.divRound",
      "args": [
        "$n.recNextYear",
        {
          "int": "400"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "recNYDiv400x400",
      "op": "math.mul",
      "args": [
        "$n.recNYDiv400",
        {
          "int": "400"
        }
      ]
    },
    {
      "id": "recNYMod400",
      "op": "math.sub",
      "args": [
        "$n.recNextYear",
        "$n.recNYDiv400x400"
      ]
    },
    {
      "id": "recNYMod4Zero",
      "op": "logic.eq",
      "args": [
        "$n.recNYMod4",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "recNYMod100NonZero",
      "op": "logic.ne",
      "args": [
        "$n.recNYMod100",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "recNYMod400Zero",
      "op": "logic.eq",
      "args": [
        "$n.recNYMod400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "recNYRegLeap",
      "op": "logic.and",
      "args": [
        "$n.recNYMod4Zero",
        "$n.recNYMod100NonZero"
      ]
    },
    {
      "id": "recNextYearIsLeap",
      "op": "logic.or",
      "args": [
        "$n.recNYRegLeap",
        "$n.recNYMod400Zero"
      ]
    },
    {
      "id": "recMonthLe2",
      "op": "logic.lte",
      "args": [
        "$n.recMonth",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "recMonthGt2",
      "op": "logic.not",
      "args": [
        "$n.recMonthLe2"
      ]
    },
    {
      "id": "recIsFeb",
      "op": "logic.eq",
      "args": [
        "$n.recMonth",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "recIsDay29",
      "op": "logic.eq",
      "args": [
        "$n.recDay",
        {
          "int": "29"
        }
      ]
    },
    {
      "id": "recIsFeb29",
      "op": "logic.and",
      "args": [
        "$n.recIsFeb",
        "$n.recIsDay29"
      ]
    },
    {
      "id": "recNotFeb29",
      "op": "logic.not",
      "args": [
        "$n.recIsFeb29"
      ]
    },
    {
      "id": "recHasCurrFeb29",
      "op": "logic.and",
      "args": [
        "$n.recMonthLe2",
        "$n.recYearIsLeap",
        "$n.recNotFeb29"
      ]
    },
    {
      "id": "recHasNextFeb29",
      "op": "logic.and",
      "args": [
        "$n.recMonthGt2",
        "$n.recNextYearIsLeap"
      ]
    },
    {
      "id": "recSpanIncludesFeb29",
      "op": "logic.or",
      "args": [
        "$n.recHasCurrFeb29",
        "$n.recHasNextFeb29"
      ]
    },
    {
      "id": "tenantWindowDaysDelta",
      "op": "logic.if",
      "args": [
        "$n.recSpanIncludesFeb29",
        "$p.daysLeapYear",
        "$p.daysCommonYear"
      ]
    },
    {
      "id": "adjustedBalanceCents",
      "op": "math.sub",
      "args": [
        "$n.checkedBilledCents",
        "$n.checkedNonAllocCents"
      ]
    },
    {
      "id": "adjustedIsPositive",
      "op": "logic.gt",
      "args": [
        "$n.adjustedBalanceCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "shouldPreclude",
      "op": "logic.and",
      "args": [
        "$n.isLate",
        "$n.adjustedIsPositive"
      ]
    },
    {
      "id": "shouldPrecludeRaw",
      "op": "logic.and",
      "args": [
        "$n.isLateRaw",
        "$n.adjustedIsPositive"
      ]
    },
    {
      "id": "expiredClaimReductionCents",
      "op": "logic.if",
      "args": [
        "$n.shouldPreclude",
        "$n.adjustedBalanceCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "enforceableLandlordClaimCents",
      "op": "logic.if",
      "args": [
        "$n.shouldPreclude",
        {
          "int": "0"
        },
        "$n.adjustedBalanceCents"
      ]
    },
    {
      "id": "enforceableClaimRawCents",
      "op": "logic.if",
      "args": [
        "$n.shouldPrecludeRaw",
        {
          "int": "0"
        },
        "$n.adjustedBalanceCents"
      ]
    },
    {
      "id": "totalSavingsCents",
      "op": "math.sub",
      "args": [
        "$n.checkedBilledCents",
        "$n.enforceableLandlordClaimCents"
      ]
    }
  ],
  "outputs": [
    {
      "id": "checkedBilledCents",
      "ref": "$n.checkedBilledCents",
      "type": "money"
    },
    {
      "id": "checkedNonAllocCents",
      "ref": "$n.checkedNonAllocCents",
      "type": "money"
    },
    {
      "id": "periodTooLong",
      "ref": "$n.periodTooLong",
      "type": "boolean"
    },
    {
      "id": "rawDeadlineDaysDelta",
      "ref": "$n.rawDeadlineDaysDelta",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "rawDeadlineDow",
      "ref": "$n.rawDeadlineDow",
      "type": "integer"
    },
    {
      "id": "weekendShiftDays",
      "ref": "$n.weekendShiftDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "effectiveDeadlineDaysDelta",
      "ref": "$n.effectiveDeadlineDaysDelta",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "tenantWindowDaysDelta",
      "ref": "$n.tenantWindowDaysDelta",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "isLateRaw",
      "ref": "$n.isLateRaw",
      "type": "boolean"
    },
    {
      "id": "isLate",
      "ref": "$n.isLate",
      "type": "boolean"
    },
    {
      "id": "adjustedBalanceCents",
      "ref": "$n.adjustedBalanceCents",
      "type": "money"
    },
    {
      "id": "expiredClaimReductionCents",
      "ref": "$n.expiredClaimReductionCents",
      "type": "money"
    },
    {
      "id": "enforceableLandlordClaimCents",
      "ref": "$n.enforceableLandlordClaimCents",
      "type": "money"
    },
    {
      "id": "enforceableClaimRawCents",
      "ref": "$n.enforceableClaimRawCents",
      "type": "money"
    },
    {
      "id": "totalSavingsCents",
      "ref": "$n.totalSavingsCents",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "enforceableLandlordClaimCents",
          "checkedNonAllocCents",
          "expiredClaimReductionCents",
          "isLate"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "DE-NBK-CASE1-ON-TIME-300",
      "DE-NBK-CASE2-LATE-NACHZAHLUNG-PRECLUDED",
      "DE-NBK-CASE3-LATE-GUTHABEN-PRESERVED",
      "DE-NBK-CASE4-TENANT-OBJECTION-12M",
      "DE-NBK-CASE5-NON-ALLOCABLE-DEDUCTION",
      "DE-NBK-WEEKEND-193-BGB-SUN-SHIFT",
      "DE-NBK-LEAP-FEB29-2024-CLAMP",
      "DE-NBK-LATE-OVERDEDUCT-TURNS-GUTHABEN"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
