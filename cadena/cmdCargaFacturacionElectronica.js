//block
//noreplace
/** Name: cmdCargaFacturacionElectronica
 * Purpose: Arma la facturación electrónica de un período, agrupada por cliente, y la deja como un lote pendiente del import CargaFacturacionElectronica. Lee primas, reaseguro y recuperos, separa facturas de notas de crédito y numera cada documento con el contador FACTURA-ELECTRONICA. No envía nada: el lote se ejecuta desde la vista FacturacionElectronica.
 * Author: AIDEN (MSN-000061)
 */
/* Versión 1.0.0 (2026-12-24, MSN-000061). Documentos: Facturacion_Electronica.md, Facturación Electrónica, Mapeo SIS9 a SISos.

 Entrada (context), toda opcional
 - desde y hasta (AAAA-MM-DD): sin ellas, el mes anterior completo. Si va una, van las dos.
 - repetir (true): crea la carga aunque ya exista otra de un período que se cruza.
 - soloConsulta (true): arma y devuelve los documentos; no numera ni crea el lote.
 - reenviar (número de lote): crea un lote con los documentos que terminaron con error, con su mismo número.
 Salida: {ok, msg, batchId, nombre, desde, hasta, documentos, facturas, notas, conceptos}.

 Reglas (las del proceso de SIS9)
 - Un documento por cliente y concepto (Prima, Reaseguro, Recupero). Las líneas se suman por código; la que queda en cero no va.
   Las positivas forman la factura (F) y las negativas la nota de crédito (C), en positivo. Cada documento lleva su número.
 - Prima: recibos de emisión, renovación y endoso ingresados en el período, de pólizas que inician en el año de la fecha final.
   La póliza guarda su estado final, así que el recibo de emisión es el importe actual menos los movimientos de sus endosos.
   Coaseguro: si la compañía lidera, la póliza está al 100 % y se descuenta lo cedido; si lidera otra, ya guarda la parte propia.
 - Reaseguro: comisión más impuesto de cada reasegurador, por ramo, de los recibos del período.
 - Recupero: salvamentos de automóvil cobrados en el período, al pagador.
 - Total: nota de crédito, 07. Factura: sin pagos, 08 CREDITO por el importe; con pagos hasta el importe del recibo, 01 EFECTIVO por
   lo pagado; si no, 01 EFECTIVO por el importe.
 - El período incluye el último día completo, en hora de Panamá.
 - Los datos fijos del emisor están en sysKeys, en GlobalBank_Interconexion.factura.

 SQL justification: tres consultas agregadas de solo lectura, acotadas por fecha, y una de los clientes encontrados.
*/
const IMPORT = 'CargaFacturacionElectronica';
const CONTADOR = 'FACTURA-ELECTRONICA';
const RAMOS_PRIMA = "'1','6','20','31','52','71','96','200'";
const RAMOS_REASEGURO = "'31','20','81','82','84','83','1','96','5'";
const PLANES_EXCLUIDOS = "'UNICA_CLA','UNICA_PLA','20_7'"; // 31_14, 31_15 y 20_7 en SIS9
const CONTRATOS_EXCLUIDOS = "'RET','NP','CAT'";
const SALVAMENTO = 3; // tipos 23 y 950 de SIS9
const PERIODO = /^Facturas (\d{4}-\d{2}-\d{2}) a (\d{4}-\d{2}-\d{2})/;

function texto(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function r2(v) { const n = Number(v) || 0; return (n < 0 ? -1 : 1) * Math.round(Math.abs(n) * 100 + 1e-7) / 100; }
function dos(n) { return (n < 10 ? '0' : '') + n; }
function finDeMes(a, m) { return new Date(Date.UTC(a, m, 0)).getUTCDate(); }
function esFecha(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return !!m && Number(m[2]) >= 1 && Number(m[2]) <= 12 && Number(m[3]) >= 1 && Number(m[3]) <= finDeMes(Number(m[1]), Number(m[2]));
}
function fallar(msg) { throw new Error('@' + msg); }
function leer(sql, params, que) {
  doCmd({cmd: 'DoQuery', data: {sql: sql, timeout: 180, params: params}});
  if (!DoQuery.ok) fallar('No se pudo leer ' + que + ': ' + texto(DoQuery.msg));
  return JSON.parse(JSON.stringify(DoQuery.outData || []));
}
function crearLote(config, nombre, filas) {
  doCmd({cmd: 'RepoBatch', data: {operation: 'ADD', entity: {importConfigId: config.id, name: nombre, processingType: 0, records: filas.length, jData: JSON.stringify(filas)}}});
  if (!RepoBatch.ok) fallar('No se pudo crear el lote: ' + texto(RepoBatch.msg));
  const lote = JSON.parse(JSON.stringify(RepoBatch.outData[0]));
  return {id: lote.id, nombre: lote.name};
}

// ---------- entrada ----------
const op = JSON.parse(JSON.stringify(context || {}));
const si = function (v) { return v === true || v === 'true'; };
const conexion = JSON.parse(getKey('GlobalBank_Interconexion'));
const emisor = conexion.factura;
const zona = Number(conexion.zonaHoraria) || 0;
const config = leer('SELECT id, jMappings FROM ImportConfig WHERE name = @n', {n: IMPORT}, 'el import')[0];
if (!config && !si(op.soloConsulta)) fallar('Falta el import ' + IMPORT + '.');
const columnas = config ? JSON.parse(config.jMappings).map(function (m) { return m[2]; }) : [];

if (op.reenviar) {
  const origen = leer('SELECT id, status, jData, dataCols FROM Batch WHERE id = @b AND importConfigId = @c', {b: Number(op.reenviar) || 0, c: config.id}, 'el lote')[0];
  if (!origen) fallar('El lote ' + op.reenviar + ' no es de facturación electrónica.');
  if (origen.status !== 'FINISHED') fallar('El lote ' + origen.id + ' todavía no terminó.');
  const conError = JSON.parse(origen.jData).filter(function (f) { return f.length > columnas.length && f[columnas.length] !== true; })
    .map(function (f) { return f.slice(0, columnas.length); });
  if (!conError.length) fallar('El lote ' + origen.id + ' no tiene documentos con error.');
  const previo = leer('SELECT TOP 1 id FROM Batch WHERE importConfigId = @c AND name LIKE @n', {c: config.id, n: 'Reenvio del lote ' + origen.id + '%'}, 'los reenvíos')[0];
  if (previo && !si(op.repetir)) return {ok: false, repetida: true, msg: 'El lote ' + origen.id + ' ya tiene un reenvío, el lote ' + previo.id + '.'};
  const nuevo = crearLote(config, 'Reenvio del lote ' + origen.id, conError);
  return {ok: true, msg: 'Lote ' + nuevo.id + ' creado con ' + conError.length + ' documentos para reenviar.', batchId: nuevo.id, nombre: nuevo.nombre, documentos: conError.length};
}

let desde = texto(op.desde);
let hasta = texto(op.hasta);
if (!desde !== !hasta) fallar('Indique las dos fechas, desde y hasta, o ninguna.');
if (!desde) {
  const hoy = new Date(Date.now() + zona * 3600000);
  const a = hoy.getUTCMonth() === 0 ? hoy.getUTCFullYear() - 1 : hoy.getUTCFullYear();
  const m = hoy.getUTCMonth() === 0 ? 12 : hoy.getUTCMonth();
  desde = a + '-' + dos(m) + '-01';
  hasta = a + '-' + dos(m) + '-' + dos(finDeMes(a, m));
}
if (!esFecha(desde) || !esFecha(hasta)) fallar('Las fechas van con formato AAAA-MM-DD.');
if (desde > hasta) fallar('La fecha desde (' + desde + ') es posterior a la fecha hasta (' + hasta + ').');

function cargaQueSeCruza() {
  return leer("SELECT id, name FROM Batch WHERE importConfigId = @c AND name LIKE 'Facturas %' ORDER BY id DESC", {c: config.id}, 'las cargas').filter(function (b) {
    const p = PERIODO.exec(b.name);
    return p && p[1] <= hasta && p[2] >= desde;
  })[0];
}
function avisoCruce(b) { return {ok: false, repetida: true, msg: 'Ya existe la carga ' + b.id + ' (' + b.name + ') con días de este período. Crear otra factura dos veces los mismos movimientos.'}; }
if (config && !si(op.repetir) && !si(op.soloConsulta)) {
  const cruce = cargaQueSeCruza();
  if (cruce) return avisoCruce(cruce);
}

// ---------- consultas ----------
const parametros = {d: desde, h: hasta, z: -zona, anio: Number(hasta.slice(0, 4))};
const RANGO = function (c) { return c + ' >= DATEADD(hour, @z, CONVERT(datetime2, @d)) AND ' + c + ' < DATEADD(hour, @z, DATEADD(day, 1, CONVERT(datetime2, @h)))'; };
// movimiento de un endoso: su diferencia; en la cancelación que no la guarda, el recibo nuevo menos el estado previo
const MOVIMIENTO = `SELECT CASE WHEN f.id IS NOT NULL THEN ISNULL(f.annualTotal, 0) WHEN e.Discriminator = 'CancellationChange' AND b.id IS NOT NULL THEN ISNULL(b.anualTotal, 0) - ISNULL(TRY_CAST(JSON_VALUE(j.s, '$.anualTotal') AS decimal(18,2)), 0) ELSE 0 END AS total,
      CASE WHEN f.id IS NOT NULL THEN ISNULL(f.tax, 0) WHEN e.Discriminator = 'CancellationChange' AND b.id IS NOT NULL THEN ISNULL(b.tax, 0) - ISNULL(TRY_CAST(JSON_VALUE(j.s, '$.tax') AS decimal(18,2)), 0) ELSE 0 END AS impuesto
    FROM (SELECT 1 AS u) u LEFT JOIN BillDiff f ON f.changeId = e.id LEFT JOIN Bill b ON b.changeId = e.id
    CROSS APPLY (SELECT CASE WHEN ISJSON(e.jSnapshot) = 1 THEN e.jSnapshot END AS s) j`;
const EMISION = `OUTER APPLY (SELECT SUM(v.total) AS total, SUM(v.impuesto) AS impuesto FROM [Change] e CROSS APPLY (${MOVIMIENTO}) v WHERE e.lifePolicyId = p.id AND e.status = 1) m
    OUTER APPLY (SELECT SUM(y.payed) AS pagado FROM PayPlan y WITH (FORCESEEK) WHERE y.lifePolicyId = p.id AND y.changeId IS NULL) q`;
const ENDOSO = `CROSS APPLY (${MOVIMIENTO}) v OUTER APPLY (SELECT SUM(y.payed) AS pagado FROM PayPlan y WITH (FORCESEEK) WHERE y.changeId = e.id) q`;
const TOTAL_EMISION = 'ISNULL(p.anualTotal, 0) - ISNULL(m.total, 0)';
const IMPUESTO_EMISION = 'ISNULL(p.tax, 0) - ISNULL(m.impuesto, 0)';
const POLIZA_PRIMA = `p.lob IN (${RAMOS_PRIMA}) AND p.productCode NOT IN (${PLANES_EXCLUIDOS}) AND YEAR(DATEADD(hour, -@z, p.start)) = @anio`;

const PRIMAS = `SELECT x.cliente, x.codigo, MAX(x.descripcion) AS descripcion, SUM((x.total - x.impuesto) * x.parte) AS precio, SUM(x.impuesto * x.parte) AS impuesto,
    SUM(x.total) AS recibo, SUM(ISNULL(x.pagado, 0)) AS pagado, COUNT(*) AS movimientos
  FROM (SELECT t.*, r.name AS descripcion, CASE WHEN t.coaseguro = 1 THEN 1 - ISNULL((SELECT SUM(k.percentage) FROM CoCession k WHERE k.lifePolicyId = t.poliza AND k.overwritten = 0 AND k.parentCoCession IS NULL), 0) / 100 ELSE 1 END AS parte
    FROM (SELECT p.id AS poliza, p.holderId AS cliente, p.code AS codigo, p.productCode AS plan9, p.coinsurance AS coaseguro, ${TOTAL_EMISION} AS total, ${IMPUESTO_EMISION} AS impuesto, q.pagado
        FROM LifePolicy p ${EMISION} WHERE ${RANGO('p.activeDate')} AND ${POLIZA_PRIMA}
      UNION ALL
      SELECT p.id, p.holderId, p.code, p.productCode, p.coinsurance, v.total, v.impuesto, q.pagado
        FROM [Change] e JOIN LifePolicy p ON p.id = e.lifePolicyId ${ENDOSO} WHERE e.status = 1 AND ${RANGO('e.executionDate')} AND ${POLIZA_PRIMA}) t
    LEFT JOIN Product r ON r.code = t.plan9
    WHERE t.total - t.impuesto <> 0) x
  GROUP BY x.cliente, x.codigo`;

const CESION = `JOIN Cession s ON s.lifePolicyId = p.id AND s.overwritten = 0 JOIN CessionPart a ON a.cessionId = s.id AND a.commission <> 0 JOIN Contract k ON k.id = s.contractId`;
const FILTRO_CESION = `s.LoB IN (${RAMOS_REASEGURO}) AND k.code NOT IN (${CONTRATOS_EXCLUIDOS}) AND ISNULL(k.catastrophic, 0) = 0 AND ISNULL(s.np, 0) = 0`;
const REASEGURO = `SELECT x.cliente, x.ramo AS codigo, MAX(l.name) AS descripcion, SUM(x.importe) AS precio, 0 AS impuesto, SUM(x.recibo) AS recibo, SUM(x.pagado) AS pagado, SUM(x.n) AS movimientos
  FROM (SELECT a.contactId AS cliente, s.LoB AS ramo, SUM(a.commission + ISNULL(a.tax, 0)) AS importe, MAX(${TOTAL_EMISION}) AS recibo, MAX(ISNULL(q.pagado, 0)) AS pagado, COUNT(*) AS n
      FROM LifePolicy p ${CESION} ${EMISION} WHERE s.changeId IS NULL AND ${RANGO("CASE WHEN s.premiumType = 'ANNIVERSARY' THEN s.creationDate ELSE p.activeDate END")} AND ${FILTRO_CESION} GROUP BY a.contactId, s.LoB, p.id
    UNION ALL
    SELECT a.contactId, s.LoB, SUM(a.commission + ISNULL(a.tax, 0)), MAX(v.total), MAX(ISNULL(q.pagado, 0)), COUNT(*)
      FROM [Change] e JOIN LifePolicy p ON p.id = e.lifePolicyId ${CESION} AND s.changeId = e.id ${ENDOSO} WHERE e.status = 1 AND ${RANGO('e.executionDate')} AND ${FILTRO_CESION} GROUP BY a.contactId, s.LoB, e.id) x
  LEFT JOIN Lob l ON l.code = x.ramo GROUP BY x.cliente, x.ramo`;

const RECUPEROS = `SELECT s.buyerId AS cliente, p.code AS codigo, MAX(r.name) AS descripcion, SUM(s.income) AS precio, 0 AS impuesto, SUM(s.income) AS recibo, SUM(s.income) AS pagado, COUNT(*) AS movimientos
  FROM Salvage s JOIN Claim c ON c.id = s.claimId JOIN LifePolicy p ON p.id = c.lifePolicyId LEFT JOIN Product r ON r.code = p.productCode LEFT JOIN LifeCoverage b ON b.id = s.coverageId
  WHERE s.type = ${SALVAMENTO} AND s.entityState = 'CLOSED' AND p.lob = '6' AND ISNULL(b.code, '') <> '14' AND ${RANGO('s.start')}
  GROUP BY s.buyerId, p.code HAVING SUM(s.income) > 0`;

const CLIENTES = `SELECT c.id, c.isPerson AS persona, c.idType AS tipo, LTRIM(RTRIM(CONCAT(c.name, ' ', c.surname1, ' ', c.surname2))) AS nombre, c.cnp, c.nif, c.passport, c.nationalId, c.migrationCode AS codigo, c.email,
    j.cobro, CONCAT(d.address1, ' ', d.address2) AS direccion, COALESCE(NULLIF(d.sector, ''), j.corregimiento) AS ubicacion
  FROM Contact c JOIN OPENJSON(@ids) i ON TRY_CAST(i.value AS int) = c.id
  OUTER APPLY (SELECT TOP 1 x.address1, x.address2, x.sector FROM ContactAddress x WHERE x.contactId = c.id ORDER BY x.id) d
  OUTER APPLY (SELECT JSON_VALUE(f.j, '$.sis9Maentes.xdirecobro') AS cobro, JSON_VALUE(f.j, '$.sis9Maentes.ccorregi') AS corregimiento FROM (SELECT CASE WHEN ISJSON(c.jCustomForms) = 1 THEN c.jCustomForms END AS j) f) j`;

// ---------- cliente ----------
function sinCeros(v) { return texto(v).replace(/\s+/g, '').replace(/(^|-)0+(?=\d)/g, '$1'); }
function ruc(c, concepto) {
  if (!c.persona) return concepto === 'Recupero' ? texto(c.nif) : sinCeros(c.nif);
  const id = texto(c.cnp) || texto(c.passport) || texto(c.nationalId);
  return ['C', 'E', 'E1', 'N', 'PI'].indexOf(texto(c.tipo)) >= 0 ? sinCeros(id) : id;
}
function clase(c) { return !c.persona ? 'juridico' : (['E', 'E1', 'N', 'PI'].indexOf(texto(c.tipo)) >= 0 ? 'extranjero' : 'natural'); }
function correo(v) { const s = texto(v); return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;.]+$/.test(s) ? s : ''; }
function ubicacion(v) { const s = texto(v); return s === '0' || s === '-1' ? '' : s; }

// ---------- documentos ----------
const conceptos = [
  {nombre: 'Prima', filas: leer(PRIMAS, parametros, 'las primas')},
  {nombre: 'Reaseguro', filas: leer(REASEGURO, parametros, 'el reaseguro')},
  {nombre: 'Recupero', filas: leer(RECUPEROS, parametros, 'los recuperos')}
];
const ids = {};
conceptos.forEach(function (c) { c.filas.forEach(function (f) { ids[f.cliente] = true; }); });
const clientes = {};
if (Object.keys(ids).length) leer(CLIENTES, {ids: JSON.stringify(Object.keys(ids))}, 'los clientes').forEach(function (c) { clientes[c.id] = c; });
const DOCDATE = dos(finDeMes(Number(hasta.slice(0, 4)), Number(hasta.slice(5, 7)))) + '-' + hasta.slice(5, 7) + '-' + hasta.slice(0, 4);

function armar(concepto, tipo, cliente, filas) {
  const lineas = filas.map(function (f) {
    return {Price: Math.abs(f.precio), Qty: 1, Code: f.codigo, Desc: f.descripcion, Tax: 0, OtiIs: Math.abs(f.impuesto), OtiIsa: 0, Damt: 0};
  });
  const importe = r2(lineas.reduce(function (a, l) { return a + l.Price + l.OtiIs; }, 0));
  const recibo = r2(filas.reduce(function (a, f) { return a + f.recibo; }, 0));
  const pagado = r2(filas.reduce(function (a, f) { return a + f.pagado; }, 0));
  let total = {Amt: importe, Type: '01', Desc1: 'EFECTIVO'};
  if (tipo === 'C') total = {Amt: importe, Type: '07', Desc1: 'NOTA DE CREDITO'};
  else if (pagado === 0) total = {Amt: importe, Type: '08', Desc1: 'CREDITO'};
  else if (pagado > 0 && pagado <= recibo) total.Amt = pagado;
  return Object.assign({
    BranchCod: emisor.BranchCod, POSCod: emisor.POSCod, DocType: tipo, DocDate: DOCDATE, CustomerName: texto(cliente.nombre).replace(/\s+/g, ' '), CustomerRUC: ruc(cliente, concepto),
    CustomerType: (emisor.tiposCliente || {})[clase(cliente)] || emisor.CustomerType, CustomerAddress: texto(cliente.cobro) || texto(cliente.direccion), CustomerLocationCod: ubicacion(cliente.ubicacion),
    Email: correo(cliente.email), AddInfo1: texto(cliente.codigo) || String(cliente.id), AddInfo2: concepto, DoctoPrint: Number(emisor.DoctoPrint) || 0, CompanyLicCod: emisor.CompanyLicCod,
    Detalle: JSON.stringify(lineas)
  }, total);
}

const documentos = [];
const resumen = conceptos.map(function (c) {
  const grupos = {};
  c.filas.forEach(function (f) {
    if (!clientes[f.cliente]) fallar('El cliente ' + f.cliente + ' de ' + f.codigo + ' no existe.');
    const nombre = texto(f.descripcion).replace(/^\d+\s*-\s*/, '') || texto(f.codigo);
    const g = {codigo: c.nombre === 'Reaseguro' ? nombre.slice(0, 25) : texto(f.codigo).slice(0, 20), descripcion: c.nombre === 'Reaseguro' ? nombre : texto(f.descripcion) || texto(f.codigo),
      precio: r2(f.precio), impuesto: r2(f.impuesto), recibo: Number(f.recibo) || 0, pagado: Number(f.pagado) || 0};
    if (g.precio === 0 || r2(g.precio + g.impuesto) === 0) return;
    const clave = f.cliente;
    grupos[clave] = grupos[clave] || {F: [], C: []};
    grupos[clave][g.precio > 0 ? 'F' : 'C'].push(g);
  });
  const r = {concepto: c.nombre, movimientos: c.filas.reduce(function (a, f) { return a + f.movimientos; }, 0), facturas: 0, importeFacturas: 0, notas: 0, importeNotas: 0};
  const orden = function (id) { return Number(clientes[id].codigo) || Number(id); };
  Object.keys(grupos).sort(function (a, b) { return orden(a) - orden(b) || a - b; }).forEach(function (id) {
    ['F', 'C'].forEach(function (tipo) {
      const filas = grupos[id][tipo];
      if (!filas.length) return;
      documentos.push(armar(c.nombre, tipo, clientes[id], filas));
      const suma = filas.reduce(function (a, f) { return a + Math.abs(f.precio) + Math.abs(f.impuesto); }, 0);
      if (tipo === 'F') { r.facturas++; r.importeFacturas = r2(r.importeFacturas + suma); } else { r.notas++; r.importeNotas = r2(r.importeNotas + suma); }
    });
  });
  return r;
});
const salida = {ok: true, desde: desde, hasta: hasta, documentos: documentos.length, facturas: documentos.filter(function (d) { return d.DocType === 'F'; }).length, notas: documentos.filter(function (d) { return d.DocType === 'C'; }).length, conceptos: resumen};
if (si(op.soloConsulta)) { salida.msg = 'Solo consulta: ' + documentos.length + ' documentos, sin numerar.'; salida.lista = documentos; return salida; }
if (!documentos.length) { salida.msg = 'No hay movimientos para facturar entre ' + desde + ' y ' + hasta + '. No se creó ningún lote.'; return salida; }

// ---------- numeración y lote ----------
doCmd({cmd: 'ChainLock', data: {operation: 'LOCK', key: IMPORT, ttl: 300}});
if (!ChainLock.ok) fallar('No se creó la carga: ' + (texto(ChainLock.msg) || 'hay otra en curso.'));
const candado = JSON.parse(JSON.stringify(ChainLock.outData)).token;
try {
  if (!si(op.repetir)) {
    const cruce = cargaQueSeCruza();
    if (cruce) return avisoCruce(cruce);
  }
  const contador = leer('SELECT code, [last] AS ultimo, digits FROM Counter WHERE code = @c', {c: CONTADOR}, 'el contador')[0];
  if (!contador) fallar('Falta el contador ' + CONTADOR + '.');
  documentos.forEach(function (d, i) {
    const n = String(Number(contador.ultimo) + i + 1);
    d.SystemRef = '0'.repeat(Math.max(0, (contador.digits || 10) - n.length)) + n;
    d.DocNumber = emisor.BranchCod + '-' + emisor.POSCod + '-' + d.SystemRef;
  });
  // primero avanza el contador: si el lote no se pudiera crear queda un salto, nunca un número repetido
  doCmd({cmd: 'RepoCounter', data: {operation: 'UPDATE', entity: {code: CONTADOR, last: Number(contador.ultimo) + documentos.length, digits: contador.digits}}});
  if (!RepoCounter.ok) fallar('No se pudo avanzar el contador: ' + texto(RepoCounter.msg));
  const filas = documentos.map(function (d) { return columnas.map(function (c) { return d[c] === undefined || d[c] === null ? '' : d[c]; }); });
  const lote = crearLote(config, 'Facturas ' + desde + ' a ' + hasta, filas);
  salida.batchId = lote.id;
  salida.nombre = lote.nombre;
  salida.primerNumero = documentos[0].DocNumber;
  salida.ultimoNumero = documentos[documentos.length - 1].DocNumber;
  salida.msg = 'Lote ' + lote.id + ' creado, pendiente de ejecutar: ' + salida.facturas + ' facturas y ' + salida.notas + ' notas de crédito.';
  return salida;
} finally {
  doCmd({cmd: 'ChainLock', data: {operation: 'UNLOCK', key: IMPORT, token: candado}});
}
