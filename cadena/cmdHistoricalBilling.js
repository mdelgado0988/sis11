//block
//noreplace

/**
 * @author Michael Delgado
 * @email support@axxis-systems.com
 * @created 2026/08/31
 * @name cmdHistoricalBilling
 * @version 1.0
 * @purpose: Return paginated historical billing rows grouped by policy with policy filters.
 * @context: {
 *   page?: number,
 *   size?: number,
 *   clientId?: number,
 *   operatedById?: number,
 *   policyCode?: string,
 *   policyId?: number,
 *   line?: string,
 *   product?: string,
 *   loanNumber?: string,
 *   plate?: string,
 *   issueFrom?: string,
 *   issueTo?: string,
 *   status?: string
 * }
 */

try {
  const input = normalizeInput(context);
  const offset = (input.page - 1) * input.size;
  const where = buildFilter(input);

  // MSN-000138: refundTransfers also counts credit taken out of the policy transit account by a transfer
  // between accounts (PPXA, account transfer, premium paid from transit); refundApplied keeps the cap.
  // MSN-000178: the cap is only the cancellation credit that went to the transit account before the negative-installment model
  // (settled with no allocation); a pending negative cancellation installment counts as refunded only for the part applied in Caja.
  const dataSql = `
WITH BillingRows AS (
    SELECT
        lp.[id] AS [policyId],
        COALESCE(NULLIF(lp.[fiscalNumber], ''), '-') AS [receipt],
        COALESCE(NULLIF(lp.[code], ''), '-') AS [policy],
        CONVERT(VARCHAR(7), MIN(pp.[dueDate]), 120) AS [yearMonth],
        CASE
            WHEN lp.[active] = 1 AND lp.[entityState] = 'ACTIVE' THEN 'ACTIVE'
            ELSE 'INACTIVE'
        END AS [status],
        lp.[start] AS [start],
        lp.[end] AS [end],
        SUM(ISNULL(pp.[minimum], pp.[expected])) AS [total],
        SUM(ISNULL(pp.[payed], 0))
            + COALESCE(MAX(cancellationPlanPayments.[paidAmount]), 0)
            - refundApplied.[amount] AS [paid],
        SUM(ISNULL(pp.[minimum], pp.[expected]) - ISNULL(pp.[payed], 0))
            - COALESCE(MAX(cancellationPlanPayments.[paidAmount]), 0)
            - ABS(COALESCE(cancellation.[annualPremiumDif], 0))
            + refundApplied.[amount] AS [pending],
        ABS(COALESCE(cancellation.[annualPremiumDif], 0)) AS [cancellation]
    FROM [PayPlan] pp
    INNER JOIN [LifePolicy] lp ON lp.[id] = pp.[lifePolicyId]
    LEFT JOIN [Product] pro
        ON pro.[lobCode] = lp.[lob]
       AND pro.[code] = lp.[productCode]
    LEFT JOIN (
        SELECT
            ch.[lifePolicyId],
            SUM(
                CASE
                    WHEN cancellationAmounts.[annualPremiumDif] < 0
                        THEN cancellationAmounts.[annualPremiumDif] + cancellationAmounts.[paidAmount]
                    ELSE cancellationAmounts.[annualPremiumDif] - cancellationAmounts.[paidAmount]
                END
            ) AS [annualPremiumDif]
        FROM [Change] ch
        OUTER APPLY (
            SELECT SUM(TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(planPayment.[value], '$.payed'))) AS [paidFromPlan]
            FROM OPENJSON(ch.[jNewPayPlan]) planPayment
            WHERE UPPER(ISNULL(JSON_VALUE(planPayment.[value], '$.concept'), '')) <> N'CANCELLATION'
        ) planPayments
        OUTER APPLY (
            SELECT SUM(TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(planPayment.[value], '$.payed'))) AS [paidFromPositiveCancellationPlan]
            FROM OPENJSON(ch.[jNewPayPlan]) planPayment
            WHERE UPPER(ISNULL(JSON_VALUE(planPayment.[value], '$.concept'), '')) = N'CANCELLATION'
              AND COALESCE(
                    TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(planPayment.[value], '$.minimum')),
                    TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(planPayment.[value], '$.expected')),
                    0
                  ) > 0
        ) cancellationPlanPayments
        CROSS APPLY (
            SELECT
                TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(ch.[jDetail], '$.annualPremiumDif')) AS [annualPremiumDif],
                CASE
                    WHEN ABS(TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(ch.[jDetail], '$.annualPremiumDif')))
                        < ABS(COALESCE(NULLIF(cancellationPlanPayments.[paidFromPositiveCancellationPlan], 0),
                            NULLIF(planPayments.[paidFromPlan], 0),
                            TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(ch.[jDetail], '$.amountPaid')), 0))
                    THEN ABS(TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(ch.[jDetail], '$.annualPremiumDif')))
                    ELSE ABS(COALESCE(NULLIF(cancellationPlanPayments.[paidFromPositiveCancellationPlan], 0),
                        NULLIF(planPayments.[paidFromPlan], 0),
                        TRY_CONVERT(DECIMAL(18, 2), JSON_VALUE(ch.[jDetail], '$.amountPaid')), 0))
                END AS [paidAmount]
        ) cancellationAmounts
        WHERE ch.[Discriminator] = N'CancellationChange'
          AND ch.[status] = 1
        GROUP BY ch.[lifePolicyId]
    ) cancellation
        ON cancellation.[lifePolicyId] = lp.[id]
    LEFT JOIN (
        SELECT
            cancellationPlan.[lifePolicyId],
            SUM(ISNULL(cancellationPlan.[payed], 0)) AS [paidAmount]
        FROM [PayPlan] cancellationPlan
        WHERE UPPER(ISNULL(cancellationPlan.[concept], '')) = N'CANCELLATION'
          AND ISNULL(cancellationPlan.[minimum], cancellationPlan.[expected]) > 0
        GROUP BY cancellationPlan.[lifePolicyId]
    ) cancellationPlanPayments
        ON cancellationPlanPayments.[lifePolicyId] = lp.[id]
    LEFT JOIN (
        SELECT
            refundRows.[lifePolicyId],
            SUM(refundRows.[amount]) AS [amount]
        FROM (
            SELECT
                refundTransfer.[lifePolicyId],
                ABS(ISNULL(refundTransfer.[amount], 0)) AS [amount]
            FROM [Transfer] refundTransfer
            WHERE refundTransfer.[transactionCode] = N'REFUND'
              AND refundTransfer.[status] in (1,2)
              AND refundTransfer.[executed] = 1
              AND refundTransfer.[reversalDate] IS NULL
            UNION ALL
            SELECT
                transitAccount.[lifePolicyId],
                ABS(ISNULL(transitMovement.[amount], 0)) AS [amount]
            FROM [AccountMov] transitMovement
            INNER JOIN [Account] transitAccount ON transitAccount.[id] = transitMovement.[accountId]
            INNER JOIN [Transfer] transitTransfer ON transitTransfer.[id] = transitMovement.[transferId]
            WHERE transitAccount.[type] = N'TRANSIT'
              AND transitAccount.[lifePolicyId] IS NOT NULL
              AND transitMovement.[amount] < 0
              AND ISNULL(transitMovement.[transactionCode], N'') = N'TRANSIT'
              AND ISNULL(transitTransfer.[transactionCode], N'') NOT IN (N'REFUND', N'PREMIUMPAY')
              AND transitTransfer.[status] = 1
              AND transitTransfer.[executed] = 1
              AND transitTransfer.[reversalDate] IS NULL
        ) refundRows
        GROUP BY refundRows.[lifePolicyId]
    ) refundTransfers
        ON refundTransfers.[lifePolicyId] = lp.[id]
    LEFT JOIN (
        SELECT
            refundPlan.[lifePolicyId],
            SUM(CASE
                WHEN refundPlan.[allocationId] IS NULL
                 AND ISNULL(refundPlan.[payed], 0) - ISNULL(refundPlan.[minimum], refundPlan.[expected]) < 0.005
                    THEN ABS(ISNULL(refundPlan.[minimum], refundPlan.[expected]))
                ELSE 0
            END) AS [amount],
            SUM(CASE
                WHEN (refundPlan.[allocationId] IS NOT NULL
                    OR ISNULL(refundPlan.[payed], 0) - ISNULL(refundPlan.[minimum], refundPlan.[expected]) >= 0.005)
                 AND refundPlan.[cancellationDate] IS NULL
                 AND ISNULL(refundPlan.[payed], 0) < 0
                    THEN -ISNULL(refundPlan.[payed], 0)
                ELSE 0
            END) AS [appliedAmount]
        FROM [PayPlan] refundPlan
        WHERE UPPER(ISNULL(refundPlan.[concept], '')) = N'CANCELLATION'
          AND ISNULL(refundPlan.[minimum], refundPlan.[expected]) < 0
        GROUP BY refundPlan.[lifePolicyId]
    ) refundCancellation
        ON refundCancellation.[lifePolicyId] = lp.[id]
    OUTER APPLY (
        SELECT CASE
            WHEN COALESCE(refundTransfers.[amount], 0) > COALESCE(refundCancellation.[amount], 0)
                THEN COALESCE(refundCancellation.[amount], 0)
            ELSE COALESCE(refundTransfers.[amount], 0)
        END + COALESCE(refundCancellation.[appliedAmount], 0) AS [amount]
    ) refundApplied
    WHERE 1 = 1
      AND ISNULL(pp.[concept], '') <> N'Cancellation'
      ${where}
    GROUP BY
        lp.[id],
        lp.[fiscalNumber],
        lp.[code],
        lp.[active],
        lp.[entityState],
        lp.[start],
        lp.[end],
        cancellation.[annualPremiumDif],
        refundApplied.[amount]
)
SELECT
    [policyId],
    [receipt],
    [policy],
    [yearMonth],
    [status],
    [start],
    [end],
    [total],
    [paid],
    [pending],
    [cancellation],
    COUNT(1) OVER() AS [totalRows]
FROM BillingRows
ORDER BY [policyId], [end]
OFFSET ${offset} ROWS FETCH NEXT ${input.size} ROWS ONLY;`;

  doCmd({ cmd: 'DoQuery', data: { sql: dataSql } });
  const dataResponse = getQueryResult();
  if (!dataResponse.ok) {
    throw new Error(dataResponse.msg || 'No fue posible consultar la facturación histórica');
  }

  const data = asArray(dataResponse.outData);
  let total = data.length > 0 ? toNonNegativeInteger(data[0].totalRows) : 0;

  if (data.length === 0) {
    const countSql = `
SELECT COUNT(1) AS [total]
FROM (
    SELECT lp.[id]
    FROM [PayPlan] pp
    INNER JOIN [LifePolicy] lp ON lp.[id] = pp.[lifePolicyId]
    LEFT JOIN [Product] pro
        ON pro.[lobCode] = lp.[lob]
       AND pro.[code] = lp.[productCode]
    WHERE 1 = 1
      AND ISNULL(pp.[concept], '') <> N'Cancellation'
      ${where}
    GROUP BY lp.[id]
) groupedPolicies;`;

    doCmd({ cmd: 'DoQuery', data: { sql: countSql } });
    const countResponse = getQueryResult();
    if (!countResponse.ok) {
      throw new Error(countResponse.msg || 'No fue posible contar la facturación histórica');
    }

    const countRows = asArray(countResponse.outData);
    total = countRows.length > 0 ? toNonNegativeInteger(countRows[0].total) : 0;
  }

  return {
    ok: true,
    msg: 'Facturación histórica recuperada correctamente',
    data: data.map(mapRow),
    total: total
  };
} catch (error) {
  throw new TypeError(`@${error && error.message ? error.message : String(error)}`);
}

function normalizeInput(source) {
  const value = source && typeof source === 'object' ? source : {};
  return {
    page: Math.max(toPositiveInteger(value.page) || 1, 1),
    size: Math.min(Math.max(toPositiveInteger(value.size) || 25, 1), 25),
    clientId: toPositiveInteger(value.clientId),
    operatedById: toPositiveInteger(value.operatedById),
    policyCode: normalizeText(value.policyCode),
    policyId: toPositiveInteger(value.policyId),
    line: normalizeText(value.line),
    product: normalizeText(value.product),
    loanNumber: normalizeText(value.loanNumber),
    plate: normalizeText(value.plate),
    issueFrom: normalizeDate(value.issueFrom),
    issueTo: normalizeDate(value.issueTo),
    status: normalizeText(value.status).toUpperCase()
  };
}

function buildFilter(input) {
  const conditions = ['AND lp.[activeDate] IS NOT NULL'];

  if (input.clientId > 0) conditions.push(`AND lp.[holderId] = ${input.clientId}`);
  // MSN-000293: optional filter, the person who operates the leased vehicle (added insured with the Operado Por relationship)
  if (input.operatedById > 0) {
    conditions.push(`AND EXISTS (
      SELECT 1 FROM [Insured] ins
      INNER JOIN [RelationshipCatalog] rel ON rel.[id] = ins.[relationship]
      WHERE ins.[lifePolicyId] = lp.[id]
        AND ins.[role] = 1
        AND ins.[contactId] = ${input.operatedById}
        AND rel.[name] = N'Operado Por'
        AND rel.[principalType] = N'MAIN'
    )`);
  }
  if (input.policyId > 0) conditions.push(`AND lp.[id] = ${input.policyId}`);
  if (input.policyCode) conditions.push(`AND lp.[code] LIKE N'%${escapeSql(input.policyCode)}%'`);
  if (input.line) conditions.push(`AND lp.[lob] = N'${escapeSql(input.line)}'`);
  if (input.product) conditions.push(`AND lp.[productCode] = N'${escapeSql(input.product)}'`);
  if (input.status === 'ACTIVE') conditions.push(`AND lp.[active] = 1 AND lp.[entityState] = 'ACTIVE'`);
  if (input.status === 'INACTIVE') conditions.push(`AND (lp.[active] = 0 OR lp.[entityState] <> 'ACTIVE')`);

  if (input.issueFrom) {
    conditions.push(`AND lp.[activeDate] >= DATEADD(HOUR, 5, CAST('${escapeSql(input.issueFrom)}' AS DATETIME2))`);
  }
  if (input.issueTo) {
    conditions.push(`AND lp.[activeDate] < DATEADD(HOUR, 5, DATEADD(DAY, 1, CAST('${escapeSql(input.issueTo)}' AS DATETIME2)))`);
  }
  if (input.loanNumber) {
    conditions.push(`AND EXISTS (
      SELECT 1 FROM [InsuredObject] io
      WHERE io.[lifePolicyId] = lp.[id]
        AND io.[jValues] LIKE N'%${escapeSql(input.loanNumber)}%'
    )`);
  }
  if (input.plate) {
    conditions.push(`AND EXISTS (
      SELECT 1 FROM [InsuredObject] io
      WHERE io.[lifePolicyId] = lp.[id]
        AND io.[jValues] LIKE N'%${escapeSql(input.plate)}%'
    )`);
  }

  return conditions.join('\n      ');
}

function mapRow(row) {
  const item = row || {};
  return {
    key: String(item.policyId || 0),
    policyId: item.policyId || 0,
    payPlanId: 0,
    receipt: item.receipt || '-',
    policy: item.policy || '-',
    yearMonth: item.yearMonth || '-',
    status: item.status || '-',
    start: item.start || null,
    end: item.end || null,
    total: toNumber(item.total),
    paid: toNumber(item.paid),
    pending: toNumber(item.pending),
    cancellation: Math.abs(toNumber(item.cancellation))
  };
}

function getQueryResult() {
  const result = typeof DoQuery === 'undefined' ? null : DoQuery;
  return {
    ok: Boolean(result && result.ok),
    msg: result && result.msg ? result.msg : '',
    outData: result && Array.isArray(result.outData) ? result.outData : []
  };
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeText(value) {
  return String(value === undefined || value === null ? '' : value).trim();
}

function normalizeDate(value) {
  const date = normalizeText(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
}

function escapeSql(value) {
  return normalizeText(value).replace(/'/g, "''");
}

function toPositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

function toNonNegativeInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : 0;
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}
