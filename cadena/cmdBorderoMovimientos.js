//block
//noreplace
/**
 * Name: cmdBorderoMovimientos
 * Purpose: Bordero (Nuevo) de movimientos de reaseguro por emision y endoso. Cada fila expone la VARIACION que causo el movimiento (posterior - anterior), nunca el saldo vigente repetido; filtro por periodo, ramo y poliza, orden y paginacion en servidor. Para la vista 45 tambien arma el plan de lotes de polizas del periodo y resuelve un lote, para cargar y exportar por lotes con avance.
 * Author: AXX-252, AXX-300; MSN-000002 (AIDEN Missions, rendimiento y lotes)
 */
/*
 * context: { fdesde:'YYYY-MM-DD', fhasta:'YYYY-MM-DD', ramos:['1','81'], poliza:'FC-', page:1, size:50 }
 *   plan:true [polizasPorLote:1500] -> { plan, polizas, polizasPorLote, lotes:[[lifePolicyId]], criterio }
 *   ids:[lifePolicyId] (maximo 5000) -> solo esas polizas del alcance; exportar:true -> todas las filas
 *   conciliacion:true -> agrega conciliacion, controles y descuadres (desde MSN-000002 ya no viajan por defecto)
 *
 * AXX-300 - la consulta solo devuelve movimientos VIGENTES y EJECUTADOS:
 *   poliza emitida  -> LifePolicy.activeDate IS NOT NULL
 *   endoso ejecutado -> Change.status = 1 (solo para movimientos con changeId)
 * Se aplica en servidor, junto a los filtros de periodo y ramo, no en lugar de ellos.
 */
var ctx = context || {};
var fdesde = ctx.fdesde ? String(ctx.fdesde).substring(0,10) : '';
var fhasta = ctx.fhasta ? String(ctx.fhasta).substring(0,10) : '';
var ramos  = ctx.ramos || [];
var poliza = ctx.poliza ? String(ctx.poliza).trim() : '';
var page = parseInt(ctx.page, 10); if (!(page > 0)) { page = 1; }
var size = parseInt(ctx.size, 10); if (!(size > 0)) { size = 50; }
if (size > 500) { size = 500; }
var sortField = String(ctx.sortField || '').trim();
var sortDirection = String(ctx.sortDirection || '').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
var sortColumns = {
  producto: 'r.planProd',
  tipo: 'tipo',
  contratante: 'r.holderName',
  asegurado: 'r.asegurado',
  fechaEmision: 'r.fechaEmision',
  fDesde: 'r.fDesde',
  fHasta: 'r.fHasta'
};
var sortExpression = sortColumns[sortField];
var orderSql = sortExpression
  ? sortExpression + ' ' + sortDirection + ', r.minId ASC'
  : 'r.poliza ASC, r.fechaEmision ASC, r.minId ASC';
/* AXX-271 - modo exportacion. La grilla sigue topeada en 500 por pagina; la exportacion
   pide el conjunto COMPLETO de la busqueda, con los mismos filtros y el mismo orden,
   resuelto en servidor. El tamano NO lo elige el cliente: se fija al total contado. */
var exportar = (ctx.exportar === true || String(ctx.exportar) === 'true');
var sinConteo = (ctx.sinConteo === true || String(ctx.sinConteo) === 'true');
/* MSN-000002 - modos por lotes. plan:true devuelve las polizas del alcance agrupadas en lotes, en orden
   de poliza, sin calcular movimientos; ids:[...] calcula solo esas polizas (un lote) con los mismos filtros.
   La conciliacion (controles y detalle por poliza) ya no viaja en cada pagina: se pide con conciliacion:true. */
var modoPlan = (ctx.plan === true || String(ctx.plan) === 'true');
var conConciliacion = (ctx.conciliacion === true || String(ctx.conciliacion) === 'true');
var idsLote = null;
if (ctx.ids !== undefined && ctx.ids !== null) {
  if (!Array.isArray(ctx.ids) || ctx.ids.length < 1 || ctx.ids.length > 5000) { throw 'El lote de pólizas es inválido.'; }
  idsLote = [];
  for (var il = 0; il < ctx.ids.length; il++) {
    var idLote = String(ctx.ids[il]);
    if (!/^[0-9]{1,10}$/.test(idLote)) { throw 'El lote de pólizas es inválido.'; }
    idsLote.push(idLote);
  }
}
var polizasPorLote = parseInt(ctx.polizasPorLote, 10);
if (!(polizasPorLote >= 100)) { polizasPorLote = 1500; }
if (polizasPorLote > 5000) { polizasPorLote = 5000; }

function esFecha(s) {
  if (!s || s.length !== 10) { return false; }
  if (s.charAt(4) !== '-' || s.charAt(7) !== '-') { return false; }
  var p = s.split('-');
  if (p.length !== 3) { return false; }
  var y = parseInt(p[0],10), m = parseInt(p[1],10), d = parseInt(p[2],10);
  if (!(y > 1900 && y < 3000)) { return false; }
  if (!(m >= 1 && m <= 12)) { return false; }
  if (!(d >= 1 && d <= 31)) { return false; }
  return (String(y).length === 4 && p[1].length === 2 && p[2].length === 2);
}

var errs = [];
if (!esFecha(fdesde)) { errs.push('Fecha Inicial es obligatoria y debe tener formato YYYY-MM-DD.'); }
if (!esFecha(fhasta)) { errs.push('Fecha Final es obligatoria y debe tener formato YYYY-MM-DD.'); }
var tieneRamo = Array.isArray(ramos) && ramos.length > 0;
/* La poliza identifica por si sola el alcance: el periodo no restringe su historial. */
if (errs.length === 0 && !poliza && fdesde > fhasta) { errs.push('La Fecha Inicial debe ser menor o igual a la Fecha Final.'); }
if (!tieneRamo && !poliza) { errs.push('Debe seleccionar al menos un Ramo o indicar una Póliza.'); }
if (errs.length > 0) { throw errs.join(' '); }

var lobList = [];
for (var i = 0; i < ramos.length; i++) {
  var v = String(ramos[i]).split("'").join("''");
  if (v.length > 0) { lobList.push("'" + v + "'"); }
}
var lobIn = lobList.join(',');
var lobPred = tieneRamo ? ('c.LoB IN (' + lobIn + ')') : '1=1';
var polizaSql = poliza.split("'").join("''");
var polizaPred = poliza
  ? "EXISTS (SELECT 1 FROM LifePolicy lp0 WHERE lp0.id = c.lifePolicyId AND lp0.code LIKE '%" + polizaSql + "%')"
  : '1=1';

var base    = "\nWITH scope AS (\n  SELECT DISTINCT c.lifePolicyId FROM Cession c WHERE @@SCOPE@@\n),\nraw AS (\n  SELECT c.id, c.lifePolicyId, c.contractId, c.coverageId, c.lineId, c.LoB AS lob,\n         c.premiumType, c.changeId, c.anniversaryId, c.contactId, c.holderName,\n         c.start AS dstart, c.[end] AS dend, c.overwritten,\n         c.sumInsured, c.proportionRe,\n         c.sumInsuredCedant, c.sumInsuredRe, c.premiumCedant, c.premiumRe,\n         c.nonTechnicalPremium, c.comissionCedant, c.tax,\n         CASE WHEN c.changeId IS NULL AND c.premiumType IN ('CHANGE','CANCELLATION','REVERT')\n              THEN 1 ELSE 0 END AS isRev,\n         CASE WHEN c.changeId IS NOT NULL\n                    AND (c.premiumType = 'CANCELLATION' OR ISNULL(c.sumInsuredRe,0) < 0)\n              THEN 1 ELSE 0 END AS isCanc\n  FROM Cession c\n  INNER JOIN scope sc ON sc.lifePolicyId = c.lifePolicyId\n),\n/* Cambios EJECUTADOS de la poliza, en orden de ejecucion. Es la secuencia con la que se\n   atribuye un retiro: el reverso lo produce el cambio SIGUIENTE al que creo la generacion. */\nchgseq AS (\n  SELECT ch.id, ch.lifePolicyId, ch.executionDate, ch.effectiveDate,\n         ROW_NUMBER() OVER (PARTITION BY ch.lifePolicyId ORDER BY ch.executionDate, ch.id) AS seq\n  FROM Change ch\n  INNER JOIN scope sc ON sc.lifePolicyId = ch.lifePolicyId\n  WHERE ch.status = 1\n),\n/* Particiones RETIRADAS: tienen filas de reverso y ninguna generacion vigente. */\npartwd AS (\n  SELECT r.lifePolicyId, r.contractId, r.coverageId, r.lineId,\n         MAX(CASE WHEN r.isRev = 1 THEN r.id END) AS lastRevId,\n         MAX(CASE WHEN r.isRev = 0 THEN r.id END) AS lastGenId\n  FROM raw r\n  GROUP BY r.lifePolicyId, r.contractId, r.coverageId, r.lineId\n  HAVING SUM(CASE WHEN r.isRev = 1 THEN 1 ELSE 0 END) > 0\n     AND SUM(CASE WHEN r.isRev = 0 AND r.overwritten = 0 THEN 1 ELSE 0 END) = 0\n     AND SUM(CASE WHEN r.isCanc = 1 THEN 1 ELSE 0 END) = 0\n),\n/* El cambio que hizo el retiro: el ejecutado que sigue al que creo la generacion reversada. */\nwdchg AS (\n  SELECT p.lifePolicyId, p.contractId, p.coverageId, p.lineId, p.lastRevId,\n         (SELECT TOP 1 cs2.id FROM chgseq cs2\n           WHERE cs2.lifePolicyId = p.lifePolicyId\n             AND cs2.seq > ISNULL((SELECT cs1.seq FROM chgseq cs1\n                                    WHERE cs1.id = (SELECT TOP 1 g.changeId FROM raw g\n                                                     WHERE g.lifePolicyId = p.lifePolicyId\n                                                       AND g.contractId = p.contractId\n                                                       AND g.coverageId = p.coverageId\n                                                       AND g.lineId = p.lineId\n                                                       AND g.isRev = 0 AND g.id < p.lastRevId\n                                                     ORDER BY g.id DESC)), 0)\n           ORDER BY cs2.seq) AS wdChangeId\n  FROM partwd p\n),\n/* Pasos del recorrido: generaciones y cancelaciones tal cual, mas el paso terminal de retiro. */\nsteps AS (\n  SELECT r.id AS ordId, r.id, r.lifePolicyId, r.contractId, r.coverageId, r.lineId, r.lob,\n         r.premiumType, r.changeId, r.anniversaryId, r.contactId, r.holderName,\n         r.dstart, r.dend, r.isCanc, 0 AS isTerm,\n         r.sumInsured, r.proportionRe, r.overwritten,\n         ISNULL(r.sumInsuredCedant,0) AS vSiCed, ISNULL(r.sumInsuredRe,0) AS vSiRe,\n         ISNULL(r.premiumCedant,0) AS vPrCed, ISNULL(r.premiumRe,0) AS vPrRe,\n         ISNULL(r.nonTechnicalPremium,0) AS vNtp, ISNULL(r.comissionCedant,0) AS vCom,\n         ISNULL(r.tax,0) AS vTax,\n         CASE WHEN r.lifePolicyId IS NULL OR r.lineId IS NULL OR r.contractId IS NULL\n                   OR r.dstart IS NULL OR r.dend IS NULL THEN 1 ELSE 0 END AS filaIncompleta,\n         CASE WHEN r.sumInsuredRe IS NULL OR r.sumInsuredCedant IS NULL OR r.premiumRe IS NULL\n                   OR r.premiumCedant IS NULL OR r.comissionCedant IS NULL OR r.tax IS NULL\n                   OR r.nonTechnicalPremium IS NULL THEN 1 ELSE 0 END AS importeNulo\n  FROM raw r\n  WHERE r.isRev = 0\n  UNION ALL\n  SELECT w.lastRevId AS ordId, w.lastRevId AS id, w.lifePolicyId, w.contractId, w.coverageId,\n         w.lineId, MAX(rr.lob), 'CHANGE', w.wdChangeId, NULL, MAX(rr.contactId), MAX(rr.holderName),\n         MAX(rr.dstart), MAX(rr.dend), 0 AS isCanc, 1 AS isTerm,\n         0, 0, 1,\n         0, 0, 0, 0, 0, 0, 0,\n         0, 0\n  FROM wdchg w\n  INNER JOIN raw rr ON rr.id = w.lastRevId\n  WHERE w.wdChangeId IS NOT NULL\n  GROUP BY w.lastRevId, w.lifePolicyId, w.contractId, w.coverageId, w.lineId, w.wdChangeId\n),\nord AS (\n  SELECT s.*,\n    ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId,\n                       CASE WHEN s.premiumType='NEW' THEN 1 ELSE 0 END ORDER BY s.ordId) AS newNo,\n    ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS genNo,\n    COUNT(*)    OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId) AS genTot,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vSiCed END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pSiCed,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vSiRe  END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pSiRe,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vPrCed END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pPrCed,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vPrRe  END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pPrRe,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vNtp   END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pNtp,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vCom   END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pCom,\n    LAG(CASE WHEN s.isCanc=1 OR s.isTerm=1 THEN 0 ELSE s.vTax   END,1,0) OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS pTax\n  FROM steps s\n),\npmode AS (\n  SELECT c.lifePolicyId,\n    MAX(CASE WHEN (c.changeId IS NULL AND c.premiumType IN ('CHANGE','CANCELLATION','REVERT'))\n                  OR c.overwritten = 1 THEN 1 ELSE 0 END) AS restate\n  FROM Cession c INNER JOIN scope sc ON sc.lifePolicyId = c.lifePolicyId\n  GROUP BY c.lifePolicyId\n),\ndlt AS (\n  SELECT o.id, o.ordId, o.lifePolicyId, o.contractId, o.lob, o.premiumType, o.changeId,\n         o.anniversaryId, o.contactId, o.holderName, o.dstart, o.dend, pm.restate,\n         o.filaIncompleta, o.importeNulo, o.genNo, o.genTot, o.isCanc, o.isTerm,\n         o.coverageId, o.lineId, o.sumInsured, o.proportionRe, o.overwritten,\n         o.vSiRe, o.vPrRe, o.vCom, o.vTax,\n         CASE WHEN UPPER(LTRIM(RTRIM(ISNULL(o.lineId,'')))) LIKE 'FAC%' THEN 'FAC'\n              WHEN UPPER(ISNULL(o.lineId,'')) LIKE '%CUOTA PARTE%' THEN 'CP'\n              WHEN UPPER(ISNULL(o.lineId,'')) LIKE '%EXCEDENTE%' THEN 'EX'\n              ELSE 'OT' END AS bucket,\n    /* Nivel: la resta contra la generacion anterior.\n       Importe: la fila ya ES el movimiento (cancelacion). Retiro: baja a 0. */\n    CASE WHEN o.isCanc=1 THEN o.vSiCed ELSE (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vSiCed END - o.pSiCed) END AS dSiCed,\n    CASE WHEN o.isCanc=1 THEN o.vSiRe  ELSE (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vSiRe  END - o.pSiRe)  END AS dSiRe,\n    CASE WHEN o.isCanc=1 THEN o.vPrCed\n         WHEN pm.restate=1 OR o.isTerm=1 THEN (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vPrCed END - o.pPrCed)\n         ELSE o.vPrCed END AS dPrCed,\n    CASE WHEN o.isCanc=1 THEN o.vPrRe\n         WHEN pm.restate=1 OR o.isTerm=1 THEN (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vPrRe END - o.pPrRe)\n         ELSE o.vPrRe END AS dPrRe,\n    CASE WHEN o.isCanc=1 THEN o.vNtp\n         WHEN pm.restate=1 OR o.isTerm=1 THEN (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vNtp END - o.pNtp)\n         ELSE o.vNtp END AS dNtp,\n    CASE WHEN o.isCanc=1 THEN o.vCom\n         WHEN pm.restate=1 OR o.isTerm=1 THEN (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vCom END - o.pCom)\n         ELSE o.vCom END AS dCom,\n    CASE WHEN o.isCanc=1 THEN o.vTax\n         WHEN pm.restate=1 OR o.isTerm=1 THEN (CASE WHEN o.isTerm=1 THEN 0 ELSE o.vTax END - o.pTax)\n         ELSE o.vTax END AS dTax,\n    CASE WHEN o.changeId IS NOT NULL THEN 'CHG:'+CAST(o.changeId AS varchar(20))\n         WHEN o.anniversaryId IS NOT NULL THEN 'ANN:'+CAST(o.anniversaryId AS varchar(20))\n         WHEN o.premiumType='NEW' THEN 'EMI:'+CAST(o.newNo AS varchar(10))\n         ELSE 'OTR:'+CAST(o.id AS varchar(20)) END AS movKey\n  FROM ord o INNER JOIN pmode pm ON pm.lifePolicyId = o.lifePolicyId\n),\nmv AS (\n  SELECT d.lifePolicyId, d.movKey,\n    MIN(d.lob) AS lob, MIN(d.contractId) AS contractId, MAX(d.restate) AS restate,\n    MAX(d.changeId) AS changeId, MAX(d.anniversaryId) AS anniversaryId,\n    MIN(d.premiumType) AS premiumType, MAX(d.isCanc) AS esCancelacion, MAX(d.isTerm) AS esRetiro,\n    MIN(d.dstart) AS fDesde, MAX(d.dend) AS fHasta,\n    MIN(d.holderName) AS holderName, MIN(d.contactId) AS contactId,\n    MIN(d.ordId) AS minId, MAX(d.ordId) AS maxId, COUNT(*) AS lineas,\n    MAX(d.filaIncompleta) AS filaIncompleta, MAX(d.importeNulo) AS importeNulo,\n    SUM(d.dSiCed) AS sumaRetenida,\n    SUM(d.dSiRe)  AS sumaCedida,\n    SUM(CASE WHEN d.bucket='CP'  THEN d.dSiRe ELSE 0 END) AS sumaCuotaParte,\n    SUM(CASE WHEN d.bucket='EX'  THEN d.dSiRe ELSE 0 END) AS sumaExcedente,\n    SUM(CASE WHEN d.bucket='FAC' THEN d.dSiRe ELSE 0 END) AS sumaFacultativa,\n    SUM(d.dPrCed) AS primaRetenida,\n    SUM(d.dPrRe)  AS primaCedida,\n    SUM(d.dNtp)   AS primaCat,\n    SUM(CASE WHEN d.bucket='CP'  THEN d.dPrRe ELSE 0 END) AS primaCuotaParte,\n    SUM(CASE WHEN d.bucket='EX'  THEN d.dPrRe ELSE 0 END) AS primaExcedente,\n    SUM(CASE WHEN d.bucket='FAC' THEN d.dPrRe ELSE 0 END) AS primaFacultativa,\n    SUM(d.dCom) AS comisionContractual,\n    SUM(CASE WHEN d.bucket='CP'  THEN d.dCom ELSE 0 END) AS comisionCuotaParte,\n    SUM(CASE WHEN d.bucket='EX'  THEN d.dCom ELSE 0 END) AS comisionExcedente,\n    SUM(CASE WHEN d.bucket='FAC' THEN d.dCom ELSE 0 END) AS comisionFacultativa,\n    SUM(d.dTax) AS impuesto,\n    SUM(CASE WHEN d.bucket='CP'  THEN d.dTax ELSE 0 END) AS impuestoCuotaParte,\n    SUM(CASE WHEN d.bucket='EX'  THEN d.dTax ELSE 0 END) AS impuestoExcedente,\n    SUM(CASE WHEN d.bucket='FAC' THEN d.dTax ELSE 0 END) AS impuestoFacultativo\n  FROM dlt d GROUP BY d.lifePolicyId, d.movKey\n),\nres AS (\n  SELECT mv.*,\n    lp.code AS poliza, lp.fiscalNumber AS recibo, lp.productCode AS planProd,\n    ch.Discriminator AS chTipo,\n    ct.effectiveDate AS contratoDesde,\n    LTRIM(RTRIM(ISNULL(ci.name,'')+' '+ISNULL(ci.surname1,'')+' '+ISNULL(ci.surname2,''))) AS asegurado,\n    COALESCE(ch.executionDate, an.executionDate, lp.activeDate, lp.created) AS fechaEmision,\n    CASE WHEN COALESCE(ch.executionDate, an.executionDate, lp.activeDate, lp.created) IS NULL\n         THEN 1 ELSE 0 END AS sinFechaEmision,\n    /* CA18 — la identidad tambien cuenta: sin codigo de poliza la fila va marcada. */\n    CASE WHEN mv.filaIncompleta = 1\n              OR lp.code IS NULL OR LTRIM(RTRIM(lp.code)) = ''\n              OR lp.fiscalNumber IS NULL OR LTRIM(RTRIM(lp.fiscalNumber)) = ''\n              OR mv.contactId IS NULL\n         THEN 1 ELSE 0 END AS incompleta\n    ,\n    /* AXX-300 - poliza emitida/activa: activeDate IS NOT NULL. */\n    CASE WHEN lp.activeDate IS NULL THEN 1 ELSE 0 END AS polizaSinEmitir,\n    /* AXX-300 - endoso ejecutado: status = 1. Solo aplica a los movimientos que\n       NACEN de un endoso; una emision o un aniversario no tienen endoso que exigir. */\n    CASE WHEN mv.changeId IS NOT NULL AND ISNULL(ch.status, -1) <> 1 THEN 1 ELSE 0 END AS endosoNoEjecutado\n  FROM mv\n  INNER JOIN LifePolicy lp ON lp.id = mv.lifePolicyId\n  LEFT JOIN Change ch      ON ch.id = mv.changeId\n  LEFT JOIN Anniversary an ON an.id = mv.anniversaryId\n  LEFT JOIN Contract ct    ON ct.id = mv.contractId\n  LEFT JOIN Contact ci     ON ci.id = mv.contactId\n)";
var tPage   = "\nSELECT r.lifePolicyId AS id, r.lob, r.planProd AS [plan], r.poliza, r.recibo,\n       CASE WHEN r.esRetiro=1 THEN 'RETIRO DE CESION'\n            WHEN r.movKey LIKE 'EMI:%' THEN 'EMISION'\n            WHEN r.movKey LIKE 'ANN:%' THEN 'ANIVERSARIO'\n            WHEN r.esCancelacion=1 OR r.premiumType='CANCELLATION' THEN 'CANCELACION'\n            ELSE ISNULL(r.chTipo,'ENDOSO') END AS tipo,\n       r.holderName AS contratante, r.asegurado,\n       r.fechaEmision, r.fDesde, r.fHasta,\n       (r.sumaRetenida + r.sumaCedida) AS sumaAsegurada100,\n       r.sumaRetenida, r.sumaCedida, r.sumaCuotaParte, r.sumaExcedente, r.sumaFacultativa,\n       (r.primaRetenida + r.primaCedida + r.primaCat) AS primaSuscrita100,\n       r.primaRetenida, r.primaCedida, r.primaCuotaParte, r.primaExcedente,\n       r.primaCat, r.primaFacultativa,\n       r.comisionContractual, r.comisionCuotaParte, r.comisionExcedente, r.comisionFacultativa,\n       r.impuesto, r.impuestoFacultativo,\n       (r.primaCuotaParte - r.comisionCuotaParte - r.impuestoCuotaParte) AS reaseguroCuotaParte,\n       (r.primaExcedente  - r.comisionExcedente  - r.impuestoExcedente)  AS reaseguroExcedente,\n       (r.primaCedida + r.primaFacultativa - r.comisionContractual - r.comisionFacultativa\n        - r.impuesto - r.impuestoFacultativo) AS reaseguroPorPagar,\n       CASE WHEN r.contratoDesde IS NULL THEN '' ELSE FORMAT(r.contratoDesde,'yyyyMM') END AS cserie,\n       r.movKey, r.changeId, r.anniversaryId, r.contractId, r.restate,\n       r.impuestoCuotaParte, r.impuestoExcedente, r.lineas, r.minId,\n       r.sinFechaEmision, r.incompleta AS filaIncompleta, r.importeNulo,\n       r.esRetiro, r.esCancelacion\nFROM res r\nWHERE CAST(r.fechaEmision AS date) BETWEEN '@@FROM@@' AND '@@TO@@'@@LOBPRED@@@@VIGPRED@@\nORDER BY r.poliza, r.fechaEmision, r.minId\nOFFSET @@SKIP@@ ROWS FETCH NEXT @@TAKE@@ ROWS ONLY";
var tCount  = "\n/* AXX-300 - el conteo se hace sobre la poblacion del periodo SIN excluir, y separa\n   con SUM condicionales lo que entra de lo que queda fuera. Asi el total de la grilla\n   y la evidencia de la exclusion salen de una sola consulta, sin sumar un round trip. */\nSELECT ISNULL(SUM(CASE WHEN r.polizaSinEmitir=0 AND r.endosoNoEjecutado=0 THEN 1 ELSE 0 END),0) AS total,\n       COUNT(DISTINCT CASE WHEN r.polizaSinEmitir=0 AND r.endosoNoEjecutado=0 THEN r.lifePolicyId END) AS polizas,\n       ISNULL(SUM(CASE WHEN r.polizaSinEmitir=0 AND r.endosoNoEjecutado=0 AND r.sinFechaEmision=1 THEN 1 ELSE 0 END),0) AS sinFecha,\n       ISNULL(SUM(CASE WHEN r.polizaSinEmitir=0 AND r.endosoNoEjecutado=0 AND r.incompleta=1 THEN 1 ELSE 0 END),0) AS incompletas,\n       ISNULL(SUM(CASE WHEN r.polizaSinEmitir=0 AND r.endosoNoEjecutado=0 AND r.importeNulo=1 THEN 1 ELSE 0 END),0) AS conNulos,\n       ISNULL(SUM(CASE WHEN r.polizaSinEmitir=1 THEN 1 ELSE 0 END),0) AS excPolizaSinEmitir,\n       ISNULL(SUM(CASE WHEN r.endosoNoEjecutado=1 THEN 1 ELSE 0 END),0) AS excEndosoNoEjecutado,\n       ISNULL(SUM(CASE WHEN r.polizaSinEmitir=1 OR r.endosoNoEjecutado=1 THEN 1 ELSE 0 END),0) AS excluidos,\n       COUNT(*) AS totalSinFiltrar\nFROM res r\nWHERE CAST(r.fechaEmision AS date) BETWEEN '@@FROM@@' AND '@@TO@@'@@LOBPRED@@";
var tRecon  = "\n, ded AS (\n  SELECT d.lifePolicyId,\n         SUM(d.dSiRe) AS deltaSumaCedida,\n         SUM(d.dPrRe) AS deltaPrimaCedida,\n         SUM(d.dCom)  AS deltaComision,\n         SUM(d.dTax)  AS deltaImpuesto,\n         MAX(d.restate) AS restate,\n         COUNT(DISTINCT d.movKey) AS movimientos\n  FROM dlt d GROUP BY d.lifePolicyId\n),\n/* Estado reconstruido: ultima generacion viva por particion (0 si fue retirada\n   o cancelada). No usa la resta de deltas. */\nlastgen AS (\n  SELECT o.lifePolicyId, o.contractId, o.coverageId, o.lineId,\n         MAX(o.genNo) AS ultimaGen\n  FROM ord o GROUP BY o.lifePolicyId, o.contractId, o.coverageId, o.lineId\n),\nestado AS (\n  SELECT o.lifePolicyId,\n         SUM(CASE WHEN o.isTerm=1 OR o.isCanc=1 THEN 0 ELSE o.vSiRe END) AS estSuma,\n         SUM(CASE WHEN o.isTerm=1 OR o.isCanc=1 THEN 0\n                  ELSE ISNULL(o.sumInsured,0) * ISNULL(o.proportionRe,0) END) AS estSumaPorProporcion,\n         SUM(CASE WHEN o.isTerm=1 OR o.isCanc=1 THEN 0 ELSE o.vTax END) AS estImpuesto\n  FROM dlt o INNER JOIN lastgen g\n    ON g.lifePolicyId=o.lifePolicyId AND g.contractId=o.contractId\n   AND g.coverageId=o.coverageId AND g.lineId=o.lineId AND g.ultimaGen=o.genNo\n  GROUP BY o.lifePolicyId\n),\n/* Conjunto vigente segun la plataforma. Solo aplicable donde la marca se usa. */\nvigente AS (\n  SELECT c.lifePolicyId,\n         SUM(CASE WHEN c.overwritten=0 THEN ISNULL(c.sumInsuredRe,0) ELSE 0 END) AS sumaVigente,\n         SUM(CASE WHEN c.overwritten=0 THEN ISNULL(c.premiumRe,0) ELSE 0 END) AS primaVigente,\n         SUM(CASE WHEN c.overwritten=1 THEN 1 ELSE 0 END) AS nOvw\n  FROM Cession c INNER JOIN scope sc ON sc.lifePolicyId=c.lifePolicyId\n  GROUP BY c.lifePolicyId\n)\nSELECT e.lifePolicyId, e.restate, e.movimientos,\n       e.deltaSumaCedida, es.estSuma AS estadoSumaCedida,\n       (e.deltaSumaCedida - es.estSuma) AS difTelescopica,\n       es.estSumaPorProporcion,\n       (es.estSuma - es.estSumaPorProporcion) AS difProporcion,\n       v.sumaVigente, v.nOvw,\n       (es.estSuma - v.sumaVigente) AS difVigente,\n       CASE WHEN es.estSuma < -0.005 THEN 1 ELSE 0 END AS estadoNegativo,\n       CASE WHEN ABS(es.estSuma - es.estSumaPorProporcion) > (0.05 + 0.0002 * ABS(es.estSuma)) THEN 1 ELSE 0 END AS fallaProporcion,\n       v.primaVigente, (e.deltaPrimaCedida - v.primaVigente) AS difPrimaVigente,\n       CASE WHEN v.nOvw > 0 AND ABS(es.estSuma - v.sumaVigente) > 0.05 THEN 1 ELSE 0 END AS fallaVigente,\n       CASE WHEN v.nOvw > 0 AND ABS(e.deltaPrimaCedida - v.primaVigente) > 0.05 THEN 1 ELSE 0 END AS fallaPrimaVigente,\n       CASE WHEN ABS(e.deltaSumaCedida - es.estSuma) > 0.05 THEN 1 ELSE 0 END AS fallaTelescopica,\n       CASE WHEN v.nOvw = 0 THEN 1 ELSE 0 END AS controlVigenteNoAplicable,\n       CASE WHEN es.estSuma < -0.005\n              OR ABS(es.estSuma - es.estSumaPorProporcion) > (0.05 + 0.0002 * ABS(es.estSuma))\n              OR (v.nOvw > 0 AND ABS(es.estSuma - v.sumaVigente) > 0.05)\n              OR (v.nOvw > 0 AND ABS(e.deltaPrimaCedida - v.primaVigente) > 0.05)\n              OR ABS(e.deltaSumaCedida - es.estSuma) > 0.05\n            THEN 0 ELSE 1 END AS concilia\nFROM ded e\nINNER JOIN estado es ON es.lifePolicyId = e.lifePolicyId\nINNER JOIN vigente v ON v.lifePolicyId = e.lifePolicyId\nORDER BY CASE WHEN es.estSuma < -0.005\n              OR ABS(es.estSuma - es.estSumaPorProporcion) > (0.05 + 0.0002 * ABS(es.estSuma))\n              OR (v.nOvw > 0 AND ABS(es.estSuma - v.sumaVigente) > 0.05)\n              OR (v.nOvw > 0 AND ABS(e.deltaPrimaCedida - v.primaVigente) > 0.05)\n              OR ABS(e.deltaSumaCedida - es.estSuma) > 0.05\n            THEN 0 ELSE 1 END, e.lifePolicyId";
var tRecSum = "\n, ded AS (\n  SELECT d.lifePolicyId, SUM(d.dSiRe) AS deltaSumaCedida,\n         SUM(d.dPrRe) AS deltaPrimaCedida, MAX(d.restate) AS restate\n  FROM dlt d GROUP BY d.lifePolicyId\n),\nlastgen AS (\n  SELECT o.lifePolicyId, o.contractId, o.coverageId, o.lineId, MAX(o.genNo) AS ultimaGen\n  FROM ord o GROUP BY o.lifePolicyId, o.contractId, o.coverageId, o.lineId\n),\nestado AS (\n  SELECT o.lifePolicyId,\n         SUM(CASE WHEN o.isTerm=1 OR o.isCanc=1 THEN 0 ELSE o.vSiRe END) AS estSuma,\n         SUM(CASE WHEN o.isTerm=1 OR o.isCanc=1 THEN 0\n                  ELSE ISNULL(o.sumInsured,0) * ISNULL(o.proportionRe,0) END) AS estSumaPorProporcion\n  FROM dlt o INNER JOIN lastgen g\n    ON g.lifePolicyId=o.lifePolicyId AND g.contractId=o.contractId\n   AND g.coverageId=o.coverageId AND g.lineId=o.lineId AND g.ultimaGen=o.genNo\n  GROUP BY o.lifePolicyId\n),\nvigente AS (\n  SELECT c.lifePolicyId,\n         SUM(CASE WHEN c.overwritten=0 THEN ISNULL(c.sumInsuredRe,0) ELSE 0 END) AS sumaVigente,\n         SUM(CASE WHEN c.overwritten=0 THEN ISNULL(c.premiumRe,0) ELSE 0 END) AS primaVigente,\n         SUM(CASE WHEN c.overwritten=1 THEN 1 ELSE 0 END) AS nOvw\n  FROM Cession c INNER JOIN scope sc ON sc.lifePolicyId=c.lifePolicyId\n  GROUP BY c.lifePolicyId\n)\nSELECT COUNT(*) AS polizas,\n       SUM(CASE WHEN es.estSuma < -0.005 THEN 1 ELSE 0 END) AS estadoNegativo,\n       SUM(CASE WHEN ABS(es.estSuma - es.estSumaPorProporcion) > (0.05 + 0.0002 * ABS(es.estSuma)) THEN 1 ELSE 0 END) AS fallaProporcion,\n       SUM(CASE WHEN v.nOvw > 0 AND ABS(es.estSuma - v.sumaVigente) > 0.05 THEN 1 ELSE 0 END) AS fallaVigente,\n       SUM(CASE WHEN v.nOvw > 0 AND ABS(e.deltaPrimaCedida - v.primaVigente) > 0.05 THEN 1 ELSE 0 END) AS fallaPrimaVigente,\n       SUM(CASE WHEN ABS(e.deltaSumaCedida - es.estSuma) > 0.05 THEN 1 ELSE 0 END) AS fallaTelescopica,\n       SUM(CASE WHEN v.nOvw = 0 THEN 1 ELSE 0 END) AS sinControlVigente,\n       SUM(CASE WHEN es.estSuma < -0.005\n                  OR ABS(es.estSuma - es.estSumaPorProporcion) > (0.05 + 0.0002 * ABS(es.estSuma))\n                  OR (v.nOvw > 0 AND ABS(es.estSuma - v.sumaVigente) > 0.05)\n                  OR (v.nOvw > 0 AND ABS(e.deltaPrimaCedida - v.primaVigente) > 0.05)\n                  OR ABS(e.deltaSumaCedida - es.estSuma) > 0.05\n                THEN 1 ELSE 0 END) AS descuadres\nFROM ded e\nINNER JOIN estado es ON es.lifePolicyId = e.lifePolicyId\nINNER JOIN vigente v ON v.lifePolicyId = e.lifePolicyId";

// Keep policyEnd as a calendar date, matching PolicyBilling. The grid uses this
// marker to avoid applying Panama time-zone conversion to the final date.
tPage = tPage.replace(
  'r.fechaEmision, r.fDesde, r.fHasta,',
  'r.fechaEmision, r.fDesde, r.fHasta, r.fHastaSinZona,'
);

// Una cancelacion identificada por Change debe tener prioridad sobre el retiro tecnico.
tPage = tPage.replace(
  "CASE WHEN r.esRetiro=1 THEN 'RETIRO DE CESION'\\n            WHEN r.movKey LIKE 'EMI:%' THEN 'EMISION'\\n            WHEN r.movKey LIKE 'ANN:%' THEN 'ANIVERSARIO'\\n            WHEN r.esCancelacion=1 OR r.premiumType='CANCELLATION' THEN 'CANCELACION'",
  "CASE WHEN r.chTipo='CancellationChange' OR EXISTS (SELECT 1 FROM Change chx WHERE chx.id=r.changeId AND chx.Discriminator='CancellationChange') OR r.esCancelacionVisual=1 OR r.premiumType='CANCELLATION' THEN 'CANCELACION'\\n            WHEN r.esRetiro=1 THEN 'RETIRO DE CESION'\\n            WHEN r.movKey LIKE 'EMI:%' THEN 'EMISION'\\n            WHEN r.movKey LIKE 'ANN:%' THEN 'ANIVERSARIO'"
);

// Reemplazo robusto del CASE: la cadena de tPage contiene saltos de linea reales.
tPage = tPage.replace(
  /CASE WHEN r\.esRetiro=1 THEN 'RETIRO DE CESION'[\s\S]*?END AS tipo,/,
  "CASE WHEN r.esRetiro=1 AND EXISTS (SELECT 1 FROM Change chx WHERE chx.id=r.changeId AND chx.Discriminator='CancellationChange') THEN 'CANCELACION'\n            WHEN r.esRetiro=1 THEN 'RETIRO DE CESION'\n            WHEN r.movKey LIKE 'EMI:%' THEN 'EMISION'\n            WHEN r.movKey LIKE 'ANN:%' THEN 'ANIVERSARIO'\n            ELSE ISNULL(r.chTipo,'ENDOSO') END AS tipo,"
);

// primaFacultativa ya esta incluida en primaCedida; evitar duplicarla en el neto por pagar.
tPage = tPage.replace(
  "(r.primaRetenida + r.primaCedida + r.primaCat) AS primaSuscrita100,",
  "r.primaSuscrita100 AS primaSuscrita100,"
);
tPage = tPage.replace(
  "r.primaCedida + r.primaFacultativa - r.comisionContractual - r.comisionFacultativa\n        - r.impuesto - r.impuestoFacultativo",
  "r.primaCedida - r.comisionContractual - r.impuesto"
);
tPage = tPage.replace('ORDER BY r.poliza, r.fechaEmision, r.minId', 'ORDER BY ' + orderSql);

/* La compensación permanece intacta. Solo se separa la marca usada para el
   título: un grupo con una línea positiva no se presenta visualmente como
   CANCELACION, aunque sus importes sigan calculándose igual. */
base = base.replace(
  "MIN(d.premiumType) AS premiumType, MAX(d.isCanc) AS esCancelacion, MAX(d.isTerm) AS esRetiro,",
  "MIN(d.premiumType) AS premiumType, MAX(d.isCanc) AS esCancelacion,\n" +
  "    CASE WHEN MAX(CASE WHEN d.vSiRe > 0 OR d.vPrRe > 0 THEN 1 ELSE 0 END) = 1\n" +
  "         THEN 0 ELSE MAX(d.isCanc) END AS esCancelacionVisual, MAX(d.isTerm) AS esRetiro,"
);
base = base.replace(
  "ch.Discriminator AS chTipo,",
  "CASE WHEN ch.Discriminator = 'CoverageChange' AND JSON_VALUE(CASE WHEN ISJSON(ch.jAdditional) = 1 THEN ch.jAdditional ELSE '{}' END, '$.endorsementType') = 'CHANGE_INSURED_SUM_SURETY' THEN 'CHANGE_INSURED_SUM_SURETY' WHEN ch.Discriminator = 'CoverageChange' AND JSON_VALUE(CASE WHEN ISJSON(ch.jAdditional) = 1 THEN ch.jAdditional ELSE '{}' END, '$.endorsementType') = 'PROCEEDORDER' THEN 'ProceedOrder' WHEN ch.Discriminator = 'CoverageChange' AND JSON_VALUE(CASE WHEN ISJSON(ch.jAdditional) = 1 THEN ch.jAdditional ELSE '{}' END, '$.endorsementType') = 'CHANGE_COVERAGE_SURETY' THEN 'ChangeCoverageSurety' ELSE ch.Discriminator END AS chTipo,"
);
base = base.replace(
  "CASE WHEN s.premiumType='NEW' THEN 1 ELSE 0 END ORDER BY s.ordId)",
  "CASE WHEN s.premiumType IN ('NEW','ANNIVERSARY') THEN 1 ELSE 0 END ORDER BY s.ordId)"
);
base = base.replace(
  "WHEN o.anniversaryId IS NOT NULL THEN 'ANN:'+CAST(o.anniversaryId AS varchar(20))",
  "WHEN o.anniversaryId IS NOT NULL OR o.premiumType = 'ANNIVERSARY' THEN 'ANN:'+CAST(COALESCE(o.anniversaryId, o.newNo) AS varchar(20))"
);
tPage = tPage.replace(
  "r.esCancelacion=1 OR r.premiumType='CANCELLATION'",
  "r.esCancelacionVisual=1"
);

/* La vigencia debe reflejar el mismo origen de Movimientos: para la emision,
   el inicio del aniversario y su jSnapshot.end; para un endoso, policyEnd.
   La cesion conserva la fecha como respaldo para movimientos legacy. */
base = base.replace(
  "MIN(d.dstart) AS fDesde, MAX(d.dend) AS fHasta,",
  "MIN(d.dstart) AS fDesdeCession, MAX(d.dend) AS fHastaCession,"
);
base = base.replace(
  "SELECT mv.*,\n    lp.code AS poliza,",
  "SELECT mv.*,\n    COALESCE(CASE WHEN mv.movKey LIKE 'EMI:%' THEN TODATETIMEOFFSET(CAST(emi.emisionDesde AS datetime2), '+00:00') END, TODATETIMEOFFSET(CAST(mv.fDesdeCession AS datetime2), '+00:00')) AS fDesde,\n    CASE WHEN NULLIF(JSON_VALUE(CASE WHEN ISJSON(ch.jDetail) = 1 THEN ch.jDetail ELSE '{}' END, '$.policyEnd'), '') IS NOT NULL THEN JSON_VALUE(CASE WHEN ISJSON(ch.jDetail) = 1 THEN ch.jDetail ELSE '{}' END, '$.policyEnd')\n         ELSE CONVERT(varchar(50), COALESCE(CASE WHEN mv.movKey LIKE 'EMI:%' AND ISJSON(emi.emisionSnapshot) = 1 THEN TRY_CONVERT(datetimeoffset, JSON_VALUE(CASE WHEN ISJSON(emi.emisionSnapshot) = 1 THEN emi.emisionSnapshot ELSE '{}' END, '$.end')) END, TODATETIMEOFFSET(CAST(mv.fHastaCession AS datetime2), '+00:00')), 127)\n    END AS fHasta,\n    CASE WHEN NULLIF(JSON_VALUE(CASE WHEN ISJSON(ch.jDetail) = 1 THEN ch.jDetail ELSE '{}' END, '$.policyEnd'), '') IS NOT NULL THEN 1 ELSE 0 END AS fHastaSinZona,\n    lp.code AS poliza,"
);
base = base.replace(
  "COALESCE(CASE WHEN mv.movKey LIKE 'EMI:%' THEN TODATETIMEOFFSET(CAST(emi.emisionDesde AS datetime2), '+00:00') END, TODATETIMEOFFSET(CAST(mv.fDesdeCession AS datetime2), '+00:00')) AS fDesde,",
  "COALESCE(CASE WHEN ch.Discriminator = 'CancellationChange' THEN TODATETIMEOFFSET(CAST(ch.effectiveDate AS datetime2), '+00:00') END, CASE WHEN JSON_VALUE(CASE WHEN ISJSON(ch.jAdditional) = 1 THEN ch.jAdditional ELSE '{}' END, '$.endorsementType') IN ('CHANGE_INSURED_SUM_SURETY', 'PROCEEDORDER') THEN TODATETIMEOFFSET(CAST(ch.effectiveDate AS datetime2), '+00:00') END, CASE WHEN JSON_VALUE(CASE WHEN ISJSON(ch.jAdditional) = 1 THEN ch.jAdditional ELSE '{}' END, '$.endorsementType') = 'CHANGE_COVERAGE_SURETY' AND ISJSON(ch.jDetail) = 1 THEN JSON_VALUE(CASE WHEN ISJSON(ch.jDetail) = 1 THEN ch.jDetail ELSE '{}' END, '$.policyStart') END, CASE WHEN mv.movKey LIKE 'EMI:%' THEN TODATETIMEOFFSET(CAST(emi.emisionDesde AS datetime2), '+00:00') END, TODATETIMEOFFSET(CAST(mv.fDesdeCession AS datetime2), '+00:00')) AS fDesde,"
);
base = base.replace(
  "LEFT JOIN Anniversary an ON an.id = mv.anniversaryId\n  LEFT JOIN Contract ct",
  "LEFT JOIN Anniversary an ON an.id = mv.anniversaryId\n  OUTER APPLY (\n    SELECT TOP 1 an0.start AS emisionDesde, an0.jSnapshot AS emisionSnapshot\n    FROM Anniversary an0\n    WHERE an0.lifePolicyId = mv.lifePolicyId\n    ORDER BY CASE WHEN ISNULL(an0.contractYear, 0) = 1 THEN 0 ELSE 1 END, an0.start, an0.id\n  ) emi\n  LEFT JOIN Contract ct"
);

function normCfg(v) { return String(v === null || v === undefined ? '' : v).trim().toUpperCase(); }
function sqlCfg(v) { return String(v === null || v === undefined ? '' : v).split("'").join("''"); }
var cfgCoberturaReaseguro = [
  { lob: 96, name: 'cfgCoberturaProductoReaTecnicos' },
  { lob: 20, name: 'cfgCoberturaProductoReaVidaColectivo' },
  { lob: 31, name: 'cfgCoberturaProductoReaVida' },
  { lob: 71, name: 'cfgCoberturaProductoReaVidaIndividual' },
  { lob: 52, name: 'cfgCoberturaProductoReaRiesgosVarios' },
  { lob: 1, name: 'cfgCoberturaProductoRea' },
  { lob: 6, name: 'cfgCoberturaProductoReaAuto' },
  { lob: 81, name: 'cfgCoberturaProductoReaFianza' },
  { lob: 82, name: 'cfgCoberturaProductoReaFianza' },
  { lob: 83, name: 'cfgCoberturaProductoReaFianza' },
  { lob: 84, name: 'cfgCoberturaProductoReaFianza' }
];
var cfgNames = [];
for (var ni = 0; ni < cfgCoberturaReaseguro.length; ni++) {
  if (cfgNames.indexOf(cfgCoberturaReaseguro[ni].name) < 0) cfgNames.push(cfgCoberturaReaseguro[ni].name);
}
var cfgSqlNames = cfgNames.map(function (name) { return "'" + sqlCfg(name) + "'"; }).join(',');
doCmd({
  cmd: 'DoQuery',
  data: {
    sql: 'SELECT [name] AS configName, [data] AS configData FROM [Table] WHERE [name] IN (' + cfgSqlNames + ')',
    timeout: 300
  }
});
if (!DoQuery || !DoQuery.ok) {
  throw 'No fue posible leer la configuración de coberturas de reaseguro: ' + (DoQuery && DoQuery.msg ? DoQuery.msg : 'sin detalle');
}
var configByName = {};
var configRecords = DoQuery.outData || [];
for (var cr = 0; cr < configRecords.length; cr++) {
  var configRecord = configRecords[cr] || {};
  var configName = configRecord.configName || configRecord.ConfigName || configRecord.name || configRecord.Name;
  var configData = configRecord.configData || configRecord.ConfigData || configRecord.data || configRecord.Data;
  if (configName) configByName[String(configName)] = configData;
}
var coveragesThatSum = {};
for (var ci = 0; ci < cfgCoberturaReaseguro.length; ci++) {
  var cfgMap = cfgCoberturaReaseguro[ci];
  if (!Object.prototype.hasOwnProperty.call(configByName, cfgMap.name)) {
    throw 'No se encontró la configuración ' + cfgMap.name + ' en [Table].';
  }
  var cfgRows = configByName[cfgMap.name] || [];
  if (typeof cfgRows === 'string') {
    try { cfgRows = JSON.parse(cfgRows); } catch (e) { throw 'La configuración ' + cfgMap.name + ' no contiene JSON válido.'; }
  }
  if (!Array.isArray(cfgRows) || cfgRows.length < 1) {
    throw 'La configuración ' + cfgMap.name + ' no tiene el formato de tabla esperado.';
  }
  var cfgHeaders = cfgRows[0] || [];
  function cfgIndex(name, fallback) {
    for (var h = 0; h < cfgHeaders.length; h++) {
      if (normCfg(cfgHeaders[h]) === normCfg(name)) return h;
    }
    return fallback;
  }
  var ixLob = cfgIndex('lobCode', 0), ixProduct = cfgIndex('productCode', 1);
  var ixCoverage = cfgIndex('coverageCode', 3), ixIncluded = cfgIndex('isCoverage', 5);
  for (var ri = 1; ri < cfgRows.length; ri++) {
    var cfgRow = cfgRows[ri] || [];
    if (normCfg(cfgRow[ixLob]) !== normCfg(cfgMap.lob) || normCfg(cfgRow[ixIncluded]) !== 'SI') continue;
    var cfgKey = [normCfg(cfgMap.lob), normCfg(cfgRow[ixProduct]), normCfg(cfgRow[ixCoverage])].join('|');
    if (cfgKey !== '||') coveragesThatSum[cfgKey] = true;
  }
}
var coverageGroups = {};
for (var coverageKey in coveragesThatSum) {
  if (!Object.prototype.hasOwnProperty.call(coveragesThatSum, coverageKey)) continue;
  var coverageParts = coverageKey.split('|');
  var groupKey = coverageParts[0] + '|' + coverageParts[1];
  if (!coverageGroups[groupKey]) coverageGroups[groupKey] = { lob: coverageParts[0], product: coverageParts[1], coverages: [] };
  coverageGroups[groupKey].coverages.push(coverageParts[2]);
}
var sumCoverageParts = [];
base = base.replace(
  "CASE WHEN s.premiumType='NEW' THEN 1 ELSE 0 END ORDER BY s.ordId) AS newNo,\n    ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS genNo,",
  "CASE WHEN s.premiumType='NEW' THEN 1 ELSE 0 END ORDER BY s.ordId) AS newNo,\n    ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId, COALESCE(CONVERT(varchar(100), s.coverageId), UPPER(LTRIM(RTRIM(ISNULL(s.cover,''))))), s.changeId, s.anniversaryId, s.premiumType ORDER BY s.ordId) AS premiumNo,\n    ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId, s.contractId, s.coverageId, s.lineId ORDER BY s.ordId) AS genNo,"
);
if (base.indexOf("AS premiumNo,") < 0) {
  base = base.replace(
    "AS newNo,",
    "AS newNo,\n    ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId, COALESCE(CONVERT(varchar(100), s.coverageId), UPPER(LTRIM(RTRIM(ISNULL(s.cover,''))))), s.changeId, s.anniversaryId, s.premiumType ORDER BY s.ordId) AS premiumNo,"
  );
}
for (var groupKey in coverageGroups) {
  if (!Object.prototype.hasOwnProperty.call(coverageGroups, groupKey)) continue;
  var group = coverageGroups[groupKey];
  var coverageCodes = group.coverages.map(function (code) { return "'" + sqlCfg(code) + "'"; });
  sumCoverageParts.push("(UPPER(LTRIM(RTRIM(ISNULL(c.LoB,''))))='" + sqlCfg(group.lob) + "'"
    + " AND UPPER(LTRIM(RTRIM(ISNULL(lp.productCode,''))))='" + sqlCfg(group.product) + "'"
    + " AND UPPER(LTRIM(RTRIM(ISNULL(c.coverageCode,'')))) IN (" + coverageCodes.join(',') + '))');
}
var sumCoveragePredicate = sumCoverageParts.length ? '(' + sumCoverageParts.join(' OR ') + ')' : '1=0';
base = base.replace(
  'FROM Cession c\n  INNER JOIN scope sc ON sc.lifePolicyId = c.lifePolicyId\n),\n/* Cambios EJECUTADOS',
  'FROM Cession c\n  INNER JOIN scope sc ON sc.lifePolicyId = c.lifePolicyId\n  INNER JOIN LifePolicy lp ON lp.id = c.lifePolicyId\n  OUTER APPLY (\n    /* Las cancelaciones legacy no traen changeId. Se enlazan al primer endoso\n       de cancelacion ejecutado despues de la ultima cesion vinculada previa. */\n    SELECT TOP 1 chCancel.id AS changeId\n    FROM Change chCancel\n    WHERE c.changeId IS NULL\n      AND c.premiumType = \'CANCELLATION\'\n      AND chCancel.lifePolicyId = c.lifePolicyId\n      AND chCancel.status = 1\n      AND chCancel.Discriminator = \'CancellationChange\'\n      AND chCancel.executionDate >= ISNULL((\n        SELECT MAX(chPrev.executionDate)\n        FROM Cession cPrev\n        INNER JOIN Change chPrev ON chPrev.id = cPrev.changeId\n        WHERE cPrev.lifePolicyId = c.lifePolicyId\n          AND cPrev.id < c.id\n          AND cPrev.changeId IS NOT NULL\n          AND chPrev.status = 1\n      ), CONVERT(datetime2, \'19000101\'))\n    ORDER BY chCancel.executionDate, chCancel.id\n  ) orphanCancellation\n),\n/* Cambios EJECUTADOS'
);
base = base.replace(
  'c.premiumType, c.changeId, c.anniversaryId, c.contactId, c.holderName,',
  'c.premiumType, COALESCE(c.changeId, orphanCancellation.changeId) AS changeId, c.anniversaryId, c.contactId, c.holderName,'
);
base = base.replace(
  "CASE WHEN c.changeId IS NULL AND c.premiumType IN ('CHANGE','CANCELLATION','REVERT')",
  "CASE WHEN COALESCE(c.changeId, orphanCancellation.changeId) IS NULL AND c.premiumType IN ('CHANGE','CANCELLATION','REVERT')"
);
base = base.replace(
  "CASE WHEN c.changeId IS NOT NULL\n                    AND (c.premiumType = 'CANCELLATION' OR ISNULL(c.sumInsuredRe,0) < 0)",
  "CASE WHEN COALESCE(c.changeId, orphanCancellation.changeId) IS NOT NULL\n                    AND (c.premiumType = 'CANCELLATION' OR ISNULL(c.sumInsuredRe,0) < 0)"
);
base = base.replace(
  'c.sumInsured, c.proportionRe,',
  'c.sumInsured, c.premium, c.proportionRe, CASE WHEN @@SUMACOB@@ THEN 1 ELSE 0 END AS sumaIncluida,'
);
/* La prima suscrita se deduplica por cobertura. Si una fuente legacy no trae
   coverageId, el nombre de cobertura mantiene la misma agrupacion. */
base = base.replace(
  'c.coverageId, c.lineId, c.LoB AS lob,',
  'c.coverageId, c.cover, c.lineId, c.LoB AS lob,'
);
base = base.replace(
  'r.id AS ordId, r.id, r.lifePolicyId, r.contractId, r.coverageId, r.lineId, r.lob,',
  'r.id AS ordId, r.id, r.lifePolicyId, r.contractId, r.coverageId, r.cover, r.lineId, r.lob,'
);
base = base.replace(
  "w.lineId, MAX(rr.lob), 'CHANGE',",
  "MAX(rr.cover), w.lineId, MAX(rr.lob), 'CHANGE',"
);
base = base.replace('r.dstart, r.dend, r.isCanc, 0 AS isTerm,', 'r.dstart, r.dend, r.premium, r.sumaIncluida, r.isCanc, 0 AS isTerm,');
base = base.replace('MAX(rr.dstart), MAX(rr.dend), 0 AS isCanc, 1 AS isTerm,', 'MAX(rr.dstart), MAX(rr.dend), 0, MAX(rr.sumaIncluida), 0 AS isCanc, 1 AS isTerm,');
base = base.replace('o.anniversaryId, o.contactId, o.holderName,', 'o.anniversaryId, o.sumaIncluida, o.premiumNo, o.premium, o.contactId, o.holderName,');
base = base.replace(
  'o.anniversaryId, o.contactId,',
  'o.anniversaryId, o.premiumNo, o.contactId,'
);
base = base.replace(
  'o.anniversaryId, o.sumaIncluida, o.premium, o.contactId,',
  'o.anniversaryId, o.sumaIncluida, o.premiumNo, o.premium, o.contactId,'
);
base = base.replace('SUM(d.dNtp)   AS primaCat,', 'SUM(d.dNtp)   AS primaCat,\n    /* Emisiones, aniversarios y endosos toman una prima por cobertura. Los\n       retiros tecnicos conservan su variacion porque no son una cotizacion. */\n    SUM(CASE WHEN d.isTerm = 1 THEN ISNULL(d.dPrCed, 0) + ISNULL(d.dPrRe, 0) + ISNULL(d.dNtp, 0)\n             WHEN d.premiumNo = 1 THEN ISNULL(d.premium, 0)\n             ELSE 0 END) AS primaSuscrita100,');
base = base.replace('SUM(d.dSiCed) AS sumaRetenida', 'SUM(CASE WHEN d.sumaIncluida=1 THEN d.dSiCed ELSE 0 END) AS sumaRetenida');
base = base.replace('SUM(d.dSiRe)  AS sumaCedida', 'SUM(CASE WHEN d.sumaIncluida=1 THEN d.dSiRe ELSE 0 END) AS sumaCedida');
base = base.replace("SUM(CASE WHEN d.bucket='CP'  THEN d.dSiRe ELSE 0 END) AS sumaCuotaParte", "SUM(CASE WHEN d.sumaIncluida=1 AND d.bucket='CP' THEN d.dSiRe ELSE 0 END) AS sumaCuotaParte");
base = base.replace("SUM(CASE WHEN d.bucket='EX'  THEN d.dSiRe ELSE 0 END) AS sumaExcedente", "SUM(CASE WHEN d.sumaIncluida=1 AND d.bucket='EX' THEN d.dSiRe ELSE 0 END) AS sumaExcedente");
base = base.replace("SUM(CASE WHEN d.bucket='FAC' THEN d.dSiRe ELSE 0 END) AS sumaFacultativa", "SUM(CASE WHEN d.sumaIncluida=1 AND d.bucket='FAC' THEN d.dSiRe ELSE 0 END) AS sumaFacultativa");

/* MSN-000251 - Coaseguro por movimiento. Suma Coaseguro y Prima Coaseguro son el cambio que el
   movimiento causo en la parte cedida a los coaseguradores, con la reconstruccion de la pestana
   Coaseguro de la vista 35 (cadena cmdCoaseguroMovimientos): CoCession a nivel de poliza (sin las
   filas del cobro ni las de cobertura), endosos ejecutados, cada fila nueva aporta su diferencia
   con la generacion anterior del mismo coasegurador y un reverso solo cuenta cuando el movimiento
   deja al coasegurador sin fila nueva. Se une al movimiento del bordero por endoso (CHG), emision
   (EMI:1) o aniversario (ANN). Suma Asegurada 100% = retenida + cedida + Suma Coaseguro; la prima
   suscrita ya es el 100% y no cambia. Sin coaseguro las dos columnas valen 0. */
var coaseguroCtes = "coRaw AS (\n"
  + "  SELECT cc.id, cc.lifePolicyId, cc.contactId,\n"
  + "         ISNULL(cc.sumInsuredCeded, 0) AS sic, ISNULL(cc.premiumCeded, 0) AS prc,\n"
  + "         CASE WHEN ISNULL(cc.sumInsured, 0) < 0 OR ISNULL(cc.premium, 0) < 0\n"
  + "                   OR ISNULL(cc.sumInsuredCeded, 0) < 0 OR ISNULL(cc.premiumCeded, 0) < 0 THEN 1 ELSE 0 END AS esRev,\n"
  + "         CASE WHEN cc.changeId IS NOT NULL THEN 'CHG:' + CAST(cc.changeId AS varchar(20))\n"
  + "              WHEN lpc.activeDate IS NULL OR cc.created <= DATEADD(minute, 10, lpc.activeDate) THEN 'EMI:1'\n"
  + "              WHEN anLote.id IS NOT NULL THEN 'ANN:' + CAST(anLote.id AS varchar(20))\n"
  + "              ELSE 'LOT:' + CONVERT(varchar(16), cc.created, 120) END AS movKey\n"
  + "  FROM CoCession cc\n"
  + "  INNER JOIN LifePolicy lpc ON lpc.id = cc.lifePolicyId\n"
  + "  LEFT JOIN Change chc ON chc.id = cc.changeId\n"
  + "  OUTER APPLY (SELECT TOP 1 anc.id FROM Anniversary anc\n"
  + "               WHERE anc.lifePolicyId = cc.lifePolicyId AND ISNULL(anc.contractYear, 0) > 1\n"
  + "                 AND anc.executionDate <= DATEADD(minute, 10, cc.created)\n"
  + "               ORDER BY anc.executionDate DESC, anc.id DESC) anLote\n"
  + "  WHERE cc.lifePolicyId IN (SELECT dl.lifePolicyId FROM dlt dl)\n"
  + "    AND cc.parentCoCession IS NULL AND cc.allocationId IS NULL AND cc.lifeCoverageId IS NULL\n"
  + "    AND (cc.changeId IS NULL OR chc.status = 1)\n"
  + "),\n"
  + "coEv AS (\n"
  + "  SELECT r.id, r.lifePolicyId, r.contactId, r.movKey, r.sic, r.prc FROM coRaw r WHERE r.esRev = 0\n"
  + "  UNION ALL\n"
  + "  SELECT MIN(r.id), r.lifePolicyId, r.contactId, r.movKey, 0, 0\n"
  + "  FROM coRaw r\n"
  + "  WHERE r.esRev = 1\n"
  + "    AND NOT EXISTS (SELECT 1 FROM coRaw n WHERE n.esRev = 0 AND n.lifePolicyId = r.lifePolicyId\n"
  + "                      AND n.contactId = r.contactId AND n.movKey = r.movKey)\n"
  + "  GROUP BY r.lifePolicyId, r.contactId, r.movKey\n"
  + "),\n"
  + "coDl AS (\n"
  + "  SELECT e.lifePolicyId, e.movKey,\n"
  + "         e.sic - LAG(e.sic, 1, 0) OVER (PARTITION BY e.lifePolicyId, e.contactId ORDER BY e.id) AS dSic,\n"
  + "         e.prc - LAG(e.prc, 1, 0) OVER (PARTITION BY e.lifePolicyId, e.contactId ORDER BY e.id) AS dPrc\n"
  + "  FROM coEv e\n"
  + "),\n"
  + "coMovim AS (\n"
  + "  SELECT d.lifePolicyId, d.movKey, SUM(d.dSic) AS sumaCoaseguro, SUM(d.dPrc) AS primaCoaseguro\n"
  + "  FROM coDl d GROUP BY d.lifePolicyId, d.movKey\n"
  + ")";
var coaseguroRes = "),\nres AS (\n  SELECT mv.*,";
var coaseguroJoin = "FROM mv\n  INNER JOIN LifePolicy lp ON lp.id = mv.lifePolicyId";
if (base.split(coaseguroRes).length !== 2 || base.split(coaseguroJoin).length !== 2) {
  throw 'No se pudo preparar el coaseguro del bordero.';
}
base = base.replace(coaseguroRes,
  "),\n" + coaseguroCtes + ",\nres AS (\n  SELECT mv.*,\n"
  + "    ISNULL(coMovim.sumaCoaseguro, 0) AS sumaCoaseguro, ISNULL(coMovim.primaCoaseguro, 0) AS primaCoaseguro,");
base = base.replace(coaseguroJoin,
  coaseguroJoin + "\n  LEFT JOIN coMovim ON coMovim.lifePolicyId = mv.lifePolicyId AND coMovim.movKey = mv.movKey");
var coaseguroSuma = "(r.sumaRetenida + r.sumaCedida) AS sumaAsegurada100,";
var coaseguroPrima = "r.primaSuscrita100 AS primaSuscrita100,";
if (tPage.indexOf(coaseguroSuma) < 0 || tPage.indexOf(coaseguroPrima) < 0) {
  throw 'No se pudo preparar las columnas de coaseguro del bordero.';
}
tPage = tPage.replace(coaseguroSuma, "(r.sumaRetenida + r.sumaCedida + r.sumaCoaseguro) AS sumaAsegurada100, r.sumaCoaseguro,");
tPage = tPage.replace(coaseguroPrima, coaseguroPrima + " r.primaCoaseguro,");

function fechaPanamaSql(campo) {
  return "CAST(CAST(" + campo + " AS datetime2) AT TIME ZONE 'UTC' AT TIME ZONE 'SA Pacific Standard Time' AS date)";
}

var periodoFechaEmision = fechaPanamaSql('r.fechaEmision') + " BETWEEN '@@FROM@@' AND '@@TO@@'";
tPage = tPage.replace("CAST(r.fechaEmision AS date) BETWEEN '@@FROM@@' AND '@@TO@@'", periodoFechaEmision);
tCount = tCount.replace("CAST(r.fechaEmision AS date) BETWEEN '@@FROM@@' AND '@@TO@@'", periodoFechaEmision);

var scope = lobPred + " AND " + polizaPred;
if (!poliza) {
  scope += " AND ("
    + "(c.changeId IS NOT NULL AND EXISTS (SELECT 1 FROM Change ch WHERE ch.id = c.changeId AND " + fechaPanamaSql('ch.executionDate') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "') )"
    + " OR (c.anniversaryId IS NOT NULL AND EXISTS (SELECT 1 FROM Anniversary an WHERE an.id = c.anniversaryId AND " + fechaPanamaSql('an.executionDate') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "') )"
    + " OR (c.premiumType = 'ANNIVERSARY' AND c.anniversaryId IS NULL AND EXISTS (SELECT 1 FROM LifePolicy lp WHERE lp.id = c.lifePolicyId AND " + fechaPanamaSql('lp.activeDate') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "') )"
    + " OR (c.premiumType = 'NEW' AND EXISTS (SELECT 1 FROM LifePolicy lp WHERE lp.id = c.lifePolicyId AND ((" + fechaPanamaSql('lp.activeDate') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "') OR (lp.activeDate IS NULL AND " + fechaPanamaSql('lp.created') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "'))))"
    + " OR (c.changeId IS NULL AND c.premiumType = 'CANCELLATION' AND EXISTS (SELECT 1 FROM Change chCancel WHERE chCancel.lifePolicyId = c.lifePolicyId AND chCancel.status = 1 AND chCancel.Discriminator = 'CancellationChange' AND " + fechaPanamaSql('chCancel.executionDate') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "'))"
    + ")";
}

/* MSN-000002 - el alcance del periodo se arma desde los eventos del periodo (endosos, aniversarios, emisiones
   y cancelaciones con fecha Panama en el rango) y no con un OR de EXISTS evaluado para cada cesion del ramo.
   Mismos predicados y mismo conjunto de polizas. La conversion de zona horaria solo se evalua dentro de una
   cota de fechas con un dia de margen (Panama es UTC-5 fijo); fuera de la cota el predicado ya es falso. */
function sumaDias(fecha, dias) {
  var d = new Date(Date.UTC(parseInt(fecha.substring(0, 4), 10), parseInt(fecha.substring(5, 7), 10) - 1, parseInt(fecha.substring(8, 10), 10)));
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().substring(0, 10);
}
function enPeriodoSql(campo) {
  return "(CASE WHEN " + campo + " >= '" + sumaDias(fdesde, -1) + "' AND " + campo + " < '" + sumaDias(fhasta, 2) + "' THEN "
    + fechaPanamaSql(campo) + " END) BETWEEN '" + fdesde + "' AND '" + fhasta + "'";
}
var scopeSql;
if (idsLote) {
  scopeSql = 'INSERT INTO @scope (lifePolicyId) SELECT DISTINCT c.lifePolicyId FROM Cession c WHERE ' + lobPred + ' AND ' + polizaPred
    + ' AND c.lifePolicyId IN (' + idsLote.join(',') + ');\n';
} else if (poliza) {
  scopeSql = 'INSERT INTO @scope (lifePolicyId) SELECT DISTINCT c.lifePolicyId FROM Cession c WHERE ' + scope + ';\n';
} else {
  var deCesiones = 'SELECT c.lifePolicyId FROM Cession c WHERE ' + lobPred + ' AND ';
  scopeSql = 'SELECT ch.id, ch.lifePolicyId, ch.status, ch.Discriminator INTO #chPeriodo FROM Change ch WHERE ' + enPeriodoSql('ch.executionDate') + ';\n'
    + 'SELECT an.id INTO #anPeriodo FROM Anniversary an WHERE ' + enPeriodoSql('an.executionDate') + ';\n'
    + 'SELECT lp.id, CASE WHEN ' + enPeriodoSql('lp.activeDate') + ' THEN 1 ELSE 0 END AS activa INTO #lpPeriodo FROM LifePolicy lp WHERE '
    + enPeriodoSql('lp.activeDate') + ' OR (lp.activeDate IS NULL AND ' + enPeriodoSql('lp.created') + ');\n'
    + 'INSERT INTO @scope (lifePolicyId)\n'
    + deCesiones + 'c.changeId IN (SELECT id FROM #chPeriodo)\n'
    + 'UNION ' + deCesiones + 'c.anniversaryId IN (SELECT id FROM #anPeriodo)\n'
    + 'UNION ' + deCesiones + "c.premiumType = 'ANNIVERSARY' AND c.anniversaryId IS NULL AND c.lifePolicyId IN (SELECT id FROM #lpPeriodo WHERE activa = 1)\n"
    + 'UNION ' + deCesiones + "c.premiumType = 'NEW' AND c.lifePolicyId IN (SELECT id FROM #lpPeriodo)\n"
    + 'UNION ' + deCesiones + "c.changeId IS NULL AND c.premiumType = 'CANCELLATION' AND c.lifePolicyId IN (SELECT lifePolicyId FROM #chPeriodo WHERE status = 1 AND Discriminator = 'CancellationChange');\n";
}

function omitePeriodoPorPoliza(s) {
  if (!poliza) { return s; }
  var periodoResuelto = fechaPanamaSql('r.fechaEmision') + " BETWEEN '" + fdesde + "' AND '" + fhasta + "'";
  return s.split('WHERE ' + periodoResuelto).join('WHERE 1=1');
}

function arma(tpl, scopePred, skip, take) {
  var s = base + tpl;
  s = s.split('@@SUMACOB@@').join(sumCoveragePredicate);
  s = s.split('@@SCOPE@@').join(scopePred);
  s = s.split('@@FROM@@').join(fdesde);
  s = s.split('@@TO@@').join(fhasta);
  s = s.split('@@LOBPRED@@').join(tieneRamo ? ' AND r.lob IN (' + lobIn + ')' : '');
  /* AXX-300 alcance 2 - se suma a los filtros existentes, no los reemplaza. */
  s = s.split('@@VIGPRED@@').join(' AND r.polizaSinEmitir = 0 AND r.endosoNoEjecutado = 0');
  s = s.split('@@SKIP@@').join(String(skip));
  s = s.split('@@TAKE@@').join(String(take));
  return omitePeriodoPorPoliza(s);
}

/* El ledger se materializa una sola vez. @scope no crea objetos ni indices y #ord/#dlt/#res
   solo viven durante este batch; la grilla y la conciliacion leen exactamente los mismos deltas. */
var pmodeMarker = '),\npmode AS (';
var mvMarker = 'mv AS (';
var pmodeAt = base.indexOf(pmodeMarker);
var mvAt = base.indexOf(mvMarker);
if (pmodeAt < 0 || mvAt < 0) { throw 'No se pudo preparar el ledger materializado del borderó.'; }

var baseConScope = base.replace(
  'SELECT DISTINCT c.lifePolicyId FROM Cession c WHERE @@SCOPE@@',
  'SELECT lifePolicyId FROM @scope'
);
pmodeAt = baseConScope.indexOf(pmodeMarker);
mvAt = baseConScope.indexOf(mvMarker);
var cargaOrdCompleta = baseConScope.substring(0, pmodeAt) + ')\nSELECT * INTO #ord FROM ord;\n';
/* MSN-000002 - raw y chgseq se materializan una vez: como CTE se recalculaban en cada referencia. */
var rawFinAt = cargaOrdCompleta.indexOf('),\n/* Cambios EJECUTADOS');
var chgseqAt = cargaOrdCompleta.indexOf('\nchgseq AS (');
var partwdAt = cargaOrdCompleta.indexOf('),\n/* Particiones RETIRADAS');
if (rawFinAt < 0 || chgseqAt < rawFinAt || partwdAt < chgseqAt) { throw 'No se pudo preparar el ledger materializado del borderó.'; }
var cargaOrd = cargaOrdCompleta.substring(0, rawFinAt) + ')\nSELECT * INTO #raw FROM raw;\n'
  + 'CREATE CLUSTERED INDEX IX_raw ON #raw (lifePolicyId, contractId, coverageId, id);\n'
  + 'WITH scope AS (SELECT lifePolicyId FROM @scope),\n' + cargaOrdCompleta.substring(chgseqAt + 1, partwdAt + 1)
  + '\nSELECT * INTO #chgseq FROM chgseq;\n'
  + 'CREATE CLUSTERED INDEX IX_chgseq ON #chgseq (lifePolicyId, seq);\nCREATE INDEX IX_chgseq_id ON #chgseq (id);\n'
  + 'WITH scope AS (SELECT lifePolicyId FROM @scope), raw AS (SELECT * FROM #raw), chgseq AS (SELECT * FROM #chgseq)'
  + cargaOrdCompleta.substring(partwdAt + 1);
var tramoPmodeDeltas = baseConScope.substring(pmodeAt + 3, mvAt)
  .replace(/INNER JOIN scope sc/g, 'INNER JOIN @scope sc')
  .replace(/,\s*$/, '');
var cargaDeltas = 'WITH ord AS (SELECT * FROM #ord),\n'
  + tramoPmodeDeltas
  + '\nSELECT * INTO #dlt FROM dlt;\n';
var cargaResultadosCompleta = 'WITH dlt AS (SELECT * FROM #dlt),\n'
  + baseConScope.substring(mvAt)
  + '\nSELECT * INTO #res FROM res;\n';
/* MSN-000002 - los movimientos de coaseguro se materializan antes del cruce con el resultado. */
var coRawAt = cargaResultadosCompleta.indexOf('coRaw AS (');
var resCteAt = cargaResultadosCompleta.indexOf(',\nres AS (');
if (coRawAt < 0 || resCteAt < coRawAt) { throw 'No se pudo preparar el ledger materializado del borderó.'; }
var cargaResultados = 'WITH dlt AS (SELECT * FROM #dlt),\n' + cargaResultadosCompleta.substring(coRawAt, resCteAt)
  + '\nSELECT * INTO #coMovim FROM coMovim;\n'
  + cargaResultadosCompleta.substring(0, coRawAt) + 'coMovim AS (SELECT * FROM #coMovim)' + cargaResultadosCompleta.substring(resCteAt);

function armaMaterializada(tpl, skip, take) {
  var s = tpl.replace('FROM res r', 'FROM #res r');
  s = s.split('@@FROM@@').join(fdesde);
  s = s.split('@@TO@@').join(fhasta);
  s = s.split('@@LOBPRED@@').join(tieneRamo ? ' AND r.lob IN (' + lobIn + ')' : '');
  s = s.split('@@VIGPRED@@').join(' AND r.polizaSinEmitir = 0 AND r.endosoNoEjecutado = 0');
  s = s.split('@@SKIP@@').join(String(skip));
  s = s.split('@@TAKE@@').join(String(take));
  return omitePeriodoPorPoliza(s);
}

function asignaJsonDesdeCte(cteSql, inicioSelect, variable, sinArreglo) {
  var at = cteSql.indexOf(inicioSelect);
  if (at < 0) { throw 'No se pudo preparar la conciliación materializada del borderó.'; }
  return cteSql.substring(0, at)
    + 'SELECT ' + variable + ' = (' + cteSql.substring(at)
    + ' FOR JSON PATH' + (sinArreglo ? ', WITHOUT_ARRAY_WRAPPER' : '') + ');\n';
}

var toma = exportar ? 50000 : size;
if (exportar) { page = 1; }
var skip = (page - 1) * toma;
var pageSql = armaMaterializada(tPage, skip, toma);
var countSql = armaMaterializada(tCount, 0, 0);
var reconBase = 'WITH dlt AS (SELECT * FROM #dlt), ord AS (SELECT * FROM #ord)'
  + tRecon.replace(/INNER JOIN scope sc/g, 'INNER JOIN @scope sc');
var recSumBase = 'WITH dlt AS (SELECT * FROM #dlt), ord AS (SELECT * FROM #ord)'
  + tRecSum.replace(/INNER JOIN scope sc/g, 'INNER JOIN @scope sc');

if (modoPlan) {
  doCmd({ cmd: 'DoQuery', data: { sql: 'DECLARE @scope TABLE (lifePolicyId int NOT NULL);\n' + scopeSql
    + 'SELECT (SELECT s.lifePolicyId AS i, lp.code AS c FROM (SELECT DISTINCT lifePolicyId FROM @scope) s'
    + ' INNER JOIN LifePolicy lp ON lp.id = s.lifePolicyId ORDER BY lp.code, s.lifePolicyId FOR JSON PATH) AS planJson;', timeout: 300 } });
  if (!DoQuery.ok) { throw 'Error al preparar los lotes del borderó: ' + DoQuery.msg; }
  var planFila = DoQuery.outData && DoQuery.outData.length > 0 ? DoQuery.outData[0] : {};
  var planPolizas = [];
  try { planPolizas = planFila.planJson ? JSON.parse(planFila.planJson) : []; } catch (e) { planPolizas = []; }
  /* Un lote nunca separa polizas con el mismo codigo: la exportacion conserva el orden de la grilla. */
  var lotes = [], loteActual = [], codigoPrevio = null;
  for (var pp = 0; pp < planPolizas.length; pp++) {
    var codigoPoliza = planPolizas[pp].c === undefined ? null : planPolizas[pp].c;
    if (loteActual.length >= polizasPorLote && codigoPoliza !== codigoPrevio) { lotes.push(loteActual); loteActual = []; }
    loteActual.push(planPolizas[pp].i);
    codigoPrevio = codigoPoliza;
  }
  if (loteActual.length > 0) { lotes.push(loteActual); }
  return { plan: true, polizas: planPolizas.length, polizasPorLote: polizasPorLote, lotes: lotes,
    criterio: { fdesde: fdesde, fhasta: fhasta, ramos: ramos, poliza: poliza } };
}

var loteSql = 'DECLARE @scope TABLE (lifePolicyId int NOT NULL);\n'
  + scopeSql
  + 'DECLARE @filasJson nvarchar(max), @cabeceraJson nvarchar(max), @conciliacionJson nvarchar(max), @controlesJson nvarchar(max);\n'
  + cargaOrd
  + cargaDeltas
  + cargaResultados
  + 'SELECT @filasJson = (' + pageSql + ' FOR JSON PATH);\n'
  + (sinConteo
    ? 'SET @cabeceraJson = NULL;\n'
    : 'SELECT @cabeceraJson = (' + countSql + ' FOR JSON PATH, WITHOUT_ARRAY_WRAPPER);\n')
  + (conConciliacion
    ? asignaJsonDesdeCte(recSumBase, 'SELECT COUNT(*) AS polizas,', '@controlesJson', true)
      + asignaJsonDesdeCte(reconBase, 'SELECT e.lifePolicyId,', '@conciliacionJson', false)
    : '')
  + 'SELECT @filasJson AS filasJson, @cabeceraJson AS cabeceraJson, @conciliacionJson AS conciliacionJson, @controlesJson AS controlesJson;';
loteSql = loteSql.split('@@SUMACOB@@').join(sumCoveragePredicate);

doCmd({ cmd: 'DoQuery', data: { sql: loteSql, timeout: 300 } });
if (!DoQuery.ok) { throw 'Error al obtener movimientos: ' + DoQuery.msg; }
var lote = DoQuery.outData && DoQuery.outData.length > 0 ? DoQuery.outData[0] : {};
function leerJson(value, fallback) {
  try { return value ? JSON.parse(value) : fallback; } catch (e) { return fallback; }
}
var filas = leerJson(lote.filasJson, []);
var cab = leerJson(lote.cabeceraJson, {});
var resu = leerJson(lote.controlesJson, {});
var conciliacion = leerJson(lote.conciliacionJson, []);
var total = cab.total || filas.length;
var polizas = cab.polizas || (idsLote ? idsLote.length : 0);
var sinFecha = cab.sinFecha || 0;
var incompletas = cab.incompletas || 0;
var conNulos = cab.conNulos || 0;
var excSinEmitir = cab.excPolizaSinEmitir || 0;
var excNoEjecutado = cab.excEndosoNoEjecutado || 0;
var excluidos = cab.excluidos || 0;
var totalSinFiltrar = cab.totalSinFiltrar || 0;
var descuadres = resu.descuadres || 0;
var ctrlNegativo = resu.estadoNegativo || 0;
var ctrlProporcion = resu.fallaProporcion || 0;
var ctrlVigente = resu.fallaVigente || 0;
var ctrlPrimaVigente = resu.fallaPrimaVigente || 0;
var ctrlTelescopico = resu.fallaTelescopica || 0;
var ctrlNoAplicable = resu.sinControlVigente || 0;
if (exportar) { size = total > 0 ? total : 1; if (size > 50000) { size = 50000; } }

return {
  filas: filas,
  total: total,
  polizas: polizas,
  page: page,
  size: size,
  exportacion: exportar,
  paginas: (size > 0 ? Math.ceil(total / size) : 0),
  conciliacionIncluida: conConciliacion,
  conciliacion: conConciliacion ? conciliacion : null,
  descuadres: conConciliacion ? descuadres : null,
  controles: !conConciliacion ? null : {
    estadoNegativo: ctrlNegativo,
    identidadDeProporcion: ctrlProporcion,
    conjuntoVigente: ctrlVigente,
    primaVigente: ctrlPrimaVigente,
    telescopico: ctrlTelescopico,
    sinControlDeVigencia: ctrlNoAplicable
  },
  trazabilidad: {
    movimientosSinFechaEmision: sinFecha,
    movimientosConFilaIncompleta: incompletas,
    movimientosConImporteNulo: conNulos,
    /* AXX-300 - la exclusion es observable: lo que quedo fuera y por que. */
    movimientosEnElPeriodo: totalSinFiltrar,
    excluidosPorPolizaSinEmitir: excSinEmitir,
    excluidosPorEndosoNoEjecutado: excNoEjecutado,
    excluidosEnTotal: excluidos
  },
  criterio: {
    fdesde: fdesde, fhasta: fhasta, ramos: ramos, poliza: poliza, exportacion: exportar, lote: idsLote ? idsLote.length : null,
    origenEstado: 'reconstruccion sobre el ledger de cesiones (LAG por poliza+contrato+cobertura+linea, ordenado por id). Las filas de reverso son asiento tecnico y no se listan, salvo cuando dejan la particion sin cesion vigente: ese retiro SI se emite como movimiento. Las filas de cancelacion y las de importe negativo se toman tal cual, sin restarles la generacion anterior.',
    redondeo: 'precision completa en el calculo; el redondeo a 2 decimales es de presentacion',
    vigencia: 'AXX-300: solo movimientos de polizas emitidas (activeDate IS NOT NULL) y, cuando el movimiento nace de un endoso, solo si ese endoso esta ejecutado (Change.status = 1). Se aplica en servidor sobre la consulta de pagina y la de conteo, sumandose a los filtros de periodo y ramo, sin reemplazarlos. Emisiones y aniversarios no tienen endoso asociado y quedan gobernados solo por la condicion de poliza emitida. Las consultas de conciliacion corren sobre la poblacion completa y no cambian.'
  }
};
