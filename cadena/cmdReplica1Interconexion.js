//block
//noreplace
/** Name: cmdReplica1Interconexion
 * Purpose: Replica 1 de Global Bank (SIS-REP-BAN-TA1-V1): coberturas, coberturas tarifadas, gastos y pagos de siniestros, códigos de estado, provincias, marcas, modelos y objetos afectados. Detalle por rango de fecha de ingreso; maestros completos.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). Documento: Servicio Replica 1.

 Entrada (context), toda opcional: desde y hasta (AAAA-MM-DD; por defecto, el mes en curso hasta hoy), tablas (lista de
 nombres), soloPayload (true: arma y devuelve, no envía), limite (filas por tabla), continuar (el valor que devolvió la
 corrida anterior). El envío, la validación y la respuesta están en cmdInterconexionBase.

 Reglas: solo pólizas emitidas (con fecha de activación); gastos y pagos solo ejecutados; el código de cliente es el id del
 contacto en SISos y el de póliza, el id de la póliza.
*/
const F = function (c) { return `CONVERT(varchar(19), ${c}, 126)`; };
const RANGO = function (c) { return `${c} >= CONVERT(datetime2, @d) AND ${c} < DATEADD(day, 1, CONVERT(datetime2, @h))`; };
const ASEGURADO = `OUTER APPLY (SELECT TOP 1 i.contactId, i.name FROM Insured i WHERE i.lifePolicyId = p.id ORDER BY i.id) a`;
const POLIZA = `p.id AS cpoliza, YEAR(p.start) AS fanopol, MONTH(p.start) AS fmespol, p.lob AS cramo, p.code AS cnpoliza, p.id AS cproces`;
const C = function (i) { return `JSON_VALUE(r.value, '$[${i}]')`; };
const DINAMICA = function (tabla, id, columnas) {
  return `SELECT TOP (@n) CAST(r.[key] AS int) AS _k, ${id} AS _x, ${columnas}
    FROM [Table] t CROSS APPLY OPENJSON(t.data) r
    WHERE t.name = '${tabla}' AND CAST(r.[key] AS int) > @k ORDER BY CAST(r.[key] AS int)`;
};
// movimientos de siniestros con su solicitud de pago
const MOVIMIENTO = `FROM LifeCoveragePayout y
    JOIN LifePolicy p ON p.id = y.lifePolicyId AND p.activeDate IS NOT NULL
    JOIN LifeCoverage c ON c.id = y.lifeCoverageId
    OUTER APPLY (SELECT TOP 1 cp.id, cp.contactId, cp.checkNum, cp.paymentMethodCode, cp.paymentType, cp.reference FROM ClaimPayment cp WHERE cp.claimId = y.claimId AND cp.payoutId = y.id ORDER BY cp.id DESC) s
    WHERE y.id > @k AND y.status = 3 AND ${RANGO('y.date')}`;
const COMUN_MOVIMIENTO = `y.claimId AS NSiniestro, c.code AS Serie, ${F('y.date')} AS Fecha, s.id AS Solicitud, s.checkNum AS Cheque,
    s.contactId AS cbeneficiario, YEAR(y.date) * 100 + MONTH(y.date) AS AnoMes,
    CASE WHEN ISJSON(y.jAffectedObjects) = 1 THEN JSON_VALUE(y.jAffectedObjects, '$[0].repairOrderId') END AS OrdenCompra,
    LEFT(y.concept, 90) AS Comentario, LEFT(y.concept, 300) AS comcepto, DATEPART(ISO_WEEK, y.date) AS nsemana, YEAR(y.date) AS nano,
    y.reversalOfId AS IDdevuelto, 'SIS11' AS ifuente, ${F('y.date')} AS fingreso, ${F('y.date')} AS fultmod`;

const tablas = [
  {
    nombre: 'adpolcob',
    campos: 'crecibo:i26! cbeneficia:i13! ccober:s4! cramo:w u_version:s2 cpoliza:i26 fanopol:w fmespol:t ccerti:i9 cnpoliza:s23 cproces:i15 csucur:w cmoneda:s4 ptasamon:n9.2 bfraded:s1 mfranquiciaext:n17.2 mfranquicia:n17.2 fdesde:d! fhasta:d! msumaaseg:n17.2 msumaasegext:n17.2 mprima:n17.2 pprima:n13.10 itipoprod:s2 istattar:s1! bdevuelta:s1 mdeduci:n17.2 mdeduciext:n17.2 pdeduci:n13.6 cdeduci:w mdescuentoreas:n17.2 mdescuentoreasext:n17.2 mdescuento:n17.2 mdescuentoext:n17.2 pdescuento:n13.6 mrecargoreas:n17.2 mrecargoreasext:n17.2 mrecargo:n17.2 mrecargoext:n17.2 precargo:n13.6 pcomision:n13.6 mcomision:n17.2 mcomisionext:n17.2 mcomsuperv:n17.2 mcomsupervext:n17.2 pcomsuperv:n9.2 mcomgeren:n17.2 mcomgerenext:n17.2 pcomgeren:n9.2 qordenimp:w bimprime:b! mpridet:n17.2 mpridetext:n17.2 mprimabruta:n17.2 mprimabrutaext:n17.2 ptasareas:n13.6 mpridetreas:n17.2 mpridetreasext:n17.2 mprimareas:n17.2 mprimareasext:n17.2 mprimagrabada:n17.2 mprimagrabadaext:n17.2 mcomdet:n17.2 mcomdetext:n17.2 pimpuesto:n13.6 mimpuesto:n17.2 mimpuestoext:n17.2 iinfraseguro:s1 ccontrea:w cramorea:w cramopcnd:w ccoberpcnd:s4 cramoint:w ccoberturaint:w isuma:s1 bimpuesto:b xobserva:s3000 xexclusiones:s3000 cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cramoconta:s28 cusuario:i11 ccategoria:i cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w bobligatoria:s1 fdesplaza:i bprincipal:b crexclu:i17 cprorrateo:i cvtoprimas:i ccoberdepe:s4 qduracion:i cduracion:s1 qcarencia:i ccarencia:s1 mprimanp:n17.2',
    varias: true,
    sql: `SELECT p.id AS _k, CONCAT('ADPOLCOB_', c.id) AS _x, ${POLIZA},
      COALESCE(TRY_CAST(p.fiscalNumber AS bigint), p.id) AS crecibo, a.contactId AS cbeneficia, c.code AS ccober, '!' AS u_version,
      p.certificate AS ccerti, p.branchCode AS csucur, p.currency AS cmoneda, 1 AS ptasamon, ${F('c.start')} AS fdesde, ${F('c.[end]')} AS fhasta,
      c.limit AS msumaaseg, c.basePremium AS mprima, CASE WHEN c.limit > 0 THEN c.basePremium / c.limit * 100 END AS pprima, 'NU' AS itipoprod,
      CASE WHEN p.active = 1 THEN 'V' ELSE 'C' END AS istattar, c.deductible AS mdeduci, c.loading AS mrecargo, p.comPercentage AS pcomision,
      c.number AS qordenimp, 1 AS bimprime, c.basePremium AS mpridet, c.basePremium + c.loading AS mprimabruta,
      x.contractId AS ccontrea, x.LoB AS cramorea, CASE WHEN c.limit > 0 THEN 'S' ELSE 'N' END AS isuma, LEFT(c.description, 3000) AS xobserva,
      'SIS11' AS ifuente, ${F('p.created')} AS fingreso, ${F('COALESCE(p.lastUpdate, p.created)')} AS fultmod,
      CASE WHEN c.basic = 1 THEN 'S' ELSE 'N' END AS bobligatoria, c.basic AS bprincipal, LEFT(c.parent, 4) AS ccoberdepe
    FROM (SELECT TOP (@n) q.* FROM LifePolicy q WHERE q.id > @k AND q.activeDate IS NOT NULL AND ${RANGO('q.created')} ORDER BY q.id) p
    JOIN LifeCoverage c ON c.lifePolicyId = p.id ${ASEGURADO}
    OUTER APPLY (SELECT TOP 1 z.contractId, z.LoB FROM Cession z WHERE z.lifePolicyId = p.id AND z.coverageId = c.id ORDER BY z.id DESC) x
    ORDER BY p.id`
  },
  {
    nombre: 'cobtar',
    campos: 'cproces:i! ccober:i! cendoso:i! confirmada:b pprima:s50 mprima:s50 mdeducible:s50 mgastos:s50 msumaaseg:s50 sumarecibo:b etiqueta:s50 mrecargo:s50 mdescuento:s50 mdeduciblemin:s50 msubsuma:s50 mprimamin:s50 mcuota:s50 inSA:s50 inCGRUPO:n16.2 inCGRUPO1:n16.2 inCGRUPO2:n16.2 fingreso:d idctarifa:i',
    lista: 'hiddenCobtar',
    forma: {ccober: 'coverageCode', etiqueta: 'coverageName', msumaaseg: 'Suma', mprima: 'Prima', mdeducible: 'Deducible', pprima: 'Tasa', inSA: 'SA'},
    sql: `SELECT TOP (@n) o.id AS _k, CONCAT('COBTAR_', o.id) AS _x, o.jValues AS _f, p.id AS cproces, 0 AS cendoso, 1 AS confirmada, 1 AS sumarecibo,
      ${F('p.created')} AS fingreso
    FROM LifePolicy p JOIN InsuredObject o ON o.lifePolicyId = p.id
    WHERE o.id > @k AND o.objectDefinitionId <> 49 AND p.activeDate IS NOT NULL AND ${RANGO('p.created')} ORDER BY o.id`
  },
  {
    nombre: 'DGastoSin',
    campos: 'IDGasto:i! NSiniestro:i Serie:w Fecha:d Gasto:n Solicitud:i Cheque:i cbeneficiario:i18 StatMayor:b Coprobante:i AnoMes:i OrdenCompra:i Comentario:s90 Quien:s20 Cuando:d cdgomone:i gastomoneres:n gastomoneresRET:n gastomoneresCED:n comcepto:s300 nsemana:w nano:w nauditoria:i17 cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w IDdevuelto:i estatus:s1 TipoGasto:s5',
    sql: `SELECT TOP (@n) y.id AS _k, CONCAT('DGASTOSIN_', y.id) AS _x, y.id AS IDGasto, y.payed AS Gasto, y.payed AS gastomoneres,
      LEFT(y.[user], 20) AS Quien, ${F('y.date')} AS Cuando, LEFT(y.expenseType, 5) AS TipoGasto, ${COMUN_MOVIMIENTO}
    ${MOVIMIENTO} AND y.reserveType = 'EX' ORDER BY y.id`
  },
  {
    nombre: 'DPagosSin',
    campos: 'IDPago:i! NSiniestro:i Serie:w Fecha:d Pago:n Solicitud:i Cheque:i cbeneficiario:i18! StatMayor:b Coprobante:i AnoMes:i OrdenCompra:i Comentario:s255 Quien:i Cuando:s20 cdgomone:i pagomoneres:n pagomoneresRET:n pagomoneresCED:n comcepto:s300 nsemana:w nano:w nauditoria:i17 cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:i Tipogasto:s5 IDdevuelto:i estatus:s1 IsMasivo:s1 Noctapg:s150 NBancopg:s150 TipoCK:s5',
    sql: `SELECT TOP (@n) y.id AS _k, CONCAT('DPAGOSSIN_', y.id) AS _x, y.id AS IDPago, y.payed AS Pago, y.payed AS pagomoneres,
      ${F('y.date')} AS Cuando, LEFT(s.paymentType, 5) AS Tipogasto, LEFT(s.paymentMethodCode, 5) AS TipoCK, LEFT(s.reference, 150) AS Noctapg, ${COMUN_MOVIMIENTO}
    ${MOVIMIENTO} AND ISNULL(y.reserveType, 'IN') <> 'EX' ORDER BY y.id`
  },
  {
    nombre: 'macodigos',
    campos: 'xsinonimo:s30! ccodigo:s4! u_version:s1 norden:w xdescripcion_l:s200 iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) v.k AS _k, CONCAT('MACODIGOS_', v.c) AS _x, 'iestado' AS xsinonimo, v.c AS ccodigo, v.k AS norden, v.d AS xdescripcion_l, '1' AS iestado
    FROM (VALUES (1, '1', 'Activo'), (2, '0', 'Inactivo')) v(k, c, d) WHERE v.k > @k ORDER BY v.k`
  },
  {
    nombre: 'maestados',
    campos: 'cpais:i! cestado:i! u_version:s1 xdescripcion_l:s60 xdescripcion_c:s15 xabreviatura:s5 iestado:s1 Nombimag:s15 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w criesgo:i',
    sql: `SELECT TOP (@n) e.id AS _k, CONCAT('MAESTADOS_', e.id) AS _x, e.countryCode AS cpais, e.code AS cestado, e.name AS xdescripcion_l,
      LEFT(e.name, 15) AS xdescripcion_c, LEFT(e.name, 5) AS xabreviatura, 'V' AS iestado, e.riskZone AS criesgo
    FROM StateCatalog e WHERE e.id > @k ORDER BY e.id`
  },
  {
    nombre: 'mamarcas',
    campos: 'cramo:w cmarca:i! u_version:s1 xmarca:s60 precargo:n18.4 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w cusuariomod:i11 ccategoriamod:w fultmod:d qranking:i19 iestado:b',
    sql: DINAMICA('tbMarcas', `CONCAT('MAMARCAS_', ${C(0)}, '_', ${C(1)})`, `${C(0)} AS cramo, ${C(1)} AS cmarca, ${C(2)} AS xmarca, ${C(3)} AS iestado, ${C(4)} AS qranking`)
  },
  {
    nombre: 'mamodelo',
    campos: 'cramo:w cmarca:i16 cmodelo:i16 u_version:s1 ctipo:w ccategotr:w qpuestos:w qtoneladas:n xmodelo:s60 xmotor:s15 xtransmision:s1 itipo:s1 xcov:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w cusuariomod:i11 ccategoriamod:w fultmod:d iestado:b',
    sql: DINAMICA('tbModelos', `CONCAT('MAMODELO_', ${C(0)}, '_', ${C(1)}, '_', ${C(2)})`, `${C(0)} AS cramo, ${C(1)} AS cmarca, ${C(2)} AS cmodelo, ${C(3)} AS xmodelo, ${C(4)} AS iestado, ${C(5)} AS ccategoria`)
  },
  {
    nombre: 'VhAfectadoSin',
    campos: 'cobjeto:i! NSiniestro:i! ccobertura:i tipoObjeto:s15 vhmarca:i16 vhmodelo:i16 vhcano:s10 vhcolor:s60 vhtipoAuto:s10 vhuso:s60 vhxseriemot:s60 vhxseriecar:s60 vhvin:s500 vhxplaca:s100 vhxpropietario:s100 vhIdPropietario:s50 vhxobservacion:s500 cvapellido:s70 cvnombre:s500 cvcedula:s500 cvestadocivil:s1 cvsexo:s1 cvobservacion:s500 nbTipoObj:s20 nbdescripcion:s500 nbpais:w nbprovincia:s10 nbdistrito:i nbcorregimiento:s50 nbdetalledir:s nombreConductor:s500 cci_rif:i mvalor:n18.2 ctipoOAF:s100 condi:s1 qedad:i OASini:i fingreso:d',
    varias: true,
    forma: {vhmarca: 'cmbMarca', vhmodelo: 'cmbModelo', vhcano: 'txtAnioAuto', vhcolor: 'txtColorAuto', vhtipoAuto: 'cmbtipo', vhuso: 'cmbUsoAuto', vhxseriemot: 'tbseriemotor',
      vhxseriecar: 'tbseriechasis', vhvin: 'tbVIN', vhxplaca: 'tbplaca', mvalor: 'txtSA', nbTipoObj: 'cmbTipoObjeto', nbdescripcion: 'Descripcion', nbpais: 'cmbPais',
      nbprovincia: 'cmbProvincia', nbdistrito: 'cmbMunicipio', nbcorregimiento: 'cmbSector', nbdetalledir: 'direccionexacta'},
    sql: `SELECT y.id AS _k, CONCAT('VHAFECTADOSIN_', y.id, '_', j.[key]) AS _x, o.jValues AS _f, COALESCE(TRY_CAST(JSON_VALUE(j.value, '$.repairOrderId') AS int), y.id) AS cobjeto,
      y.claimId AS NSiniestro, c.code AS ccobertura, CASE WHEN p.lob = '6' THEN 'VEHICULO' ELSE 'OBJETO' END AS tipoObjeto,
      LEFT(CONCAT(JSON_VALUE(j.value, '$.description'), ' ', JSON_VALUE(j.value, '$.provider')), 500) AS vhxobservacion, a.name AS vhxpropietario, a.contactId AS vhIdPropietario,
      a.contactId AS cci_rif, y.id AS OASini, ${F('y.date')} AS fingreso
    FROM (SELECT TOP (@n) q.* FROM LifeCoveragePayout q WHERE q.id > @k AND q.status = 3 AND LEN(q.jAffectedObjects) > 5 AND ${RANGO('q.date')} ORDER BY q.id) y
    JOIN LifePolicy p ON p.id = y.lifePolicyId AND p.activeDate IS NOT NULL
    JOIN LifeCoverage c ON c.id = y.lifeCoverageId ${ASEGURADO}
    OUTER APPLY (SELECT TOP 1 z.jValues FROM InsuredObject z WHERE z.lifePolicyId = p.id AND z.objectDefinitionId <> 49 ORDER BY z.id) o
    CROSS APPLY OPENJSON(CASE WHEN ISJSON(y.jAffectedObjects) = 1 THEN y.jAffectedObjects ELSE '[]' END) j ORDER BY y.id`
  }
];

const opciones = {desde: context.desde, hasta: context.hasta, tablas: context.tablas, soloPayload: context.soloPayload, limite: context.limite, continuar: context.continuar};
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'replica1', tablas: tablas, opciones: opciones})}});
return ExeChain.ok ? ExeChain.outData : {ok: false, msg: ExeChain.msg};
