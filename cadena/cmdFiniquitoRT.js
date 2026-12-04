//block
//noreplace
/**
 * Name: cmdFiniquitoRT
 * Purpose: Data of the technical-lines (LOB 96) claim settlements - without creditor, with creditor and GLOBAL BANK formats. Returns, as text, the affected party, insured, creditor, amount and amount in words, claim, policy, coverage, event, affected item and cheque of one claim. Read only.
 * Author: AIDEN (MSN-000320) for Michael Delgado
 */
/*
 * Input:  { row: { reclamo: <claim id> } }  (same shape as cmdReporteFiniquitoIN; { claimId } also accepted)
 * Output: { reclamo, poliza, asegurado, idAsegurado, afectado, idAfectado, acreedor, rucAcreedor, tieneAcreedor,
 *           esGlobalBank, bancoGlobal, monto, montoLetras, cobertura, evento, fechaReporte, bienAfectado,
 *           operador, aseguradoCierre, operadorCierre (name ending in one period), cheque } - every value is text, never null.
 * Rules:
 *   - Indemnity payments = payments of the claim that are not to a provider (beneficiaryType PRO) and not
 *     REVERTED / REJECTED. monto = sum of their totals (net amount paid), B/. with 2 decimals.
 *   - afectado = payee with the largest share of those payments, the creditor excluded; without payments,
 *     the policy holder. asegurado / operador = policy holder.
 *   - acreedor = registered creditor (assignee) of the policy, RUC = nif (cedula for a person).
 *     esGlobalBank = creditor name contains GLOBAL BANK; bancoGlobal = GLOBAL BANK CORPORATION (one name).
 *   - cobertura = coverage of the largest payment line; evento / bienAfectado = affected-object form of that
 *     line's payout (any payout of the claim as fallback), evento falls back to the claim's event.
 *   - fechaReporte = notification date of the claim (occurrence as fallback), Panama time, in words.
 *   - cheque = cheque number of the latest indemnity payment that has one, else a blank line.
 * SQL justification: none, LoadEntity / LoadEntities only.
 * History: 2026-12-04 created (MSN-000320).
 */

const input = context || {};
const claimId = Number((input.row && input.row.reclamo) || input.claimId || 0);
const PANAMA_OFFSET_MINUTES = -300;
const BLANK = '___________';
const BANK_NAME = 'GLOBAL BANK CORPORATION';
const EXCLUDED_STATES = ['REVERTED', 'REJECTED'];

if (!claimId) {
  throw new Error('@No se recibió el reclamo');
}

doCmd({ cmd: 'LoadEntity', data: { entity: 'Claim', fields: 'id, code, occurrence, notification, lifePolicyId, insuredEvent', filter: `id = ${claimId}` } });
const claim = LoadEntity.outData ?? {};
if (!claim.id) {
  throw new Error(`@No se encontró el reclamo ${claimId}`);
}

doCmd({ cmd: 'LoadEntity', data: { entity: 'LifePolicy', fields: 'id, code, holderId, cessionBeneficiary', filter: `id = ${Number(claim.lifePolicyId || 0)}` } });
const policy = LoadEntity.outData ?? {};
if (!policy.id) {
  throw new Error(`@El reclamo ${claim.code || claimId} no tiene póliza asociada`);
}

const holder = getContact(policy.holderId);
const creditor = getContact(policy.cessionBeneficiary);

doCmd({ cmd: 'LoadEntities', data: { entity: 'ClaimPayment', fields: 'id, contactId, date, total, jDetail, checkNum, entityState, beneficiaryType', filter: `claimId = ${claimId}` } });
const payments = (LoadEntities.outData ?? [])
  .filter(p => String(p.beneficiaryType || '').toUpperCase() !== 'PRO')
  .filter(p => !EXCLUDED_STATES.includes(String(p.entityState || '').toUpperCase()))
  .map(p => ({ ...p, detail: asArray(safeJson(p.jDetail, [])) }));

const monto = round2(payments.reduce((sum, p) => sum + toNumber(p.total), 0));

const shareByContact = {};
for (const p of payments) {
  const id = Number(p.contactId || 0);
  if (!id || id === Number(policy.cessionBeneficiary || 0)) continue;
  shareByContact[id] = (shareByContact[id] || 0) + toNumber(p.total);
}
const payeeId = Object.keys(shareByContact).sort((a, b) => shareByContact[b] - shareByContact[a])[0];
const affected = payeeId ? getContact(payeeId) : holder;

const lines = payments.flatMap(p => p.detail).filter(d => d && typeof d === 'object');
const mainLine = lines.slice().sort((a, b) => toNumber(b.amount) - toNumber(a.amount))[0] ?? {};
const affectedForm = getAffectedForm(mainLine.payoutId);

const res = {};
res.reclamo = text(claim.code);
res.poliza = text(policy.code);
res.asegurado = text(holder.name);
res.idAsegurado = text(holder.idNumber);
res.afectado = text(affected.name);
res.idAfectado = text(affected.idNumber);
res.tieneAcreedor = creditor.id ? 'SI' : 'NO';
res.acreedor = text(creditor.name) || BLANK;
res.rucAcreedor = text(creditor.idNumber) || BLANK;
res.esGlobalBank = /GLOBAL\s*BANK/i.test(String(creditor.name || '')) ? 'SI' : 'NO';
res.bancoGlobal = BANK_NAME;
res.monto = formatN2(monto);
res.montoLetras = montoEnLetras(monto);
res.cobertura = text(mainLine.item) || BLANK;
res.evento = text(affectedForm.txtDescripcionEvento) || getEventName(claim.insuredEvent) || BLANK;
res.fechaReporte = fechaEnLetras(claim.notification || claim.occurrence);
res.bienAfectado = describeItem(affectedForm);
res.operador = res.asegurado;
res.aseguradoCierre = closeSentence(res.asegurado);
res.operadorCierre = closeSentence(res.operador);
res.cheque = getCheque(payments) || BLANK;

return res;

function getContact(id) {
  const contactId = Number(id || 0);
  if (!contactId) return {};
  doCmd({ cmd: 'LoadEntity', data: { entity: 'Contact', fields: `id, CASE WHEN isPerson = 1 THEN LTRIM(RTRIM(CONCAT_WS(' ', name, middleName, surname1, surname2))) ELSE LTRIM(RTRIM(surname2)) END AS name, CASE WHEN isPerson = 1 THEN cnp ELSE nif END AS idNumber`, filter: `id = ${contactId}` } });
  return LoadEntity.outData ?? {};
}

function getAffectedForm(payoutId) {
  const ids = [Number(payoutId || 0)].filter(Boolean);
  const forms = [];
  const read = filter => {
    doCmd({ cmd: 'LoadEntities', data: { entity: 'LifeCoveragePayout', fields: 'id, jAffectedObjects', filter } });
    for (const row of (LoadEntities.outData ?? [])) {
      for (const obj of asArray(safeJson(row.jAffectedObjects, []))) {
        const values = {};
        for (const f of asArray(obj && obj.fields)) {
          if (f && f.name) values[f.name] = text(asArray(f.userData)[0]);
        }
        if (values.txtDescripcion || values.txtDescripcionEvento) forms.push(values);
      }
    }
  };
  if (ids.length) read(`id = ${ids[0]}`);
  if (!forms.length) read(`claimId = ${claimId}`);
  return forms[0] ?? {};
}

function describeItem(form) {
  const parts = [
    text(form.txtDescripcion),
    form.txtMarca ? `Marca ${text(form.txtMarca)}` : '',
    form.txtModelo ? `Modelo ${text(form.txtModelo)}` : '',
    form.txtSerie ? `Serie ${text(form.txtSerie)}` : '',
    form.txAnio ? `año ${text(form.txAnio)}` : ''
  ].filter(Boolean);
  return parts.join(', ') || BLANK;
}

function getEventName(code) {
  if (!code) return '';
  doCmd({ cmd: 'LoadEntity', data: { entity: 'InsuredEventCatalog', fields: 'name', filter: `code = '${String(code).replace(/'/g, "''")}'` } });
  return text((LoadEntity.outData || {}).name);
}

function getCheque(list) {
  const withCheque = list
    .filter(p => p.checkNum !== null && p.checkNum !== undefined && String(p.checkNum).trim() !== '')
    .sort((a, b) => (String(b.date || '').localeCompare(String(a.date || ''))) || (Number(b.id) - Number(a.id)));
  return withCheque.length ? text(withCheque[0].checkNum) : '';
}

function closeSentence(value) {
  return value ? (/\.$/.test(value) ? value : `${value}.`) : BLANK;
}

function text(value) {
  return value === null || value === undefined ? '' : String(value).replace(/\s+/g, ' ').trim();
}

function asArray(value) {
  return Array.isArray(value) ? value : (value && typeof value === 'object' ? [value] : []);
}

function toNumber(value) {
  const n = Number(String(value ?? '').replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
}

function round2(value) {
  return Math.round(toNumber(value) * 100) / 100;
}

function safeJson(raw, fallback) {
  try {
    if (!raw || !String(raw).trim()) return fallback;
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (error) {
    return fallback;
  }
}

function formatN2(value) {
  return toNumber(value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fechaEnLetras(value) {
  const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const raw = String(value ?? '').trim();
  if (!raw) return BLANK;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00Z` : (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}Z`);
  const date = new Date(iso);
  if (isNaN(date.getTime())) return BLANK;
  const local = new Date(date.getTime() + PANAMA_OFFSET_MINUTES * 60 * 1000);
  return `${local.getUTCDate()} de ${months[local.getUTCMonth()]} de ${local.getUTCFullYear()}`;
}

function montoEnLetras(value) {
  const cents = Math.round(toNumber(value) * 100);
  const whole = Math.floor(cents / 100);
  const decimals = String(cents % 100).padStart(2, '0');
  const currency = whole === 1 ? 'Dólar' : 'Dólares';
  const words = numeroEnLetras(whole).replace(/Veintiuno$/, 'Veintiún').replace(/Uno$/, 'Un');
  const joiner = whole >= 1000000 && whole % 1000000 === 0 ? ' de ' : ' ';
  return `${words}${joiner}${currency} con ${decimals}/100`;
}

function numeroEnLetras(n) {
  const units = ['', 'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez', 'Once', 'Doce', 'Trece', 'Catorce', 'Quince', 'Dieciséis', 'Diecisiete', 'Dieciocho', 'Diecinueve', 'Veinte', 'Veintiuno', 'Veintidós', 'Veintitrés', 'Veinticuatro', 'Veinticinco', 'Veintiséis', 'Veintisiete', 'Veintiocho', 'Veintinueve'];
  const tens = ['', '', '', 'Treinta', 'Cuarenta', 'Cincuenta', 'Sesenta', 'Setenta', 'Ochenta', 'Noventa'];
  const hundreds = ['', 'Ciento', 'Doscientos', 'Trescientos', 'Cuatrocientos', 'Quinientos', 'Seiscientos', 'Setecientos', 'Ochocientos', 'Novecientos'];
  const belowThousand = x => {
    if (x === 100) return 'Cien';
    const h = Math.floor(x / 100);
    const r = x % 100;
    let t = h ? hundreds[h] : '';
    if (r) t += (t ? ' ' : '') + (r < 30 ? units[r] : tens[Math.floor(r / 10)] + (r % 10 ? ' y ' + units[r % 10] : ''));
    return t;
  };
  const shorten = t => t.replace(/Veintiuno$/, 'Veintiún').replace(/Uno$/, 'Un');
  if (!n) return 'Cero';
  const millions = Math.floor(n / 1000000);
  const thousands = Math.floor((n % 1000000) / 1000);
  const rest = n % 1000;
  const parts = [];
  if (millions) parts.push(millions === 1 ? 'Un Millón' : `${shorten(belowThousand(millions))} Millones`);
  if (thousands) parts.push(thousands === 1 ? 'Mil' : `${shorten(belowThousand(thousands))} Mil`);
  if (rest) parts.push(belowThousand(rest));
  return parts.join(' ');
}
