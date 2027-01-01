'use strict';

// Single-repo self-contained calculator-kit runtime & descriptor binding (R236 / R254 / R274).
const CalcKit = typeof CalculatorKit !== 'undefined'
  ? CalculatorKit
  : (typeof require === 'function' ? require('./calc-kit.js') : null);
const CalcDescriptor = typeof CalculatorDescriptor !== 'undefined'
  ? CalculatorDescriptor
  : (typeof require === 'function' ? require('./calc-descriptor.js') : null);

if (!CalcKit || !CalcDescriptor) {
  throw new Error('calculator-kit runtime or descriptor failed to load');
}

const LAW_META = Object.freeze({
  ...CalcDescriptor.LAW_META,
  region: 'DE',
  taxYear: 2026,
  effectiveFrom: '2026-01-01',
  reviewDue: '2027-01-15',
  authority: 'BMJ Germany — Gesetze im Internet (BGB § 556 & BetrKV)',
  officialUrl: 'https://www.gesetze-im-internet.de/bgb/__556.html'
});
const calcEngine = CalcKit.createCalculatorEngine(CalcDescriptor);

const el = id => document.getElementById(id);
const langStorageKey = 'de-nebenkosten-check.language';
const stateStorageKey = 'de-nebenkosten-check.state.v1';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let undoHandler = null;
let undoSnapshot = null;

function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
  toastUndo.hidden = true;
  undoHandler = null;
}

function showToast(message, options = {}) {
  if (!toast) return;
  const { durationMs = 1800, onUndo = null } = options;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  undoHandler = typeof onUndo === 'function' ? onUndo : null;
  toastUndo.hidden = !undoHandler;
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, undoHandler ? Math.max(durationMs, 4200) : durationMs);
}

toastUndo.onclick = () => {
  const fn = undoHandler;
  hideToast();
  if (fn) fn();
};

function defaultState() {
  return {
    schemaVersion: 1,
    periodStart: '2024-01-01',
    periodEnd: '2024-12-31',
    receivedDate: '',
    claimedBalance: '',
    items: [],
    tenantName: '',
    tenantAddress: '',
    landlordName: '',
    landlordAddress: '',
    propertyAddress: '',
    paidUnderReserve: true,
    letterCustomEdited: false
  };
}

let state = loadState();

function parseBalanceCentsStrict(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { status: 'missing', value: 0n };
  }
  return CalcKit.parseStrictInputNumber(String(raw), {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    signed: true,
    min: -10000000000n,
    max: 10000000000n
  });
}

function parseItemAmountCentsStrict(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { status: 'missing', value: null };
  }
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return { status: 'invalid', value: null };
    try {
      const minor = CalcKit.roundMajorNumberToMinorBigInt(raw, 2, 'HALF_UP');
      if (minor > 10000000000n) return { status: 'outOfRange', value: null };
      return { status: 'ok', value: minor };
    } catch {
      return { status: 'invalid', value: null };
    }
  }
  return CalcKit.parseStrictInputNumber(String(raw), {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    signed: false,
    min: 0n,
    max: 10000000000n
  });
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const isDate = v => typeof v === 'string' && (v === '' || CalcKit.parseStrictIsoDate(v).status === 'ok');
  if (isDate(raw.periodStart)) base.periodStart = raw.periodStart;
  if (isDate(raw.periodEnd)) base.periodEnd = raw.periodEnd;
  if (isDate(raw.receivedDate)) base.receivedDate = raw.receivedDate;
  if (typeof raw.claimedBalance === 'string' || typeof raw.claimedBalance === 'number') {
    const s = String(raw.claimedBalance).trim();
    if (s === '') base.claimedBalance = '';
    else if (parseBalanceCentsStrict(s).status === 'ok') base.claimedBalance = s;
  }
  if (Array.isArray(raw.items)) {
    base.items = raw.items
      .filter(it => it && typeof it === 'object' && typeof it.name === 'string' && parseItemAmountCentsStrict(it.amount).status === 'ok')
      .slice(0, 100)
      .map(it => {
        const cents = parseItemAmountCentsStrict(it.amount).value;
        return {
          id: String(it.id || Math.random().toString(36).slice(2, 10)),
          name: it.name.slice(0, 120),
          amount: Number(CalcKit.formatMinorToDecimalString(cents, 2, '.')),
          status: ['auto', 'non_transferable', 'check_required', 'transferable'].includes(it.status) ? it.status : 'auto'
        };
      });
  }
  for (const k of ['tenantName', 'tenantAddress', 'landlordName', 'landlordAddress', 'propertyAddress']) {
    if (typeof raw[k] === 'string') base[k] = raw[k].slice(0, 140);
  }
  if (typeof raw.paidUnderReserve === 'boolean') base.paidUnderReserve = raw.paidUnderReserve;
  return base;
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return defaultState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

function cloneState(src) {
  return { ...src, items: src.items.map(it => ({ ...it })) };
}

function hasActiveWork() {
  return state.items.length > 0 || Boolean(state.receivedDate) || Boolean(state.claimedBalance);
}

window.addEventListener('error', () => {
  showToast('Error encountered — use Reset if needed.', { durationMs: 3200 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error — local state preserved.', { durationMs: 3200 });
});

// Language handling (DE + EN)
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function tDict() {
  return messages[currentLang()] || messages.en;
}

function formatMsg(template, vars = {}) {
  let out = String(template || '');
  for (const [k, v] of Object.entries(vars)) out = out.replaceAll('{' + k + '}', String(v));
  return out;
}

// Pure UTC date helpers (exact round-trip validated via CalcKit.parseStrictIsoDate)
function parseDateParts(iso) {
  const res = CalcKit.parseStrictIsoDate(iso);
  if (res.status !== 'ok') return null;
  const v = res.value;
  return { y: v.year, m: v.month, d: v.day, ms: v.dayIndex * 86400_000, day: v.weekday };
}

function addMonthsIso(iso, months) {
  const p = parseDateParts(iso);
  if (!p) return null;
  const targetMonthIndex = (p.m - 1) + months;
  const lastDay = new Date(Date.UTC(p.y, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(p.d, lastDay);
  const dt = new Date(Date.UTC(p.y, targetMonthIndex, clampedDay));
  return dt.toISOString().slice(0, 10);
}

function addDaysIso(iso, days) {
  const p = parseDateParts(iso);
  if (!p) return null;
  return new Date(p.ms + days * 86400_000).toISOString().slice(0, 10);
}

function formatDeDate(iso) {
  const p = parseDateParts(iso);
  if (!p) return '—';
  return String(p.d).padStart(2, '0') + '.' + String(p.m).padStart(2, '0') + '.' + p.y;
}

function formatEurBigInt(centsBigInt) {
  return CalcKit.formatMinorCurrencyBigInt(centsBigInt, {
    digits: 2,
    decimal: ',',
    group: '.',
    symbol: '€',
    symbolPosition: 'suffix',
    space: ' '
  });
}

function formatEur(numOrCents) {
  if (typeof numOrCents === 'bigint') return formatEurBigInt(numOrCents);
  const n = Number.isFinite(numOrCents) ? numOrCents : 0;
  return formatEurBigInt(CalcKit.roundMajorNumberToMinorBigInt(n, 2, 'HALF_UP'));
}

function centsToNumber(cents) {
  return Number(CalcKit.formatMinorToDecimalString(cents, 2, '.'));
}

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Classify German utility cost positions against BetrKV & TKG
function classifyPosition(name, forcedStatus = 'auto', periodEnd = '') {
  const text = String(name || '').toLowerCase();
  if (forcedStatus === 'non_transferable') {
    return { effectiveStatus: 'non_transferable', reasonKey: 'reasonManualInvalid', paragraph: '§ 1 Abs. 2 BetrKV' };
  }
  if (forcedStatus === 'check_required') {
    return { effectiveStatus: 'check_required', reasonKey: 'reasonManualCheck', paragraph: '§ 2 BetrKV' };
  }
  if (forcedStatus === 'transferable') {
    return { effectiveStatus: 'transferable', reasonKey: 'reasonValid', paragraph: '§ 2 BetrKV' };
  }

  // Auto-detect
  if (/(verwaltung|hausverwaltung|kontoführung|bankgebühr|porto|büro|steuerberater|inkasso|\badmin\b|management fee|bank fee)/i.test(text)) {
    return { effectiveStatus: 'non_transferable', reasonKey: 'reasonAdmin', paragraph: '§ 1 Abs. 2 Nr. 1 BetrKV' };
  }
  if (/(reparatur|instandhaltung|instandsetzung|rücklage|sanierung|ersatzteil|störung|handwerker|rohrreinigung|schönheitsreparatur|repair|reserve)/i.test(text)) {
    return { effectiveStatus: 'non_transferable', reasonKey: 'reasonRepair', paragraph: '§ 1 Abs. 2 Nr. 2 BetrKV' };
  }
  if (/(leerstand|vacancy)/i.test(text)) {
    return { effectiveStatus: 'non_transferable', reasonKey: 'reasonVacancy', paragraph: 'BGH / § 556a BGB' };
  }
  if (/(rechtsschutz|mietausfall)/i.test(text)) {
    return { effectiveStatus: 'non_transferable', reasonKey: 'reasonInsurance', paragraph: '§ 2 Nr. 13 BetrKV' };
  }
  if (/(kabel|breitband|antenne|fernseh|cable|\btv\b)/i.test(text)) {
    const postTkg = !periodEnd || periodEnd >= '2024-07-01';
    return {
      effectiveStatus: postTkg ? 'non_transferable' : 'check_required',
      reasonKey: 'reasonCable',
      paragraph: '§ 2 Nr. 15 BetrKV / TKG'
    };
  }
  if (/(sonstige|divers|pauschal|misc|other)/i.test(text)) {
    return { effectiveStatus: 'check_required', reasonKey: 'reasonOther', paragraph: '§ 2 Nr. 17 BetrKV' };
  }
  if (/(hauswart|hausmeister|caretaker)/i.test(text)) {
    return { effectiveStatus: 'check_required', reasonKey: 'reasonCaretaker', paragraph: '§ 2 Nr. 14 BetrKV' };
  }
  if (/(rauchmelder|smoke)/i.test(text)) {
    return { effectiveStatus: 'check_required', reasonKey: 'reasonSmoke', paragraph: '§ 2 Nr. 17 BetrKV / BGH' };
  }
  if (/(grundsteuer|wasser|abwasser|niederschlag|heizung|warmwasser|aufzug|fahrstuhl|straßenreinigung|müll|abfall|gebäudereinigung|treppenhaus|winterdienst|schnee|garten|allgemeinstrom|beleuchtung|schornstein|versicherung|gebäudeversicherung|haftpflicht|property tax|water|heating|elevator|garbage|cleaning|insurance)/i.test(text)) {
    return { effectiveStatus: 'transferable', reasonKey: 'reasonValid', paragraph: '§ 2 BetrKV' };
  }
  return { effectiveStatus: 'check_required', reasonKey: 'autoDetectDefault', paragraph: '§ 2 BetrKV' };
}

function evaluateAudit() {
  const balanceInputNode = el('claimedBalance');
  const badBalanceInput = Boolean(balanceInputNode?.validity?.badInput);
  const parsedBalance = badBalanceInput
    ? { status: 'invalid', value: null }
    : parseBalanceCentsStrict(state.claimedBalance);
  const hasClaimed = state.claimedBalance !== '' && !badBalanceInput && parsedBalance.status === 'ok';
  const claimedCents = parsedBalance.status === 'ok' ? parsedBalance.value : 0n;

  const classifiedItems = state.items.map(it => {
    const parsedItem = parseItemAmountCentsStrict(it.amount);
    const amountCents = parsedItem.status === 'ok' ? parsedItem.value : 0n;
    return {
      ...it,
      amountCents,
      ...classifyPosition(it.name, it.status, state.periodEnd)
    };
  });

  const invalidItems = classifiedItems.filter(it => it.effectiveStatus === 'non_transferable');
  const checkItems = classifiedItems.filter(it => it.effectiveStatus === 'check_required');
  const invalidSumCents = invalidItems.reduce((acc, it) => acc + it.amountCents, 0n);
  const checkSumCents = checkItems.reduce((acc, it) => acc + it.amountCents, 0n);
  const nonAllocStr = CalcKit.formatMinorToDecimalString(invalidSumCents, 2, '.');
  const balanceStr = badBalanceInput
    ? 'invalid'
    : (state.claimedBalance === '' ? '0.00' : String(state.claimedBalance).trim());

  const startParsed = CalcKit.parseStrictIsoDate(state.periodStart);
  const endParsed = CalcKit.parseStrictIsoDate(state.periodEnd);
  const recParsed = CalcKit.parseStrictIsoDate(state.receivedDate);

  const periodInvalid = startParsed.status !== 'ok' || endParsed.status !== 'ok' ||
    startParsed.value.dayIndex > endParsed.value.dayIndex;
  const balanceInvalid = badBalanceInput || (state.claimedBalance !== '' && parsedBalance.status !== 'ok');
  const hasReceived = state.receivedDate !== '';
  const receivedInvalid = hasReceived && (
    recParsed.status !== 'ok' ||
    (endParsed.status === 'ok' && recParsed.value.dayIndex < endParsed.value.dayIndex)
  );

  // Full deterministic evaluation through the single-repo calculator-kit DAG engine.
  let engineResult = null;
  let periodTooLong = false;
  let rawDeadline = null;
  let effectiveDeadline = null;
  let weekendShifted = false;
  let isLate = false;
  let tenantDeadline = null;
  let tenantWindowOpen = null;
  let adjustedBeforeExpiryCents = claimedCents - invalidSumCents;
  let expiredClaimReductionCents = 0n;
  let adjustedBalanceCents = adjustedBeforeExpiryCents;
  let actionsAllowed = false;
  let errorField = null;
  let snapshot = null;

  if (periodInvalid) {
    actionsAllowed = false;
    errorField = 'periodStartDate';
  } else if (balanceInvalid) {
    actionsAllowed = false;
    errorField = 'billedBalanceEur';
  } else if (receivedInvalid) {
    actionsAllowed = false;
    errorField = 'statementReceivedDate';
  } else if (hasReceived) {
    engineResult = calcEngine.evaluate({
      periodStartDate: state.periodStart,
      periodEndDate: state.periodEnd,
      statementReceivedDate: state.receivedDate,
      billedBalanceEur: balanceStr,
      nonAllocableCostsBilledEur: nonAllocStr
    }, {
      evaluationDate: LAW_META.effectiveFrom
    });
    actionsAllowed = engineResult.actionsAllowed;
    errorField = engineResult.errorField;
    snapshot = engineResult.snapshot;
    if (engineResult.actionsAllowed && snapshot) {
      const o = snapshot.outputs;
      periodTooLong = Boolean(o.periodTooLong);
      rawDeadline = addDaysIso(state.periodEnd, Number(o.rawDeadlineDaysDelta));
      effectiveDeadline = addDaysIso(state.periodEnd, Number(o.effectiveDeadlineDaysDelta));
      weekendShifted = Number(o.weekendShiftDays) > 0;
      isLate = Boolean(o.isLate);
      tenantDeadline = addDaysIso(state.receivedDate, Number(o.tenantWindowDaysDelta));
      const todayParts = parseDateParts(todayIso());
      const tdlParts = parseDateParts(tenantDeadline);
      tenantWindowOpen = (todayParts && tdlParts) ? todayParts.ms <= tdlParts.ms : null;
      adjustedBeforeExpiryCents = o.adjustedBalanceCents;
      expiredClaimReductionCents = o.expiredClaimReductionCents;
      adjustedBalanceCents = o.enforceableLandlordClaimCents;
    }
  } else {
    // Missing receipt date (DE-NEBENKOSTEN-CHECK-P1-002):
    // NEVER infer on-time delivery! Evaluate period span only via engine when a probe receipt date is omitted.
    const periodSpan = CalcKit.computeCompletedTenure(state.periodStart, state.periodEnd, { feb29Policy: 'feb28' });
    if (periodSpan.status === 'ok') {
      const t = periodSpan.value;
      periodTooLong = t.fullMonths > 12n || (t.fullMonths === 12n && t.remDays > 0n);
    }
    rawDeadline = addMonthsIso(state.periodEnd, 12);
    const dlParts = parseDateParts(rawDeadline);
    if (dlParts?.day === 6) {
      effectiveDeadline = addDaysIso(rawDeadline, 2);
      weekendShifted = true;
    } else if (dlParts?.day === 0) {
      effectiveDeadline = addDaysIso(rawDeadline, 1);
      weekendShifted = true;
    } else {
      effectiveDeadline = rawDeadline;
    }
    isLate = false;
    expiredClaimReductionCents = 0n;
    adjustedBalanceCents = claimedCents - invalidSumCents;
    actionsAllowed = true;
  }

  return {
    hasClaimed,
    hasReceived,
    periodInvalid,
    balanceInvalid,
    receivedInvalid,
    actionsAllowed,
    errorField,
    snapshot,
    claimedCents,
    invalidSumCents,
    checkSumCents,
    adjustedBeforeExpiryCents,
    expiredClaimReductionCents,
    adjustedBalanceCents,
    claimedNum: centsToNumber(claimedCents),
    periodTooLong,
    rawDeadline,
    effectiveDeadline,
    weekendShifted,
    isLate,
    tenantDeadline,
    tenantWindowOpen,
    classifiedItems,
    invalidItems,
    checkItems,
    invalidSum: centsToNumber(invalidSumCents),
    checkSum: centsToNumber(checkSumCents),
    expiredClaimReduction: centsToNumber(expiredClaimReductionCents),
    adjustedBalance: centsToNumber(adjustedBalanceCents)
  };
}

function buildWiderspruchLetter(audit) {
  if (!audit.actionsAllowed) return '';
  const periodLabel = (state.periodStart && state.periodEnd)
    ? `${formatDeDate(state.periodStart)} bis ${formatDeDate(state.periodEnd)}`
    : '[Abrechnungszeitraum]';
  const receivedLabel = state.receivedDate ? formatDeDate(state.receivedDate) : '[Zugangsdatum]';
  const tenantName = state.tenantName.trim() || '[Ihr Vor- und Nachname]';
  const tenantAddr = state.tenantAddress.trim() || '[Ihre Anschrift]';
  const landlordName = state.landlordName.trim() || '[Name Vermieter / Hausverwaltung]';
  const landlordAddr = state.landlordAddress.trim() || '[Anschrift Vermieter / Hausverwaltung]';
  const propAddr = state.propertyAddress.trim() || tenantAddr;

  const lines = [];
  lines.push(`${tenantName}\n${tenantAddr}`);
  lines.push('');
  lines.push(`${landlordName}\n${landlordAddr}`);
  lines.push('');
  lines.push(`Datum: ${formatDeDate(todayIso())}`);
  lines.push('');
  lines.push(`Betreff: Widerspruch gegen die Betriebskostenabrechnung für den Zeitraum ${periodLabel}`);
  lines.push(`Mietobjekt: ${propAddr}`);
  lines.push('');
  lines.push('Sehr geehrte Damen und Herren,');
  lines.push('');
  lines.push(`gegen Ihre am ${receivedLabel} zugegangene Betriebskostenabrechnung für den Zeitraum ${periodLabel} lege ich hiermit form- und fristgerecht Widerspruch ein (§ 556 Abs. 3 Satz 5 BGB).`);

  if (audit.hasReceived && audit.isLate && audit.claimedCents > 0n) {
    lines.push('');
    lines.push('1. Verfristung der Nachforderung (§ 556 Abs. 3 Satz 2–3 BGB):');
    lines.push(`Die gesetzliche Abrechnungsfrist von 12 Monaten nach Ende des Abrechnungszeitraums endete am ${formatDeDate(audit.effectiveDeadline)}. Da die Abrechnung erst am ${receivedLabel} zuging, ist die Geltendmachung der Nachforderung von ${formatEurBigInt(audit.claimedCents)} gemäß § 556 Abs. 3 Satz 3 BGB ausgeschlossen.`);
  }

  if (audit.periodTooLong) {
    lines.push('');
    lines.push('• Abrechnungszeitraum (§ 556 Abs. 3 Satz 1 BGB): Der angesetzte Zeitraum überschreitet die gesetzliche Höchstdauer von 12 Monaten.');
  }

  if (audit.invalidItems.length > 0) {
    const showPrecludedFirst = audit.hasReceived && audit.isLate && audit.claimedCents > 0n;
    lines.push('');
    lines.push(`${showPrecludedFirst ? '2.' : '1.'} Nicht umlagefähige Kostenpositionen (§ 1 Abs. 2, § 2 BetrKV):`);
    lines.push('Folgende in der Abrechnung enthaltene Positionen sind gesetzlich nicht auf Mieter umlagefähig und sind herauszurechnen:');
    for (const it of audit.invalidItems) {
      lines.push(`- ${it.name}: ${formatEurBigInt(it.amountCents)} (${it.paragraph})`);
    }
    lines.push(`Summe der unzulässigen Positionen: ${formatEurBigInt(audit.invalidSumCents)}`);
  }

  if (audit.checkItems.length > 0) {
    lines.push('');
    lines.push('Weiterhin bitte ich um Nachweis und Erläuterung der Umlagefähigkeit bzw. mietvertraglichen Vereinbarung für folgende Positionen:');
    for (const it of audit.checkItems) {
      lines.push(`- ${it.name}: ${formatEurBigInt(it.amountCents)} (${it.paragraph})`);
    }
  }

  lines.push('');
  lines.push('Zur Überprüfung der Abrechnung mache ich hiermit mein Recht auf Belegeinsicht gemäß § 259 BGB geltend. Bitte übersenden Sie mir Kopien der zugrunde liegenden Rechnungen und Verteilerschlüssel oder nennen Sie mir einen Termin zur Einsichtnahme.');

  if (audit.hasClaimed) {
    lines.push('');
    lines.push(`Nach vorläufiger Prüfung ergibt sich ein bereinigter Betrag von ${formatEurBigInt(audit.adjustedBalanceCents)}.`);
  }

  if (state.paidUnderReserve) {
    lines.push('');
    lines.push('Sofern eine Zahlung auf die geltend gemachte Forderung erfolgt ist oder noch erfolgt, geschieht dies ausdrücklich unter dem Vorbehalt der Rückforderung nach Klärung der Einwendungen (§ 812 BGB).');
  }

  lines.push('');
  lines.push('Bitte bestätigen Sie mir den Eingang dieses Widerspruchs sowie eine korrigierte Abrechnung schriftlich innerhalb von 14 Tagen.');
  lines.push('');
  lines.push('Mit freundlichen Grüßen');
  lines.push('');
  lines.push(tenantName);

  return lines.join('\n');
}

function updateReviewBanner(t) {
  const banner = el('lawReviewBanner');
  if (!banner) return;
  const status = CalcKit.checkLawReviewDue(LAW_META);
  if (status.due) {
    banner.textContent = formatMsg(t.lawReviewNotice, {
      taxYear: LAW_META.taxYear,
      reviewDue: LAW_META.reviewDue
    });
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.textContent = '';
  }
}

function applySuspensionState(audit, t) {
  const pWarn = el('periodWarning');
  const rWarn = el('receivedWarning');
  const bWarn = el('balanceWarning');
  if (pWarn) {
    pWarn.hidden = !audit.periodInvalid;
    pWarn.textContent = audit.periodInvalid ? t.periodInvertedWarning : '';
  }
  if (rWarn) {
    rWarn.hidden = !audit.receivedInvalid;
    rWarn.textContent = audit.receivedInvalid ? t.receivedBeforeEndWarning : '';
  }
  if (bWarn) {
    bWarn.hidden = !audit.balanceInvalid;
    bWarn.textContent = audit.balanceInvalid ? t.invalidBalanceWarning : '';
  }

  const pStartEl = el('periodStart');
  const pEndEl = el('periodEnd');
  const recEl = el('receivedDate');
  const balEl = el('claimedBalance');
  pStartEl?.setAttribute('aria-invalid', String(audit.periodInvalid));
  pEndEl?.setAttribute('aria-invalid', String(audit.periodInvalid));
  recEl?.setAttribute('aria-invalid', String(audit.receivedInvalid));
  balEl?.setAttribute('aria-invalid', String(audit.balanceInvalid));

  const suspended = !audit.actionsAllowed;
  for (const id of ['copyLetter', 'downloadLetter', 'shareSummary']) {
    const btn = el(id);
    if (btn) btn.disabled = suspended;
  }
}

function renderAll() {
  const t = tDict();
  updateReviewBanner(t);
  const audit = evaluateAudit();

  // Sync inputs if needed without disrupting active focus
  const syncInput = (id, val) => {
    const node = el(id);
    if (!node) return;
    if (document.activeElement !== node && node.value !== val) node.value = val;
  };
  syncInput('periodStart', state.periodStart);
  syncInput('periodEnd', state.periodEnd);
  syncInput('receivedDate', state.receivedDate);
  if (!el('claimedBalance')?.validity?.badInput) {
    syncInput('claimedBalance', state.claimedBalance);
  }
  syncInput('tenantName', state.tenantName);
  syncInput('tenantAddress', state.tenantAddress);
  syncInput('landlordName', state.landlordName);
  syncInput('landlordAddress', state.landlordAddress);
  syncInput('propertyAddress', state.propertyAddress);
  el('paidUnderReserve').checked = Boolean(state.paidUnderReserve);

  applySuspensionState(audit, t);

  // Deadline quick hint
  const dh = el('deadlineQuickHint');
  dh.className = 'inline-notice';
  if (audit.periodInvalid) {
    dh.textContent = t.periodInvertedWarning;
    dh.classList.add('is-late');
  } else if (audit.receivedInvalid) {
    dh.textContent = t.receivedBeforeEndWarning;
    dh.classList.add('is-late');
  } else if (!state.periodEnd) {
    dh.textContent = t.deadlineHintEmpty;
  } else if (audit.periodTooLong) {
    dh.textContent = t.periodTooLongHint;
    dh.classList.add('is-warn');
  } else if (!audit.hasReceived) {
    dh.textContent = t.deadlineHintEmpty;
  } else if (audit.isLate) {
    dh.textContent = formatMsg(t.deadlineHintLate, {
      deadline: formatDeDate(audit.effectiveDeadline),
      received: formatDeDate(state.receivedDate)
    });
    dh.classList.add('is-late');
  } else {
    let msg = formatMsg(t.deadlineHintOk, {
      deadline: formatDeDate(audit.effectiveDeadline),
      tenantDeadline: formatDeDate(audit.tenantDeadline)
    });
    if (audit.weekendShifted) {
      msg += ' ' + formatMsg(t.deadlineHintHoliday, {
        raw: formatDeDate(audit.rawDeadline),
        deadline: formatDeDate(audit.effectiveDeadline)
      });
    }
    dh.textContent = msg;
    dh.classList.add('is-ok');
  }

  // Auto-classify hint for current item input
  const previewName = el('itemName').value.trim();
  const previewStatus = el('itemStatus').value;
  const hintBox = el('autoClassifyHint');
  if (previewName) {
    const cls = classifyPosition(previewName, previewStatus, state.periodEnd);
    hintBox.textContent = `${t.autoDetectPrefix} ${cls.paragraph} — ${t[cls.reasonKey]}`;
  } else {
    hintBox.textContent = '';
  }

  // Items list
  const list = el('itemsList');
  const empty = el('itemsEmpty');
  empty.hidden = audit.classifiedItems.length > 0;
  list.replaceChildren();
  for (const item of audit.classifiedItems) {
    const li = document.createElement('li');
    li.className = 'item-row';

    const info = document.createElement('div');
    info.className = 'item-info';

    const titleLine = document.createElement('div');
    titleLine.className = 'item-title-line';

    const title = document.createElement('span');
    title.className = 'item-title';
    title.textContent = item.name;

    const badge = document.createElement('span');
    badge.className = 'status-badge ' + (
      item.effectiveStatus === 'non_transferable' ? 'invalid' :
      item.effectiveStatus === 'check_required' ? 'check' : 'valid'
    );
    badge.textContent = item.effectiveStatus === 'non_transferable' ? t.badgeInvalid :
      item.effectiveStatus === 'check_required' ? t.badgeCheck : t.badgeValid;

    titleLine.append(title, badge);

    const reason = document.createElement('span');
    reason.className = 'item-reason';
    reason.textContent = t[item.reasonKey];
    info.append(titleLine, reason);

    const amt = document.createElement('span');
    amt.className = 'item-amount';
    amt.dir = 'ltr';
    amt.textContent = formatEurBigInt(item.amountCents);

    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'item-remove';
    rm.setAttribute('aria-label', `${t.removeItemLabel}: ${item.name}`);
    rm.textContent = '×';
    rm.onclick = () => {
      undoSnapshot = cloneState(state);
      state.items = state.items.filter(x => x.id !== item.id);
      saveState();
      renderAll();
      showToast(t.itemRemoved, {
        onUndo: () => {
          if (!undoSnapshot) return;
          state = undoSnapshot;
          undoSnapshot = null;
          saveState();
          renderAll();
          showToast(tDict().restored);
        }
      });
    };

    li.append(info, amt, rm);
    list.append(li);
  }

  // Ledger & Verdict (retract derived outputs when invalid!)
  const vBadge = el('verdictBadge');
  const vText = el('verdictText');
  const fList = el('findingsList');
  fList.replaceChildren();

  if (!audit.actionsAllowed) {
    el('sumClaimed').textContent = audit.balanceInvalid ? '—' : formatEurBigInt(audit.claimedCents);
    el('sumInvalid').textContent = audit.invalidSumCents > 0n ? '−' + formatEurBigInt(audit.invalidSumCents) : formatEurBigInt(0n);
    el('sumExpired').textContent = '—';
    el('sumAdjusted').textContent = '—';
    vBadge.className = 'status-badge invalid';
    vBadge.textContent = t.badgeInvalid;
    vText.textContent = audit.periodInvalid
      ? t.periodInvertedWarning
      : (audit.receivedInvalid ? t.receivedBeforeEndWarning : t.invalidBalanceWarning);
    if (!state.letterCustomEdited) {
      el('letterPreview').value = '';
    }
    return;
  }

  el('sumClaimed').textContent = formatEurBigInt(audit.claimedCents);
  el('sumInvalid').textContent = audit.invalidSumCents > 0n ? '−' + formatEurBigInt(audit.invalidSumCents) : formatEurBigInt(0n);
  el('sumExpired').textContent = audit.expiredClaimReductionCents > 0n ? '−' + formatEurBigInt(audit.expiredClaimReductionCents) : formatEurBigInt(0n);
  el('sumAdjusted').textContent = formatEurBigInt(audit.adjustedBalanceCents);

  vBadge.className = 'status-badge';
  if (audit.hasReceived && audit.isLate && audit.claimedCents > 0n) {
    vBadge.classList.add('invalid');
    vBadge.textContent = t.badgeInvalid;
    vText.textContent = t.verdictLate;
  } else if (audit.invalidItems.length > 0) {
    vBadge.classList.add('invalid');
    vBadge.textContent = t.badgeInvalid;
    vText.textContent = t.verdictIssues;
  } else if (audit.checkItems.length > 0 || audit.periodTooLong) {
    vBadge.classList.add('check');
    vBadge.textContent = t.badgeCheck;
    vText.textContent = t.verdictCheck;
  } else if (audit.hasReceived || state.items.length > 0 || audit.hasClaimed) {
    vBadge.classList.add('valid');
    vBadge.textContent = t.badgeValid;
    vText.textContent = t.verdictOk;
  } else {
    vBadge.classList.add('neutral');
    vBadge.textContent = '—';
    vText.textContent = t.verdictNeutral;
  }

  // Findings bullets
  const findings = [];
  if (audit.periodTooLong) {
    findings.push({ cls: 'finding-warn', text: t.findingPeriodLong });
  }
  if (audit.hasReceived && audit.isLate) {
    if (audit.claimedCents > 0n && audit.adjustedBeforeExpiryCents >= 0n) {
      findings.push({
        cls: 'finding-danger',
        text: formatMsg(t.findingLateNachforderung, {
          received: formatDeDate(state.receivedDate),
          deadline: formatDeDate(audit.effectiveDeadline),
          amount: formatEurBigInt(audit.expiredClaimReductionCents > 0n ? audit.expiredClaimReductionCents : audit.claimedCents)
        })
      });
    } else if (audit.adjustedBeforeExpiryCents < 0n) {
      findings.push({
        cls: 'finding-ok',
        text: formatMsg(t.findingLateCredit, {
          deadline: formatDeDate(audit.effectiveDeadline),
          amount: formatEurBigInt(-audit.adjustedBeforeExpiryCents)
        })
      });
    }
  }
  if (audit.invalidItems.length > 0) {
    findings.push({
      cls: 'finding-danger',
      text: formatMsg(t.findingInvalidSum, { count: audit.invalidItems.length, amount: formatEurBigInt(audit.invalidSumCents) })
    });
  }
  if (audit.checkItems.length > 0) {
    findings.push({
      cls: 'finding-warn',
      text: formatMsg(t.findingCheckSum, { count: audit.checkItems.length, amount: formatEurBigInt(audit.checkSumCents) })
    });
  }
  if (audit.tenantDeadline) {
    findings.push({
      cls: audit.tenantWindowOpen ? 'finding-ok' : 'finding-warn',
      text: formatMsg(audit.tenantWindowOpen ? t.findingTenantOpen : t.findingTenantClosed, {
        received: formatDeDate(state.receivedDate),
        tenantDeadline: formatDeDate(audit.tenantDeadline)
      })
    });
  }
  if (!findings.length) {
    findings.push({
      cls: (audit.hasReceived || state.items.length || audit.hasClaimed) ? 'finding-ok' : '',
      text: (audit.hasReceived || state.items.length || audit.hasClaimed) ? t.findingNoIssues : t.findingsEmpty
    });
  }
  for (const f of findings) {
    const li = document.createElement('li');
    if (f.cls) li.className = f.cls;
    li.textContent = f.text;
    fList.append(li);
  }

  // Widerspruch letter draft (always updated unless user manually edits the textarea directly in-session)
  if (!state.letterCustomEdited) {
    el('letterPreview').value = buildWiderspruchLetter(audit);
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appName;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';

  el('language').setAttribute('aria-label', t.language);
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);
  el('itemName').setAttribute('placeholder', t.itemNamePlaceholder);

  for (const node of document.querySelectorAll('[data-text]')) {
    if (Object.hasOwn(t, node.dataset.text)) node.textContent = t[node.dataset.text];
  }
  for (const node of document.querySelectorAll('[data-html]')) {
    if (Object.hasOwn(t, node.dataset.html)) node.innerHTML = t[node.dataset.html];
  }

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'de-nebenkosten-check', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  renderAll();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
document.addEventListener('keydown', e => {
  if (e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !dialog.open) {
    dialog.showModal();
  }
});

// Form bindings
const bindTextState = (id, key) => {
  el(id).addEventListener('input', e => {
    state[key] = e.target.value;
    state.letterCustomEdited = false;
    saveState();
    renderAll();
  });
};

bindTextState('periodStart', 'periodStart');
bindTextState('periodEnd', 'periodEnd');
bindTextState('receivedDate', 'receivedDate');
bindTextState('claimedBalance', 'claimedBalance');
bindTextState('tenantName', 'tenantName');
bindTextState('tenantAddress', 'tenantAddress');
bindTextState('landlordName', 'landlordName');
bindTextState('landlordAddress', 'landlordAddress');
bindTextState('propertyAddress', 'propertyAddress');

el('paidUnderReserve').addEventListener('change', e => {
  state.paidUnderReserve = e.target.checked;
  state.letterCustomEdited = false;
  saveState();
  renderAll();
});

el('letterPreview').addEventListener('input', () => {
  state.letterCustomEdited = true;
});

el('itemName').addEventListener('input', renderAll);
el('itemStatus').addEventListener('change', renderAll);

function addLineItem(name, amount, status) {
  const cleanName = String(name || '').trim().slice(0, 120);
  const parsed = parseItemAmountCentsStrict(amount);
  const t = tDict();
  if (!cleanName || parsed.status !== 'ok') {
    showToast(t.invalidItem);
    return false;
  }
  state.items.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: cleanName,
    amount: Number(CalcKit.formatMinorToDecimalString(parsed.value, 2, '.')),
    status: status || 'auto'
  });
  state.letterCustomEdited = false;
  saveState();
  renderAll();
  showToast(t.itemAdded);
  return true;
}

el('addItem').onclick = () => {
  const ok = addLineItem(el('itemName').value, el('itemAmount').value, el('itemStatus').value);
  if (ok) {
    el('itemName').value = '';
    el('itemAmount').value = '';
    el('itemStatus').value = 'auto';
    renderAll();
  }
};

el('itemName').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    el('addItem').click();
  }
});

// Quick-add common flagged chips
const chipConfigs = [
  ['chipAdmin', 'presetAdmin', 145, 'non_transferable'],
  ['chipRepair', 'presetRepair', 220, 'non_transferable'],
  ['chipReserve', 'presetReserve', 180, 'non_transferable'],
  ['chipOther', 'presetOther', 75, 'check_required'],
  ['chipCable', 'presetCable', 110, 'auto']
];
for (const [id, nameKey, defaultAmt, status] of chipConfigs) {
  el(id).onclick = () => {
    const t = tDict();
    const typedRaw = el('itemAmount').value;
    const typedParsed = parseItemAmountCentsStrict(typedRaw);
    const amt = typedParsed.status === 'ok' ? typedRaw : String(defaultAmt);
    addLineItem(t[nameKey], amt, status);
  };
}

// Sample & Reset (R099 Undo)
el('loadSample').onclick = () => {
  state = {
    schemaVersion: 1,
    periodStart: '2024-01-01',
    periodEnd: '2024-12-31',
    receivedDate: '2026-02-10',
    claimedBalance: '485.00',
    items: [
      { id: 's1', name: 'Grundsteuer & Wasser (§ 2 BetrKV)', amount: 640.00, status: 'auto' },
      { id: 's2', name: 'Hausverwaltung / Verwaltungskosten', amount: 185.00, status: 'auto' },
      { id: 's3', name: 'Heizungsreparatur & Ersatzteile', amount: 240.00, status: 'auto' },
      { id: 's4', name: 'Kabel-TV / Breitband (ab 07/2024)', amount: 60.00, status: 'auto' }
    ],
    tenantName: '',
    tenantAddress: '',
    landlordName: '',
    landlordAddress: '',
    propertyAddress: '',
    paidUnderReserve: true,
    letterCustomEdited: false
  };
  saveState();
  renderAll();
  showToast(tDict().sampleLoaded);
};

el('reset').onclick = () => {
  undoSnapshot = cloneState(state);
  state = defaultState();
  clearCopyFallback();
  saveState();
  renderAll();
  showToast(tDict().resetDone, {
    durationMs: 4500,
    onUndo: () => {
      if (!undoSnapshot) return;
      state = undoSnapshot;
      undoSnapshot = null;
      saveState();
      renderAll();
      showToast(tDict().restored);
    }
  });
};

// Copy with read-only selectable fallback (POCKET-OMR-P1-001), Download .txt, and Non-PII Share (R053 + R102)
function clearCopyFallback() {
  const box = el('copyFallbackBox');
  const ta = el('copyFallbackText');
  if (ta) ta.value = '';
  if (box) box.hidden = true;
}

const copyFallbackClose = el('copyFallbackClose');
if (copyFallbackClose) copyFallbackClose.onclick = clearCopyFallback;

function showCopyFallback(text) {
  const box = el('copyFallbackBox');
  const ta = el('copyFallbackText');
  if (!box || !ta) return;
  ta.value = String(text ?? '');
  box.hidden = false;
  ta.focus?.();
  ta.select?.();
}

function fallbackCopyText(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let copied = false;
  try { copied = document.execCommand('copy'); } catch { copied = false; }
  ta.remove();
  return copied;
}

async function copyToClipboard(text, successMsg) {
  const t = tDict();
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      clearCopyFallback();
      showToast(successMsg);
      return true;
    } catch {}
  }
  if (fallbackCopyText(text)) {
    clearCopyFallback();
    showToast(successMsg);
    return true;
  }
  showCopyFallback(text);
  showToast(t.copyFailed);
  return false;
}

el('copyLetter').onclick = () => {
  const audit = evaluateAudit();
  if (!audit.actionsAllowed) return;
  copyToClipboard(el('letterPreview').value, tDict().letterCopied);
};

el('downloadLetter').onclick = () => {
  const audit = evaluateAudit();
  if (!audit.actionsAllowed) return;
  const content = el('letterPreview').value;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.download = `Widerspruch-Nebenkosten-${state.periodEnd || 'entwurf'}.txt`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

el('shareSummary').onclick = async () => {
  const t = tDict();
  const audit = evaluateAudit();
  if (!audit.actionsAllowed) return;
  const parts = [];
  if (audit.hasReceived && audit.isLate && audit.adjustedBeforeExpiryCents > 0n) {
    parts.push(`${t.verdictLate} (${formatEurBigInt(audit.expiredClaimReductionCents)})`);
  }
  if (audit.invalidItems.length > 0) {
    parts.push(`${audit.invalidItems.length}× BetrKV (${formatEurBigInt(audit.invalidSumCents)})`);
  }
  if (!parts.length) {
    parts.push(`${t.ledgerAdjusted}: ${formatEurBigInt(audit.adjustedBalanceCents)}`);
  }
  const summaryText = formatMsg(t.shareText, { summary: parts.join(' · ') });
  const shareUrl = 'https://peterkuo.github.io/de-nebenkosten-check/';

  if (navigator.share) {
    try {
      await navigator.share({ title: t.appName, text: summaryText, url: shareUrl });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  await copyToClipboard(`${summaryText}\n${shareUrl}`, t.shareCopied);
};

translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  const L = {en:'Share this app','zh-TW':'分享這個 App','zh-CN':'分享这个 App',ja:'このアプリを共有',ko:'이 앱 공유하기',es:'Compartir esta app',pt:'Compartilhar este app',fr:'Partager cette app',de:'Diese App teilen',it:'Condividi questa app',ru:'Поделиться приложением',tr:'Bu uygulamayı paylaş',ar:'شارك هذا التطبيق',hi:'यह ऐप शेयर करें',bn:'এই অ্যাপটি শেয়ার করুন',id:'Bagikan aplikasi ini',vi:'Chia sẻ ứng dụng này',th:'แชร์แอปนี้',da:'Del denne app',fi:'Jaa tämä sovellus',nl:'Deel deze app',no:'Del denne appen',nb:'Del denne appen',pl:'Udostępnij tę aplikację',sv:'Dela den här appen',ms:'Kongsi aplikasi ini',tl:'Ibahagi ang app na ito',fil:'Ibahagi ang app na ito'};
  const syncLabel = () => {
    const lang = (document.documentElement.lang || 'en').trim();
    b.textContent = L[lang] || L[lang.split('-')[0]] || L.en;
  };
  syncLabel();
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(syncLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
