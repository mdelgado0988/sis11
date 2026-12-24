//block
//noreplace
/** Name: cmdFacturacionElectronicaInterconexion
 * Purpose: Facturación electrónica de Global Bank (REP-SIS-BAN-FE-V1): envía un documento, factura o nota de crédito, con su encabezado, su detalle y su total. Es la operación del import CargaFacturacionElectronica, que la llama una vez por registro.
 * Author: AIDEN (MSN-000058, MSN-000061)
 */
/* Versión 2.0.0 (2026-12-24, MSN-000061). Documento: Facturación Electrónica.
 1.0.0 (MSN-000058) armaba una factura por cobro de primas. Desde la 2.0.0 los documentos los arma, agrupa por cliente y numera
 cmdCargaFacturacionElectronica, y este comando solo envía.

 Entrada (context)
 - row: el registro del lote. Los campos del encabezado y del total del documento del banco, con su nombre, y Detalle: la lista de
   líneas en JSON [{Price, Qty, Code, Desc, Tax, OtiIs, OtiIsa, Damt}].
 - soloPayload (opcional, true): arma, valida y devuelve el payload; no envía.

 Reglas
 - DocType F es factura y C nota de crédito. Las líneas y el total llevan el DocType, el DocNumber y el emisor del encabezado.
 - El envío, los tipos de cada campo y la respuesta están en cmdInterconexionBase.
 - Si el documento no llegó al banco o fue rechazado, el registro termina con error. Reenviarlo usa el mismo número: el banco lo
   actualiza, no lo duplica.

 SQL justification: las consultas solo convierten en filas el documento recibido; no leen tablas.
*/
const CAMPOS = {
  Encabezado: 'BranchCod:s4! POSCod:s3! DocType:s2! SystemRef:s30! DocNumber:s40! DocDate:s10! CustomerName:s300! CustomerRUC:s26 CustomerType:s2! CustomerAddress:s300 CustomerLocationCod:s20 Email:s300 AddInfo1:s50 AddInfo2:s50 AddInfo3:s50 AddInfo4:s50 AddInfo5:s50 AddInfo6:s50 AddInfo7:s50 AddInfo8:s50 InvoiceNumber:s30 InvoiceNumberRefDate:d Cufe:s70 DoctoPrint:i! CompanyLicCod:s10!',
  Detalle: 'Price:n15.6! Qty:n15.6! Code:s25! Desc:s500! Tax:i1! OtiIs:n15.6! OtiIsa:n15.6 Comments:s200 Cat1Code:s4 Dperc:n5.2 Damt:n18.2 BranchCod:s4! POSCod:s3! DocType:s2! DocNumber:s40! CompanyLicCod:s10!',
  Total: 'Amt:n15.2! Type:s2! Desc1:s30! BranchCod:s4! POSCod:s3! DocType:s2! DocNumber:s40! CompanyLicCod:s10!'
};
const COMUNES = ['BranchCod', 'POSCod', 'DocType', 'DocNumber', 'CompanyLicCod'];

function texto(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function fallar(msg) { throw new Error('@' + msg); }
// el documento viaja a cmdInterconexionBase como consulta: un literal JSON que se abre en columnas
function consulta(tabla, datos) {
  const columnas = CAMPOS[tabla].split(' ').map(function (c) { const n = c.split(':')[0]; return '[' + n + "] nvarchar(max) '$." + n + "'"; });
  return "SELECT 1 AS _k, j.* FROM OPENJSON(N'" + JSON.stringify(datos).replace(/'/g, "''") + "') WITH (" + columnas.join(', ') + ') j WHERE 1 > @k AND 1 <= @kh';
}

const entrada = JSON.parse(JSON.stringify(context));
const doc = entrada.row;
if (!doc) fallar('Este comando envía un documento de una carga. Las facturas del mes se generan con cmdCargaFacturacionElectronica.');
const numero = texto(doc.DocNumber);
if (!numero) fallar('El registro no tiene número de documento.');
if (['F', 'C'].indexOf(texto(doc.DocType)) < 0) fallar('El tipo de documento de ' + numero + ' debe ser F (factura) o C (nota de crédito).');
let lineas = null;
try { lineas = typeof doc.Detalle === 'string' ? JSON.parse(doc.Detalle) : doc.Detalle; } catch (e) { lineas = null; }
if (!Array.isArray(lineas) || !lineas.length) fallar('El documento ' + numero + ' no tiene detalle.');

const comun = {};
COMUNES.forEach(function (c) { comun[c] = texto(doc[c]); });
const encabezado = Object.assign({}, doc, comun);
delete encabezado.Detalle;
if (!texto(encabezado.InvoiceNumberRefDate)) encabezado.InvoiceNumberRefDate = null;
const total = Object.assign({Amt: doc.Amt, Type: texto(doc.Type), Desc1: texto(doc.Desc1)}, comun);
const tablas = [
  {nombre: 'Encabezado', campos: CAMPOS.Encabezado, sql: consulta('Encabezado', encabezado)},
  {nombre: 'Detalle', campos: CAMPOS.Detalle, sql: consulta('Detalle', lineas.map(function (l) { return Object.assign({}, l, comun); }))},
  {nombre: 'Total', campos: CAMPOS.Total, sql: consulta('Total', total)}
];

const soloPayload = entrada.soloPayload === true || entrada.soloPayload === 'true';
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'facturacion', juntas: true, tablas: tablas, opciones: {soloPayload: soloPayload}})}});
if (!ExeChain.ok) fallar(numero + ': ' + texto(ExeChain.msg));
const r = JSON.parse(JSON.stringify(ExeChain.outData));
if (soloPayload) return r;
if (!r.ok || !r.conexion || r.conexion.ok !== true) {
  const motivos = (r.fallas || []).map(function (f) { return f.error; }).concat((r.rechazos || []).map(function (x) { return x.tabla + ': ' + x.resultado; }));
  fallar(numero + ' no se registró. ' + (motivos.join('; ') || texto(r.msg)));
}
const actualizado = r.tablas.some(function (t) { return t.actualizados > 0; });
return {ok: true, msg: numero + (actualizado ? ' actualizado en el banco.' : ' registrado en el banco.')};
