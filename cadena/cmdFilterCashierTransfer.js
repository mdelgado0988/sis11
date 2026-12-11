//block
//noreplace

/**
 * @author Michael Delgado
 * @created 2026/09/09
 * @name cmdFilterCashierTransfer
 * @version 1.1
 * @purpose Query cashier transfers through RepoTransfer, group them by allocation
 *          and return a FilterTransfer-compatible movement payload.
 * @context The same filter parameters accepted by FilterTransfer:
 *          workspaceId, groupByAllocation, size, page, currency, allocated,
 *          external, executed, concept, minAmount, maxAmount, month,
 *          claimPaymentId, allocationId, fromDate, toDate, id, paymentMethod,
 *          incomeType, policy and payerId.
 * @notes Related transfers are loaded without the workspace restriction so
 *        reversals linked to an allocation are kept in AllocationMovements.
 * @paged 1.1 (MSN-000004): with paged: true the chain returns { rows, total }.
 *        It groups and filters a light list of the matching transfers (the same
 *        rules as the default mode) and loads the full records only for the
 *        groups of the requested page. Without paged the answer is unchanged:
 *        the array of the requested page (the Cashier view uses it that way).
 */

try {
  const input = normalizeInput(context || {});
  if (input.paged) return loadPage(input);

  const filteredGroups = loadAllGroups(input);
  const start = input.page * input.size;
  const data = filteredGroups.slice(start, start + input.size);

  return data;
} catch (error) {
  throw new TypeError(`@${error && error.message ? error.message : String(error)}`);
}

function loadAllGroups(input) {
  const baseFilter = buildFilter(input);
  const transfers = filterByPaymentMethod(loadTransfers(baseFilter), input.paymentMethod);

  const allocationIds = uniquePositiveIds(transfers
    .map(item => item && item.allocationId));
  const relatedTransfers = allocationIds.length > 0
    ? loadTransfers(`allocationId IN (${allocationIds.join(',')}) AND status = 1 AND executed = 1`)
    : [];

  return groupAndFilter(mergeTransfers(transfers, relatedTransfers), input);
}

function groupAndFilter(allTransfers, input) {
  const policyIds = resolvePolicyIds(input);
  const filteredTransfers = filterByPolicyAndPayer(allTransfers, input, policyIds);
  const groups = buildGroups(filteredTransfers, input);

  return input.cashier
    ? groups.filter(group => getText(group && group.user)
      .toLowerCase()
      .includes(input.cashier.toLowerCase()))
    : groups;
}

function buildGroups(records, input) {
  return input.groupByAllocation
    ? groupByAllocation(records, records)
    : records.map(item => ({
        ...item,
        AllocationMovements: []
      }));
}

// Paged mode: the same groups as loadAllGroups, computed on light rows that
// carry only the columns the grouping and the requested filters read. Full
// records are loaded for the groups of the requested page only. A payment
// method filter needs the split payments of every transfer, so it keeps the
// full load and only adds the total.
function loadPage(input) {
  const start = input.page * input.size;
  if (input.paymentMethod) {
    const allGroups = loadAllGroups(input);
    return { rows: allGroups.slice(start, start + input.size), total: allGroups.length };
  }

  const fields = ['id', 'allocationId', 'status'];
  if (input.cashier) fields.push('isExternal', 'reversalDate', 'concept', '[user]');
  if (input.policy || input.payerId > 0) fields.push('lifePolicyId');
  if (input.payerId > 0) fields.push('jIncomeTypeForm');

  const baseFilter = buildFilter(input);
  const transfers = loadLightTransfers(baseFilter, fields);
  const allocationIds = uniquePositiveIds(transfers.map(item => item && item.allocationId));
  // Transfers of the base list are left out (mergeTransfers keeps the first
  // copy); CASE also counts a base condition that compares a NULL as not met.
  const relatedTransfers = allocationIds.length > 0
    ? loadLightTransfers(`allocationId IN ${idList(allocationIds)} AND status = 1 AND executed = 1`
      + ` AND CASE WHEN (${baseFilter}) THEN 1 ELSE 0 END = 0`, fields)
    : [];
  const allTransfers = mergeTransfers(transfers, relatedTransfers);
  if (input.policy || input.payerId > 0) attachInstallmentPolicies(allTransfers);

  const groups = groupAndFilter(allTransfers, input);
  const pageIds = new Set();
  groups.slice(start, start + input.size).forEach(group => [group]
    .concat(group.AllocationMovements || [])
    .forEach(item => {
      const id = positiveInteger(item && item.id);
      if (id > 0) pageIds.add(id);
    }));

  const fullById = new Map();
  if (pageIds.size > 0) {
    loadTransfers(`id IN ${idList(Array.from(pageIds))}`)
      .forEach(item => fullById.set(positiveInteger(item && item.id), item));
  }

  // Same order as the light list, so the groups, their primary movement and
  // their children come out exactly as in the default mode.
  const pageRecords = allTransfers
    .filter(item => pageIds.has(positiveInteger(item && item.id)))
    .map(item => {
      const full = fullById.get(positiveInteger(item && item.id));
      if (!full) throw new Error(`No fue posible consultar el movimiento ${item && item.id}.`);
      return full;
    });

  return { rows: buildGroups(pageRecords, input), total: groups.length };
}

function loadLightTransfers(filter, fields) {
  doCmd({
    cmd: 'LoadEntities',
    // Same order as RepoTransfer GET without size: newest id first.
    data: { entity: '[Transfer]', fields: fields.join(', '), filter: `${filter} ORDER BY id DESC`, noTracking: true }
  });

  if (typeof LoadEntities === 'undefined' || !LoadEntities || LoadEntities.ok === false) {
    throw new Error(LoadEntities && LoadEntities.msg
      ? LoadEntities.msg
      : 'No fue posible consultar los movimientos de caja.');
  }

  return Array.isArray(LoadEntities.outData) ? LoadEntities.outData : [];
}

function attachInstallmentPolicies(records) {
  const allocationIds = uniquePositiveIds(records.map(item => item && item.allocationId));
  const byAllocation = new Map();
  if (allocationIds.length > 0) {
    doCmd({
      cmd: 'LoadEntities',
      data: {
        entity: 'AllocationInstallment',
        fields: 'allocationId, lifePolicyId',
        filter: `allocationId IN ${idList(allocationIds)}`,
        noTracking: true
      }
    });

    if (typeof LoadEntities === 'undefined' || !LoadEntities || LoadEntities.ok === false) {
      throw new Error(LoadEntities && LoadEntities.msg
        ? LoadEntities.msg
        : 'No fue posible consultar las cuotas de las asignaciones.');
    }
    (Array.isArray(LoadEntities.outData) ? LoadEntities.outData : []).forEach(item => {
      const allocationId = positiveInteger(item && item.allocationId);
      if (!byAllocation.has(allocationId)) byAllocation.set(allocationId, []);
      byAllocation.get(allocationId).push(item);
    });
  }

  records.forEach(item => {
    const allocationId = positiveInteger(item && item.allocationId);
    if (allocationId > 0) item.Allocation = { InstallmentPremiums: byAllocation.get(allocationId) || [] };
  });
}

// One JSON literal instead of thousands of IN constants: SQL Server compiles a
// long IN list slowly (16 s for 15,000 ids, measured).
function idList(ids) {
  return `(SELECT CAST([value] AS int) FROM OPENJSON('[${ids.join(',')}]'))`;
}

function normalizeInput(source) {
  let value = source;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch (error) {
      value = {};
    }
  }
  value = value && typeof value === 'object' ? value : {};
  return {
    workspaceId: positiveInteger(value.workspaceId),
    groupByAllocation: value.groupByAllocation !== false,
    size: Math.min(Math.max(positiveInteger(value.size) || 15, 1), 5000),
    page: Math.max(integer(value.page), 0),
    currency: getText(value.currency),
    allocated: value.allocated,
    external: value.external,
    executed: value.executed,
    status: value.status === undefined || value.status === null ? null : integer(value.status),
    concept: getText(value.concept),
    minAmount: numericOrNull(value.minAmount),
    maxAmount: numericOrNull(value.maxAmount),
    month: getText(value.month),
    claimPaymentId: positiveInteger(value.claimPaymentId),
    allocationId: positiveInteger(value.allocationId),
    fromDate: getText(value.fromDate),
    toDate: getText(value.toDate),
    id: positiveInteger(value.id),
    paymentMethod: getText(value.paymentMethod),
    incomeType: getText(value.incomeType),
    cashier: getText(value.cashier),
    policy: getText(value.policy),
    payerId: positiveInteger(value.payerId),
    payerName: getText(value.payerName),
    paged: value.paged === true
  };
}

function buildFilter(input) {
  const filters = [];
  if (input.workspaceId > 0) {
    filters.push(`(transferWorkspaceId = ${input.workspaceId}
      OR EXISTS (SELECT 1 FROM Allocation a
        WHERE a.id = [Transfer].allocationId
          AND a.transferWorkspaceId = ${input.workspaceId}))`);
  }
  if (typeof input.external === 'boolean') filters.push(`isExternal = ${input.external ? 1 : 0}`);
  if (typeof input.executed === 'boolean') filters.push(`executed = ${input.executed ? 1 : 0}`);
  if (input.status !== null) filters.push(`status = ${input.status}`);
  if (input.currency) filters.push(`currency = N'${escapeSql(input.currency)}'`);
  if (input.concept) filters.push(`[concept] LIKE N'%${escapeSql(input.concept)}%'`);
  if (input.minAmount !== null) filters.push(`amount >= ${input.minAmount}`);
  if (input.maxAmount !== null) filters.push(`amount <= ${input.maxAmount}`);
  if (input.claimPaymentId > 0) filters.push(`claimPaymentId = ${input.claimPaymentId}`);
  if (input.allocationId > 0) filters.push(`allocationId = ${input.allocationId}`);
  if (input.id > 0) filters.push(`id = ${input.id}`);
  if (input.incomeType) filters.push(`incomeType = N'${escapeSql(input.incomeType)}'`);
  if (input.fromDate) filters.push(`[date] >= '${escapeSql(input.fromDate)}'`);
  if (input.toDate) filters.push(`[date] <= '${escapeSql(input.toDate)}'`);

  if (input.month && /^\d{4}-\d{2}$/.test(input.month)) {
    const nextMonth = getNextMonth(input.month);
    filters.push(`[date] >= '${input.month}-01'`);
    filters.push(`[date] < '${nextMonth}-01'`);
  }

  if (input.allocated === true) filters.push('allocationId IS NOT NULL');
  if (input.allocated === false) filters.push('allocationId IS NULL');
  return filters.length > 0 ? filters.join(' AND ') : '1 = 1';
}

function resolvePolicyIds(input) {
  return {
    policyIds: input.policy ? loadPolicyIds(`code LIKE N'%${escapeSql(input.policy)}%'`) : [],
    payerPolicyIds: input.payerId > 0
      ? loadPolicyIds(`(holderId = ${input.payerId} OR payerId = ${input.payerId})`)
      : []
  };
}

function loadPolicyIds(filter) {
  doCmd({
    cmd: 'RepoLifePolicy',
    data: {
      operation: 'GET',
      filter,
      fields: 'id',
      size: 0,
      page: 0,
      noTracking: true
    }
  });

  if (typeof RepoLifePolicy === 'undefined' || !RepoLifePolicy || RepoLifePolicy.ok === false) {
    return [];
  }

  return uniquePositiveIds((RepoLifePolicy.outData || []).map(item => item && item.id));
}

function filterByPolicyAndPayer(records, input, resolvedIds) {
  const hasPolicyFilter = Boolean(input.policy);
  const hasPayerFilter = input.payerId > 0;
  if (!hasPolicyFilter && !hasPayerFilter) return records;

  const policyIds = new Set((resolvedIds && resolvedIds.policyIds) || []);
  const payerPolicyIds = new Set((resolvedIds && resolvedIds.payerPolicyIds) || []);
  const payerIdText = String(input.payerId || '');
  const payerNameText = input.payerName.toLowerCase();

  return (records || []).filter(record => {
    const recordPolicyIds = getRecordPolicyIds(record);
    const policyMatches = !hasPolicyFilter
      || recordPolicyIds.some(id => policyIds.has(id));

    if (!policyMatches) return false;
    if (!hasPayerFilter) return true;

    const incomeFormValue = record && record.jIncomeTypeForm;
    const incomeFormText = (incomeFormValue && typeof incomeFormValue === 'object'
      ? JSON.stringify(incomeFormValue)
      : getText(incomeFormValue)).toLowerCase();
    const matchesDynamicForm = incomeFormText.includes(payerIdText)
      || (payerNameText && incomeFormText.includes(payerNameText));
    const matchesPolicyHolder = recordPolicyIds.some(id => payerPolicyIds.has(id));
    return matchesDynamicForm || matchesPolicyHolder;
  });
}

function getRecordPolicyIds(record) {
  const ids = [];
  addPositiveId(ids, record && (record.lifePolicyId || record.policyId || record.LifePolicyId));

  const allocation = record && (record.Allocation || record.allocation);
  const installmentPremiums = allocation && (
    allocation.InstallmentPremiums
    || allocation.installmentPremiums
    || allocation.installments
  );

  (Array.isArray(installmentPremiums) ? installmentPremiums : []).forEach(installment => {
    addPositiveId(ids, installment && (
      installment.lifePolicyId
      || installment.policyId
      || installment.LifePolicyId
    ));
  });

  return uniquePositiveIds(ids);
}

function addPositiveId(values, value) {
  const id = positiveInteger(value);
  if (id > 0) values.push(id);
}

function loadTransfers(filter) {
  doCmd({
    cmd: 'RepoTransfer',
    data: {
      operation: 'GET',
      filter,
      include: ['SplitPayments', 'IncomeType', 'DestinationAccount', 'Allocation', 'Allocation.InstallmentPremiums'],
      size: 0,
      page: 0,
      noTracking: true
    }
  });

  if (typeof RepoTransfer === 'undefined' || !RepoTransfer || RepoTransfer.ok === false) {
    throw new Error(RepoTransfer && RepoTransfer.msg
      ? RepoTransfer.msg
      : 'No fue posible consultar los movimientos de caja.');
  }

  return Array.isArray(RepoTransfer.outData) ? RepoTransfer.outData : [];
}

function groupByAllocation(records, selectedRecords) {
  const selectedIds = new Set((selectedRecords || [])
    .map(item => positiveInteger(item && item.id))
    .filter(id => id > 0));
  const groups = new Map();

  records.forEach(item => {
    const allocationId = positiveInteger(item && item.allocationId);
    const status = item && item.status !== undefined && item.status !== null
      ? String(item.status)
      : 'null';
    const key = allocationId > 0
      ? `allocation:${allocationId}:status:${status}`
      : `transfer:${item && item.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  return Array.from(groups.values())
    .filter(items => items.some(item => selectedIds.has(positiveInteger(item && item.id))))
    .map((items, index) => {
      const primary = items.find(item => item && item.isExternal === true && !isReversal(item))
        || items.find(item => item && item.isExternal === true)
        || items[0]
        || {};
      const children = items.filter(item => item !== primary);
      return {
        ...primary,
        id: primary.id || `allocation-${index}`,
        allocationId: primary.allocationId || (children[0] && children[0].allocationId) || null,
        AllocationMovements: children
      };
    });
}

function mergeTransfers(first, second) {
  const result = [];
  const ids = new Set();
  (first || []).concat(second || []).forEach(item => {
    const id = positiveInteger(item && item.id);
    const key = id > 0 ? `id:${id}` : JSON.stringify(item);
    if (ids.has(key)) return;
    ids.add(key);
    result.push(item);
  });
  return result;
}

function filterByPaymentMethod(records, paymentMethod) {
  if (!paymentMethod) return records;
  const expected = paymentMethod.toUpperCase();
  return (records || []).filter(item => {
    const splitPayments = Array.isArray(item && item.SplitPayments)
      ? item.SplitPayments
      : [];
    const values = splitPayments.reduce((result, splitPayment) => result.concat([
      splitPayment && splitPayment.paymentMethod,
      splitPayment && splitPayment.paymentMethodCode,
      splitPayment && splitPayment.methodCode,
      splitPayment && splitPayment.PaymentMethod && splitPayment.PaymentMethod.code
    ]), []);
    values.push(item && item.paymentMethod);
    values.push(item && item.paymentMethodCode);
    values.push(item && item.methodCode);
    return values.some(value => getText(value).toUpperCase() === expected);
  });
}

function uniquePositiveIds(values) {
  return Array.from(new Set((values || []).map(positiveInteger).filter(id => id > 0)));
}

function isReversal(item) {
  if (!item) return false;
  if (item.reversalDate || item.reversalOfId || item.reverted || item.reversed) return true;
  return /reversal|reversion/i.test(getText(item.concept));
}

function getNextMonth(value) {
  const parts = value.split('-').map(Number);
  const year = parts[0] + (parts[1] === 12 ? 1 : 0);
  const month = parts[1] === 12 ? 1 : parts[1] + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

function positiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

function integer(value) {
  const number = Number(value);
  return Number.isInteger(number) ? number : 0;
}

function numericOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getText(value) {
  return String(value === undefined || value === null ? '' : value).trim();
}

function escapeSql(value) {
  return getText(value).replace(/'/g, "''");
}
