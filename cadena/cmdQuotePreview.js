//block
//noreplace

/*
 * @name cmdQuotePreview
 * @author Michael Delgado
 * @email michael.delgado@axxis-systems.com
 * @created 2026/01/09
 * @version 1.1
 * @purpose Execute the policy quotation and persist the calculated result.
 * @input context.row.lifePolicyId Policy identifier to quote.
 * @output { ok, msg, outData }
 * @example { row: { lifePolicyId: 90 } }
 */
/*
 * @changed 2026/12/04 MSN-000323: a renewal whose original policy is cancelled is not quoted; the row fails with
 *          the message before QuotePolicy runs.
 */

const policyId = getPolicyId(context);
const userEmail = getUserEmail(context);

if (!policyId) {
  //throw new Error('@Debe informar un lifePolicyId válido para cotizar la póliza.');
  return {
    ok: true,
    msg: `Debe informar un lifePolicyId válido para cotizar la póliza.`,
    outData: null
  };
}

loadPolicy(policyId);
validateOriginalNotCancelled(policyId);
const quoteResult = executePolicyQuote(policyId);
updateQuotationEventUser(policyId, userEmail);
const documentResult = generateQuotationDocument(policyId);

if (!documentResult.ok) {
  return {
    ok: false,
    msg: `Póliza ${policyId} cotizada correctamente, pero falló la generación del documento: ${documentResult.msg || 'No fue posible generar el documento de cotización.'}`,
    outData: quoteResult.outData
  };
}

if (documentResult.skipped) {
  return {
    ok: true,
    msg: `${quoteResult.msg || `Póliza ${policyId} cotizada correctamente.`} ${documentResult.msg || 'No se generó documento de cotización.'}`,
    outData: quoteResult.outData
  };
}

return {
  ok: true,
  msg: documentResult.msg || quoteResult.msg || `Póliza ${policyId} cotizada correctamente y documento generado.`,
  outData: quoteResult.outData
};


function getPolicyId(commandContext) {
  const source = commandContext && commandContext.row
    ? commandContext.row
    : commandContext || {};

  const policyId = Number(source.lifePolicyId || source[0] || 0);
  return Number.isInteger(policyId) && policyId > 0 ? policyId : 0;
}

function getUserEmail(commandContext) {
  const source = commandContext && commandContext.row
    ? commandContext.row
    : commandContext || {};
  const value = String(source.userEmail || source[4] || '').trim();

  if (!value) {
    throw new Error('Debe informar un userEmail válido para actualizar el evento de cotización.');
  }

  return value;
}

function updateQuotationEventUser(policyId, userEmail) {
  const sql = `
    UPDATE eventRow
    SET
      [user] = '${escapeSqlString(userEmail)}',
      [name] = 'Cotizado',
      [type] = 'Cotizado'
    FROM [PolicyEvent] eventRow
    INNER JOIN (
      SELECT TOP (1) id AS eventId
      FROM [PolicyEvent]
      WHERE lifePolicyId = ${policyId}
        AND [type] = 'ACTION'
        AND [name] IN ('Quoted', 'Cotizado')
      ORDER BY id DESC
    ) latestEvent ON latestEvent.eventId = eventRow.id;`;

  doCmd({ cmd: 'DoQuery', data: { sql: sql } });

  if (typeof DoQuery === 'undefined' || !DoQuery || DoQuery.ok === false) {
    throw new Error(DoQuery && DoQuery.msg
      ? DoQuery.msg
      : `No fue posible actualizar el usuario del evento de cotización de la póliza ${policyId}.`);
  }
}

function escapeSqlString(value) {
  return String(value || '').replace(/'/g, "''");
}

function loadPolicy(policyId) {
  doCmd({
    cmd: 'RepoLifePolicy',
    data: {
      operation: 'GET',
      filter: `id = ${policyId}`,
      fields: 'id,productCode'
    }
  });

  validateCommandResult(RepoLifePolicy, 'No fue posible cargar la póliza.');

  const policies = Array.isArray(RepoLifePolicy.outData)
    ? RepoLifePolicy.outData
    : [];
  const policy = policies.length > 0 ? policies[0] : null;

  if (!policy || Number(policy.id || 0) !== policyId) {
    throw new Error(`@No se encontró la póliza ${policyId}.`);
  }

  return policy;
}

// MSN-000323: the next term of a cancelled policy is never quoted
function validateOriginalNotCancelled(policyId) {
  doCmd({
    cmd: 'LoadEntities',
    data: {
      entity: 'LifePolicy p JOIN LifePolicy o ON o.id=p.originalPolicyId',
      fields: 'p.id,p.code,p.policyVersion,o.id AS originalId,o.code AS originalCode,o.active AS originalActive,o.inactiveDate AS originalInactiveDate',
      filter: `p.id=${policyId}`,
      noTracking: true
    }
  });

  validateCommandResult(LoadEntities, 'No fue posible validar el estado de la póliza original.');

  const rows = Array.isArray(LoadEntities.outData) ? LoadEntities.outData : [];
  const policy = rows.length > 0 ? rows[0] : null;
  if (!policy || !isCancelled(policy.originalActive, policy.originalInactiveDate)) {
    return;
  }

  const version = Number(policy.policyVersion || 0);
  const label = (policy.code || `id ${policyId}`) + (version > 0 ? ` (versión ${version})` : '');
  throw new Error(
    `@La renovación no puede realizarse: la póliza ${policy.originalCode || ''} (id ${policy.originalId}) se encuentra cancelada desde el ${formatDay(policy.originalInactiveDate)}. ` +
    `No se cotiza la póliza de renovación ${label}.`
  );
}

function isCancelled(active, inactiveDate) {
  const isActive = active === true || active === 1 || String(active).toLowerCase() === 'true' || String(active) === '1';
  return !isActive && inactiveDate !== null && inactiveDate !== undefined && String(inactiveDate) !== '';
}

// The day in Panama (UTC-5, no daylight saving), as the renewal view shows it; inactiveDate is stored in UTC.
function formatDay(value) {
  const text = value instanceof Date ? value.toISOString() : String(value || '');
  const parts = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!parts) return text;
  if (parts[4] === undefined) return `${parts[3]}/${parts[2]}/${parts[1]}`;
  const day = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), Number(parts[4]), Number(parts[5])) - 5 * 3600000);
  return `${String(day.getUTCDate()).padStart(2, '0')}/${String(day.getUTCMonth() + 1).padStart(2, '0')}/${day.getUTCFullYear()}`;
}

function executePolicyQuote(policyId) {
  doCmd({
    cmd: 'QuotePolicy',
    data: {
      policyId: policyId,
      dbMode: true,
      save: true,
      action: 'ANNIVERSARY'
    }
  });

  validateCommandResult(QuotePolicy, 'No fue posible cotizar la póliza.');
  return QuotePolicy;
}

function generateQuotationDocument(policyId) {
  doCmd({
    cmd: 'ExeChain',
    data: {
      chain: 'cmdGenerateQuotationDoc',
      context: `{id:${policyId}}`
    }
  });

  return ExeChain || { ok: false, msg: 'No fue posible generar el documento de cotización.' };
}

function validateCommandResult(result, defaultMessage) {
  if (!result || result.ok !== true) {
    const message = result && result.msg ? result.msg : defaultMessage;
    throw new Error(`@${message}`);
  }
}

function getErrorMessage(error) {
  if (error && error.message) {
    return error.message;
  }

  return String(error || 'Error desconocido al cotizar la póliza.');
}
