//block
//noreplace
/** Name: cmdReplica4Interconexion
 * Purpose: Replica 4 de Global Bank (SIS-REP-BAN-TA4-V1): reservas, solicitudes de pago, recuperaciones, certificados de riesgos generales y maestros de actividades, anulaciones, ubicaciones, productores, sucursales, materiales y riesgos.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). Documento: Servicio Replica 4.

 Entrada (context), toda opcional: desde y hasta (AAAA-MM-DD; por defecto, el mes en curso hasta hoy), tablas (lista de
 nombres), soloPayload (true: arma y devuelve, no envía), limite (filas por tabla), continuar (el valor que devolvió la
 corrida anterior). El rango filtra reservas, solicitudes, recuperaciones y certificados; los maestros van completos.
 El envío, la validación y la respuesta están en cmdInterconexionBase.

 Reglas
 - Solo pólizas emitidas y solicitudes de pago ejecutadas.
 - mazonacobro no viaja: SISos no tiene zonas de cobro ni un dato del que deducirlas.
 - Los materiales viajan con su número de orden en la tabla dinámica, el mismo que usa nbcerti en la Replica 2.
*/
const F = function (c) { return `CONVERT(varchar(19), ${c}, 126)`; };
const RANGO = function (c) { return `${c} >= CONVERT(datetime2, @d) AND ${c} < DATEADD(day, 1, CONVERT(datetime2, @h))`; };
const ASEGURADO = `OUTER APPLY (SELECT TOP 1 i.contactId, i.name FROM Insured i WHERE i.lifePolicyId = p.id ORDER BY i.id) a`;
const C = function (i) { return `JSON_VALUE(r.value, '$[${i}]')`; };
const DINAMICA = function (tabla, id, columnas) {
  return `SELECT TOP (@n) CAST(r.[key] AS int) AS _k, ${id} AS _x, ${columnas}
    FROM [Table] t CROSS APPLY OPENJSON(t.data) r
    WHERE t.name = '${tabla}' AND CAST(r.[key] AS int) > @k ORDER BY CAST(r.[key] AS int)`;
};

const tablas = [
  {
    nombre: 'DReservas',
    campos: 'IDReserva:i! NSiniestro:i Serie:w Fecha:d Reserva:n StatMayor:b! Coprobante:i AnoMes:i Comentario:s90 Quien:s20 Cuando:d ReservaRET:n ReservaCED:n nsemana:w nano:w nauditoria:i17 cprog:s20 ifuente:s10 bok:s1 cerror:s20 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w catres:w',
    sql: `SELECT TOP (@n) y.id AS _k, CONCAT('DRESERVAS_', y.id) AS _x, y.id AS IDReserva, y.claimId AS NSiniestro, c.code AS Serie, ${F('y.date')} AS Fecha, y.reserved AS Reserva,
      YEAR(y.date) * 100 + MONTH(y.date) AS AnoMes, LEFT(y.concept, 90) AS Comentario, LEFT(y.[user], 20) AS Quien, ${F('y.date')} AS Cuando, DATEPART(ISO_WEEK, y.date) AS nsemana,
      YEAR(y.date) AS nano, 'SIS11' AS ifuente, ${F('y.date')} AS fingreso, ${F('y.date')} AS fultmod
    FROM LifeCoveragePayout y JOIN LifePolicy p ON p.id = y.lifePolicyId AND p.activeDate IS NOT NULL JOIN LifeCoverage c ON c.id = y.lifeCoverageId
    WHERE y.id > @k AND y.status = 0 AND y.reserved <> 0 AND ${RANGO('y.date')} ORDER BY y.id`
  },
  {
    nombre: 'dsolicit',
    campos: 'numeamessol:i! numesoli:n! u_version:s1 cordenador:n cid:s30 casegurado:n xbeneficiario:s255 xbenadic:s255 cdgotran:i tipo_mov:s2 csucur:i concepto:s350 fechsoli:d fechlimi:d fechapro:d fechimpr:d fechanul:d canula:i stattran:s2 fechvigen:d statsoli:s1 statimpr:s1 mnto_pago:n mnto_ret:n mnto_ret1:n mnto_imp:n mnto_ded:n mnto_cheque:n cmoneda:s4 ptasamon:n centcost:i cramo:i crecibo:n cnpoliza:s30 numesini:s50 csinies:i20 cdisprod:i caprueba1:n cbancia:i20 cestaapro1:s2 fechaapro1:d caprueba2:n cestaapro2:s2 fechaapro2:d capruebate:n cestaaprote:s2 fechaaprote:d ccuentaban:s30 numecheq:n numetrans:n numedoc:n numeimprs:i cforimpr:s1 xobserva:s300 fingreso:d cpais_des:w cciudad_des:s10 cbanco_des:n cagenban_des:n xcuentabanc_des:s30 itipocta_des:s1 iestatconta:s1 numeames:i numecomp:i mfueradepre:n capruebafp:n cestaaprofp:s2 fechaaprofp:d im_cheque:i im_solicitud:i statanul:s1 ifuente:s10 tipo_emisoli:s2 tipo_reg:s1 centregado:n ientregado:b fentregado:d icobrado:b fcobrado:d cdgotranDedu:i cdgotranRete:i cdgotranRete1:i cusuario:n ccategoria:w cusuarioauto:n ccategoriaauto:w fultmod:d cusuariomod:n ccategoriamod:w nrete:i26 numeames_ctapag:i numecomp_ctapag:i cdgotran_ctapag:i cdgotranImpuesto:i TipoSol:s1',
    sql: `SELECT TOP (@n) s.id AS _k, CONCAT('DSOLICIT_', s.id) AS _x, YEAR(s.date) * 100 + MONTH(s.date) AS numeamessol, s.id AS numesoli,
      COALESCE(NULLIF(n.cnp, ''), NULLIF(n.nif, ''), NULLIF(n.passport, ''), n.nationalId) AS cid, a.contactId AS casegurado, n.name AS xbeneficiario,
      LEFT(s.concept, 250) AS concepto, ${F('s.date')} AS fechsoli, ${F('COALESCE(s.releaseDate, s.date)')} AS fechapro, ${F('s.date')} AS fechimpr, ${F('s.date')} AS fechvigen,
      CAST(NULL AS varchar(19)) AS fechanul, s.total AS mnto_pago, s.retentions AS mnto_ret, s.taxes AS mnto_imp, s.deductions AS mnto_ded, s.total AS mnto_cheque, s.currency AS cmoneda,
      1 AS ptasamon, COALESCE(p.branchCode, s.branch) AS csucur, p.lob AS cramo, TRY_CAST(p.fiscalNumber AS bigint) AS crecibo, p.code AS cnpoliza, s.claimId AS numesini, s.claimId AS csinies,
      p.sellerId AS cdisprod, s.sourceAccountId AS ccuentaban, s.checkNum AS numecheq, s.transferId AS numetrans, LEFT(s.reference, 200) AS xobserva, 'SIS11' AS ifuente,
      ${F('s.date')} AS fingreso, ${F('s.date')} AS fultmod, CAST(NULL AS varchar(19)) AS fentregado, CAST(NULL AS varchar(19)) AS fcobrado
    FROM ClaimPayment s LEFT JOIN Contact n ON n.id = s.contactId LEFT JOIN Claim q ON q.id = s.claimId LEFT JOIN LifePolicy p ON p.id = COALESCE(s.lifePolicyId, q.lifePolicyId) ${ASEGURADO}
    WHERE s.id > @k AND s.entityState = 'EXECUTED' AND ${RANGO('s.date')} ORDER BY s.id`
  },
  {
    nombre: 'usolicit',
    campos: 'nuevonro:n! numesoli:n! fechsoli:d statreg:s1',
    sql: `SELECT TOP (@n) s.id AS _k, CONCAT('USOLICIT_', s.id) AS _x, s.parentId AS nuevonro, s.id AS numesoli, ${F('s.date')} AS fechsoli, 'V' AS statreg
    FROM ClaimPayment s JOIN ClaimPayment u ON u.id = s.parentId AND u.entityState = 'EXECUTED' AND u.producer = 'MERGED'
    WHERE s.id > @k AND ${RANGO('s.date')} ORDER BY s.id`
  },
  {
    nombre: 'sinicobdedu',
    campos: 'nsiniestro:i17 ccober:i cnpoliza:s30 cpagador:i17 Monto:n17.2 Deducible:n17.2 Cobrado:b xtran:i cpago:i17 IdRecup:i17 cusuario:i17 fingreso:d',
    sql: `SELECT TOP (@n) s.id AS _k, CONCAT('SINICOBDEDU_', s.id) AS _x, s.claimId AS nsiniestro, c.code AS ccober, p.code AS cnpoliza, s.buyerId AS cpagador, s.income AS Monto,
      c.deductible AS Deducible, s.netIncome AS Cobrado, s.type AS xtran, COALESCE(CASE WHEN ISJSON(s.jFormValues) = 1 THEN JSON_VALUE(s.jFormValues, '$.idRecuperacion9') END, s.id) AS IdRecup,
      ${F('s.start')} AS fingreso
    FROM Salvage s JOIN Claim q ON q.id = s.claimId JOIN LifePolicy p ON p.id = q.lifePolicyId AND p.activeDate IS NOT NULL LEFT JOIN LifeCoverage c ON c.id = s.coverageId
    WHERE s.id > @k AND s.entityState = 'CLOSED' AND ${RANGO('s.start')} ORDER BY s.id`
  },
  {
    nombre: 'rgcerti',
    campos: 'cpoliza:i26! fanopol:w! fmespol:t! ccerti:i9! u_version:s1 cramo:w cnpoliza:s23 itipoprod:s2 cproces:i15 casegurado:i13 ctenedor:i13 cbeneficiario:i13 cacreedor:i13 cmercado:w cactividad:i8 pactividad:n13.6 npersona:w cclase:s2 ccategotr:s2 ctipo:w xDproyecto:s xseguridad:s3000 bimprimeDesLMR:s2 xdescripLMR:s3000 xdeduespe:s1000 xterritorio:s100 xusobien:s100 mvalorpersona:n17.2 mvalorpropiedad:n17.2 mvalorcolusion:n17.2 cpais:w cestado:s10 criesgo:w priesgo:n13.6 cgrppol:s5 imodcon:s1 cultrec:i26 xdirecob:s255 xdireccion:s xobserva:s xobsimp:s255 bobsimp:s1 ptotdes:n13.6 ptotrec:n13.6 brenova:s1 istatcer:s1 mvalor:n17.2 mvalordepre:n17.2 fdesde:d fhasta:d femision:d fbaja:d fanulacion:d xnprestamo:s25 cantidad:w xdescrip1:s xdescrip2:s8000 xdescrip3:s4200 xdescrip4:s8000 xproyecto:s1200 xper_prue:s60 xper_mant:s60 xdeduespe1:s2500 xdeduespe2:s2500 xdeduespe3:s2500 xdeduespe4:s2500 xdeduespe5:s2500 xdeduespe6:s2500 xdeduespe7:s2500 xdeduespe8:s2500 xdeduespe9:s2500 xclusionespe1:s3500 xclusionespe2:s2500 xclusionespe3:s2500 xclusionespe4:s2500 xclusionespe5:s2500 xclusionespe6:s2500 xclusionespe7:s2500 xclusionespe8:s2500 xclusionespe9:s2500 fingreso:d qingbanu:n17.2 qlimires:n17.2 bcumulo:b cprog:s20 ifuente:s10 bok:s1 cerror:s20 cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w cplan:s10 czonsism:w mvalorext:n17.2 OProceder:b',
    forma: {ccerti: 'txtCertificado', cactividad: 'cmbActividadEconomica', xproyecto: 'txtCodigoProyecto', xDproyecto: 'txtProyecto', xper_prue: 'txtPeriodoPrueba', xper_mant: 'txtPeriodoMantenimiento',
      mvalor: 'txtSA', xusobien: 'cmbUsoBien', cpais: 'cmbPais', cestado: 'cmbProvincia', criesgo: 'cmbZonaCresta', OProceder: 'ckOrdenProceder', xobserva: 'txtDescripcion', xdireccion: 'txtLocalizacion',
      ccategotr: 'cmbCategoria', cantidad: 'txtCantidad', xdescrip1: 'txtDescripcion', xdescrip2: 'txtSerie', xdescrip3: 'txtTipo', xdescrip4: 'txtPropietario'},
    sql: `SELECT TOP (@n) o.id AS _k, CONCAT('RGCERTI_', o.id) AS _x, o.jValues AS _f, p.id AS cpoliza, YEAR(p.start) AS fanopol, MONTH(p.start) AS fmespol, p.certificate AS ccerti, p.lob AS cramo,
      p.code AS cnpoliza, 'NU' AS itipoprod, p.id AS cproces, a.contactId AS casegurado, p.holderId AS ctenedor, a.contactId AS cbeneficiario, p.cessionBeneficiary AS cacreedor,
      TRY_CAST(p.fiscalNumber AS bigint) AS cultrec, CASE WHEN p.active = 1 THEN 'V' ELSE 'C' END AS istatcer, p.insuredSum AS mvalor, ${F('p.start')} AS fdesde, ${F('p.[end]')} AS fhasta,
      ${F('p.created')} AS femision, ${F('p.inactiveDate')} AS fbaja, ${F('p.inactiveDate')} AS fanulacion, 'SIS11' AS ifuente, ${F('p.created')} AS fingreso,
      ${F('COALESCE(p.lastUpdate, p.created)')} AS fultmod, p.productCode AS cplan
    FROM LifePolicy p JOIN InsuredObject o ON o.lifePolicyId = p.id ${ASEGURADO}
    WHERE o.id > @k AND o.objectDefinitionId <> 49 AND p.lob IN ('96', '52') AND p.activeDate IS NOT NULL AND ${RANGO('p.created')} ORDER BY o.id`
  },
  {
    nombre: 'maactivi',
    campos: 'cmercado:w cactividad:i8 u_version:s1 xactividad:s80 pactividad:n13.6 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: DINAMICA('tbMaActivi', `CONCAT('MAACTIVI_', ${C(0)}, '_', ${C(1)})`, `${C(0)} AS cmercado, ${C(1)} AS cactividad, ${C(3)} AS xactividad, ${C(4)} AS pactividad,
      CONVERT(varchar(19), TRY_CONVERT(datetime2, NULLIF(${C(6)}, '')), 126) AS fingreso, CONVERT(varchar(19), TRY_CONVERT(datetime2, NULLIF(${C(8)}, '')), 126) AS fultmod`)
  },
  {
    nombre: 'maanula',
    campos: 'canula:w itiporec:s2 u_version:s1 xanula:s150 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) r.id AS _k, CONCAT('MAANULA_', r.id) AS _x, r.id AS canula, r.name AS xanula FROM ReasonsCatalog r WHERE r.catalog = 'CancellationChange' AND r.id > @k ORDER BY r.id`
  },
  {
    nombre: 'mabarriada',
    campos: 'cpais:i cestado:i cciudad:i ccorregi:i cbarriada:i criesgo:i u_version:s1 xdescripcion_l:s60 xdescripcion_c:s60 xabreviatura:s5 iestado:s1 Nombimag:s15 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w finca:s255 cordenadas:s255',
    sql: `SELECT TOP (@n) CAST(r.[key] AS int) AS _k, CONCAT('MABARRIADA_', ${C(0)}) AS _x, '591' AS cpais, x.stateCode AS cestado, x.cityCode AS cciudad, ${C(1)} AS ccorregi, ${C(0)} AS cbarriada,
      ${C(3)} AS xdescripcion_l, LEFT(${C(3)}, 15) AS xdescripcion_c, LEFT(${C(3)}, 5) AS xabreviatura, 'V' AS iestado, ${C(4)} AS finca, ${C(5)} AS cordenadas,
      CONVERT(varchar(19), TRY_CONVERT(datetime2, NULLIF(${C(7)}, '')), 126) AS fingreso, CONVERT(varchar(19), TRY_CONVERT(datetime2, NULLIF(${C(9)}, '')), 126) AS fultmod
    FROM [Table] t CROSS APPLY OPENJSON(t.data) r
    OUTER APPLY (SELECT TOP 1 s.cityCode, k.stateCode FROM SectorCatalog s LEFT JOIN CityCatalog k ON k.code = s.cityCode WHERE s.code = ${C(1)}) x
    WHERE t.name = 'Barriadas' AND CAST(r.[key] AS int) > @k ORDER BY CAST(r.[key] AS int)`
  },
  {
    nombre: 'maclaries',
    campos: 'cclaries:w u_version:s1 cramo:w xdescripcion_l:s80 itipories:s2 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w cusuariomod:i11 ccategoriamod:w fultmod:d',
    sql: DINAMICA('actividadfianza', `CONCAT('MACLARIES_', ${C(0)})`, `${C(0)} AS cclaries, 81 AS cramo, ${C(1)} AS xdescripcion_l`)
  },
  {
    nombre: 'macorregi',
    campos: 'cpais:i cestado:i cciudad:i ccorregi:i u_version:s1 xdescripcion_l:s60 xdescripcion_c:s15 xabreviatura:s5 iestado:s1 Nombimag:s15 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) s.id AS _k, CONCAT('MACORREGI_', s.id) AS _x, '591' AS cpais, k.stateCode AS cestado, s.cityCode AS cciudad, s.code AS ccorregi, s.name AS xdescripcion_l,
      LEFT(s.name, 15) AS xdescripcion_c, LEFT(s.name, 5) AS xabreviatura, 'V' AS iestado
    FROM SectorCatalog s OUTER APPLY (SELECT TOP 1 z.stateCode FROM CityCatalog z WHERE z.code = s.cityCode ORDER BY z.id) k WHERE s.id > @k ORDER BY s.id`
  },
  {
    nombre: 'mactividad',
    campos: 'cactividad:i8 u_version:s1 xactividad:s1000 pactividad:n13.6 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w Estatus:b COD_COBIS:s20',
    sql: DINAMICA('actividad', `CONCAT('MACTIVIDAD_', ${C(0)})`, `${C(0)} AS cactividad, ${C(1)} AS xactividad, ${C(2)} AS pactividad, ${C(3)} AS ccategoria, ${C(4)} AS Estatus, ${C(5)} AS COD_COBIS`)
  },
  {
    nombre: 'madisprod',
    campos: 'cdisprod:i11! u_version:s1 xnomprod:s120 bgrupo:b istatpro:s1 pcomision:n11.4 mcomision:n17.2 cgerente:i11 pgerente:n11.4 mgerente:n17.2 csupervisor:i11 psupervisor:n11.4 msupervisor:n17.2 ctipoprod:w fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) c.id AS _k, CONCAT('MADISPROD_', c.id) AS _x, c.id AS cdisprod, c.name AS xnomprod, CASE WHEN c.inactive = 1 THEN 'N' ELSE 'V' END AS istatpro,
      ${F('c.created')} AS fingreso, ${F('COALESCE(c.updated, c.created)')} AS fultmod
    FROM Contact c WHERE c.id > @k AND EXISTS (SELECT 1 FROM ContactRole z WHERE z.contactId = c.id AND z.role = 'BRO') ORDER BY c.id`
  },
  {
    nombre: 'maedificios',
    campos: 'cpais:i! cestado:i! cciudad:i! ccorregi:i! cedificio:i! xdescripcion_l:s100! fingreso:d! fultmod:d cusuario:i! cusuariomod:i iestado:s10 finca:s255 cordenadas:s255',
    sql: DINAMICA('Edificios', `CONCAT('MAEDIFICIOS_', ${C(4)}, '_', r.[key])`, `${C(0)} AS cpais, ${C(1)} AS cestado, ${C(2)} AS cciudad, ${C(3)} AS ccorregi, ${C(4)} AS cedificio, ${C(5)} AS xdescripcion_l,
      ${C(6)} AS finca, ${C(7)} AS cordenadas, 'V' AS iestado, CONVERT(varchar(19), TRY_CONVERT(datetime2, NULLIF(${C(9)}, '')), 126) AS fingreso,
      CONVERT(varchar(19), TRY_CONVERT(datetime2, NULLIF(${C(11)}, '')), 126) AS fultmod`)
  },
  {
    nombre: 'masucur',
    campos: 'csucur:w! u_version:s1 xdescripcion_l:s60! xdescripcion_c:s15 xabreviatura:s5 cregion:w ccentserv:w isuscriptores:s1 iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MASUCUR_', x.code) AS _x, x.code AS csucur, x.name AS xdescripcion_l, LEFT(x.name, 15) AS xdescripcion_c, LEFT(x.name, 5) AS xabreviatura,
      CASE WHEN x.active = 1 THEN 'V' ELSE 'N' END AS iestado
    FROM (SELECT b.*, ROW_NUMBER() OVER (ORDER BY b.code) AS k FROM Branch b) x WHERE x.k > @k ORDER BY x.k`
  },
  {
    nombre: 'matipcon',
    campos: 'cramo:w! ctipcons:w! u_version:s1 xcontruc:s60 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: DINAMICA('TablaTipoMaterial', `CONCAT('MATIPCON_1_', r.[key])`, `1 AS cramo, r.[key] AS ctipcons, ${C(1)} AS xcontruc`)
  },
  {
    nombre: 'matiprie',
    campos: 'cramo:w! criesgo:w! u_version:s1 xriesgo:s255 priesgo:n13.6 cclaries:w ctipoest:w ctipotec:w ctipopar:w ctipo:w czonaries:w iclase:s2 pmin:n11.4 pmax:n11.4 pminemi:n11.4 pmaxemi:n11.4 cclarie:w iestado:s1 fretiro:d fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: DINAMICA('ZonaCresta', `CONCAT('MATIPRIE_1_', ${C(0)})`, `1 AS cramo, ${C(0)} AS criesgo, ${C(1)} AS xriesgo, 'V' AS iestado, CAST(NULL AS varchar(19)) AS fretiro`)
  }
];

const opciones = {desde: context.desde, hasta: context.hasta, tablas: context.tablas, soloPayload: context.soloPayload, limite: context.limite, continuar: context.continuar};
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'replica4', tablas: tablas, opciones: opciones})}});
return ExeChain.ok ? ExeChain.outData : {ok: false, msg: ExeChain.msg};
