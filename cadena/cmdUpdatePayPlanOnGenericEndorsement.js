//block
//noreplace
/*************************************************************************\
|* cmdUpdatePayPlanOnGenericEndorsement                                           *|
|* @author: Daniel Berríos                                               *| 
|* @descripcion: Actualiza plan de pago, agregando el detalle siempre y  *|
|*               cuando el convenio sea INC0001                          *|
|* @version: 1.1 (MSN-000023: endosos con cuotas propias)                *|
|* @Parametros:                                                          *|
|*              changeId (int) > Id del endoso                           *|
\*************************************************************************/

let entity = getDataEntity(context.changeId);
let productConfig = JSON.parse(entity.configJson);
let annualTax = Number(entity.tax || 0);
let policyId = entity.lifePolicyId;

// Validamos convenio
if (productConfig.Premium.installmentScheme != "INC0001")
    return;

// AXX-2420 / GLOBUAT-270: en fianzas (ramos 81-84) cada endoso tiene su propia cuota con su propio detalle;
// repartir el impuesto ANUAL entre las cuotas pendientes deformaba el detalle de la cuota de emision.
if (["81", "82", "83", "84"].indexOf(String(entity.polLob || "").trim()) >= 0)
    return { ok: true, msg: "AXX-2420: fianzas conservan el detalle de cada cuota" };

// MSN-000023: un endoso con cuotas propias (jAdditional.installmentMode INDEPENDENT, lo escribe la vista de endoso
// cuando aplica una regla de cfgEndosoCuotasIndependientes) trae su propio detalle de prima e impuesto: las cuotas
// de la poliza y su detalle no cambian.
if (isIndependent(entity.jAdditional))
    return { ok: true, msg: "MSN-000023: endoso con cuotas propias; el detalle de las cuotas de la póliza no cambia" };

let ppItems = getPayPlan(policyId);

// MSN-000023: en cualquier otro endoso las cuotas de los endosos con cuotas propias son un movimiento aparte: no se
// les vuelve a repartir impuesto y su impuesto sale del impuesto de la poliza que se reparte.
const independentChangeIds = getIndependentChangeIds(policyId);
if (independentChangeIds.length) {
    const independentItems = ppItems.filter(x => independentChangeIds.indexOf(Number(x.changeId || 0)) >= 0);
    ppItems = ppItems.filter(x => independentChangeIds.indexOf(Number(x.changeId || 0)) < 0);
    annualTax = n2(annualTax - independentTax(independentItems));
}

if (!ppItems.length)
    return;

let quota = ppItems.length;

// distribución impuesto
let taxBase = n2(annualTax / quota);

let taxAccum = 0;

const queryUpdate = `
UPDATE PayPlanDetail
SET amount={0}
WHERE id={1};
`;

let queryResult = "";

const resultado = distributeTax(ppItems, annualTax, queryUpdate, n2);
ppItems = resultado.ppItems
queryResult  = resultado.queryResult;

//return {ppItems,queryResult }

if (queryResult.trim().length > 0) {

    doCmd({
        cmd: "DoQuery",
        data: {
            sql: queryResult
        }
    });
}

return {
    ppItems,
    queryResult
};

function distributeTax(ppItems, annualTax, queryUpdate, n2) {

    let queryResult = "";

    const pendingItems = ppItems.filter(x =>
        n2(x.payed || 0) < n2(x.minimum || x.dueAmount || 0)
    );

    let taxAccum = 0;
    const quota = pendingItems.length;
    const taxBase = quota ? n2(annualTax / quota) : 0;

    for (let i = 0; i < quota; i++) {

        const quotaItem = pendingItems[i];

        // última cuota absorbe diferencia
        const tax = i === quota - 1
            ? n2(annualTax - taxAccum)
            : (taxAccum += taxBase, taxBase);

        const totalQuota = n2(
            quotaItem.minimum ||
            quotaItem.dueAmount ||
            0
        );

        const premium = Math.max(
            0,
            n2(totalQuota - tax)
        );

        for (const detail of quotaItem.PayPlanDetail) {

            if (detail.detail === "Prima Cobertura") {

                queryResult += queryUpdate
                    .replace("{0}", premium)
                    .replace("{1}", detail.id);

                detail.amount = premium;
            }

            if (
                detail.detail === "Taxes" ||
                detail.detail === "Impuesto de Seguros"
            ) {

                queryResult += queryUpdate
                    .replace("{0}", tax)
                    .replace("{1}", detail.id);

                detail.amount = tax;
            }
        }

        quotaItem.minimum = totalQuota;
        quotaItem.dueAmount = totalQuota;
    }

    return { ppItems, queryResult };
}

function getDataEntity(changeId) {
  doCmd({
    cmd: "DoQuery",
    data: {
      sql: `
  SELECT 
      pol.periodicity,
      pol.anualPremium,
      pol.anualTotal,
      pol.tax,
      pol.id lifePolicyId,
      pol.lob polLob,
      pro.configJson,
      ch.* 
  FROM Change ch 
  INNER JOIN LifePolicy pol ON pol.id = ch.lifePolicyId  
  INNER JOIN Product pro ON pol.productCode = pro.code
  WHERE ch.id=${changeId}
  `
    }
  });
  
  const entity = DoQuery.outData[0];
  return entity;
}

function getPayPlan(policyId) {
  doCmd({
      cmd: "RepoPayPlan",
      data: {
          operation: "GET",
          filter: `lifePolicyId=${policyId}`,
          include: ["PayPlanDetail"]
      }
  });
  
  const ppItems = RepoPayPlan.outData || [];
  return ppItems;
}

function n2(value) {
    return Math.round(Number(value || 0) * 100) / 100;
}

function isIndependent(jAdditional) {
    if (!jAdditional) return false;
    try {
        const additional = typeof jAdditional === "string" ? JSON.parse(jAdditional) : jAdditional;
        return !!additional && String(additional.installmentMode || "").toUpperCase() === "INDEPENDENT";
    } catch (e) {
        return false;
    }
}

function getIndependentChangeIds(policyId) {
    doCmd({
        cmd: "DoQuery",
        data: {
            sql: `
  SELECT ch.id
  FROM Change ch
  WHERE ch.lifePolicyId = ${Number(policyId)}
    AND ISJSON(ch.jAdditional) = 1
    AND JSON_VALUE(ch.jAdditional, '$.installmentMode') = 'INDEPENDENT'
  `
        }
    });
    return (DoQuery.ok === false ? [] : (DoQuery.outData || [])).map(x => Number(x.id));
}

function independentTax(items) {
    let tax = 0;
    items.filter(x => !x.cancellationDate).forEach(item => {
        (item.PayPlanDetail || []).forEach(detail => {
            if (detail.detail === "Taxes" || detail.detail === "Impuesto de Seguros")
                tax += Number(detail.amount || 0);
        });
    });
    return n2(tax);
}