//block
//noreplace
/** Name: cmdReplica2Interconexion
 * Purpose: Replica 2 de Global Bank (SIS-REP-BAN-TA2-V1): pólizas, endosos, recibos, certificados de vida, incendio, fianzas y auto, siniestros y datos extendidos de clientes. Detalle por rango de fecha de ingreso; clientes completos.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). Documento: Servicio Replica 2.

 Entrada (context), toda opcional: desde y hasta (AAAA-MM-DD; por defecto, el mes en curso hasta hoy), tablas (lista de
 nombres), soloPayload (true: arma y devuelve, no envía), limite (filas por tabla), continuar (el valor que devolvió la
 corrida anterior). El envío, la validación y la respuesta están en cmdInterconexionBase.

 Reglas
 - Solo pólizas emitidas (con fecha de activación) y endosos ejecutados. La fecha de ingreso de un endoso es la de ejecución.
 - adpoliza sigue el mapeo SIS9 que ya existe en este ambiente: cpoliza y cproces son el id de la póliza; los montos "ext", 0.
 - Maentes_ext es un maestro: van todos los clientes. Si se pide un rango, solo los creados o modificados en él.
 - Los códigos numéricos de endoso están en sysKeys (GlobalBank_Interconexion.endosos) y los comparte la Replica 3. El tipo de
   objeto y el de material viajan con su número de orden en la tabla dinámica, el mismo que envían matipos y matipcon.
*/
const F = function (c) { return `CONVERT(varchar(19), ${c}, 126)`; };
const RANGO = function (c) { return `${c} >= CONVERT(datetime2, @d) AND ${c} < DATEADD(day, 1, CONVERT(datetime2, @h))`; };
const ASEGURADO = `OUTER APPLY (SELECT TOP 1 i.contactId, i.name FROM Insured i WHERE i.lifePolicyId = p.id ORDER BY i.id) a`;
const MOTIVO = `(SELECT TOP 1 rc.id FROM ReasonsCatalog rc WHERE rc.catalog = 'CancellationChange' AND rc.code = p.inactiveReason)`;
const RECIBO = `TRY_CAST(p.fiscalNumber AS bigint)`;
const FRECUENCIA = `CASE p.periodicity WHEN 'm1' THEN 'M' WHEN 'm2' THEN 'B' WHEN 'm3' THEN 'T' WHEN 'm6' THEN 'S' WHEN 'm12' THEN 'A' ELSE 'U' END`;
const CANAL = `TRY_CAST(REPLACE(p.channel, 'CAN', '') AS int)`;
const POLIZA = `p.id AS cpoliza, YEAR(p.start) AS fanopol, MONTH(p.start) AS fmespol, p.lob AS cramo, p.code AS cnpoliza, p.productCode AS cplan, 'NU' AS itipoprod,
      a.contactId AS casegurado, p.cessionBeneficiary AS cacreedor`;
const CERTIFICADO = `${POLIZA}, p.id AS cproces, p.certificate AS ccerti, p.holderId AS ctenedor, a.contactId AS cbeneficiario, ${RECIBO} AS cultrec,
      ${F('p.start')} AS fdesde, ${F('p.[end]')} AS fhasta, ${F('p.created')} AS femision, ${F('p.inactiveDate')} AS fbaja, ${F('p.inactiveDate')} AS fanulacion,
      ${MOTIVO} AS canula, CASE WHEN p.active = 1 THEN 'V' ELSE 'C' END AS istatcer, 'SIS11' AS ifuente, ${F('p.created')} AS fingreso,
      ${F('COALESCE(p.lastUpdate, p.created)')} AS fultmod`;
const certificado = function (prefijo, ramos, extra) {
  return `SELECT TOP (@n) o.id AS _k, CONCAT('${prefijo}_', o.id) AS _x, o.jValues AS _f, ${CERTIFICADO}${extra}
    FROM LifePolicy p JOIN InsuredObject o ON o.lifePolicyId = p.id ${ASEGURADO}
    WHERE o.id > @k AND o.objectDefinitionId <> 49 AND p.lob IN (${ramos}) AND p.activeDate IS NOT NULL AND ${RANGO('p.created')} ORDER BY o.id`;
};
const ENDOSO = `FROM [Change] h JOIN LifePolicy p ON p.id = h.lifePolicyId AND p.activeDate IS NOT NULL ${ASEGURADO}
    OUTER APPLY (SELECT TOP 1 z.* FROM BillDiff z WHERE z.changeId = h.id ORDER BY z.id DESC) b`;
const FILTRO_ENDOSO = `h.id > @k AND h.status = 1 AND ${RANGO('h.executionDate')}`;

// número de orden de un texto en una tabla dinámica
function ordenes(tabla) {
  const mapa = {};
  doCmd({cmd: 'DoQuery', data: {sql: `SELECT CAST(r.[key] AS int) AS k, JSON_VALUE(r.value, '$[0]') AS c FROM [Table] t CROSS APPLY OPENJSON(t.data) r WHERE t.name = @tabla AND r.[key] <> '0'`, params: {tabla: tabla}}});
  (DoQuery.ok ? JSON.parse(JSON.stringify(DoQuery.outData)) : []).forEach(function (f) { mapa[String(f.c).trim().toUpperCase()] = f.k; });
  return mapa;
}
const endosos = JSON.parse(getKey('GlobalBank_Interconexion.endosos'));
const codigoEndoso = {};
const nombreEndoso = {};
Object.keys(endosos).forEach(function (tipo) {
  codigoEndoso[tipo.toUpperCase()] = endosos[tipo].codigo;
  nombreEndoso[tipo.toUpperCase()] = endosos[tipo].nombre;
});
const conRango = context.desde || context.hasta;

const tablas = [
  {
    nombre: 'adpoliza',
    campos: 'cpoliza:i26! fanopol:w! fmespol:t! u_version:s2 cramo:w cnpoliza:s23 cproces:i15 cplan:s10 cagrupa:i11 itipoprod:s2 itiponegocio:s2 istatpol:s1 cmonext:b itipopol:s1 cnpoliza_mae:s23 cpoliza_mae:i26 ccerti_mae:i26 iestado:s1 itiporen:s1 iperren:w ccauren:w bultima:b! iestadoren:s1 csucur:w criesgo:w cpolnum:i26 cultcert:i11 casegurado:i13 ctenedor:i13 cbeneficiario:i13 cacreedor:i13 cfinanciera:i13 itipoingreso:s1 cdisprod:i11 czonaprod:w cregion:w ccentserv:w cmercado:w cprofesion:w cactividad:i8 cgrupoecono:i11 cempresa:i11 cpais:w cestado:s10 cciudad:s5 czonpos:s10 cejecta:i13 csubprod:i13 cmoneda:s4 ptasamon:n11.4 forigen:d fdesde:d fhasta:d xhdesde:s8 pprorrata:n18.8 fanulacion:d itipoanul:s1 canula:w fdevolucion:d idevolucion:s1 iformadevo:s1 xobserva:s1800 xasegurado:s800 qnumdev:w mmontodev:n17.2 mmontodevext:n17.2 cprirecibo:i26 cultrecibo:i26 msumabruta:n17.2 msumabrutaext:n17.2 mpridet:n17.2 mpridetext:n17.2 mprimabruta:n17.2 mprimabrutaext:n17.2 pcoa:w msumacoa:n17.2 msumacoaext:n17.2 mprimacoa:n17.2 mprimacoaext:n17.2 pretcoa:w msuma:n17.2 msumaext:n17.2 mprima:n17.2 mprimaext:n17.2 potrosdes:n11.4 motrosdes:n17.2 motrosdesext:n17.2 potrosrec:n11.4 motrosrec:n17.2 motrosrecext:n17.2 pgastos:n13.6 mgastos:n17.2 mgastosext:n17.2 potrosgas:n11.4 motrosgas:n17.2 motrosgasext:n17.2 mabono:n17.2 mabonoext:n17.2 pimpuesto:n13.6 mimpuesto:n17.2 mimpuestoext:n17.2 mmontopol:n17.2 mmontopolext:n17.2 mpret:n17.2 mpretext:n17.2 mpcedida:n17.2 mpcedidaext:n17.2 mpfp:n17.2 mpfpext:n17.2 mprimadev:n17.2 mprimadevext:n17.2 pcomision:n13.6 mcomision:n17.2 mcomisionext:n17.2 ccobrador:i13 pcobrador:n11.4 mcobrador:n17.2 mcobradorext:n17.2 csupervisor:i13 psupervisor:n11.4 msupervisor:n17.2 msupervisorext:n17.2 cgerente:i13 pgerente:n11.4 mgerente:n17.2 mgerenteext:n17.2 pinteres:n13.6 minteres:n17.2 minteresext:n17.2 xnprestamo:s25 clider:i ccesionlider:i11 crecibolider:i26 cpolizalider:s40 nadendo:i26 cendoso:i! itipoven:s1 iperven:w iestadoven:s1 cplan_vida:s10 fnacimien:d qedadini:t ffact_desde:d ffact_hasta:d fpagado_hasta:d cforcob:w czona_cobro:w cbanco:i11 cagenban:i11 xcuentabanc:s30 itipocta:s1 xtarjeta:s30 itarjeta:s2 fanomes:i7 qcuotas:w ifrecuencia:s1 ctiporamo:s1 qunidades:w pdesflota:n11.4 nsemana:w nano:w nauditoria:i17 creferido:i13! csucurpromo:i13! bcumulo:b SALDOPRESTAMO:n17.2 CNIT:s12 IESTABAN:s2 XCORREOEJE:s60 BCANBAN:b ICAUSACANBAN:s2 FCANBAN:d BPAGAR:b BINFEJE:b XOBJASE:s5000 catendido:i13 cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 cusuariomod:i11 cusuarioauto:i11 ccategoria:w ccategoriamod:w ccategoriaauto:w fultmod:d cforpagban:s2 ctipocta:s2 qcuotasbanc:w iestatemi:s1 idfuentefondo:i ccorredorSeg:i cventa:i',
    sql: `SELECT TOP (@n) p.id AS _k, CONCAT('ADPOLIZA_', p.id) AS _x, ${POLIZA}, '!' AS u_version, p.id AS cproces, LEFT(p.segment, 2) AS itiponegocio,
      CASE WHEN p.active = 1 THEN 'V' ELSE 'C' END AS istatpol, CASE WHEN p.active = 1 THEN 'V' ELSE 'N' END AS iestado, 'I' AS itipopol, p.code AS cnpoliza_mae,
      p.certificate AS ccerti_mae, '0' AS itiporen, '0' AS iestadoren, p.branchCode AS csucur, p.holderId AS ctenedor, a.contactId AS cbeneficiario,
      p.sellerId AS cdisprod, ${CANAL} AS ccentserv, p.currency AS cmoneda, 1 AS ptasamon, ${F('COALESCE(p.originalStart, p.start)')} AS forigen, ${F('p.start')} AS fdesde,
      ${F('p.[end]')} AS fhasta, CONVERT(varchar(8), p.start, 108) AS xhdesde, 1 AS pprorrata, ${F('p.inactiveDate')} AS fanulacion, ${MOTIVO} AS canula,
      CAST(NULL AS varchar(19)) AS fdevolucion, LEFT(p.description, 3000) AS xobserva, a.name AS xasegurado, ${RECIBO} AS cprirecibo, ${RECIBO} AS cultrecibo,
      p.insuredSum AS msumabruta, p.coverages AS mpridet, p.anualPremium AS mprimabruta, p.insuredSum AS msuma, p.anualPremium AS mprima, p.discounts AS motrosdes,
      p.surcharges AS motrosrec, p.fee AS mgastos, w.pagado AS mabono, p.tax AS mimpuesto, CASE WHEN p.anualPremium > 0 THEN p.tax / p.anualPremium * 100 END AS pimpuesto,
      p.anualTotal AS mmontopol, p.comPercentage AS pcomision, p.commissions AS mcomision, ${F('n.birth')} AS fnacimien, DATEDIFF(year, n.birth, p.start) AS qedadini,
      ${F('p.start')} AS ffact_desde, ${F('p.[end]')} AS ffact_hasta, ${F('w.pagadoHasta')} AS fpagado_hasta, w.cuotas AS qcuotas, ${FRECUENCIA} AS ifrecuencia,
      YEAR(p.start) * 100 + MONTH(p.start) AS fanomes, DATEPART(ISO_WEEK, p.created) AS nsemana, YEAR(p.created) AS nano, CAST(NULL AS varchar(19)) AS FCANBAN,
      'SIS11' AS ifuente, ${F('p.created')} AS fingreso, ${F('COALESCE(p.lastUpdate, p.created)')} AS fultmod, ${CANAL} AS cventa
    FROM LifePolicy p ${ASEGURADO} LEFT JOIN Contact n ON n.id = a.contactId
    OUTER APPLY (SELECT SUM(y.payed) AS pagado, COUNT(*) AS cuotas, MAX(CASE WHEN y.payed >= y.expected AND y.expected > 0 THEN y.dueDate END) AS pagadoHasta FROM PayPlan y WHERE y.lifePolicyId = p.id) w
    WHERE p.id > @k AND p.activeDate IS NOT NULL AND ${RANGO('p.created')} ORDER BY p.id`
  },
  {
    nombre: 'adendoso',
    campos: 'cproces:i! qNumEndoso:w! cpoliza:i26 fanopol:w! fmespol:t! crecibo:i cnpoliza:s23! cramo:w cplan:s23 itipoprod:s2 iestado:s1 itiporen:s1 forigen:d fdesde:d fhasta:d fanulacion:d xobserva:s xasegurado:s msuma:n18.2 msumabruta:n18.2 mpridet:n18.2 precargo:n18.4 mrecargo:n18.2 mprima:n18.2 mprimabruta:n18.2 mgastos:n18.2 pgastos:n18.4 mprimagrabada:n18.2 pimpuesto:n18.4 mimpuesto:n18.2 mtotal:n18.2 fingreso:s30 cusuario:s10 cendoso:w signo:w itiporec:s10 xdescripcion_endoso:s idevolucion:s1 pprorrata:n18.4 cproces_poliza:i casegurado:i cacreedor:i',
    traducir: {cendoso: codigoEndoso, xdescripcion_endoso: nombreEndoso},
    sql: `SELECT TOP (@n) h.id AS _k, CONCAT('ADENDOSO_', h.id) AS _x, ${POLIZA}, h.id AS cproces, p.id AS cproces_poliza, TRY_CAST(h.code AS int) AS qNumEndoso,
      ${RECIBO} AS crecibo, CASE WHEN p.active = 1 THEN 'V' ELSE 'N' END AS iestado, '0' AS itiporen, ${F('COALESCE(p.originalStart, p.start)')} AS forigen,
      ${F('h.effectiveDate')} AS fdesde, ${F('p.[end]')} AS fhasta, CASE WHEN h.Discriminator = 'CancellationChange' THEN ${F('h.effectiveDate')} END AS fanulacion,
      LEFT(h.note, 3000) AS xobserva, a.name AS xasegurado, COALESCE(h.newCapital, p.insuredSum) AS msuma, COALESCE(h.newCapital, p.insuredSum) AS msumabruta,
      b.coverages AS mpridet, b.surcharges AS mrecargo, b.annualPremium AS mprima, b.annualPremium AS mprimabruta, b.fee AS mgastos, b.annualPremium AS mprimagrabada,
      b.tax AS mimpuesto, CASE WHEN b.annualPremium <> 0 THEN b.tax / b.annualPremium * 100 END AS pimpuesto, b.annualTotal AS mtotal, ${F('h.executionDate')} AS fingreso,
      h.Discriminator AS cendoso, h.Discriminator AS xdescripcion_endoso, CASE WHEN b.annualTotal < 0 THEN -1 ELSE 1 END AS signo, 1 AS pprorrata
    ${ENDOSO} WHERE ${FILTRO_ENDOSO} ORDER BY h.id`
  },
  {
    nombre: 'adrecibos',
    campos: 'cnpoliza:s23! crecibo:i26! u_version:s2 cpoliza:i26 fanopol:w fmespol:t cramo:w itipoprod:s2 itiponegocio:s2 itipopol:s1 iestadoren:s1 cnpoliza_mae:s23 cpoliza_mae:i26 ccerti_mae:i9 itiporec:s2 imodcobro:s2 cdoccob:i17 csucur:w criesgo:w ccerti:i9 cproces:i15 cserie_rea:w casegurado:i13 ctenedor:i13 cbeneficiario:i13 cacreedor:i13 cfinanciera:i13 cplan:s10 cdisprod:i11 mcompart:n17.2 mcompartext:n17.2 ctipoproductor:w czonaprod:w cregion:w ccentserv:w cmercado:w cprofesion:w cactividad:i8 cgrupoecono:i11 cempresa:i11 cpais:w cestado:s10 cciudad:s10 iexon_imp:s2 czonpos:i10 cejecta:i13 csubprod:i13 cmoneda:s4 ptasamon:n11.4 fdesde_pol:d fhasta_pol:d femision:d fdesde:d fhasta:d xhdesde:s8 pprorrata:n18.8 fanulacion:d itipoanul:s1 ccausaanul:w fcontab:d fanomescont:i7 nlote:i11 nimprs:i18 iestcont:s1 fcobro:d iestadorec:s1 ifinanciado:b crelpago:s34 fdevolucion:d idevolucion:s1 iformadevo:s1 qnumdev:w mmontodev:n17.2 mmontodevext:n17.2 crecdevuelto:i15 creciboant:i15 crecibopos:i15 msumabruta:n17.2 msumabrutaext:n17.2 mpridetreas:n17.2 mpridetreasext:n17.2 mpridet:n17.2 mpridetext:n17.2 mprimabruta:n17.2 mprimabrutaext:n17.2 pcoa:n11.4 msumacoa:n17.2 msumacoaext:n17.2 mprimacoa:n17.2 mprimacoaext:n17.2 pretcoa:n11.4 msuma:n17.2 msumaext:n17.2 mprima:n17.2 mprimaext:n17.2 mprimareas:n17.2 mprimareasext:n17.2 mprimareas_c:n17.2 mprimareasext_c:n17.2 mprimareas_n:n17.2 mprimareasext_n:n17.2 mprimagrabada:n17.2 mprimagrabadaext:n17.2 potrosrec:n11.6 motrosrecreas:n17.2 motrosrecreasext:n17.2 motrosrec:n17.2 motrosrecext:n17.2 potrosdes:n11.6 motrosdesreas:n17.2 motrosdesreasext:n17.2 motrosdes:n17.2 motrosdesext:n17.2 pgastos:n13.6 mgastos:n17.2 mgastosext:n17.2 potrosgas:n11.4 motrosgas:n17.2 motrosgasext:n17.2 mabono:n17.2 mabonoext:n17.2 pimpuesto:n13.6 mimpuesto:n17.2 mimpuestoext:n17.2 mmontorec:n17.2 mmontorecext:n17.2 mpret:n17.2 mpretext:n17.2 mpcedida:n17.2 mpcedidaext:n17.2 mpfp:n17.2 mpfpext:n17.2 fdesde_dev:d fhasta_dev:d mprimadev:n17.2 mprimadevext:n17.2 mprimadif:n17.2 mprimadifext:n17.2 iestadoimp:s1 xobserva:s500 bobsimp:s1 xobsimp:s500 fpago:d mpagado:n17.2 mpagadoext:n17.2 mpendiente:n17.2 mpendientext:n17.2 mpagcoa:n17.2 mpagcoaext:n17.2 pcomision_cob:n13.6 pcomision:n13.6 mcomision:n17.2 mcomisionext:n17.2 ccobrador:i13 pcobrador:n11.4 mcobrador:n17.2 mcobradorext:n17.2 csupervisor:i13 psupervisor:n11.4 msupervisor:n17.2 msupervisorext:n17.2 cgerente:i13 pgerente:n11.4 mgerente:n17.2 mgerenteext:n17.2 pinteres:n13.6 minteres:n17.2 minteresext:n17.2 nadendo:i26 cendoso:i! cforcob:w czona_cobro:w cbanco:i11 cagenban:i11 xcuentabanc:s30 itipocta:s1 xtarjeta:s30 itarjeta:s2 qcuotas:w ifrecuencia:s1 fanomes:i7 bchk_geren:b istatpcnd:s1 fpcnd:d xplaca:s15 ctalonario:i26 nremesa:i17 nsemana:w nano:w nauditoria:i17 creferido:i13 csucurpromo:i13 xnprestamo:s25 SALDOPRESTAMO:n17.2 CNIT:s12 IESTABAN:s2 XCORREOEJE:s60 BCANBAN:b ICAUSACANBAN:s2 FCANBAN:d BPAGAR:b BINFEJE:b XOBJASE:s5000 cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w cforpagban:s2 ctipocta:s2 qcuotasbanc:w crecibolider:n26.10 bSeleccionado:s10! creciborev:i26 mpcat:n17.2 mpcatext:n17.2',
    traducir: {cendoso: codigoEndoso},
    sql: `SELECT TOP (@n) h.id AS _k, CONCAT('ADRECIBOS_', h.id) AS _x, ${POLIZA}, COALESCE(${RECIBO}, h.id) AS crecibo, h.id AS cproces, LEFT(p.segment, 2) AS itiponegocio,
      'I' AS itipopol, p.code AS cnpoliza_mae, p.certificate AS ccerti_mae, p.certificate AS ccerti, p.branchCode AS csucur, p.holderId AS ctenedor, a.contactId AS cbeneficiario,
      p.sellerId AS cdisprod, p.currency AS cmoneda, 1 AS ptasamon, ${F('p.start')} AS fdesde_pol, ${F('p.[end]')} AS fhasta_pol, ${F('h.executionDate')} AS femision,
      ${F('h.effectiveDate')} AS fdesde, ${F('p.[end]')} AS fhasta, CONVERT(varchar(8), h.effectiveDate, 108) AS xhdesde, 1 AS pprorrata,
      CASE WHEN h.Discriminator = 'CancellationChange' THEN ${F('h.effectiveDate')} END AS fanulacion, ${MOTIVO} AS ccausaanul, ${F('h.executionDate')} AS fcontab,
      YEAR(h.executionDate) * 100 + MONTH(h.executionDate) AS fanomescont, ${F('w.cobro')} AS fcobro, CAST(NULL AS varchar(19)) AS fdevolucion,
      COALESCE(h.newCapital, p.insuredSum) AS msumabruta, COALESCE(h.newCapital, p.insuredSum) AS msuma, b.coverages AS mpridet, b.annualPremium AS mprimabruta,
      b.annualPremium AS mprima, b.annualPremium AS mprimagrabada, b.surcharges AS motrosrec, b.discounts AS motrosdes, b.fee AS mgastos, b.tax AS mimpuesto,
      CASE WHEN b.annualPremium <> 0 THEN b.tax / b.annualPremium * 100 END AS pimpuesto, b.annualTotal AS mmontorec, w.pagado AS mabono, w.pagado AS mpagado,
      w.esperado - w.pagado AS mpendiente, 'NO' AS bSeleccionado, ${F('w.cobro')} AS fpago, CAST(NULL AS varchar(19)) AS fdesde_dev, CAST(NULL AS varchar(19)) AS fhasta_dev,
      CAST(NULL AS varchar(19)) AS fpcnd, CAST(NULL AS varchar(19)) AS FCANBAN, LEFT(h.note, 3000) AS xobserva, p.comPercentage AS pcomision,
      TRY_CAST(h.code AS int) AS nadendo, h.Discriminator AS cendoso, w.cuotas AS qcuotas, ${FRECUENCIA} AS ifrecuencia, YEAR(h.executionDate) * 100 + MONTH(h.executionDate) AS fanomes,
      DATEPART(ISO_WEEK, h.executionDate) AS nsemana, YEAR(h.executionDate) AS nano, 'SIS11' AS ifuente, ${F('h.executionDate')} AS fingreso, ${F('h.executionDate')} AS fultmod
    ${ENDOSO}
    OUTER APPLY (SELECT SUM(y.payed) AS pagado, SUM(y.expected) AS esperado, COUNT(*) AS cuotas, MAX(CASE WHEN y.payed > 0 THEN y.payedDate END) AS cobro FROM PayPlan y WHERE y.changeId = h.id) w
    WHERE ${FILTRO_ENDOSO} ORDER BY h.id`
  },
  {
    nombre: 'cvcerti',
    campos: 'cpoliza:i26! fanopol:w! fmespol:t! ccerti:i9! u_version:s1 cramo:w cnpoliza:s23 cplan:s10 cagrupa:i11 cproces:i15 casegurado:i13 ctenedor:i13 cbeneficiario:i13 cacreedor:i13 ctipo:w ccategotr:w ccategotract:w cmercado:w cactividad:i8 cultrec:i26 sumaasegurada:n17.2 sumaaseguradaact:n17.2 istatcer:s1 femilic:d fvenlic:d fdesde:d fhasta:d femision:d fbaja:d xobserva:s2500 xobsimp:s4000 bobsimp:s1 fanulacion:d brenova:s1 bvhoficial:s1 bcargpelig:s1 canula:w qunidades:w xvin:s30 fanomat:w bcumulo:b cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:i qdetalle:n11.6 mtotpri:n17.2 itipoprod:s2 mtotcom:n17.2 qedad:w bModiqedad:b qedadact:w cmonedaSalario:s4 salario:n18.2 factorsuma:i18 altura:n18.2 peso:n18.2 crelpago:s34 xnprestamo:s25 tipoprestamo:s2 FPresIni:d FPresFin:d Liquidar:b contado:b facultativo:b cpromotorban:i13 frecibido:d mabono:n17.2 fechaabono:d cmarca:i16 cmodelo:i16 cano:w xsercar:s60 xsermot:s60 xtipo:s60 uso:s60 xcolor:s60 qpuestos:w xplaca:s15 npersonal:w xocupacion:s60 imodcon:s4 cpolizalider:s40 NoCobis:i17 cv_valorfinal:n17.2 cv_montomensual:n17.2 cv_valoractual:n17.2 cv_tasainteres:n17.2 cv_valorfaltante:n17.2 addbeneficiario:i delbeneficiario:i sumaexcedente:n17.2',
    forma: {ccerti: 'txtCertificado', sumaasegurada: 'txtSumaAsegurada', sumaaseguradaact: 'txtSumaAsegurada', sumaexcedente: 'txtSumaExcedente', altura: 'txtAltura', peso: 'txtPeso',
      xocupacion: 'cmbOcupacion', cactividad: 'CodigoCategoriaActividad', cmonedaSalario: 'cmbMonedaSalario', salario: 'txtSalario', xnprestamo: 'txtNoPrestamo', tipoprestamo: 'cmbTipoPrestamo',
      NoCobis: 'txtPolizaCobis', xobserva: 'txtObservaciones', cv_valorfinal: 'txtValorFinal', cv_montomensual: 'txtMontoMensual', cv_valoractual: 'txtValorActual', cv_tasainteres: 'txtTasaInteres',
      cv_valorfaltante: 'txtValorFaltante', qedad: 'txtEdadSuscripcion', qedadact: 'txtEdadSuscripcion'},
    sql: certificado('CVCERTI', `'31', '71', '20'`, `, p.insuredSum AS sumaasegurada, p.insuredSum AS sumaaseguradaact, p.currency AS cmonedaSalario, p.anualTotal AS mtotpri, p.commissions AS mtotcom`)
  },
  {
    nombre: 'nbcerti',
    campos: 'cpoliza:i26! fanopol:w! fmespol:t! ccerti:i9! descripcion:s1000 u_version:s1 cramo:w cnpoliza:s23 cplan:s10 cagrupa:i11 itipoprod:s2 cproces:i15 casegurado:i13 ctenedor:i13 cbeneficiario:i13 cacreedor:i13 cmercado:w cactividad:i8 pactividad:n13.6 criesgo:w priesgo:n13.6 cclaries:w cclarie:w imodcon:s1 cultrec:i26 xdirecob:s300 ctipotec:w ctipoest:w ctipopar:w ctecest:w ctipopiso:w ctipocieloraso:w ctipoentrepiso:w ptasa:n13.6 ctipofac:w cfachada:s4 xpisos:w cpais:w cestado:s50 cciudad:s50 czonapos:s10 ccorregi:s50 cbarriada:s4 czonsism:w czoninun:w czonmoti:w cemppetr:b xfacaltu:s1 ctipo:w xobserva:s300 xobsimp:s50 bobsimp:s1 ptotdes:n13.6 ptotrec:n13.6 brenova:s1 istatcer:s1 mvalor:n17.2 ptasbasi:n13.6 fdesde:d fhasta:d femision:d fbaja:d fanulacion:d crelpago:s34 xnprestamo:s25 preportable:b bcumulo:b cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w finca:s40 rollo:s40 documento:s40 ccumulo:i mapax:n mapay:n edificio:s500 edificio_no:s50 calle_avenida:s150 xngarantia:s50 xnoperacion:s50 cedificio:i mvalorext:n17.2',
    forma: {ccerti: 'txtCertificado', ctipo: 'cmbTipoObjeto', mvalor: 'txtSA', finca: 'txtFinca', rollo: 'txtRollo', documento: 'txtDoc', xnprestamo: 'txtNoPrestamo', xngarantia: 'txtNoGarantia',
      xnoperacion: 'tipoOperacion', cactividad: 'cmbCategoriaActividad', ctipofac: 'cmbTipoMaterial', xpisos: 'txtCantidadPisos', descripcion: 'Descripcion', cpais: 'cmbPais',
      cestado: 'cmbProvincia', cciudad: 'cmbMunicipio', ccorregi: 'cmbSector', cbarriada: 'cmbBarriadas', cedificio: 'cmbEdificios', edificio: 'txtEdificios', edificio_no: 'aptoocasa',
      calle_avenida: 'calleoavenida', criesgo: 'cmbZonaCresta', xdirecob: 'direccionexacta'},
    traducir: {ctipo: ordenes('TablaTipoObjeto'), ctipofac: ordenes('TablaTipoMaterial')},
    sql: certificado('NBCERTI', `'1'`, `, p.insuredSum AS mvalor`)
  },
  {
    nombre: 'Proyectos',
    campos: 'cpoliza:i26! fanopol:w! fmespol:t! ccerti:i9! u_version:s1 cramo:w cnpoliza:s23 cplan:s10 cagrupa:i11 cproces:i18! cci_afavor:i13 casegurado:i13 ctenedor:i13 cbeneficiario:i13 cacreedor:i13 NumProy:s50! NombProy:s3000 Status:s1 Fdesde:d Fhasta:d Suma:n17.2 NContrato:s200 NLicitacion:s50 NProyecto:s50 cmercado:w cactividad:i8 pactividad:n13.6 criesgo:w priesgo:n13.6 cclaries:w cclarie:w cultrec:i26 femision:d fbaja:d xobserva:s3000 xobsimp:s3000 bobsimp:s1 fanulacion:d xnprestamo:s150 brenova:s1 canula:w bcumulo:b cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w xgarantia:s300 valor_garantia:n18.2 num_referencia_ext:s15 num_oc:s15 num_actoPublico:s50 num_compraMenor:s15 f_actoPublico:d Num_solprecio:s15 OProceder:b IVigenciaf:s2 TLicitacion:i18 TVigencia:i TCalendario:i',
    forma: {ccerti: 'txtCertificado', cci_afavor: 'cci_rif_afavor', NumProy: 'n_proyecto', NombProy: 'nombre', Suma: 'suma_afianzada', NContrato: 'n_contrato', NLicitacion: 'n_licitacion',
      NProyecto: 'n_proyecto', cactividad: 'actividad', cclaries: 'clase_riesgo', xobserva: 'desc_objeto_afianzado', xgarantia: 'desc_garantia', valor_garantia: 'valor_garantia',
      num_referencia_ext: 'txtNumeroContratoFianza', num_oc: 'n_oc', num_actoPublico: 'n_acto_publico', num_compraMenor: 'n_compra_menor', f_actoPublico: 'f_acto_publico',
      Num_solprecio: 'n_sol_precio', OProceder: 'orden_de_proceder', IVigenciaf: 'ivigenciaf', TLicitacion: 'tipo_licitacion', TVigencia: 'tipo_vigencia', TCalendario: 'tipo_calendario'},
    sql: certificado('PROYECTOS', `'81', '82', '83', '84'`, `, ${F('p.start')} AS Fdesde, ${F('p.[end]')} AS Fhasta, p.insuredSum AS Suma, p.code AS NumProy, CASE WHEN p.active = 1 THEN 'V' ELSE 'C' END AS Status,
      CAST(NULL AS varchar(19)) AS f_actoPublico`)
  },
  {
    nombre: 'vhcerti',
    campos: 'cpoliza:i26! fanopol:w! fmespol:t! ccerti:i9! u_version:s1 cramo:w cnpoliza:s23 cplan:s10 cagrupa:i11 cproces:i15 casegurado:i13 ctenedor:i13 cbeneficiario:i13 ctipo:w cacreedor:i13 ccategovh:w claseveh:w cmarca:i16 cmodelo:i16 cano:w cdoccob:i26 cmercado:w cactividad:i8 imodcon:s1 cultrec:i26 mvalor:n17.2 mvalor_n:n17.2 mdepreci_men:n18.2 pdepreci_men:n11.4 xplaca:s15 xsercar:s60 xsermot:s60 xcolor:s60 qpuestos:w qtoneladas:n qanoexp:t xconductor:s60 ilicencia:s1 iexpmanejo:s1 xlicencia:s16 istatcer:s1 femilic:d fvenlic:d fdesde:d fhasta:d femision:d fbaja:d xobserva:s800 xobsimp:s255 bobsimp:s1 fanulacion:d xnprestamo:s25 brenova:s1 bvhoficial:s1 bcargpelig:s1 canula:w qunidades:w xvin:s30 fanomat:w bcumulo:b cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w qdetalle:i11 mtotpri:n17.2 itipoprod:s2 mtotcom:n17.2 Xmarca:s60 Xmodelo:s60 Xtipo:s60 xtipocomb:s15 itipocomb:i xtipotrans:s15 itipotrans:i qcilindros:i qpuertas:i xcategolic:s16 xsercar1:s60',
    forma: {ccerti: 'txtCertificado', cmarca: 'cmbMarca', cmodelo: 'cmbModelo', ctipo: 'cmbtipo', cano: 'txtAnioAuto', imodcon: 'cmbUsoAuto', mvalor: 'txtSA', mvalor_n: 'txtValorNuevo', xplaca: 'tbplaca',
      xsercar: 'tbseriechasis', xsermot: 'tbseriemotor', xvin: 'tbVIN', xcolor: 'txtColorAuto', qpuestos: 'txtPuestosAuto', qpuertas: 'txtPuertasAuto', qcilindros: 'cmbCilindrosAuto',
      xtipotrans: 'txtTransmision', xtipocomb: 'cmbCombustibleAuto', xnprestamo: 'tbnumprestamo', xobserva: 'tbextras'},
    sql: certificado('VHCERTI', `'6'`, `, p.insuredSum AS mvalor, p.anualTotal AS mtotpri, p.commissions AS mtotcom`)
  },
  {
    nombre: 'MSiniestros',
    campos: 'NSiniestro:i! Serie:w FSiniestro:d Hora:s50 FNotificacion:d Lugar:s150 DescripcionSiniestro:s Culpabilidad:b Responsable:s50 cdgocaus:i cdgosucu:w cdgoramo:w numepoli:s50 cdgoprod:i tipopers:s5 numecedu:i digiveri:w numereci:i26 cplan:s10 StatSin:i StatAcc:s1 ajustador:i18 cdgomone:w Reservado:n Pagado:n Gastado:n Recuperaciones:n SaldoReserva:n ProximaReserva:w ProximoPago:w ProximoGasto:w ProximaRecuperacion:w Fingreso:d Observaciones:s Iquien:s20 Quien:s150 Cuando:d numecerti:i tipocober:s50 cdgoPais:i cdgociu1:s50 cdgoest1:s50 tipopers_ase:s50 numecedu_ase:i18 digiveri_ase:t tiposin:s2 PT:b csinies_ref:i nsemana:w nano:w nauditoria:i18 cprog:s50 ifuente:s50 bok:s50 cerror:s50 cusuario:i18 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w fechaaud:d lugaraud:s50 formpolicivo:s150 PrestamoNo:s20 EdadActua_aper:i EdadAdmi:i EdadFalle:i VolumenPrestamo:n DeclaaSe:s30 SumaaSegm:n DeclaaSeSN:b TipoPerdidaTotal:s2 PosibleRecupero:b cpoliza:i fanopol:i fmespol:i NroLicenciaConductor:s20 NroIdentificacinConductor:s20 fNacimientoConductor:d fVencimientoLicencia:d ocupacion:i EdadConductor:i cproces:i26',
    forma: {Lugar: 'lugar', DescripcionSiniestro: 'descripcion', Culpabilidad: 'culpable', ajustador: 'hiddenAjustador', cdgoest1: 'cmbProvincia', cdgociu1: 'cmbMunicipio', PT: 'perdidaTotal',
      TipoPerdidaTotal: 'tipoPerdida', PosibleRecupero: 'posibleRecupero', formpolicivo: 'formatoTransito', lugaraud: 'lugarAudiencia', fechaaud: 'fechaAudiencia', NroLicenciaConductor: 'numeroLicencia',
      fVencimientoLicencia: 'fechaVencimientoLicencia', EdadConductor: 'edadConductor', Responsable: 'conductor'},
    sql: `SELECT TOP (@n) s.id AS _k, CONCAT('MSINIESTROS_', s.id) AS _x, s.jCustomForms AS _f, s.id AS NSiniestro, ${F('s.occurrence')} AS FSiniestro, CONVERT(varchar(8), s.occurrence, 108) AS Hora,
      ${F('s.notification')} AS FNotificacion, LEFT(s.description, 500) AS DescripcionSiniestro, p.branchCode AS cdgosucu, p.lob AS cdgoramo, p.code AS numepoli, p.sellerId AS cdgoprod,
      a.contactId AS numecedu, ${RECIBO} AS numereci, p.productCode AS cplan, CASE WHEN s.closed = 1 THEN 0 ELSE 1 END AS StatSin, CASE WHEN s.closed = 1 THEN 'C' ELSE 'A' END AS StatAcc,
      v.reservado AS Reservado, v.pagado AS Pagado, v.gastado AS Gastado, r.recuperado AS Recuperaciones, v.saldo AS SaldoReserva, ${F('s.created')} AS Fingreso,
      LEFT(s.description, 500) AS Observaciones, LEFT(s.contactNumber, 20) AS Iquien, LEFT(s.nameOfPatient, 150) AS Quien, ${F('s.created')} AS Cuando, p.certificate AS numecerti, '591' AS cdgoPais,
      a.contactId AS numecedu_ase, DATEPART(ISO_WEEK, s.created) AS nsemana, YEAR(s.created) AS nano, 'SIS11' AS ifuente, ${F('COALESCE(s.closedDate, s.created)')} AS fultmod,
      p.id AS cpoliza, YEAR(p.start) AS fanopol, MONTH(p.start) AS fmespol, p.id AS cproces, CAST(NULL AS varchar(19)) AS fechaaud, CAST(NULL AS varchar(19)) AS fVencimientoLicencia,
      CAST(NULL AS varchar(19)) AS fNacimientoConductor
    FROM Claim s JOIN LifePolicy p ON p.id = s.lifePolicyId AND p.activeDate IS NOT NULL ${ASEGURADO}
    OUTER APPLY (SELECT SUM(CASE WHEN y.status IN (0, 1) THEN y.reserved ELSE 0 END) AS reservado, SUM(CASE WHEN y.status = 3 AND ISNULL(y.reserveType, 'IN') <> 'EX' THEN y.payed ELSE 0 END) AS pagado,
      SUM(CASE WHEN y.status = 3 AND y.reserveType = 'EX' THEN y.payed ELSE 0 END) AS gastado, SUM(CASE WHEN y.status <> 2 THEN y.reserved ELSE 0 END) AS saldo
      FROM LifeCoveragePayout y WHERE y.claimId = s.id) v
    OUTER APPLY (SELECT SUM(z.income) AS recuperado FROM Salvage z WHERE z.claimId = s.id) r
    WHERE s.id > @k AND ${RANGO('s.created')} ORDER BY s.id`
  },
  {
    nombre: 'Maentes_ext',
    campos: 'cci_rif:i11! cnit:s12 DirBanco:s255 TelBanco:s16 Empresa:s200 EmailEmpresa:s60 DirEmpresa:s255 TelEmpresa:s16 TelEmpresa2:s16 FaxEmpresa:s16 CargoEmpresa:s60 ActividadEmpresa:s60 RucNegocio:s15 DirNegocio:s255 OtraActividad:s60 EsCooperativa:b NoMitrab:s50 EsOng:b NoMigob:s50 EsSindicato:b NoSindicato:s50 NoCuentaPrestamo:s50 NoCuentaDebitar:s15 xobserva:s255 itiporiesgo:s10 xtelef1_ext:s5 Lexpdoc:s180 Fexpdoc:d sitioweb:s50 tempresa:s75 detallefingreso:s200 infoentrevista:s200 lentrevista:s200 fentrevista:d interasesor:s75 cia:s75 fverificacion:d Cargoverificador:s75 sucursales:s75 fingreso:d fultmod:d xnombrev:s75 Razon_social:s1000 Razon_comercial:s1000 nacionalidad_juridica:s50',
    respaldo: true,
    sql: `SELECT TOP (@n) c.id AS _k, CONCAT('MAENTES_EXT_', c.id) AS _x, CASE WHEN ISJSON(c.jCustomForms) = 1 THEN JSON_QUERY(c.jCustomForms, '$.sis9MaentesExt') END AS _s, c.id AS cci_rif,
      CASE WHEN LEN(c.nif) <= 12 THEN c.nif END AS cnit, CASE WHEN LEN(c.nif) <= 15 THEN c.nif END AS RucNegocio, c.workplace AS Empresa, c.coWeb AS sitioweb, CASE WHEN c.isPerson = 0 THEN c.name END AS Razon_social, CASE WHEN c.isPerson = 0 THEN c.coHqCountry END AS nacionalidad_juridica,
      ${F('c.created')} AS fingreso, ${F('COALESCE(c.updated, c.created)')} AS fultmod, CAST(NULL AS varchar(19)) AS Fexpdoc, CAST(NULL AS varchar(19)) AS fentrevista, CAST(NULL AS varchar(19)) AS fverificacion
    FROM Contact c WHERE c.id > @k ${conRango ? `AND ((${RANGO('c.created')}) OR (${RANGO('c.updated')}))` : ''} ORDER BY c.id`
  }
];

const opciones = {desde: context.desde, hasta: context.hasta, tablas: context.tablas, soloPayload: context.soloPayload, limite: context.limite, continuar: context.continuar};
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'replica2', tablas: tablas, opciones: opciones})}});
return ExeChain.ok ? ExeChain.outData : {ok: false, msg: ExeChain.msg};
