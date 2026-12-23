//block
//noreplace
/** Name: cmdReplica3Interconexion
 * Purpose: Replica 3 de Global Bank (SIS-REP-BAN-TA3-V1): maestros de acreedores, agrupaciones, coberturas, contratos, endosos, planes, ramos, ramos de reaseguro y tipos. Se envían completos, sin rango de fechas.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). Documento: Servicio Replica 3.

 Entrada (context), toda opcional: tablas (lista de nombres), soloPayload (true: arma y devuelve, no envía), limite (filas por
 tabla), continuar (el valor que devolvió la corrida anterior). Son maestros: desde y hasta no filtran. El envío, la
 validación y la respuesta están en cmdInterconexionBase.

 De dónde sale cada maestro
 - acreedores: contactos con rol de acreedor. DF_COD_CIA es smallint y no admite el id del contacto: viaja un número de orden;
   el id va en COD_ACREE y CCI_RIF.
 - macoberturas: coberturas de la configuración de cada producto, una por ramo y código, los mismos códigos de las pólizas.
 - maendosos: tipos de endoso de sysKeys (GlobalBank_Interconexion.endosos) por ramo; los usa también la Replica 2.
 - maramosrea: ramos que tienen cesiones de reaseguro.
 - matipos: tipos por ramo y, para incendio, los tipos de objeto con su número de orden.
*/
const F = function (c) { return `CONVERT(varchar(19), ${c}, 126)`; };
const C = function (i) { return `JSON_VALUE(r.value, '$[${i}]')`; };
const ROL = function (r) { return `CASE WHEN EXISTS (SELECT 1 FROM ContactRole z WHERE z.contactId = c.id AND z.role = '${r}') THEN 1 ELSE 0 END`; };
const Q = function (s) { return "N'" + String(s).replace(/'/g, "''") + "'"; };

const endosos = JSON.parse(getKey('GlobalBank_Interconexion.endosos'));
const valoresEndoso = Object.keys(endosos).map(function (tipo) {
  return `(${Number(endosos[tipo].codigo)}, ${Q(endosos[tipo].nombre)}, ${tipo === 'CancellationChange' ? -1 : 1})`;
}).join(', ');

const tablas = [
  {
    nombre: 'acreedores',
    campos: 'DF_COD_CIA:w! DF_DESCRIPCION:s100 DF_DESC_CORTA:s25 DF_CONTACTO:s100 DF_DIRECCION:s250 DF_TELEFONO:s14 DF_EXTENSION:s5 DF_FAX:s14 DF_E_MAIL:s40 DF_APARTADO:s20 DF_ZONA:s20 DF_CIUDAD:s2 DF_PAIS:s2 DF_LOCAL:b! DF_ES_ACREEDOR:b! DF_ES_BANCO:b! DF_ES_CIA_DESCUENTO:b! DF_ES_COASEGURADORA:b! DF_ES_REASEGURO:b! DF_ES_SUCURSAL_BANCO:b! DF_GMANEJO_COASEG:n DF_GMANEJO_COASEG_GOB:n DF_TIPO_ID:s1 DF_CEDULA_RUC:s20 DF_PROV_ROLLO:s5 DF_TOMO_IMAGEN:s4 DF_ASIENTO_FICHA:s6 DF_CED_COD:s2 DF_CUENTA_CIA:s50 DF_TIPO_PAGO:s1 DF_BANCO_REAS:s100 DF_DIRECCION_BANCO_REAS:s200 COD_ACREE:i CCI_RIF:i',
    sql: `SELECT TOP (@n) c.id AS _k, CONCAT('ACREEDORES_', c.id) AS _x, c.orden AS DF_COD_CIA, LEFT(c.name, 100) AS DF_DESCRIPCION, LEFT(c.name, 25) AS DF_DESC_CORTA,
      c.coPersonOfContact1 AS DF_CONTACTO, d.address1 AS DF_DIRECCION, c.phone AS DF_TELEFONO, c.email AS DF_E_MAIL, d.zip AS DF_ZONA, 1 AS DF_LOCAL, 1 AS DF_ES_ACREEDOR,
      ${ROL('BNK')} AS DF_ES_BANCO, ${ROL('COI')} AS DF_ES_COASEGURADORA, ${ROL('RIN')} AS DF_ES_REASEGURO, ${ROL('BAG')} AS DF_ES_SUCURSAL_BANCO,
      CASE WHEN c.isPerson = 1 THEN 'P' ELSE 'J' END AS DF_TIPO_ID, COALESCE(NULLIF(c.nif, ''), NULLIF(c.cnp, ''), c.nationalId) AS DF_CEDULA_RUC, c.bankAccount AS DF_CUENTA_CIA,
      c.id AS COD_ACREE, c.id AS CCI_RIF
    FROM (SELECT q.*, ROW_NUMBER() OVER (ORDER BY q.id) AS orden FROM Contact q WHERE EXISTS (SELECT 1 FROM ContactRole z WHERE z.contactId = q.id AND z.role = 'CRE')) c
    OUTER APPLY (SELECT TOP 1 x.address1, x.zip FROM ContactAddress x WHERE x.contactId = c.id ORDER BY x.id) d
    WHERE c.id > @k ORDER BY c.id`
  },
  {
    nombre: 'maagrupaciones',
    campos: 'cramo:w cagrupa:i11 u_version:s1 xdescripcion_l:s60 xdescripcion_c:s15 xabreviatura:s5 iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) CAST(r.[key] AS int) AS _k, CONCAT('MAAGRUPACIONES_', ${C(0)}, '_', ${C(1)}) AS _x, ${C(0)} AS cramo, ${C(1)} AS cagrupa, ${C(2)} AS xdescripcion_l,
      LEFT(${C(2)}, 15) AS xdescripcion_c, ${C(3)} AS xabreviatura, ${C(4)} AS iestado
    FROM [Table] t CROSS APPLY OPENJSON(t.data) r WHERE t.name = 'tblUsoPorRamo' AND CAST(r.[key] AS int) > @k ORDER BY CAST(r.[key] AS int)`
  },
  {
    nombre: 'macoberturas',
    campos: 'cramo:w ccobertura:s4 u_version:s1 fdesde:d fhasta:d ccoberdepe:s4 xdescripcion_l:s150 xdescripcion_c:s15 xabreviatura:s5 msumaexceso:n17.2 pcomision:n11.4 mcomision:n17.2 brutcal:b! bprocent:s1 bprocsal:s1 bobligatoria:s1 ccontrea:w cramoconta:s28 cramorea:w cramopcnd:w ccoberpcnd:s4 cramoint:w ccoberturaint:w cmoneda:s4 isuma:s1 isumarecibo:s1 isumarea:s1 bsuma_nuevo:b! bprimadepe:b! bsumadepe:b! ccobercomp:s4 bimprime:b! bmultimoneda:b! bmonereci:b! cmoneda_cont:s4 qordenimp:w bimpuesto:b! iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MACOBERTURAS_', x.ramo, '_', x.code) AS _x, x.ramo AS cramo, x.code AS ccobertura, x.name AS xdescripcion_l, LEFT(x.name, 15) AS xdescripcion_c,
      LEFT(x.name, 5) AS xabreviatura, CASE WHEN x.obligatoria = 1 THEN 'S' ELSE 'N' END AS bobligatoria, 1 AS bimprime, x.k AS qordenimp, 'V' AS iestado, CAST(NULL AS varchar(19)) AS fhasta
    FROM (SELECT g.*, ROW_NUMBER() OVER (ORDER BY g.ramo, g.code) AS k FROM (
      SELECT p.lobCode AS ramo, j.code, MAX(j.name) AS name, MAX(CASE WHEN j.mandatory = 1 OR j.basic = 1 THEN 1 ELSE 0 END) AS obligatoria
      FROM Product p CROSS APPLY OPENJSON(CASE WHEN ISJSON(p.configJson) = 1 THEN p.configJson ELSE '{}' END, '$.Coverages')
        WITH (code nvarchar(50), name nvarchar(250), mandatory bit, basic bit) j
      WHERE j.code IS NOT NULL GROUP BY p.lobCode, j.code) g) x
    WHERE x.k > @k ORDER BY x.k`
  },
  {
    nombre: 'macontratos',
    campos: 'ccont:w u_version:s1 xdescripcion_l:s60 xdescripcion_c:s15 xabreviatura:s5 icatcont:s1 iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) c.id AS _k, CONCAT('MACONTRATOS_', c.id) AS _x, c.id AS ccont, c.name AS xdescripcion_l, LEFT(c.name, 15) AS xdescripcion_c, LEFT(c.code, 5) AS xabreviatura,
      CASE WHEN c.facultive = 1 THEN 'F' WHEN c.proportional = 1 THEN 'P' ELSE 'N' END AS icatcont, CASE WHEN c.active = 1 THEN 'V' ELSE 'N' END AS iestado,
      ${F('c.createdDate')} AS fingreso, ${F('c.createdDate')} AS fultmod
    FROM Contract c WHERE c.id > @k ORDER BY c.id`
  },
  {
    nombre: 'maendosos',
    campos: 'cramo:w! cendoso:i! xdescripcion:s50 signo:w iestado:s1 ifase:s1 itiporec:s2 xformsalida:s30 norden:w bcalcProrrata:b bgastos:b itiposel:s5 xtipo_inex:s30 itipocalculo:s2 itipocalculoccategotr:i tipoOp:s1 cplan:s vrea:b veds:b vcuadre:b vdesplaza:b',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MAENDOSOS_', x.ramo, '_', x.codigo) AS _x, x.ramo AS cramo, x.codigo AS cendoso, x.nombre AS xdescripcion, x.signo AS signo, 'V' AS iestado, x.codigo AS norden
    FROM (SELECT l.code AS ramo, v.codigo, v.nombre, v.signo, ROW_NUMBER() OVER (ORDER BY l.code, v.codigo) AS k FROM Lob l CROSS JOIN (VALUES ${valoresEndoso}) v(codigo, nombre, signo)) x
    WHERE x.k > @k ORDER BY x.k`
  },
  {
    nombre: 'maplanes',
    campos: 'cramo:w cplan:s10 u_version:s1 cmoneda:s4 cagrupa:i11 xplan:s60 xplan_c:s25 xperiodo:s4 ncada:i breapol:b! idevolucion:s1 cdisprod:i11 cejecta:i11 csupervisor:i11 istatplan:s1 xobserva:s500 qedadmax:i11 iperren:w itiporen:s1 bcom_plan:b! bprimareno:b! bcaldctoexp:b! bgastos:b! mgastos:n17.2 mgastosmin:n17.2 mgastosmax:n17.2 msuma:n17.2 bbs:b! fingreso:d cusuario:i11 fultmod:d ccategoria:w cusuarioauto:i11 ccategoriaauto:w cusuariomod:i11 ccategoriamod:w descripcion:s500 Pgasto:n17.2 frepago:s15 plapago:b forpago:s15 oproceder:b tvigencias:s15 durameses:s1 duraanios:s1 MaxSAsegRen:n16.2 CPLAN_DESTINO:s15 I_DEPRECIACION:s1 P_DEPRECIACION:n16.2 itipoperplan:i indciclo:b indDat:b edsEsp:i isCargaM:b',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MAPLANES_', x.code) AS _x, x.lobCode AS cramo, x.code AS cplan, x.name AS xplan, LEFT(x.name, 15) AS xplan_c, x.name AS descripcion, 'V' AS istatplan,
      COALESCE(JSON_VALUE(x.cfg, '$.Main.currency'), 'USD') AS cmoneda, JSON_VALUE(x.cfg, '$.Main.durationMonths') AS durameses, JSON_VALUE(x.cfg, '$.Main.duration') AS duraanios
    FROM (SELECT p.code, p.name, p.lobCode, CASE WHEN ISJSON(p.configJson) = 1 THEN p.configJson ELSE '{}' END AS cfg, ROW_NUMBER() OVER (ORDER BY p.code) AS k FROM Product p) x
    WHERE x.k > @k ORDER BY x.k`
  },
  {
    nombre: 'maramos',
    campos: 'cramo:w! u_version:s1 xdescripcion_l:s60 xdescripcion_c:s15 xabreviatura:s7 pcomision:n11.4 mcomision:n17.2 pdevcp_1:n11.4 pdevcp_2:n11.4 pdevcp_3:n11.4 pdevcp_4:n11.4 pdevcp_5:n11.4 pdevcp_6:n11.4 pdevcp_7:n11.4 pdevcp_8:n11.4 pdevcp_9:n11.4 pdevcp_10:n11.4 pdevcp_11:n11.4 pdevcp_12:n11.4 pdevcp_13:n11.4 pdevcp_14:n11.4 pdevcp_15:n11.4 pdevcp_16:n11.4 pdevcp_17:n11.4 pdevcp_18:n11.4 pdevcp_19:n11.4 pdevcp_20:n11.4 pdevcp_21:n11.4 pdevcp_22:n11.4 pdevcp_23:n11.4 pdevcp_24:n11.4 pemicp_1:n11.4 pemicp_2:n11.4 pemicp_3:n11.4 pemicp_4:n11.4 pemicp_5:n11.4 pemicp_6:n11.4 pemicp_7:n11.4 pemicp_8:n11.4 pemicp_9:n11.4 pemicp_10:n11.4 pemicp_11:n11.4 pemicp_12:n11.4 pemicp_13:n11.4 pemicp_14:n11.4 pemicp_15:n11.4 pemicp_16:n11.4 pemicp_17:n11.4 pemicp_18:n11.4 pemicp_19:n11.4 pemicp_20:n11.4 pemicp_21:n11.4 pemicp_22:n11.4 pemicp_23:n11.4 pemicp_24:n11.4 iemiprog:b! cprograma:s16 cdatostec:s16 ctiporamo:s1 cproducto:b! cramoint:w iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w bgastos:b! bimpuesto:b! priesgocurso:n10.2 TCargaM:i',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MARAMOS_', x.code) AS _x, x.code AS cramo, x.name AS xdescripcion_l, LEFT(x.name, 15) AS xdescripcion_c, LEFT(x.name, 5) AS xabreviatura, 'V' AS iestado
    FROM (SELECT l.*, ROW_NUMBER() OVER (ORDER BY l.code) AS k FROM Lob l) x WHERE x.k > @k ORDER BY x.k`
  },
  {
    nombre: 'maramosrea',
    campos: 'cramorea:w u_version:s1 xdescripcion_l:s60 xdescripcion_c:s15 xabreviatura:s5 ctiporamo:s1 iestado:s1 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MARAMOSREA_', x.code) AS _x, x.code AS cramorea, x.name AS xdescripcion_l, LEFT(x.name, 15) AS xdescripcion_c, LEFT(x.name, 5) AS xabreviatura, 'V' AS iestado
    FROM (SELECT l.code, l.name, ROW_NUMBER() OVER (ORDER BY l.code) AS k FROM Lob l WHERE l.code IN (SELECT z.LoB FROM Cession z)) x WHERE x.k > @k ORDER BY x.k`
  },
  {
    nombre: 'matipos',
    campos: 'cramo:w! ctipo:w! u_version:s1 xtipo:s60 fingreso:d cusuario:i11 ccategoria:w cusuarioauto:i11 ccategoriaauto:w fultmod:d cusuariomod:i11 ccategoriamod:w',
    sql: `SELECT TOP (@n) x.k AS _k, CONCAT('MATIPOS_', x.ramo, '_', x.tipo) AS _x, x.ramo AS cramo, x.tipo AS ctipo, x.nombre AS xtipo
    FROM (SELECT CAST(r.[key] AS int) AS k, ${C(0)} AS ramo, ${C(1)} AS tipo, ${C(2)} AS nombre FROM [Table] t CROSS APPLY OPENJSON(t.data) r WHERE t.name = 'tblTipoPorRamo' AND r.[key] <> '0'
      UNION ALL SELECT 100000 + CAST(r.[key] AS int), '1', r.[key], ${C(1)} FROM [Table] t CROSS APPLY OPENJSON(t.data) r WHERE t.name = 'TablaTipoObjeto' AND r.[key] <> '0') x
    WHERE x.k > @k ORDER BY x.k`
  }
];

const opciones = {tablas: context.tablas, soloPayload: context.soloPayload, limite: context.limite, continuar: context.continuar};
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'replica3', tablas: tablas, opciones: opciones})}});
return ExeChain.ok ? ExeChain.outData : {ok: false, msg: ExeChain.msg};
