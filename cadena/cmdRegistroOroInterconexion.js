//block
//noreplace
/** Name: cmdRegistroOroInterconexion
 * Purpose: Registro de Oro de Global Bank (SIS-REP-BAN-RO-V1): el maestro de clientes completo, con los datos vivos de SISos y, donde SISos no tiene el campo, los del registro original de SIS9 que guarda el contacto.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). Documento: Servicio registro de oro.

 Entrada (context), toda opcional: desde y hasta (AAAA-MM-DD), soloPayload (true: arma y devuelve, no envía), limite (cantidad
 de clientes), continuar (el valor que devolvió la corrida anterior). El envío, la validación y la respuesta están en
 cmdInterconexionBase.

 Reglas
 - Es un maestro: sin rango van todos los clientes, por lotes; mientras completo sea false se vuelve a llamar con continuar.
   Con desde o hasta van solo los creados o modificados en ese rango.
 - cci_rif e ID_EXTERNO son el id del contacto en SISos, el mismo que viaja en pólizas, siniestros y pagos.
 - El dato vivo de SISos manda; si está vacío se usa el de SIS9; si tampoco está, el valor por defecto del tipo.
*/
const F = function (c) { return `CONVERT(varchar(19), ${c}, 126)`; };
const RANGO = function (c) { return `${c} >= CONVERT(datetime2, @d) AND ${c} < DATEADD(day, 1, CONVERT(datetime2, @h))`; };
// sin el rol devuelve NULL, para que hable el registro de SIS9
const ROL = function (r) { return `CASE WHEN EXISTS (SELECT 1 FROM ContactRole z WHERE z.contactId = c.id AND z.role = '${r}') THEN 1 END`; };
const conRango = context.desde || context.hasta;

const tablas = [
  {
    nombre: 'jsonMaentes',
    campos: 'cci_rif:i11! u_version:s1! ipersona:s1! cpasaporte:s30! cdv_clie:t! itipopers:s1! cnit:s12! cprofesion:w! ccategocli:t! czonapos:s10! cpais:w! cciudad:s5! cestado:s10! ccorregi:s7! cbarriada:s4! cempresa:i11! cgrupoecono:i11! cactividad:i8! cbanco:i11! cagenban:i11! cforpag:t! cmercado:w! xcuentabanc:s30! itipocta:s1! xnombre:s200! xapellido:s200! xreplegal:s200! cidreplegal:s30! xprefijo:s150! fnacimien:d! xtelef1:s150! xtelef2:s150! xtelefhab:s150! xtelefcel:s150! xfax:s150! xfaxhab:s150! xdatos:s14! xemail:s200! xemailhab:s200! iedocivil:s2! isexo:s1! qedad:t! istatcli:s1! xtarjeta:s30! itarjeta:s2! fvanomtar:w! xaparpost:s60! xavecalle:s! xedifqta:s120! xpiso:s10! xnumero:s150! xurbsector:s120! xdirecobro:s255! xcliente:s255! msaldo:n17.2! cultprod:i11! ccobrador:i11! iadministra:s2! itesoreria:s2! iexon_imp:s2! isiniestro:s2! cpassword:s20! bcomotenedor:b! bcomoagente:b! bcomoacreedor:b! bcorrespon:b! bcorre_mail:b! bcorre_fax:b! bcorre_int:b! bcliente:b! bproductor:b! bacreedor:b! breasegurador:b! bcoasegurador:b! bcorredor_rea:b! bajustador:b! btaller:b! bprov_adm:b! bbeneficiario:b! bgrupoeco:b! bempresa:b! bbanco:b! brecupera:b! bfinanciera:b! bnotaria:b! brepuesto:b! bclinica:b! bgerente:b! bempleado:b! babogado:b! bmedico:b! binvestiga:b! bnotifica:b! binspector:b! bagenban:b! bcobrador:b! bsupervisor:b! csucur:w! xpotencial:s2! cforcob:w! czona_cobro:w! iselec:s1! cci_selec:i11! cci_nueva:i11! idepurado:s1! Mfacua:n! fua:d! fpa:d! cprog:s20! ifuente:s10! bok:s1! cerror:s20! fingreso:d! cusuario:i11! ccategoria:w! cusuarioauto:i11! ccategoriaauto:w! fultmod:d! cusuariomod:i11! ccategoriamod:w! xobserva:s! nruc:s150! ccirif_fox:i! xcontacto:s200! xnombrec:s50! xapellidoc:s25! xprofesion:i! xocupacion:s125! xtipodoc:s25! xlnacimiento:s200! xempresalabora:s150! xcargoempresa:s125! xdeptoempresa:s125! xdirlaboral:s200! xtlaboral:s125! bcorredorSeg:b! bcajero:b! PEP:s2! descPEP:s200! cid:s30! cnacionalidad:i! xtelef1Ext:i! xtelef2Ext:i! bcventa:b!',
    respaldo: true,
    sql: `SELECT c.id AS _k, c.id AS _x, CASE WHEN ISJSON(c.jCustomForms) = 1 THEN JSON_QUERY(c.jCustomForms, '$.sis9Maentes') END AS _s, c.id AS cci_rif, '!' AS u_version,
      CASE WHEN c.isPerson = 1 THEN 'P' ELSE 'J' END AS ipersona, c.passport AS cpasaporte, CASE WHEN LEN(c.nif) <= 12 THEN c.nif END AS cnit, c.nif AS nruc, c.name AS xnombre, LTRIM(CONCAT(c.surname1, ' ', c.surname2)) AS xapellido,
      LTRIM(RTRIM(CONCAT(c.name, ' ', c.surname1, ' ', c.surname2))) AS xcliente, c.coLegalRepName AS xreplegal, c.title AS xprefijo, ${F("COALESCE(c.birth, '1900-01-01')")} AS fnacimien,
      c.phone AS xtelef1, c.email AS xemail, CASE WHEN c.gender IN ('M', 'F') THEN c.gender END AS isexo, CASE WHEN c.birth > '1901-01-01' THEN DATEDIFF(year, c.birth, GETDATE()) END AS qedad,
      CASE WHEN c.inactive = 1 THEN 'N' ELSE 'V' END AS istatcli, d.address1 AS xavecalle, d.address1 AS xdirecobro, COALESCE(d.country, c.country) AS cpais, COALESCE(d.state, c.state) AS cestado,
      COALESCE(d.city, c.city) AS cciudad, d.sector AS ccorregi, d.zip AS czonapos, c.bankAccount AS xcuentabanc, COALESCE(NULLIF(c.cnp, ''), NULLIF(c.nif, ''), NULLIF(c.passport, ''), c.nationalId) AS cid,
      c.workplace AS xempresalabora, c.coPersonOfContact1 AS xcontacto, c.occupationId AS cprofesion,
      ${ROL('HOL')} AS bcomotenedor, ${ROL('HOL')} AS bcliente, ${ROL('CRE')} AS bcomoacreedor, ${ROL('CRE')} AS bacreedor, ${ROL('BRO')} AS bproductor, ${ROL('RIN')} AS breasegurador,
      ${ROL('COI')} AS bcoasegurador, ${ROL('BNK')} AS bbanco, ${ROL('BAG')} AS bagenban, ${ROL('EMP')} AS bempleado, ${ROL('ABO')} AS babogado, ${ROL('ADJ')} AS bajustador, ${ROL('COB')} AS bcobrador,
      ${ROL('CAJ')} AS bcajero, ${ROL('NOT')} AS bnotaria, ${ROL('WOR')} AS btaller, ${ROL('PRO')} AS bprov_adm, ${ROL('GEC')} AS bgrupoeco,
      'SIS11' AS ifuente, CASE WHEN ISJSON(c.jCustomForms) = 1 AND JSON_VALUE(c.jCustomForms, '$.sis9Maentes.fingreso') IS NOT NULL THEN '' ELSE ${F('c.created')} END AS fingreso, ${F('COALESCE(c.updated, c.created)')} AS fultmod
    FROM (SELECT TOP (@n) q.* FROM Contact q WHERE q.id > @k ${conRango ? `AND ((${RANGO('q.created')}) OR (${RANGO('q.updated')}))` : ''} ORDER BY q.id) c
    OUTER APPLY (SELECT TOP 1 x.address1, x.country, x.state, x.city, x.sector, x.zip FROM ContactAddress x WHERE x.contactId = c.id ORDER BY x.id) d ORDER BY c.id`
  }
];

const opciones = {desde: context.desde, hasta: context.hasta, soloPayload: context.soloPayload, limite: context.limite, continuar: context.continuar};
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'registroOro', tablas: tablas, opciones: opciones})}});
return ExeChain.ok ? ExeChain.outData : {ok: false, msg: ExeChain.msg};
