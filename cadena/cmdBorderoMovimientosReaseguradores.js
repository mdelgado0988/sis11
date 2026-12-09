//block
//noreplace
/**
 * Name: cmdBorderoMovimientosReaseguradores
 * Purpose: Borderó de movimientos de reaseguro por aceptante. Mantiene el período y la lógica de diferencias del borderó principal, pero la partición incluye el reasegurador y el corredor de cada participación. Para la vista 45 también arma el plan de lotes de pólizas del período y resuelve un lote, para cargar y exportar por lotes con avance.
 * Author: Borderó de reaseguro; MSN-000002 (AIDEN Missions, rendimiento y lotes)
 */
/*
 * context: { fdesde:'YYYY-MM-DD', fhasta:'YYYY-MM-DD', ramos:['1'], poliza:'', page:1, size:50 }
 *   plan:true [polizasPorLote:1500] -> { plan, polizas, polizasPorLote, lotes:[[lifePolicyId]], criterio }
 *   ids:[lifePolicyId] (maximo 5000) -> solo esas polizas; el id de fila se numera dentro del lote
 *   exportar:true -> todas las filas
 */
var ctx = context || {};
var fdesde = ctx.fdesde ? String(ctx.fdesde).substring(0, 10) : '';
var fhasta = ctx.fhasta ? String(ctx.fhasta).substring(0, 10) : '';
var ramos = Array.isArray(ctx.ramos) ? ctx.ramos : [];
var poliza = ctx.poliza ? String(ctx.poliza).trim() : '';
var page = parseInt(ctx.page, 10); if (!(page > 0)) page = 1;
var size = parseInt(ctx.size, 10); if (!(size > 0)) size = 50;
if (size > 500) size = 500;
var sortField = String(ctx.sortField || '').trim();
var sortDirection = String(ctx.sortDirection || '').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
var sortColumns = {
  producto: 'producto',
  tipo: 'tipo',
  contratante: 'contratante',
  asegurado: 'asegurado',
  fechaEmision: 'fechaEmision',
  fDesde: 'fDesde',
  fHasta: 'fHasta'
};
var orderSql = sortColumns[sortField]
  ? sortColumns[sortField] + ' ' + sortDirection + ', id ASC'
  : 'poliza ASC, fechaEmision ASC, id ASC';
var exportar = ctx.exportar === true || String(ctx.exportar) === 'true';
/* MSN-000002 - modos por lotes, iguales a los de cmdBorderoMovimientos: plan:true devuelve las polizas del
   alcance agrupadas en lotes en orden de poliza; ids:[...] calcula solo esas polizas con los mismos filtros. */
var modoPlan = ctx.plan === true || String(ctx.plan) === 'true';
var idsLote = null;
if (ctx.ids !== undefined && ctx.ids !== null) {
  if (!Array.isArray(ctx.ids) || ctx.ids.length < 1 || ctx.ids.length > 5000) throw 'El lote de pólizas es inválido.';
  idsLote = [];
  for (var il = 0; il < ctx.ids.length; il++) {
    var idLote = String(ctx.ids[il]);
    if (!/^[0-9]{1,10}$/.test(idLote)) throw 'El lote de pólizas es inválido.';
    idsLote.push(idLote);
  }
}
var polizasPorLote = parseInt(ctx.polizasPorLote, 10);
if (!(polizasPorLote >= 100)) polizasPorLote = 1500;
if (polizasPorLote > 5000) polizasPorLote = 5000;

// La suma asegurada del bordero debe seguir la misma regla del bordero
// principal: las coberturas dependientes pueden repetir la suma tecnica de la
// principal, pero solo las filas marcadas como isCoverage='Si' se acumulan.
// Las primas no usan esta marca porque cada cobertura puede tener una prima
// propia. La configuracion se lee dentro del mismo DoQuery que obtiene el
// bordero; asi no se reutiliza una conexion entre dos consultas consecutivas.
var cfgSqlNames = "'cfgCoberturaProductoReaTecnicos','cfgCoberturaProductoReaVidaColectivo','cfgCoberturaProductoReaVida','cfgCoberturaProductoReaVidaIndividual','cfgCoberturaProductoReaRiesgosVarios','cfgCoberturaProductoRea','cfgCoberturaProductoReaAuto','cfgCoberturaProductoReaFianza'";

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}
if (!validDate(fdesde) || !validDate(fhasta) || fdesde > fhasta) throw 'El período es inválido.';
if (!ramos.length && !poliza) throw 'Debe seleccionar al menos un Ramo o indicar una Póliza.';
function quote(value) { return String(value === null || value === undefined ? '' : value).split("'").join("''"); }
var lobIn = ramos.map(function (value) { return "'" + quote(value) + "'"; }).join(',');
var lobFilter = ramos.length ? ' AND c.LoB IN (' + lobIn + ')' : '';
var cfgLobFilter = ramos.length ? ' AND cfgRow.lobCode IN (' + lobIn + ')' : '';
var policyFilter = poliza ? " AND lp.code LIKE '%" + quote(poliza) + "%'" : '';
var fromTo = "'" + quote(fdesde) + "' AND '" + quote(fhasta) + "'";
function fechaPanamaSql(campo) {
  return "CAST(CAST(" + campo + " AS datetime2) AT TIME ZONE 'UTC' AT TIME ZONE 'SA Pacific Standard Time' AS date)";
}
/* MSN-000002 - los eventos del periodo (endosos ejecutados, aniversarios, emisiones y cancelaciones con fecha
   Panama en el rango) se leen una vez a tablas temporales; el alcance y la marca inPeriod los consultan en vez
   de evaluar EXISTS con conversion de zona horaria por cada cesion. Mismos predicados. La conversion solo se
   evalua dentro de una cota de fechas con un dia de margen (Panama es UTC-5 fijo). En un lote, los eventos se
   limitan a las polizas del lote: inPeriod solo mira cesiones de esas polizas. */
function sumaDias(fecha, dias) {
  var d = new Date(Date.UTC(parseInt(fecha.substring(0, 4), 10), parseInt(fecha.substring(5, 7), 10) - 1, parseInt(fecha.substring(8, 10), 10)));
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().substring(0, 10);
}
function enPeriodoSql(campo) {
  return "(CASE WHEN " + campo + " >= '" + sumaDias(fdesde, -1) + "' AND " + campo + " < '" + sumaDias(fhasta, 2) + "' THEN "
    + fechaPanamaSql(campo) + " END) BETWEEN " + fromTo;
}
var idsSql = idsLote ? idsLote.join(',') : '';
var eventosSql = 'SELECT ch.id, ch.lifePolicyId, ch.status, ch.Discriminator INTO #chPeriodo FROM Change ch WHERE '
    + (idsLote ? '(ch.id IN (SELECT cl.changeId FROM Cession cl WHERE cl.lifePolicyId IN (' + idsSql + ')) OR ch.lifePolicyId IN (' + idsSql + ')) AND ' : '')
    + enPeriodoSql('ch.executionDate') + ';\n'
  + 'SELECT an.id INTO #anPeriodo FROM Anniversary an WHERE '
    + (idsLote ? 'an.id IN (SELECT cl.anniversaryId FROM Cession cl WHERE cl.lifePolicyId IN (' + idsSql + ')) AND ' : '')
    + enPeriodoSql('an.executionDate') + ';\n'
  + 'SELECT lp.id, CASE WHEN ' + enPeriodoSql('lp.activeDate') + ' THEN 1 ELSE 0 END AS activa INTO #lpPeriodo FROM LifePolicy lp WHERE '
    + (idsLote ? 'lp.id IN (' + idsSql + ') AND ' : '')
    + '(' + enPeriodoSql('lp.activeDate') + ' OR (lp.activeDate IS NULL AND ' + enPeriodoSql('lp.created') + '));\n'
  + 'CREATE UNIQUE CLUSTERED INDEX IX_chPeriodo ON #chPeriodo (id);\n'
  + 'CREATE UNIQUE CLUSTERED INDEX IX_anPeriodo ON #anPeriodo (id);\n'
  + 'CREATE UNIQUE CLUSTERED INDEX IX_lpPeriodo ON #lpPeriodo (id);\n'
  + "SELECT DISTINCT pc.lifePolicyId INTO #cancPeriodo FROM #chPeriodo pc WHERE pc.status=1 AND pc.Discriminator='CancellationChange' AND pc.lifePolicyId IS NOT NULL;\n";
/* La marca inPeriod de cada cesion sale de cruces por clave contra esas tablas (a lo sumo una fila cada uno). */
var joinsPeriodoSql = " LEFT JOIN #chPeriodo pch ON pch.id = c.changeId AND pch.status = 1\n"
  + " LEFT JOIN #anPeriodo pan ON pan.id = c.anniversaryId\n"
  + " LEFT JOIN #lpPeriodo plp ON plp.id = c.lifePolicyId\n"
  + " LEFT JOIN #cancPeriodo pcc ON pcc.lifePolicyId = c.lifePolicyId\n";
var inPeriodSql = "((c.changeId IS NOT NULL AND pch.id IS NOT NULL)"
  + " OR (c.anniversaryId IS NOT NULL AND pan.id IS NOT NULL)"
  + " OR (c.premiumType='ANNIVERSARY' AND c.anniversaryId IS NULL AND plp.activa=1)"
  + " OR (c.premiumType='NEW' AND plp.id IS NOT NULL)"
  + " OR (c.changeId IS NULL AND c.premiumType='CANCELLATION' AND pcc.lifePolicyId IS NOT NULL))";
var deCesiones = 'SELECT c.lifePolicyId FROM Cession c INNER JOIN LifePolicy lp ON lp.id=c.lifePolicyId WHERE lp.activeDate IS NOT NULL' + lobFilter + policyFilter
  + (idsLote ? ' AND c.lifePolicyId IN (' + idsSql + ')' : '') + ' AND ';
var scopeSql = 'INSERT INTO @scope (lifePolicyId)\n'
  + deCesiones + 'c.changeId IN (SELECT pc.id FROM #chPeriodo pc WHERE pc.status=1)\n'
  + 'UNION ' + deCesiones + 'c.anniversaryId IN (SELECT pa.id FROM #anPeriodo pa)\n'
  + 'UNION ' + deCesiones + "c.premiumType='ANNIVERSARY' AND c.anniversaryId IS NULL AND c.lifePolicyId IN (SELECT pl.id FROM #lpPeriodo pl WHERE pl.activa=1)\n"
  + 'UNION ' + deCesiones + "c.premiumType='NEW' AND c.lifePolicyId IN (SELECT pl.id FROM #lpPeriodo pl)\n"
  + 'UNION ' + deCesiones + "c.changeId IS NULL AND c.premiumType='CANCELLATION' AND c.lifePolicyId IN (SELECT pc.lifePolicyId FROM #chPeriodo pc WHERE pc.status=1 AND pc.Discriminator='CancellationChange');\n";
/* Las cancelaciones legacy se enlazan al primer endoso de cancelacion ejecutado despues de la ultima cesion
   vinculada de la poliza. Se resuelve solo para las cesiones de cancelacion sin endoso del alcance: como
   OUTER APPLY dentro de src, el MAX interno se evaluaba para cada cesion. */
var huerfanasSql = 'SELECT c.id AS cessionId, oc.changeId INTO #orphan FROM Cession c INNER JOIN @scope so ON so.lifePolicyId = c.lifePolicyId\n'
  + ' CROSS APPLY (SELECT TOP 1 chCancel.id AS changeId FROM Change chCancel'
  + " WHERE chCancel.lifePolicyId=c.lifePolicyId AND chCancel.status=1 AND chCancel.Discriminator='CancellationChange'"
  + ' AND chCancel.executionDate >= ISNULL((SELECT MAX(chPrev.executionDate) FROM Cession cPrev INNER JOIN Change chPrev ON chPrev.id=cPrev.changeId'
  + ' WHERE cPrev.lifePolicyId=c.lifePolicyId AND cPrev.id<c.id AND cPrev.changeId IS NOT NULL AND chPrev.status=1),CONVERT(datetime2,\'19000101\'))'
  + ' ORDER BY chCancel.executionDate,chCancel.id) oc\n'
  + " WHERE c.changeId IS NULL AND c.premiumType='CANCELLATION';\n"
  + 'CREATE UNIQUE CLUSTERED INDEX IX_orphan ON #orphan (cessionId);\n';

/* El orden se conserva por la generación de cesión. Al particionar por aceptante
   se obtiene la diferencia real de cada reasegurador, no un saldo repetido. */
var sql = "\nWITH CoverageConfig AS (\n"
  + " SELECT DISTINCT UPPER(LTRIM(RTRIM(ISNULL(cfgRow.lobCode,'')))) AS lobCode,\n"
  + "   UPPER(LTRIM(RTRIM(ISNULL(cfgRow.productCode,'')))) AS productCode,\n"
  + "   UPPER(LTRIM(RTRIM(ISNULL(cfgRow.coverageCode,'')))) AS coverageCode\n"
  + " FROM [Table] cfg\n"
  + " CROSS APPLY OPENJSON(CASE WHEN ISJSON(cfg.data)=1 THEN cfg.data ELSE N'[]' END)\n"
  + " WITH (lobCode varchar(50) '$[0]', productCode varchar(100) '$[1]', coverageCode varchar(50) '$[3]', isCoverage varchar(20) '$[5]') cfgRow\n"
  + " WHERE cfg.[name] IN (" + cfgSqlNames + ")" + cfgLobFilter + "\n"
  + "   AND UPPER(LTRIM(RTRIM(ISNULL(cfgRow.isCoverage,''))))='SI'\n"
  + "), scope AS (\n"
  + " SELECT lifePolicyId FROM @scope\n"
  + "), src AS (\n"
  + " SELECT c.id AS cessionId, c.lifePolicyId, c.contractId, c.coverageId, c.lineId, c.LoB,\n"
  + "        COALESCE(c.changeId,orphanCancellation.changeId) AS changeId, c.anniversaryId, c.premiumType, c.[start] AS cessionStart, c.[end] AS cessionEnd,\n"
  + "        c.contactId AS insuredId, c.holderName, c.coSumInsured, c.coPremium,\n"
  + "        CASE WHEN cfg.coverageCode IS NULL THEN 0 ELSE 1 END AS sumaIncluida,\n"
  + "        p.id AS partId, p.contactId AS reinsurerId, p.brokerId, p.name AS participantName, p.split,\n"
  + "        ISNULL(p.sumInsured, 0) AS sumInsured, ISNULL(p.premium, 0) AS premium,\n"
  + "        ISNULL(p.commission, 0) AS commission, ISNULL(p.tax, 0) AS tax,\n"
  + "        CASE WHEN " + inPeriodSql + " THEN 1 ELSE 0 END AS inPeriod\n"
  + " FROM Cession c\n"
  + " INNER JOIN CessionPart p ON p.cessionId = c.id\n"
  + " INNER JOIN LifePolicy lp ON lp.id = c.lifePolicyId\n"
  + " LEFT JOIN CoverageConfig cfg ON cfg.lobCode=UPPER(LTRIM(RTRIM(ISNULL(c.LoB,''))))\n"
  + "   AND cfg.productCode=UPPER(LTRIM(RTRIM(ISNULL(lp.productCode,''))))\n"
  + "   AND cfg.coverageCode=UPPER(LTRIM(RTRIM(ISNULL(c.coverageCode,''))))\n"
  + " LEFT JOIN #orphan orphanCancellation ON orphanCancellation.cessionId = c.id\n"
  + " INNER JOIN scope sc ON sc.lifePolicyId=c.lifePolicyId\n"
  + joinsPeriodoSql
  + " WHERE lp.activeDate IS NOT NULL" + lobFilter + policyFilter + "\n"
  + "), ord AS (\n"
  + " SELECT s.*,\n"
  + "   ROW_NUMBER() OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,CASE WHEN s.premiumType IN ('NEW','ANNIVERSARY') THEN 1 ELSE 0 END ORDER BY s.cessionId,s.partId) AS newNo,\n"
  + "   LAG(CASE WHEN s.premiumType='CANCELLATION' OR (s.changeId IS NOT NULL AND s.sumInsured<0) THEN 0 ELSE s.sumInsured END,1,0) OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,s.reinsurerId,ISNULL(s.brokerId,0) ORDER BY s.cessionId,s.partId) AS prevSum,\n"
  + "   LAG(CASE WHEN s.premiumType='CANCELLATION' OR (s.changeId IS NOT NULL AND s.sumInsured<0) THEN 0 ELSE s.premium END,1,0) OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,s.reinsurerId,ISNULL(s.brokerId,0) ORDER BY s.cessionId,s.partId) AS prevPremium,\n"
  + "   LAG(CASE WHEN s.premiumType='CANCELLATION' OR (s.changeId IS NOT NULL AND s.sumInsured<0) THEN 0 ELSE s.commission END,1,0) OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,s.reinsurerId,ISNULL(s.brokerId,0) ORDER BY s.cessionId,s.partId) AS prevCommission,\n"
  + "   LAG(CASE WHEN s.premiumType='CANCELLATION' OR (s.changeId IS NOT NULL AND s.sumInsured<0) THEN 0 ELSE s.tax END,1,0) OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,s.reinsurerId,ISNULL(s.brokerId,0) ORDER BY s.cessionId,s.partId) AS prevTax,\n"
  + "   LAG(ISNULL(s.coSumInsured,0),1,0) OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,s.reinsurerId,ISNULL(s.brokerId,0) ORDER BY s.cessionId,s.partId) AS prevCoSum,\n"
  + "   LAG(ISNULL(s.coPremium,0),1,0) OVER (PARTITION BY s.lifePolicyId,s.contractId,s.coverageId,s.lineId,s.reinsurerId,ISNULL(s.brokerId,0) ORDER BY s.cessionId,s.partId) AS prevCoPremium\n"
  + " FROM src s\n"
  + "), delta AS (\n"
  + " SELECT o.*,\n"
  + "   CASE WHEN o.sumaIncluida=1 THEN CASE WHEN o.premiumType='CANCELLATION' OR (o.changeId IS NOT NULL AND o.sumInsured<0) THEN o.sumInsured ELSE o.sumInsured-o.prevSum END ELSE 0 END AS dSum,\n"
  + "   CASE WHEN o.premiumType='CANCELLATION' OR (o.changeId IS NOT NULL AND o.sumInsured<0) THEN o.premium ELSE o.premium-o.prevPremium END AS dPremium,\n"
  + "   CASE WHEN o.premiumType='CANCELLATION' OR (o.changeId IS NOT NULL AND o.sumInsured<0) THEN o.commission ELSE o.commission-o.prevCommission END AS dCommission,\n"
  + "   CASE WHEN o.premiumType='CANCELLATION' OR (o.changeId IS NOT NULL AND o.sumInsured<0) THEN o.tax ELSE o.tax-o.prevTax END AS dTax,\n"
  + "   CASE WHEN o.sumaIncluida=1 THEN (ISNULL(o.coSumInsured,0)-o.prevCoSum) * ISNULL(o.split,0)/100.0 ELSE 0 END AS dCoSum,\n"
  + "   (ISNULL(o.coPremium,0)-o.prevCoPremium) * ISNULL(o.split,0)/100.0 AS dCoPremium\n"
  + " FROM ord o\n"
  + "), grouped AS (\n"
  + " SELECT d.lifePolicyId,d.contractId,d.changeId,d.anniversaryId,d.LoB,d.reinsurerId,d.brokerId,\n"
  + "   MIN(d.cessionId) AS minId, MIN(d.holderName) AS holderName, MIN(d.insuredId) AS insuredId, MIN(d.participantName) AS participantName,\n"
  + "   MIN(d.cessionStart) AS cessionStart, MAX(d.cessionEnd) AS cessionEnd, MIN(d.premiumType) AS premiumType,\n"
  + "   MIN(CASE WHEN d.premiumType='ANNIVERSARY' AND d.anniversaryId IS NULL THEN d.newNo ELSE 0 END) AS anniversaryNo,\n"
  + "   MAX(CASE WHEN d.dSum>0 OR d.dPremium>0 THEN 1 ELSE 0 END) AS hasPositive,\n"
  + "   MAX(d.inPeriod) AS inPeriod,\n"
  + "   SUM(d.dSum) AS sumaCedida, SUM(d.dCoSum) AS sumaCoaseguro, SUM(d.dPremium) AS primaCedida,\n"
  + "   SUM(d.dCoPremium) AS primaCoaseguro, SUM(d.dCommission) AS comision, SUM(d.dTax) AS impuesto\n"
  + " FROM delta d\n"
  + " GROUP BY d.lifePolicyId,d.contractId,d.changeId,d.anniversaryId,d.LoB,d.reinsurerId,d.brokerId,CASE WHEN d.premiumType='ANNIVERSARY' AND d.anniversaryId IS NULL THEN d.newNo ELSE 0 END\n"
  + " HAVING MAX(d.inPeriod)=1 AND (SUM(d.dSum)<>0 OR SUM(d.dPremium)<>0 OR SUM(d.dCommission)<>0 OR SUM(d.dTax)<>0 OR SUM(d.dCoSum)<>0 OR SUM(d.dCoPremium)<>0)\n"
  + "), result AS (\n"
  + " SELECT ROW_NUMBER() OVER (ORDER BY lp.code, COALESCE(ch.executionDate,an.executionDate,lp.activeDate,lp.created), g.minId) AS id,\n"
  + "   COALESCE(NULLIF(rr.name,''),NULLIF(rr.surname2,''),NULLIF(g.participantName,''),CASE WHEN g.reinsurerId IS NULL THEN '-' ELSE CONCAT('#',g.reinsurerId) END) AS reasegurador,\n"
  + "   COALESCE(NULLIF(br.name,''),NULLIF(br.surname2,''),CASE WHEN g.brokerId IS NULL THEN '-' ELSE CONCAT('#',g.brokerId) END) AS corredor, g.LoB AS ramo, lp.productCode AS producto, lp.code AS poliza,\n"
  + "   CASE WHEN g.anniversaryId IS NOT NULL OR g.premiumType='ANNIVERSARY' THEN 'ANIVERSARIO'\n"
  + "        WHEN g.changeId IS NULL THEN 'EMISION'\n"
  + "        WHEN g.premiumType='CANCELLATION' AND g.hasPositive=0 THEN 'CANCELACION'\n"
  + "        WHEN ch.Discriminator='CoverageChange' AND ISJSON(ch.jAdditional)=1 AND JSON_VALUE(ch.jAdditional,'$.endorsementType')='CHANGE_INSURED_SUM_SURETY' THEN 'CHANGE_INSURED_SUM_SURETY'\n"
  + "        WHEN ch.Discriminator='CoverageChange' AND ISJSON(ch.jAdditional)=1 AND JSON_VALUE(ch.jAdditional,'$.endorsementType')='PROCEEDORDER' THEN 'ProceedOrder'\n"
  + "        WHEN ch.Discriminator='CoverageChange' AND ISJSON(ch.jAdditional)=1 AND JSON_VALUE(ch.jAdditional,'$.endorsementType')='CHANGE_COVERAGE_SURETY' THEN 'ChangeCoverageSurety'\n"
  + "        ELSE ISNULL(ch.Discriminator,'ENDOSO') END AS tipo,\n"
  + "   CASE WHEN g.changeId IS NOT NULL THEN CONCAT('CHG:',g.changeId)\n"
  + "        WHEN g.anniversaryId IS NOT NULL THEN CONCAT('ANN:',g.anniversaryId)\n"
  + "        WHEN g.premiumType='ANNIVERSARY' THEN CONCAT('ANN:',g.anniversaryNo)\n"
  + "        ELSE 'EMI:1' END AS movKey,\n"
  + "   g.holderName AS contratante, LTRIM(RTRIM(ISNULL(ins.name,'')+' '+ISNULL(ins.surname1,'')+' '+ISNULL(ins.surname2,''))) AS asegurado,\n"
  + "   COALESCE(ch.executionDate,an.executionDate,lp.activeDate,lp.created) AS fechaEmision,\n"
  + "   COALESCE(CASE WHEN ch.Discriminator='CancellationChange' THEN TODATETIMEOFFSET(CAST(ch.effectiveDate AS datetime2),'+00:00') END,CASE WHEN g.changeId IS NULL AND g.anniversaryId IS NULL THEN TODATETIMEOFFSET(CAST(emi.[start] AS datetime2),'+00:00') END,TODATETIMEOFFSET(CAST(g.cessionStart AS datetime2),'+00:00')) AS fDesde,\n"
  + "   CASE WHEN NULLIF(JSON_VALUE(CASE WHEN ISJSON(ch.jDetail)=1 THEN ch.jDetail ELSE '{}' END,'$.policyEnd'),'') IS NOT NULL THEN JSON_VALUE(CASE WHEN ISJSON(ch.jDetail)=1 THEN ch.jDetail ELSE '{}' END,'$.policyEnd') ELSE CONVERT(varchar(50),COALESCE(CASE WHEN g.changeId IS NULL AND g.anniversaryId IS NULL AND ISJSON(emi.jSnapshot)=1 THEN TRY_CONVERT(datetimeoffset,JSON_VALUE(emi.jSnapshot,'$.end')) END,TODATETIMEOFFSET(CAST(g.cessionEnd AS datetime2),'+00:00')),127) END AS fHasta,\n"
  + "   CASE WHEN NULLIF(JSON_VALUE(CASE WHEN ISJSON(ch.jDetail)=1 THEN ch.jDetail ELSE '{}' END,'$.policyEnd'),'') IS NOT NULL THEN 1 ELSE 0 END AS fHastaSinZona,\n"
  + "   g.changeId,g.sumaCedida,g.sumaCoaseguro,g.primaCedida,g.primaCoaseguro,g.comision,g.impuesto,\n"
  + "   g.primaCedida-g.comision-g.impuesto AS reaseguroPorPagar,\n"
  + "   CASE WHEN ct.effectiveDate IS NULL THEN '' ELSE FORMAT(ct.effectiveDate,'yyyyMM') END AS cserie\n"
  + " FROM grouped g\n"
  + " INNER JOIN LifePolicy lp ON lp.id=g.lifePolicyId\n"
  + " LEFT JOIN Change ch ON ch.id=g.changeId\n"
  + " LEFT JOIN Anniversary an ON an.id=g.anniversaryId\n"
  + " OUTER APPLY (SELECT TOP 1 a.[start],a.jSnapshot FROM Anniversary a WHERE a.lifePolicyId=g.lifePolicyId ORDER BY CASE WHEN ISNULL(a.contractYear,0)=1 THEN 0 ELSE 1 END,a.[start],a.id) emi\n"
  + " LEFT JOIN Contract ct ON ct.id=g.contractId\n"
  + " LEFT JOIN Contact rr ON rr.id=g.reinsurerId LEFT JOIN Contact br ON br.id=g.brokerId LEFT JOIN Contact ins ON ins.id=g.insuredId\n"
  + ")\n";
/* Materializamos una sola vez el resultado: conteo y pagina usan exactamente
   la misma poblacion, sin volver a evaluar ventanas y asociaciones. */
var toma = exportar ? 50000 : size;
if (exportar) page = 1;
var skip = (page - 1) * toma;
var cabeceraSql = 'DECLARE @scope TABLE (lifePolicyId int NOT NULL PRIMARY KEY);\n'
  + eventosSql + scopeSql;
if (modoPlan) {
  doCmd({ cmd:'DoQuery', data:{ sql: cabeceraSql
    + 'SELECT (SELECT s.lifePolicyId AS i, lp.code AS c FROM @scope s INNER JOIN LifePolicy lp ON lp.id = s.lifePolicyId'
    + ' ORDER BY lp.code, s.lifePolicyId FOR JSON PATH) AS planJson;', timeout:300 } });
  if (!DoQuery || !DoQuery.ok) throw 'No fue posible preparar los lotes del borderó por reasegurador: ' + (DoQuery && DoQuery.msg ? DoQuery.msg : 'sin detalle');
  var planFila = DoQuery.outData && DoQuery.outData[0] || {};
  var planPolizas;
  try { planPolizas = planFila.planJson ? JSON.parse(planFila.planJson) : []; } catch (error) { planPolizas = []; }
  /* Un lote nunca separa polizas con el mismo codigo: la exportacion conserva el orden de la grilla. */
  var lotes = [], loteActual = [], codigoPrevio = null;
  for (var pp = 0; pp < planPolizas.length; pp++) {
    var codigoPoliza = planPolizas[pp].c === undefined ? null : planPolizas[pp].c;
    if (loteActual.length >= polizasPorLote && codigoPoliza !== codigoPrevio) { lotes.push(loteActual); loteActual = []; }
    loteActual.push(planPolizas[pp].i);
    codigoPrevio = codigoPoliza;
  }
  if (loteActual.length > 0) lotes.push(loteActual);
  return { plan:true, polizas:planPolizas.length, polizasPorLote:polizasPorLote, lotes:lotes, criterio:{ fdesde:fdesde, fhasta:fhasta, ramos:ramos, poliza:poliza } };
}
/* MSN-000002 - la configuracion de coberturas y las cesiones del alcance (src) se materializan una vez antes
   de las ventanas y agrupaciones: como CTE, la lectura de la configuracion se repetia por cada cesion. */
var cfgFinAt = sql.indexOf('), scope AS (\n');
var ordAt = sql.indexOf('), ord AS (\n');
if (cfgFinAt < 0 || ordAt < cfgFinAt) throw 'No fue posible preparar el borderó por reasegurador.';
var loteSql = cabeceraSql + huerfanasSql + sql.substring(0, cfgFinAt + 1) + '\nSELECT * INTO #cfgCob FROM CoverageConfig;\n'
  + 'CREATE CLUSTERED INDEX IX_cfgCob ON #cfgCob (lobCode, productCode, coverageCode);\n'
  + 'WITH CoverageConfig AS (SELECT * FROM #cfgCob)' + sql.substring(cfgFinAt + 1, ordAt + 1) + '\nSELECT * INTO #src FROM src;\n'
  + 'WITH src AS (SELECT * FROM #src)' + sql.substring(ordAt + 1)
  + 'SELECT * INTO #result FROM result;\n'
  + 'CREATE CLUSTERED INDEX IX_result_id ON #result(id);\n'
  + 'DECLARE @total int, @polizas int, @filasJson nvarchar(max);\n'
  + 'SELECT @total=COUNT(*), @polizas=COUNT(DISTINCT poliza) FROM #result;\n'
  + 'SELECT @filasJson=(SELECT * FROM #result ORDER BY ' + orderSql
  + ' OFFSET ' + skip + ' ROWS FETCH NEXT ' + toma + ' ROWS ONLY FOR JSON PATH);\n'
  + 'SELECT @total AS total,@polizas AS polizas,@filasJson AS filasJson;';
doCmd({ cmd:'DoQuery', data:{ sql:loteSql, timeout:300 } });
if (!DoQuery || !DoQuery.ok) throw 'No fue posible obtener el borderó por reasegurador: ' + (DoQuery && DoQuery.msg ? DoQuery.msg : 'sin detalle');
var lote = DoQuery.outData && DoQuery.outData[0] || {};
var total = Number(lote.total || 0);
if (exportar) size = Math.min(Math.max(total, 1), 50000);
var filas;
try { filas = lote.filasJson ? JSON.parse(lote.filasJson) : []; } catch (error) { filas = []; }
return { filas:filas,total:total,polizas:Number(lote.polizas || 0),page:page,size:size,paginas:size ? Math.ceil(total/size) : 0,exportacion:exportar,lote:idsLote ? idsLote.length : null };
