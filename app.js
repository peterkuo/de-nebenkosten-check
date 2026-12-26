'use strict';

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

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const isDate = v => typeof v === 'string' && (/^\d{4}-\d{2}-\d{2}$/.test(v) || v === '');
  if (isDate(raw.periodStart)) base.periodStart = raw.periodStart;
  if (isDate(raw.periodEnd)) base.periodEnd = raw.periodEnd;
  if (isDate(raw.receivedDate)) base.receivedDate = raw.receivedDate;
  if (typeof raw.claimedBalance === 'string' || typeof raw.claimedBalance === 'number') {
    const s = String(raw.claimedBalance).trim();
    if (s === '' || Number.isFinite(Number(s))) base.claimedBalance = s;
  }
  if (Array.isArray(raw.items)) {
    base.items = raw.items
      .filter(it => it && typeof it === 'object' && typeof it.name === 'string' && Number.isFinite(Number(it.amount)) && Number(it.amount) >= 0)
      .slice(0, 100)
      .map(it => ({
        id: String(it.id || Math.random().toString(36).slice(2, 10)),
        name: it.name.slice(0, 120),
        amount: Math.round(Number(it.amount) * 100) / 100,
        status: ['auto', 'non_transferable', 'check_required', 'transferable'].includes(it.status) ? it.status : 'auto'
      }));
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

// Pure date math (UTC date components to avoid timezone shifts)
function parseDateParts(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return { y, m, d, ms: dt.getTime(), day: dt.getUTCDay() };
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

function formatEur(num) {
  const n = Number.isFinite(num) ? num : 0;
  return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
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
  const claimedNum = state.claimedBalance === '' ? 0 : Number(state.claimedBalance);
  const hasClaimed = state.claimedBalance !== '' && Number.isFinite(claimedNum);

  const startParts = parseDateParts(state.periodStart);
  const endParts = parseDateParts(state.periodEnd);
  const recParts = parseDateParts(state.receivedDate);

  let periodTooLong = false;
  if (startParts && endParts) {
    const maxEnd = addMonthsIso(state.periodStart, 12);
    if (endParts.ms > parseDateParts(maxEnd).ms) periodTooLong = true;
  }

  let rawDeadline = null;
  let effectiveDeadline = null;
  let weekendShifted = false;
  let isLate = false;
  let tenantDeadline = null;
  let tenantWindowOpen = null;

  if (endParts) {
    rawDeadline = addMonthsIso(state.periodEnd, 12);
    const dlParts = parseDateParts(rawDeadline);
    if (dlParts.day === 6) {
      effectiveDeadline = addDaysIso(rawDeadline, 2);
      weekendShifted = true;
    } else if (dlParts.day === 0) {
      effectiveDeadline = addDaysIso(rawDeadline, 1);
      weekendShifted = true;
    } else {
      effectiveDeadline = rawDeadline;
    }
    if (recParts) {
      isLate = recParts.ms > parseDateParts(effectiveDeadline).ms;
    }
  }

  if (recParts) {
    tenantDeadline = addMonthsIso(state.receivedDate, 12);
    const todayMs = parseDateParts(todayIso()).ms;
    tenantWindowOpen = todayMs <= parseDateParts(tenantDeadline).ms;
  }

  const classifiedItems = state.items.map(it => ({
    ...it,
    ...classifyPosition(it.name, it.status, state.periodEnd)
  }));

  const invalidItems = classifiedItems.filter(it => it.effectiveStatus === 'non_transferable');
  const checkItems = classifiedItems.filter(it => it.effectiveStatus === 'check_required');
  const invalidSum = Math.round(invalidItems.reduce((acc, it) => acc + it.amount, 0) * 100) / 100;
  const checkSum = Math.round(checkItems.reduce((acc, it) => acc + it.amount, 0) * 100) / 100;

  let expiredClaimReduction = 0;
  if (isLate && claimedNum > 0) {
    expiredClaimReduction = claimedNum;
  }

  let adjustedBalance = claimedNum;
  if (isLate && claimedNum > 0) {
    adjustedBalance = 0;
  } else {
    adjustedBalance = Math.round((claimedNum - invalidSum) * 100) / 100;
  }

  return {
    hasClaimed,
    claimedNum,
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
    invalidSum,
    checkSum,
    expiredClaimReduction,
    adjustedBalance
  };
}

function buildWiderspruchLetter(audit) {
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

  if (audit.isLate && audit.claimedNum > 0) {
    lines.push('');
    lines.push(`1. Verfristung der Nachforderung (§ 556 Abs. 3 Satz 2–3 BGB):`);
    lines.push(`Die gesetzliche Abrechnungsfrist von 12 Monaten nach Ende des Abrechnungszeitraums endete am ${formatDeDate(audit.effectiveDeadline)}. Da die Abrechnung erst am ${receivedLabel} zuging, ist die Geltendmachung der Nachforderung von ${formatEur(audit.claimedNum)} gemäß § 556 Abs. 3 Satz 3 BGB ausgeschlossen.`);
  }

  if (audit.periodTooLong) {
    lines.push('');
    lines.push('• Abrechnungszeitraum (§ 556 Abs. 3 Satz 1 BGB): Der angesetzte Zeitraum überschreitet die gesetzliche Höchstdauer von 12 Monaten.');
  }

  if (audit.invalidItems.length > 0) {
    lines.push('');
    lines.push(`${audit.isLate && audit.claimedNum > 0 ? '2.' : '1.'} Nicht umlagefähige Kostenpositionen (§ 1 Abs. 2, § 2 BetrKV):`);
    lines.push('Folgende in der Abrechnung enthaltene Positionen sind gesetzlich nicht auf Mieter umlagefähig und sind herauszurechnen:');
    for (const it of audit.invalidItems) {
      lines.push(`- ${it.name}: ${formatEur(it.amount)} (${it.paragraph})`);
    }
    lines.push(`Summe der unzulässigen Positionen: ${formatEur(audit.invalidSum)}`);
  }

  if (audit.checkItems.length > 0) {
    lines.push('');
    lines.push('Weiterhin bitte ich um Nachweis und Erläuterung der Umlagefähigkeit bzw. mietvertraglichen Vereinbarung für folgende Positionen:');
    for (const it of audit.checkItems) {
      lines.push(`- ${it.name}: ${formatEur(it.amount)} (${it.paragraph})`);
    }
  }

  lines.push('');
  lines.push('Zur Überprüfung der Abrechnung mache ich hiermit mein Recht auf Belegeinsicht gemäß § 259 BGB geltend. Bitte übersenden Sie mir Kopien der zugrunde liegenden Rechnungen und Verteilerschlüssel oder nennen Sie mir einen Termin zur Einsichtnahme.');

  if (audit.hasClaimed) {
    lines.push('');
    lines.push(`Nach vorläufiger Prüfung ergibt sich ein bereinigter Betrag von ${formatEur(audit.adjustedBalance)}.`);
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

function renderAll() {
  const t = tDict();
  const audit = evaluateAudit();

  // Sync inputs if needed without disrupting active focus
  const syncInput = (id, val) => {
    const node = el(id);
    if (document.activeElement !== node && node.value !== val) node.value = val;
  };
  syncInput('periodStart', state.periodStart);
  syncInput('periodEnd', state.periodEnd);
  syncInput('receivedDate', state.receivedDate);
  syncInput('claimedBalance', state.claimedBalance);
  syncInput('tenantName', state.tenantName);
  syncInput('tenantAddress', state.tenantAddress);
  syncInput('landlordName', state.landlordName);
  syncInput('landlordAddress', state.landlordAddress);
  syncInput('propertyAddress', state.propertyAddress);
  el('paidUnderReserve').checked = Boolean(state.paidUnderReserve);

  // Deadline quick hint
  const dh = el('deadlineQuickHint');
  dh.className = 'inline-notice';
  if (!state.periodEnd) {
    dh.textContent = t.deadlineHintEmpty;
  } else if (audit.periodTooLong) {
    dh.textContent = t.periodTooLongHint;
    dh.classList.add('is-warn');
  } else if (!state.receivedDate) {
    dh.textContent = formatMsg(t.deadlineHintOk, {
      deadline: formatDeDate(audit.effectiveDeadline),
      tenantDeadline: '—'
    });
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
    amt.textContent = formatEur(item.amount);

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

  // Ledger & Verdict
  el('sumClaimed').textContent = formatEur(audit.claimedNum);
  el('sumInvalid').textContent = audit.invalidSum > 0 ? '−' + formatEur(audit.invalidSum) : formatEur(0);
  el('sumExpired').textContent = audit.expiredClaimReduction > 0 ? '−' + formatEur(audit.expiredClaimReduction) : formatEur(0);
  el('sumAdjusted').textContent = formatEur(audit.adjustedBalance);

  const vBadge = el('verdictBadge');
  const vText = el('verdictText');
  vBadge.className = 'status-badge';
  if (audit.isLate && audit.claimedNum > 0) {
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
  } else if (state.receivedDate || state.items.length > 0 || audit.hasClaimed) {
    vBadge.classList.add('valid');
    vBadge.textContent = t.badgeValid;
    vText.textContent = t.verdictOk;
  } else {
    vBadge.classList.add('neutral');
    vBadge.textContent = '—';
    vText.textContent = t.verdictNeutral;
  }

  // Findings bullets
  const fList = el('findingsList');
  fList.replaceChildren();
  const findings = [];
  if (audit.periodTooLong) {
    findings.push({ cls: 'finding-warn', text: t.findingPeriodLong });
  }
  if (audit.isLate) {
    if (audit.claimedNum >= 0) {
      findings.push({
        cls: 'finding-danger',
        text: formatMsg(t.findingLateNachforderung, {
          received: formatDeDate(state.receivedDate),
          deadline: formatDeDate(audit.effectiveDeadline),
          amount: formatEur(audit.claimedNum)
        })
      });
    } else {
      findings.push({
        cls: 'finding-ok',
        text: formatMsg(t.findingLateCredit, {
          deadline: formatDeDate(audit.effectiveDeadline),
          amount: formatEur(Math.abs(audit.claimedNum))
        })
      });
    }
  }
  if (audit.invalidItems.length > 0) {
    findings.push({
      cls: 'finding-danger',
      text: formatMsg(t.findingInvalidSum, { count: audit.invalidItems.length, amount: formatEur(audit.invalidSum) })
    });
  }
  if (audit.checkItems.length > 0) {
    findings.push({
      cls: 'finding-warn',
      text: formatMsg(t.findingCheckSum, { count: audit.checkItems.length, amount: formatEur(audit.checkSum) })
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
      cls: (state.receivedDate || state.items.length || audit.hasClaimed) ? 'finding-ok' : '',
      text: (state.receivedDate || state.items.length || audit.hasClaimed) ? t.findingNoIssues : t.findingsEmpty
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
  const num = Number(amount);
  const t = tDict();
  if (!cleanName || !Number.isFinite(num) || num < 0) {
    showToast(t.invalidItem);
    return false;
  }
  state.items.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: cleanName,
    amount: Math.round(num * 100) / 100,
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
    const typedAmt = Number(el('itemAmount').value);
    const amt = el('itemAmount').value !== '' && Number.isFinite(typedAmt) && typedAmt >= 0 ? typedAmt : defaultAmt;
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

// Copy, Download .txt, and Non-PII Share (R053 + R102)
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
      showToast(successMsg);
      return true;
    } catch {}
  }
  if (fallbackCopyText(text)) {
    showToast(successMsg);
    return true;
  }
  showToast(t.copyFailed);
  return false;
}

el('copyLetter').onclick = () => {
  copyToClipboard(el('letterPreview').value, tDict().letterCopied);
};

el('downloadLetter').onclick = () => {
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
  const parts = [];
  if (audit.isLate && audit.claimedNum > 0) {
    parts.push(`${t.verdictLate} (${formatEur(audit.claimedNum)})`);
  }
  if (audit.invalidItems.length > 0) {
    parts.push(`${audit.invalidItems.length}× BetrKV (${formatEur(audit.invalidSum)})`);
  }
  if (!parts.length) {
    parts.push(`${t.ledgerAdjusted}: ${formatEur(audit.adjustedBalance)}`);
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
