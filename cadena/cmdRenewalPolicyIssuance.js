//block
//noreplace
/*
 * @name cmdRenewalPolicyIssuance
 * @author Michael Delgado
 * @email michael.delgado@axxis-systems.com
 * @created 2026/07/21
 * @version 1.4
 * @changed 2026/10/26 MSN-000101: IssuePolicy sends renewalIssuance:true, which the VALIDATE RENEW ISSUE POLICY
 *          interceptor requires to issue a renewal (policy with originalPolicyId).
 * @changed 2026/10/30 MSN-000121: the check "already issued" and the issuance run under a per-policy ChainLock.
 *          The event bus can run the same batch row twice at once; both runs passed the activeDate check and the
 *          renewal was issued twice (documents and the "Renovación ejecutada" event duplicated). The second run now
 *          waits for the lock, re-reads the policy and skips the issuance (ok, nothing written).
 * @changed 2026/12/04 MSN-000323: a renewal whose original policy is cancelled is not issued. The check runs under
 *          the lock, before any write (account, workflow user, issuance); the row fails with the message.
 * @changed 2026/12/04 MSN-000322: before issuing a motor renewal offer, the chassis (VIN) is checked again with
 *          cmdValidateVINMotor. An offer quoted in its batch before a manual exception policy was issued for the
 *          same vehicle and period is no longer issued as a second policy; the row fails with the conflict message.
 * @purpose Update the renewal workflow user and issue the policy.
 * @context.row.policyId Policy identifier to issue.
 * @context.row.loteId Renewal batch identifier used to validate the request context.
 * @context.row.userEmail User assigned to the policy workflow process.
 * @behavior The command does not issue a policy when activeDate is already populated, and only one run per policy
 *           can be between that check and the end of the issuance (ChainLock renewalissue-<policyId>).
 * @note Batch-level duplicate validation is performed before batch creation. This
 *       chain runs inside the active issuance batch and must not block itself.
 */

try {
  const row = getContextRow();
  const policyId = getPositiveInteger(row.policyId);
  const loteId = getPositiveInteger(row.loteId);
  const userEmail = getTrimmedString(row.userEmail || row[2]);

  validateInput(policyId, loteId, userEmail);

  const policy = loadPolicy(policyId);
  if (!policy) {
    return {
      ok: false,
      msg: `No se encontró la póliza ${policyId}.`
    };
  }

  if (hasActiveDate(policy.activeDate)) {
    return {
      ok: false,
      msg: `La póliza ${policyId} ya está emitida.`
    };
  }

  // MSN-000121: check-and-issue under a per-policy lock; a concurrent run of the same row waits and then skips
  const issueLock = acquireIssueLock(policyId);
  try {
    const current = loadPolicy(policyId);
    if (!current) {
      return {
        ok: false,
        msg: `No se encontró la póliza ${policyId}.`
      };
    }

    if (hasActiveDate(current.activeDate)) {
      return {
        ok: true,
        msg: `La póliza ${policyId} ya fue emitida por otra ejecución simultánea de la misma fila; no se emite de nuevo.`
      };
    }

    validateOriginalNotCancelled(policyId);
    validatePolicyQuotation(policyId);
    validateVehicleNotInsured(policyId);
    ensurePolicyAccount(current);

    const processId = getPositiveInteger(current.processId);
    if (processId <= 0) {
      return {
        ok: false,
        msg: `La póliza ${policyId} no tiene un proceso de workflow válido.`
      };
    }

    updateProcessUser(processId, userEmail);
    issuePolicy(policyId);
    updateIssuanceEventUser(policyId, userEmail);
  } finally {
    releaseIssueLock(issueLock);
  }

  return {
    ok: true,
    msg: `La póliza ${policyId} fue emitida correctamente.`
  };
} catch (error) {
  const message = error && error.message
    ? error.message
    : String(error);

  throw new TypeError(`@${message}`);
}

function getContextRow() {
  if (!context || !context.row || typeof context.row !== "object" || Array.isArray(context.row)) {
    throw new Error("El contexto debe contener un objeto row válido.");
  }

  return context.row;
}

function validateInput(policyId, loteId, userEmail) {
  if (policyId <= 0) {
    throw new Error("El identificador de póliza es requerido y debe ser válido.");
  }

  if (loteId <= 0) {
    throw new Error("El identificador de lote es requerido y debe ser válido.");
  }

  if (!userEmail || !isValidEmail(userEmail)) {
    throw new Error("El correo del usuario es requerido y debe ser válido.");
  }
}

function loadPolicy(policyId) {
  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "LifePolicy",
      filter: `id=${policyId}`,
      fields: "id,activeDate,processId,holderId,currency",
      noTracking: true
    }
  });

  if (typeof LoadEntity === "undefined" || !LoadEntity || !LoadEntity.ok) {
    throw new Error(
      LoadEntity && LoadEntity.msg
        ? LoadEntity.msg
        : `No fue posible cargar la póliza ${policyId}.`
    );
  }

  return LoadEntity.outData || null;
}

function ensurePolicyAccount(policy) {
  const policyId = getPositiveInteger(policy && policy.id);
  const holderId = getPositiveInteger(policy && policy.holderId);

  if (policyId <= 0) {
    throw new Error("No fue posible validar la cuenta porque la póliza no es válida.");
  }

  if (holderId <= 0) {
    throw new Error(`La póliza ${policyId} no tiene un titular válido para crear la cuenta.`);
  }

  const accounts = loadAccounts(`lifePolicyId=${policyId}`);
  if (accounts.length > 0) {
    return;
  }

  const account = buildPolicyAccount(policyId, holderId, policy && policy.currency);
  addPolicyAccount(account, policyId);
}

function loadAccounts(filter) {
  doCmd({
    cmd: "RepoAccount",
    data: {
      operation: "GET",
      filter: filter,
      noTracking: true
    }
  });

  const response = typeof RepoAccount === "undefined" ? null : RepoAccount;
  if (!response || response.ok === false) {
    throw new Error(
      response && response.msg
        ? response.msg
        : "No fue posible consultar las cuentas de la póliza."
    );
  }

  return Array.isArray(response.outData) ? response.outData : [];
}

function buildPolicyAccount(policyId, holderId, currency) {
  return {
    id: 0,
    holderId: holderId,
    lifePolicyId: policyId,
    accNo: `TRA${policyId}`,
    type: "TRANSIT",
    currency: getTrimmedString(currency) || "USD",
    investmentPlanCode: null,
    name: "Cuenta Depósito",
    contractId: null,
    code: "TRA",
    bankAccountOpenDate: null,
    bankAccountType: null,
    bankCode: null,
    openingAmount: 0,
    iban: null,
    branchCode: null,
    catalogAccountCode: null,
    creditId: null,
    pensionSchemeId: null,
    checkBookCode: null,
    fundId: null,
    pensionAccountType: null,
    pensionMemberId: null
  };
}

function addPolicyAccount(account, policyId) {
  doCmd({
    cmd: "RepoAccount",
    data: {
      operation: "ADD",
      entity: account
    }
  });

  if (typeof RepoAccount === "undefined" || !RepoAccount || RepoAccount.ok === false) {
    throw new Error(
      RepoAccount && RepoAccount.msg
        ? RepoAccount.msg
        : `No fue posible crear la cuenta de la póliza ${policyId}.`
    );
  }
}

// MSN-000323: the next term of a cancelled policy is never issued
function validateOriginalNotCancelled(policyId) {
  const rows = loadEntities(
    'LifePolicy p JOIN LifePolicy o ON o.id=p.originalPolicyId',
    'p.id,p.code,p.policyVersion,o.id AS originalId,o.code AS originalCode,o.active AS originalActive,o.inactiveDate AS originalInactiveDate',
    `p.id=${policyId}`
  );
  const policy = rows.length > 0 ? rows[0] : null;
  if (!policy || !isCancelled(policy.originalActive, policy.originalInactiveDate)) {
    return;
  }

  const version = Number(policy.policyVersion || 0);
  const label = (policy.code || `id ${policyId}`) + (version > 0 ? ` (versión ${version})` : '');
  throw new Error(
    `La renovación no puede realizarse: la póliza ${policy.originalCode || ''} (id ${policy.originalId}) se encuentra cancelada desde el ${formatDay(policy.originalInactiveDate)}. ` +
    `No se emite la póliza de renovación ${label}.`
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

function validatePolicyQuotation(policyId) {
  const policyEvents = loadEntities(
    'PolicyEvent',
    'id,lifePolicyId,name',
    `lifePolicyId=${policyId} AND name IN ('Quoted','Cotizado')`
  );

  if (policyEvents.length === 0) {
    throw new Error(`La póliza ${policyId} debe cotizarse antes de emitirse.`);
  }

  const payPlans = loadEntities(
    'PayPlan',
    'id,lifePolicyId',
    `lifePolicyId=${policyId}`
  );

  if (payPlans.length === 0) {
    throw new Error(`La póliza ${policyId} no tiene plan de pago. Debe cotizarse antes de emitirse.`);
  }
}

// MSN-000322: the batch quote checked the VIN when the offer was quoted; a policy issued afterwards for the same vehicle
// and period (a manual exception) is only caught here. Only a found conflict blocks: a missing VIN was the quote's call.
function validateVehicleNotInsured(policyId) {
  doCmd({
    cmd: "DoQuery",
    data: {
      sql: `SELECT COUNT(1) AS vehicles FROM InsuredObject io JOIN ObjectDefinition od ON od.id = io.objectDefinitionId WHERE io.lifePolicyId = ${policyId} AND od.code = 'DTAUT'`
    }
  });

  if (typeof DoQuery === "undefined" || !DoQuery || DoQuery.ok === false) {
    throw new Error(`No fue posible leer el vehículo de la póliza ${policyId}.`);
  }

  const rows = Array.isArray(DoQuery.outData) ? DoQuery.outData : [];
  if (rows.length === 0 || Number(rows[0].vehicles || 0) === 0) {
    return;
  }

  doCmd({
    cmd: "ExeChain",
    data: {
      chain: "cmdValidateVINMotor",
      context: JSON.stringify({ policyId: policyId })
    }
  });

  if (typeof ExeChain === "undefined" || !ExeChain || ExeChain.ok === false) {
    throw new Error(
      ExeChain && ExeChain.msg
        ? `No fue posible validar el VIN de la póliza ${policyId}: ${String(ExeChain.msg).replace(/^@/, "")}`
        : `No fue posible validar el VIN de la póliza ${policyId}.`
    );
  }

  const check = ExeChain.outData || {};
  if (check.exists === true) {
    throw new Error(`La renovación ${policyId} no se emite: ${check.msg}`);
  }
}

function loadEntities(entity, fields, filter) {
  doCmd({
    cmd: 'LoadEntities',
    data: {
      entity: entity,
      fields: fields,
      filter: filter,
      noTracking: true
    }
  });

  const response = typeof LoadEntities === 'undefined' ? null : LoadEntities;
  if (!response || response.ok === false) {
    throw new Error(
      response && response.msg
        ? response.msg
        : `No fue posible consultar la entidad ${entity}.`
    );
  }

  return Array.isArray(response.outData) ? response.outData : [];
}

function updateProcessUser(processId, userEmail) {
  doCmd({
    cmd: "SetField",
    data: {
      entity: "Proceso",
      entityId: processId,
      fieldValue: `[Usuario]='${escapeSqlString(userEmail)}'`
    }
  });

  if (typeof SetField === "undefined" || !SetField || !SetField.ok) {
    throw new Error(
      SetField && SetField.msg
        ? SetField.msg
        : `No fue posible actualizar el usuario del proceso ${processId}.`
    );
  }
}

function issuePolicy(policyId) {
  doCmd({
    cmd: "IssuePolicy",
    data: {
      policyId: policyId,
      state: "ACTIVE",
      renewalIssuance: true // MSN-000101: renewal batch issuance, checked by VALIDATE RENEW ISSUE POLICY
    }
  });

  if (typeof IssuePolicy === "undefined" || !IssuePolicy || !IssuePolicy.ok) {
    throw new Error(
      IssuePolicy && IssuePolicy.msg
        ? IssuePolicy.msg
        : `No fue posible emitir la póliza ${policyId}.`
    );
  }
}

function updateIssuanceEventUser(policyId, userEmail) {
  const sql = `
    UPDATE eventRow
    SET
      [user] = '${escapeSqlString(userEmail)}',
      [name] = 'Renovación ejecutada',
      [type] = 'anniversary'
    FROM [PolicyEvent] eventRow
    INNER JOIN (
      SELECT TOP (1) id AS eventId
      FROM [PolicyEvent]
      WHERE lifePolicyId = ${policyId}
        AND [type] = 'ACTION'
        AND [user] = 'SUPERVISOR'
        AND [name] NOT IN ('Quoted', 'Cotizado')
      ORDER BY id DESC
    ) latestEvent ON latestEvent.eventId = eventRow.id;`;

  doCmd({ cmd: 'DoQuery', data: { sql: sql } });

  if (typeof DoQuery === 'undefined' || !DoQuery || DoQuery.ok === false) {
    throw new Error(DoQuery && DoQuery.msg
      ? DoQuery.msg
      : `No fue posible actualizar el usuario del evento de emisión de la póliza ${policyId}.`);
  }
}

// MSN-000121: one issuance per renewal policy at a time. Another run holding the lock means the same row is being
// issued right now: wait for it (up to ~3 minutes) instead of failing, so that run's result is the one that counts.
function acquireIssueLock(policyId) {
  const key = `renewalissue-${policyId}`;
  for (let attempt = 1; attempt <= 180; attempt++) {
    doCmd({ cmd: "ChainLock", data: { operation: "LOCK", key: key, ttl: 600 } });
    const response = typeof ChainLock === "undefined" ? null : ChainLock;
    if (response && response.ok && response.outData && response.outData.token) {
      return { key: key, token: response.outData.token };
    }

    if (!response || !response.outData || response.outData.locked !== false) {
      throw new Error(
        response && response.msg
          ? `No fue posible bloquear la emisión de la póliza ${policyId}: ${response.msg}`
          : `No fue posible bloquear la emisión de la póliza ${policyId}.`
      );
    }

    waitOneSecond();
  }

  throw new Error(`La póliza ${policyId} se está emitiendo en otro proceso. Reintente en unos minutos.`);
}

function releaseIssueLock(lock) {
  if (!lock || !lock.token) {
    return;
  }

  try {
    doCmd({ cmd: "ChainLock", data: { operation: "UNLOCK", key: lock.key, token: lock.token } });
  } catch (error) {
    // the lock expires on its own after its ttl
  }
}

function waitOneSecond() {
  doCmd({ cmd: "DoQuery", data: { sql: "WAITFOR DELAY '00:00:01'; SELECT 1 AS waited;" } });
}

function hasActiveDate(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function getPositiveInteger(value) {
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue > 0 ? numberValue : 0;
}

function getTrimmedString(value) {
  return String(value === null || value === undefined ? "" : value).trim();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function escapeSqlString(value) {
  return String(value === null || value === undefined ? "" : value).replace(/'/g, "''");
}

/*
  @test
  { row: { policyId: 3490, loteId: 330, userEmail: "usuario@empresa.com" } }
*/
