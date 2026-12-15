//block
//noreplace

/**
 * Name: cmdEndorsementPayPlanByPolicy
 * Purpose: Payment plan that the endorsement views show when they calculate and send when they execute, following
 *   the policy's periodicity and installment calendar; with a rule of cfgEndosoCuotasIndependientes, the endorsement
 *   gets installments of its own and the policy's plan is left as it is. Read-only: it writes nothing.
 * Author: AIDEN (MSN-000184; MSN-000023 v1.1) support@axxis-systems.com
 */

/*
 * @created 2026/11/11
 * @version 1.2
 * Callers: ProceedOrderEndorsement, ChangeCoverageSuretyEndorsement, ChangeInsuredSumEndorsement, InclusionCobertura,
 *   ExclusionCobertura, Cambio-De-Fecha-Acto-Publico.
 *   mode DISTRIBUTE: spreads `difference` over the installments that still have an unpaid balance, weighted by their
 *     amount, never below what was already paid; their number and dates do not change. What cannot be spread (no
 *     installment has an unpaid balance, or a discount used every balance up) is collected in new installments:
 *     a positive balance on a policy paid in installments goes to the policy's calendar dates that fall due on or
 *     after the effective date, in equal parts; otherwise (one installment, no calendar date left, or a negative
 *     balance) it goes to one installment due on the effective date.
 *   mode REDATE: the installments not fully paid and not cancelled are dated again from the effective date, in
 *     calendar order, one period of the policy's periodicity apart. Paid and cancellation rows keep their dates.
 *   Periodicity: m monthly, m1 the 10-installment monthly option, m2 / b bimonthly, q / t quarterly, s half-yearly,
 *   y yearly, m12 single payment; mN = N months. An empty periodicity is yearly, as in the core.
 *   MSN-000023 (v1.1) independent installments: when the view sends `endorsement` (its LiveView name) with mode
 *     DISTRIBUTE, the difference is positive and a row of the table cfgEndosoCuotasIndependientes matches the policy's
 *     line (Ramo), product (Producto) and that view (Endoso) — '*' matches any, Activo empty or SI —, the policy's
 *     installments are left exactly as they are and the movement gets its own installments: the first due on the
 *     effective date, then one every period of the policy's periodicity while the due date falls before `endDate`
 *     (default: the policy's end), in equal parts. A policy whose plan has one installment date, or an unknown
 *     periodicity, gets one installment. The answer carries mode INDEPENDENT and `marker` ({installmentMode:
 *     'INDEPENDENT'}): the view writes it into the endorsement's jAdditional, and the cashier (cmdPremiumCollectionCashier,
 *     cmdPremiumsPayment), the delinquency report and cmdUpdatePayPlanOnGenericEndorsement treat the installments of
 *     a marked endorsement (PayPlan.changeId) as a movement of their own. No row, a negative or zero difference, or no
 *     `endorsement`: DISTRIBUTE as before. To extend it to another product or custom-view endorsement, add a row (and,
 *     for another view, send `endorsement` and write `marker` as views 54 and 57 do).
 *   v1.2: the movement's installments carry numberInYear 0, the platform's number for a row outside the policy's
 *     installment sequence (as a change's surcharges): DoPaymentAllocation orders payments only among rows numbered
 *     1..n, so the movement and the policy can each be paid on its own. With 1..n the policy's older installments
 *     had to be paid first ("Pending premiums must be allocated in order").
 * @context: { mode: 'DISTRIBUTE' | 'REDATE', policyId: number, effectiveDate: 'YYYY-MM-DD[...]',
 *   difference: number (DISTRIBUTE), payPlan: PayPlan[] or its JSON (the current plan the view loaded),
 *   endorsement?: LiveView name of the calling endorsement view, endDate?: 'YYYY-MM-DD[...]' (INDEPENDENT) }
 * @returns: { ok, msg, mode, policyId, periodicity, frequencyMonths, installments, newInstallments, plan,
 *   independent, marker, rule }
 */

const INDEPENDENT_RULES_TABLE = 'cfgEndosoCuotasIndependientes';
const INDEPENDENT_MARKER = { installmentMode: 'INDEPENDENT' };

try {
  const mode = String(context && context.mode || '').trim().toUpperCase();
  if (mode !== 'DISTRIBUTE' && mode !== 'REDATE') {
    throw new Error('Modo de cálculo de cuotas no válido: ' + (mode || 'vacío') + '.');
  }
  const policyId = toPositiveInteger(context && context.policyId);
  if (!policyId) {
    throw new Error('Falta la póliza para calcular las cuotas del endoso.');
  }
  const effectiveDay = dayOf(context && context.effectiveDate);
  if (!effectiveDay) {
    throw new Error('Falta la fecha efectiva para calcular las cuotas del endoso.');
  }

  const policy = query(`SELECT lp.[id], lp.[periodicity], lp.[lob], lp.[productCode], lp.[end]
FROM [LifePolicy] lp
WHERE lp.[id] = ${policyId};`)[0];
  if (!policy) {
    throw new Error(`La póliza ${policyId} no existe.`);
  }
  const periodicity = String(policy.periodicity || '').trim().toLowerCase();
  const frequencyMonths = periodMonths(periodicity);
  const rows = readPlan(context && context.payPlan).map(row => Object.assign({}, row));
  const installments = calendarDays(rows).length;
  const answer = { ok: true, msg: '', mode, policyId, periodicity, frequencyMonths, installments, newInstallments: 0, plan: rows, independent: false };

  if (mode === 'REDATE') {
    if (!frequencyMonths) {
      answer.msg = `La periodicidad «${periodicity}» de la póliza no indica una frecuencia: las fechas de las cuotas no cambian.`;
      return answer;
    }
    const redated = redate(rows, effectiveDay, frequencyMonths);
    answer.msg = `${redated} cuota(s) pendiente(s) fechada(s) desde ${effectiveDay} cada ${frequencyMonths} mes(es), según la periodicidad «${periodicity || 'y'}» de la póliza.`;
    return answer;
  }

  const effectiveDate = String(context.effectiveDate);
  const difference = Number(context.difference || 0);
  const endorsement = String(context && context.endorsement || '').trim();
  const rule = endorsement && money(difference) > 0 ? findIndependentRule(policy, endorsement) : null;
  if (rule) {
    const endDay = dayOf(context.endDate) || dayOf(policy.end);
    answer.mode = 'INDEPENDENT';
    answer.independent = true;
    answer.marker = Object.assign({}, INDEPENDENT_MARKER);
    answer.rule = rule;
    answer.newInstallments = independent(rows, difference, effectiveDay, endDay, frequencyMonths, policyId, installments);
    answer.msg = `Endoso con cuotas propias (${INDEPENDENT_RULES_TABLE}): ${answer.newInstallments} cuota(s) nueva(s) desde ${effectiveDay}; las cuotas de la póliza no cambian.`;
    return answer;
  }
  answer.newInstallments = distribute(rows, difference, effectiveDay, effectiveDate, policyId, installments);
  answer.msg = answer.newInstallments
    ? `Movimiento repartido; el saldo sin cuotas pendientes va en ${answer.newInstallments} cuota(s) nueva(s) según el calendario de la póliza.`
    : 'Movimiento repartido entre las cuotas pendientes, sin cambiar su cantidad ni sus fechas.';
  return answer;
} catch (error) {
  return { ok: false, msg: error && error.message ? error.message : String(error) };
}

function distribute(rows, difference, effectiveDay, effectiveDate, policyId, installments) {
  let remainingCents = Math.round(money(difference) * 100);
  if (!remainingCents) return 0;

  let candidates = rows.map((row, index) => {
    const amount = Math.round(Number(row.minimum !== undefined ? row.minimum : row.expected || 0) * 100);
    const paid = Math.round(Number(row.payed !== undefined ? row.payed : row.paid || 0) * 100);
    return { row, index, amount, paid, weight: Math.max(amount, 1) };
  }).filter(item => !item.row.cancellationDate && item.amount > item.paid);

  while (candidates.length && remainingCents) {
    const initialRemaining = remainingCents;
    const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
    let applied = 0;
    const nextCandidates = [];
    candidates.forEach((item, index) => {
      const portion = index === candidates.length - 1
        ? initialRemaining - applied
        : Math.round(initialRemaining * item.weight / totalWeight);
      const nextAmount = item.amount + portion;
      const limitedAmount = initialRemaining < 0 ? Math.max(item.paid, nextAmount) : nextAmount;
      applied += limitedAmount - item.amount;
      item.amount = limitedAmount;
      item.row.minimum = money(limitedAmount / 100);
      item.row.expected = money(limitedAmount / 100);
      if (initialRemaining >= 0 || item.amount > item.paid) nextCandidates.push(item);
    });
    remainingCents -= applied;
    if (!applied) break;
    candidates = nextCandidates;
  }
  if (!remainingCents) return 0;

  // The balance left goes to the policy's own calendar: the dates still to fall due, one new installment each.
  const slots = remainingCents > 0 && installments > 1
    ? calendarDays(rows).filter(slot => slot.day >= effectiveDay)
    : [];
  const factory = installmentFactory(rows, policyId);
  const lastNumber = factory.lastNumber;
  const newRow = factory.newRow;

  if (!slots.length) {
    rows.push(newRow(remainingCents, effectiveDate, effectiveDate, lastNumber + 1));
    return 1;
  }
  const share = Math.trunc(remainingCents / slots.length);
  slots.forEach((slot, index) => {
    const cents = index === slots.length - 1 ? remainingCents - share * (slots.length - 1) : share;
    rows.push(newRow(cents, slot.day + 'T12:00:00', slot.coveredUntil || slot.day + 'T12:00:00', lastNumber + index + 1));
  });
  return slots.length;
}

// MSN-000023: the movement's own installments, from the effective date, one per period of the policy's periodicity
// while the due date falls before endDay. The policy's rows are not touched.
function independent(rows, difference, effectiveDay, endDay, frequencyMonths, policyId, installments) {
  const totalCents = Math.round(money(difference) * 100);
  if (totalCents <= 0) return 0;
  const days = [effectiveDay];
  if (installments > 1 && frequencyMonths > 0 && endDay) {
    for (let period = 1; period < 600; period++) {
      const day = addMonths(effectiveDay, period * frequencyMonths);
      if (day >= endDay) break;
      days.push(day);
    }
  }
  const factory = installmentFactory(rows, policyId);
  const share = Math.trunc(totalCents / days.length);
  days.forEach((day, index) => {
    const cents = index === days.length - 1 ? totalCents - share * (days.length - 1) : share;
    const coveredUntil = index < days.length - 1
      ? addDays(days[index + 1], -1)
      : (endDay && endDay > day ? endDay : day);
    // MSN-000023 v1.2: numberInYear 0, outside the policy's sequence, so the payment-order rule leaves it out.
    rows.push(factory.newRow(cents, day + 'T12:00:00', coveredUntil + 'T12:00:00', 0));
  });
  return days.length;
}

// A new premium installment shaped like the policy's last row, numbered after the policy's last number.
function installmentFactory(rows, policyId) {
  const last = rows[rows.length - 1] || {};
  const lastNumber = rows.reduce((max, item) => Math.max(max, Number(item && item.numberInYear || 0)), 0);
  const contractYear = rows.reduce((max, item) => Math.max(max, Number(item && item.contractYear || 0)), 0) || 1;
  const newRow = (cents, dueDate, coveredUntil, number) => Object.assign({}, last, {
    id: 0,
    lifePolicyId: policyId,
    concept: 'Prima',
    expected: money(cents / 100),
    minimum: money(cents / 100),
    payed: 0,
    payedDate: null,
    transferId: null,
    dueDate,
    coveredUntil,
    allocationDate: null,
    contractYear,
    final: false,
    finalDate: null,
    numberInYear: number,
    allocationId: null,
    cancellationDate: null,
    compensationDate: null,
    created: null,
    normalDueDate: dueDate,
    changeId: null,
    PayPlanDetail: null
  });
  return { lastNumber, newRow };
}

// MSN-000023: the first active row of cfgEndosoCuotasIndependientes (Ramo, Producto, Endoso, Activo) that matches the
// policy's line, its product and the calling view; '*' matches any value. No table or no match: null.
function findIndependentRule(policy, endorsement) {
  doCmd({ cmd: 'GetFullTable', data: { table: INDEPENDENT_RULES_TABLE } });
  const response = typeof GetFullTable === 'undefined' ? null : GetFullTable;
  const table = response && response.ok !== false && Array.isArray(response.outData) ? response.outData : [];
  if (table.length < 2 || !Array.isArray(table[0])) return null;
  const header = table[0].map(name => String(name === undefined || name === null ? '' : name).trim().toLowerCase());
  const columns = { ramo: header.indexOf('ramo'), producto: header.indexOf('producto'), endoso: header.indexOf('endoso'), activo: header.indexOf('activo') };
  if (columns.ramo < 0 || columns.producto < 0 || columns.endoso < 0) return null;
  const cell = (row, index) => (index >= 0 && row[index] !== undefined && row[index] !== null ? String(row[index]).trim() : '');
  const matches = (value, expected) => value === '*' || value.toUpperCase() === String(expected === undefined || expected === null ? '' : expected).trim().toUpperCase();
  for (let i = 1; i < table.length; i++) {
    const row = table[i];
    if (!Array.isArray(row)) continue;
    const ramo = cell(row, columns.ramo);
    const producto = cell(row, columns.producto);
    const endoso = cell(row, columns.endoso);
    const activo = cell(row, columns.activo).toUpperCase();
    if (!ramo || !producto || !endoso) continue;
    if (activo && ['SI', 'SÍ', 'S', '1', 'TRUE', 'YES', 'Y'].indexOf(activo) < 0) continue;
    if (matches(ramo, policy.lob) && matches(producto, policy.productCode) && matches(endoso, endorsement)) {
      return { ramo, producto, endoso };
    }
  }
  return null;
}

function redate(rows, effectiveDay, frequencyMonths) {
  const pending = [];
  rows.forEach((row, index) => {
    const concept = String(row.concept || row.Concept || '').trim().toUpperCase();
    const dueKey = row.dueDate !== undefined ? 'dueDate' : (row.DueDate !== undefined ? 'DueDate' : null);
    const normalKey = row.normalDueDate !== undefined ? 'normalDueDate' : (row.NormalDueDate !== undefined ? 'NormalDueDate' : null);
    const paidValue = row.payed !== undefined ? Number(row.payed) : (row.paid !== undefined ? Number(row.paid) : 0);
    const amount = row.minimum !== undefined ? Number(row.minimum) : Number(row.expected);
    const fullyPaid = Number.isFinite(paidValue) && Number.isFinite(amount) && paidValue >= amount - 0.005;
    if (!dueKey || fullyPaid || concept === 'CANCELLATION' || row.cancellationDate) return;
    pending.push({ row, index, dueKey, normalKey, day: dayOf(row[dueKey]) || '9999-12-31', number: Number(row.numberInYear || 0), id: Number(row.id || 0) });
  });
  pending.sort((a, b) => (a.day < b.day ? -1 : (a.day > b.day ? 1 : (a.number - b.number) || (a.id - b.id) || (a.index - b.index))));
  pending.forEach((item, position) => {
    const due = addMonths(effectiveDay, position * frequencyMonths) + 'T12:00:00Z';
    item.row[item.dueKey] = due;
    if (item.normalKey) item.row[item.normalKey] = due;
  });
  return pending.length;
}

// Distinct due days of the policy's premium installments (not cancelled, positive amount), in calendar order.
function calendarDays(rows) {
  const seen = {};
  const slots = [];
  rows.forEach(row => {
    const concept = String(row.concept || row.Concept || '').trim().toUpperCase();
    const amount = Number(row.minimum !== undefined && row.minimum !== null ? row.minimum : row.expected || 0);
    const day = dayOf(row.dueDate !== undefined ? row.dueDate : row.DueDate);
    if (!day || row.cancellationDate || concept === 'CANCELLATION' || !(amount > 0) || seen[day]) return;
    seen[day] = true;
    slots.push({ day, coveredUntil: validDate(row.coveredUntil) });
  });
  return slots.sort((a, b) => (a.day < b.day ? -1 : (a.day > b.day ? 1 : 0)));
}

function periodMonths(periodicity) {
  const match = /^([a-z])(\d*)$/.exec(periodicity || 'y');
  const base = match ? { m: 1, b: 2, t: 3, q: 3, s: 6, y: 12, a: 12 }[match[1]] : 0;
  if (!base) return 0;
  const unit = match[2] ? parseInt(match[2], 10) : 1;
  return base * (unit > 0 ? unit : 1);
}

function addMonths(day, months) {
  const parts = day.split('-').map(Number);
  const result = new Date(Date.UTC(parts[0], parts[1] - 1 + months, 1));
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(parts[2], lastDay));
  return result.toISOString().slice(0, 10);
}

function addDays(day, days) {
  const parts = day.split('-').map(Number);
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days)).toISOString().slice(0, 10);
}

function readPlan(value) {
  let plan = value;
  if (typeof plan === 'string') {
    try { plan = JSON.parse(plan || '[]'); } catch (parseError) { throw new Error('El plan de cuotas recibido no es JSON válido.'); }
  }
  if (plan === undefined || plan === null) return [];
  if (!Array.isArray(plan)) throw new Error('El plan de cuotas recibido no es una lista.');
  return plan.filter(row => row && typeof row === 'object');
}

function dayOf(value) {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value === undefined || value === null ? '' : value).trim());
  return match && match[1] !== '0001-01-01' ? match[1] : '';
}

function validDate(value) {
  return dayOf(value) ? value : null;
}

function money(value) {
  return Number(Number(value || 0).toFixed(2));
}

function query(sql) {
  doCmd({ cmd: 'DoQuery', data: { sql } });
  const response = typeof DoQuery === 'undefined' ? null : DoQuery;
  if (!response || response.ok === false) {
    throw new Error(response && response.msg ? response.msg : 'No fue posible leer la póliza.');
  }
  const rows = response.outData;
  return Array.isArray(rows) ? rows : [];
}

function toPositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}
