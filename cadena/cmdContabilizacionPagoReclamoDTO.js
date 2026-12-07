//block
//noreplace

/**
 * @author Michael Delgado
 * @email michael.delgado@axxis-systems.com
 * @created 2026-01-13
 * @name cmdContabilizacionPagoReclamoDTO
 * @version 1.4
 * @purpose Builds the accounting DTO for a claim payment for any line of business.
 * @param context.id ClaimPayment identifier.
 * @test: { id: 18 }
 * @history 1.2 2026-11-19 MSN-000212 (AXX-10554): a request from view 48 can carry taxes, withholdings and deductions,
 *   so its total is the net. monto (payment line and its bank counter-account) stays the total, i.e. the net; the
 *   reinsurance share and the acceptants keep using the gross amount (reinsuranceBase), as before.
 * @history 1.3 2026-11-27 MSN-000286 (AXX-12162): returns cuentaPago, the account of the payment line. The product's
 *   account comes first (table CuentasReservaReclamo, row Pago, column '<line>-<product>', e.g. '52-FRAUDE'); an empty
 *   cell or a missing column falls back to the line's account as before (table CuentasEmisionGeneral, row PagoReclamo
 *   or GastoReclamo, column of the line). Template PagoReclamo reads _cuentaPago.
 * @history 1.4 2026-12-07 MSN-000336 (AXX-14079): returns retencion (the request's retentions; a merged request adds its
 *   child requests), montoDebe (monto + retencion, the debit of the payment line) and cuentaRetencion (table
 *   CuentasReservaReclamo, row Retencion, column '<line>-<product>' first, then the line's column; resolved and checked
 *   against the chart of accounts only when retencion != 0). Template PagoReclamo credits _retencion to
 *   _cuentaRetencion only when it is not 0; a request without retention posts as before.
 */

try {
  const paymentId = getPositiveInteger(context && context.id);
  validateInput(paymentId);

  const payment = loadEntity(
    'ClaimPayment',
    `id=${paymentId}`,
    'claimId,total,grossAmount,retentions,payoutId,sourceAccountId,producer,parentId'
  );
  const isMergedPayment = getTrimmedString(payment && payment.producer).toUpperCase() === 'MERGED';
  // A regular payment keeps the existing single-reserve calculation.
  // A merged payment aggregates the child requests linked by parentId.
  const paymentItems = isMergedPayment
    ? loadMergedPayments(paymentId)
    : [payment];
  if (!isMergedPayment) {
    validatePayment(payment, paymentId);
  } else {
    validateMergedPayment(payment, paymentId, paymentItems);
  }
  const paymentContexts = paymentItems.map(item => buildPaymentContext(item));
  const payout = paymentContexts[0].payout;
  const paymentTotal = paymentContexts.reduce((total, item) => total + toNumber(item.payment.total), 0);
  const reinsuranceAmount = paymentContexts.reduce((total, item) => {
    return total + calculateProportionalReinsurance(
      sumCededReserve(item.cessions),
      reinsuranceBase(item.payment),
      item.payout.reserved
    );
  }, 0);

  const account = loadEntity(
    'Account',
    `id=${getPositiveInteger(payment.sourceAccountId)}`,
    'catalogAccountCode'
  );
  if (!account || !getTrimmedString(account.catalogAccountCode)) {
    throw new Error('No se recuperó la cuenta bancaria del pago');
  }

  const claim = loadEntity(
    'Claim',
    `id=${getPositiveInteger(paymentItems[0].claimId)}`,
    'lifePolicyId'
  );
  if (!claim || getPositiveInteger(claim.lifePolicyId) <= 0) {
    throw new Error('No se recuperó información válida del reclamo');
  }

  const policy = loadEntity(
    'LifePolicy',
    `id=${getPositiveInteger(claim.lifePolicyId)}`,
    null
  );
  if (!policy || !getTrimmedString(policy.lob)) {
    throw new Error('No se recuperó información válida de la póliza');
  }

  const acceptants = mergeAcceptants(paymentContexts.map(item => getCededAcceptants(
    item.cessions,
    reinsuranceBase(item.payment),
    item.payout.reserved,
    policy
  )));

  const lob = loadEntity(
    'LOB',
    `code='${escapeSqlString(policy.lob)}'`,
    'name'
  );
  if (!lob || !getTrimmedString(lob.name)) {
    throw new Error('No se recuperó el nombre del ramo de la póliza');
  }

  const tipoPago = getTrimmedString(payout.reserveType) === 'IN'
    ? 'PagoReclamo'
    : 'GastoReclamo';
  const conceptoPago = tipoPago === 'GastoReclamo' ? 'Gasto' : 'Pago';
  const codigoPago = tipoPago === 'GastoReclamo'
    ? 'GastosSiniestros'
    : 'PagosSiniestros';
  const cuentaPago = getCuentaPago(policy, tipoPago);
  const monto = Math.abs(toNumber(paymentTotal));
  // MSN-000336: the retention withheld from the payee; the payment line debits net + retention.
  const retencion = Math.abs(toDecimal(paymentItems.reduce((total, item) => total + toNumber(item && item.retentions), 0)));
  const montoDebe = toDecimal(monto + retencion);
  const cuentaRetencion = retencion !== 0 ? getCuentaRetencion(policy) : '';
  const mergedPaymentDetail = isMergedPayment
    ? ` Solicitudes fusionadas: ${paymentItems.map(item => {
      return `#${getPositiveInteger(item && item.id)} (${toNumber(item && item.total).toFixed(2)})`;
    }).join(', ')}`
    : '';

  return [{
    monto: monto,
    montoDebe: montoDebe,
    retencion: retencion,
    cuentaRetencion: cuentaRetencion,
    reaseguroCedido: reinsuranceAmount,
    aceptantes: acceptants,
    cuentaBancaria: getTrimmedString(account.catalogAccountCode),
    reclamoId: getPositiveInteger(paymentItems[0].claimId),
    code: codigoPago,
    lob: getTrimmedString(policy.lob),
    referencia: `Liquidación Reclamo # ${paymentItems[0].claimId} Solicitud # ${paymentId}`,
    description: `${conceptoPago} de reclamo ${paymentItems[0].claimId} Póliza ${getTrimmedString(policy.code)} Solicitud ${paymentId}${mergedPaymentDetail}`,
    unique: `TX-R#${payment.claimId}-S#${paymentId}`,
    ramo: getTrimmedString(lob.name),
    tipoPago: tipoPago,
    cuentaPago: cuentaPago,
    id: paymentId
  }];
} catch (error) {
  throw new Error(getErrorMessage(error));
}

function validateInput(paymentId) {
  if (paymentId <= 0) {
    throw new Error('Debe indicar un identificador válido del pago del reclamo');
  }
}

function validatePayment(payment, paymentId) {
  if (!payment) {
    throw new Error(`No se recuperó la solicitud de pago ${paymentId}`);
  }

  if (getPositiveInteger(payment.claimId) <= 0) {
    throw new Error('La solicitud de pago no tiene un reclamo válido');
  }

  if (getPositiveInteger(payment.payoutId) <= 0) {
    throw new Error('La solicitud de pago no tiene una reserva válida');
  }

  if (getPositiveInteger(payment.sourceAccountId) <= 0) {
    throw new Error('La solicitud de pago no tiene una cuenta bancaria válida');
  }

  if (!Number.isFinite(Number(payment.total))) {
    throw new Error('La solicitud de pago no tiene un monto válido');
  }
}

function validateMergedPayment(payment, paymentId, paymentItems) {
  if (!payment) {
    throw new Error(`No se recuperó la solicitud de pago ${paymentId}`);
  }

  if (getRows(paymentItems).length === 0) {
    throw new Error(`No se encontraron solicitudes asociadas a la solicitud de fusión ${paymentId}`);
  }

  if (getPositiveInteger(payment.sourceAccountId) <= 0) {
    throw new Error('La solicitud de pago no tiene una cuenta bancaria válida');
  }
}

function loadMergedPayments(parentId) {
  const payments = loadEntities(
    'ClaimPayment',
    `parentId=${getPositiveInteger(parentId)}`,
    'id,claimId,total,grossAmount,retentions,payoutId,sourceAccountId,producer,parentId'
  );

  if (payments.length === 0) {
    throw new Error(`No se encontraron solicitudes asociadas a la solicitud de fusión ${parentId}`);
  }

  payments.forEach(payment => validateMergedChildPayment(
    payment,
    getPositiveInteger(payment && payment.id)
  ));
  return payments;
}

function validateMergedChildPayment(payment, paymentId) {
  if (!payment) {
    throw new Error(`No se recuperó la solicitud de pago ${paymentId}`);
  }

  if (getPositiveInteger(payment.claimId) <= 0) {
    throw new Error('La solicitud de pago no tiene un reclamo válido');
  }

  if (getPositiveInteger(payment.payoutId) <= 0) {
    throw new Error('La solicitud de pago no tiene una reserva válida');
  }

  if (!Number.isFinite(Number(payment.total))) {
    throw new Error('La solicitud de pago no tiene un monto válido');
  }
}

function buildPaymentContext(payment) {
  const item = payment || {};
  const payoutId = getPositiveInteger(item.payoutId);
  const payout = loadEntity(
    'LifeCoveragePayout',
    `id=${payoutId}`,
    'reserveType,reserved'
  );

  if (!payout) {
    throw new Error(`No se recuperó información de la reserva del pago ${getPositiveInteger(item.id)}`);
  }

  return {
    payment: item,
    payout: payout,
    cessions: loadCededCessions(payoutId)
  };
}

function mergeAcceptants(acceptantLists) {
  const grouped = {};

  getRows(acceptantLists).forEach(list => {
    getRows(list).forEach(item => {
      const contactId = getPositiveInteger(item && item.codigo);
      const accountCode = getTrimmedString(item && item.cuentaContable);
      if (contactId <= 0) return;

      const key = `${contactId}|${accountCode}`;
      if (!grouped[key]) {
        grouped[key] = {
          monto: 0,
          codigo: contactId,
          debe: 0,
          habe: 0,
          cuentaContable: accountCode
        };
      }

      grouped[key].monto = toDecimal(grouped[key].monto + toNumber(item.monto));
      grouped[key].debe = toDecimal(grouped[key].debe + toNumber(item.debe));
      grouped[key].habe = toDecimal(grouped[key].habe + toNumber(item.habe));
    });
  });

  return Object.keys(grouped).map(key => grouped[key]);
}

function loadEntity(entity, filter, fields) {
  const data = {
    entity: entity,
    operation: 'GET',
    filter: filter,
    noTracking: true
  };

  if (getTrimmedString(fields)) {
    data.fields = fields;
  }

  doCmd({
    cmd: 'LoadEntity',
    data: data
  });

  const response = typeof LoadEntity === 'undefined' ? null : LoadEntity;
  if (!response || response.ok === false) {
    throw new Error(response && response.msg
      ? response.msg
      : `No fue posible recuperar la entidad ${entity}`);
  }

  const outputData = response.outData;
  if (Array.isArray(outputData)) {
    return outputData.length > 0 ? outputData[0] : null;
  }

  return outputData && typeof outputData === 'object' ? outputData : null;
}

function loadEntities(entity, filter, fields) {
  const data = {
    entity: entity,
    operation: 'GET',
    filter: filter,
    noTracking: true
  };

  if (getTrimmedString(fields)) {
    data.fields = fields;
  }

  doCmd({
    cmd: 'LoadEntities',
    data: data
  });

  const response = typeof LoadEntities === 'undefined' ? null : LoadEntities;
  if (!response || response.ok === false) {
    throw new Error(response && response.msg
      ? response.msg
      : `No fue posible recuperar las entidades ${entity}`);
  }

  return getRows(response.outData);
}

function loadCededCessions(payoutId) {
  doCmd({
    cmd: 'RepoLossCession',
    data: {
      operation: 'GET',
      filter: `lifeCoveragePayoutId=${getPositiveInteger(payoutId)}`,
      noTracking: true
    }
  });

  const response = typeof RepoLossCession === 'undefined'
    ? null
    : RepoLossCession;

  if (!response || response.ok === false) {
    throw new Error(response && response.msg
      ? response.msg
      : 'No fue posible recuperar la distribución de reaseguro');
  }

  return getRows(response.outData).filter(item => {
    return getPositiveInteger(item && item.id) > 0;
  });
}

function sumCededReserve(cessions) {
  return getRows(cessions).reduce((total, item) => {
    return total + toNumber(item && item.cededReserve);
  }, 0);
}

function getCededAcceptants(cessions, paymentAmount, payoutReserved, policy) {
  const cessionIds = getRows(cessions)
    .map(item => getPositiveInteger(item && item.id))
    .filter(id => id > 0);

  if (cessionIds.length === 0) {
    return [];
  }

  const parts = loadCessionParts(cessionIds);
  const accountRules = loadReinsuranceAccountRules();
  const paymentRatio = getPaymentRatio(paymentAmount, payoutReserved);
  const cessionsById = {};

  getRows(cessions).forEach(cession => {
    cessionsById[getPositiveInteger(cession.id)] = cession;
  });

  const groupedAcceptants = groupAcceptantsByContact(
    parts,
    cessionsById,
    paymentRatio
  );

  return groupedAcceptants.map(group => {
    const accountRule = getFirstMatchingAccountRule(
      accountRules,
      policy,
      group.lossCession,
      group.lossCessionPart
    );

    return {
      monto: group.monto,
      codigo: group.contactId,
      debe: group.monto > 0 ? group.monto : 0,
      habe: group.monto < 0 ? Math.abs(group.monto) : 0,
      cuentaContable: accountRule
        ? getTrimmedString(accountRule.cdgocont)
        : ''
    };
  });
}

function groupAcceptantsByContact(parts, cessionsById, paymentRatio) {
  const grouped = {};

  // Aggregate the proportional ceded amount before evaluating account formulas.
  getRows(parts).forEach(part => {
    const contactId = getPositiveInteger(part && part.contactId);
    const cession = cessionsById[getPositiveInteger(part.lossCessionId)];
    const cededReserve = toNumber(cession && cession.cededReserve);
    const split = toNumber(part.split) / 100;
    const amount = toDecimal(cededReserve * paymentRatio * split);

    if (contactId <= 0) {
      return;
    }

    if (!grouped[contactId]) {
      grouped[contactId] = {
        contactId: contactId,
        monto: 0,
        lossCession: cession || null,
        lossCessionPart: Object.assign({}, part, {
          contactId: contactId,
          monto: 0,
          amount: 0
        })
      };
    }

    grouped[contactId].monto = toDecimal(grouped[contactId].monto + amount);
    grouped[contactId].lossCessionPart.monto = grouped[contactId].monto;
    grouped[contactId].lossCessionPart.amount = grouped[contactId].monto;
  });

  return Object.keys(grouped).map(contactId => {
    const group = grouped[contactId];
    return {
      contactId: group.contactId,
      monto: toDecimal(group.monto),
      lossCession: group.lossCession,
      lossCessionPart: group.lossCessionPart
    };
  });
}

function loadCessionParts(cessionIds) {
  doCmd({
    cmd: 'LoadEntities',
    data: {
      entity: 'LossCessionPart',
      operation: 'GET',
      filter: `lossCessionId IN (${cessionIds.join(',')})`,
      noTracking: true
    }
  });

  const response = typeof LoadEntities === 'undefined' ? null : LoadEntities;
  if (!response || response.ok === false) {
    throw new Error(response && response.msg
      ? response.msg
      : 'No fue posible recuperar los aceptantes del reaseguro');
  }

  return getRows(response.outData);
}

/**
 * MSN-000286: the account of the payment line. The product's account (CuentasReservaReclamo, row Pago,
 * column '<line>-<product>') wins when its cell has a value; otherwise the line's account, the same
 * lookup the template did before (CuentasEmisionGeneral, row PagoReclamo or GastoReclamo, column of the line).
 */
function getCuentaPago(policy, tipoPago) {
  const lob = getTrimmedString(policy && policy.lob);
  const product = getTrimmedString(policy && policy.productCode);

  const productAccount = lob && product
    ? getAccountTableCell(loadAccountTable('CuentasReservaReclamo'), 'Pago', `${lob}-${product}`)
    : '';
  if (productAccount) {
    return productAccount;
  }

  return getAccountTableCell(loadAccountTable('CuentasEmisionGeneral'), tipoPago, lob);
}

/**
 * MSN-000336: the account of the retention line. CuentasReservaReclamo, row Retencion: the product's column
 * '<line>-<product>' when its cell has a value, otherwise the line's column. It must be a posting account of the chart.
 */
function getCuentaRetencion(policy) {
  const lob = getTrimmedString(policy && policy.lob);
  const product = getTrimmedString(policy && policy.productCode);
  const rows = loadAccountTable('CuentasReservaReclamo');
  const account = (lob && product ? getAccountTableCell(rows, 'Retencion', `${lob}-${product}`) : '')
    || getAccountTableCell(rows, 'Retencion', lob);
  if (!account) {
    throw new Error(`No hay cuenta de retención para el ramo ${lob} / producto ${product}: configure la fila Retencion de la tabla CuentasReservaReclamo`);
  }

  const catalogAccount = loadEntity(
    'CatalogAccount',
    `code='${escapeSqlString(account)}'`,
    'code,isDetail'
  );
  if (!catalogAccount || catalogAccount.isDetail !== true) {
    throw new Error(`La cuenta de retención ${account} (tabla CuentasReservaReclamo, fila Retencion) no existe o no es de movimiento en el catálogo contable`);
  }

  return account;
}

function loadAccountTable(tableName) {
  doCmd({
    cmd: 'GetFullTable',
    data: {
      table: tableName
    }
  });

  const response = typeof GetFullTable === 'undefined' ? null : GetFullTable;
  if (!response || response.ok === false || !response.outData) {
    throw new Error(response && response.msg
      ? response.msg
      : `No fue posible recuperar la tabla de cuentas ${tableName}`);
  }

  return getRows(JSON.parse(JSON.stringify(response.outData)));
}

// Rows are keyed by their "Cuenta" column; the header row names the other columns.
function getAccountTableCell(rows, rowKey, columnKey) {
  const header = getRows(rows[0]).map(normalizeKey);
  const keyIndex = header.indexOf('CUENTA');
  const columnIndex = header.indexOf(normalizeKey(columnKey));
  if (keyIndex < 0 || columnIndex < 0) {
    return '';
  }

  const row = rows.slice(1).find(item => normalizeKey(getRows(item)[keyIndex]) === normalizeKey(rowKey));
  return row ? getTrimmedString(row[columnIndex]) : '';
}

function normalizeKey(value) {
  return getTrimmedString(value).toUpperCase();
}

function loadReinsuranceAccountRules() {
  doCmd({
    cmd: 'GetFullTable',
    data: {
      table: 'CuentaReaseguradorReclamo'
    }
  });

  const response = typeof GetFullTable === 'undefined' ? null : GetFullTable;
  if (!response || response.ok === false) {
    throw new Error(response && response.msg
      ? response.msg
      : 'No fue posible recuperar la configuración de cuentas de reaseguro');
  }

  const tableRows = getRows(response.outData);
  if (tableRows.length < 2) {
    return [];
  }

  const headers = getRows(tableRows[0]).map(header => {
    return getTrimmedString(header);
  });

  if (headers.length === 0) {
    throw new Error('La tabla de cuentas de reaseguro no tiene encabezados');
  }

  return tableRows.slice(1).map(row => {
    const values = getRows(row);
    const accountRule = {};

    headers.forEach((header, index) => {
      if (header) {
        accountRule[header] = values[index];
      }
    });

    return accountRule;
  }).filter(rule => {
    return getTrimmedString(rule.formula);
  });
}

function getFirstMatchingAccountRule(rules, policy, lossCession, lossCessionPart) {
  const formulaContext = {
    policy: policy,
    poliza: policy,
    lossCession: lossCession,
    lossCessionPart: lossCessionPart
  };

  return getRows(rules).find(rule => {
    return evaluateAccountFormula(rule.formula, formulaContext);
  }) || null;
}

function evaluateAccountFormula(formula, formulaContext) {
  const expression = getTrimmedString(formula);
  if (!expression) {
    return false;
  }

  try {
    // Account formulas are trusted configuration maintained in the database.
    const evaluator = new Function(
      'context',
      'policy',
      'poliza',
      'lossCession',
      'lossCessionPart',
      `return Boolean(${expression});`
    );

    return evaluator(
      formulaContext,
      formulaContext.policy,
      formulaContext.poliza,
      formulaContext.lossCession,
      formulaContext.lossCessionPart
    ) === true;
  } catch (error) {
    throw new Error(`No fue posible evaluar la fórmula de cuenta de reaseguro: ${getErrorMessage(error)}`);
  }
}

function getPaymentRatio(paymentAmount, payoutReserved) {
  const payment = toNumber(paymentAmount);
  const reserved = toNumber(payoutReserved);

  if (reserved === 0 || payment === 0) {
    return 0;
  }

  return payment / reserved;
}

function calculateProportionalReinsurance(cededReserve, paymentAmount, payoutReserved) {
  const paid = toNumber(paymentAmount);
  const baseAmount = toNumber(payoutReserved);

  if (baseAmount === 0 || paid === 0) {
    return 0;
  }

  return Math.abs(toDecimal(toNumber(cededReserve) * (paid / baseAmount)));
}

function getPositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

function getTrimmedString(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

// MSN-000212: the gross amount of the request (before taxes, withholdings and deductions); total when it has none.
function reinsuranceBase(payment) {
  const gross = Number(payment && payment.grossAmount);
  return Number.isFinite(gross) && gross !== 0 ? gross : toNumber(payment && payment.total);
}

function toDecimal(value) {
  return Number((Math.round((toNumber(value) + Number.EPSILON) * 100) / 100).toFixed(2));
}

function getRows(value) {
  return Array.isArray(value) ? value : [];
}

function escapeSqlString(value) {
  return getTrimmedString(value).replace(/'/g, "''");
}

function getErrorMessage(error) {
  if (error && error.message) return error.message;
  return String(error || 'Error desconocido');
}
