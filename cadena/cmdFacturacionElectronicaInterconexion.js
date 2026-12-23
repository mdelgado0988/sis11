//block
//noreplace
/** Name: cmdFacturacionElectronicaInterconexion
 * Purpose: Facturación electrónica de Global Bank (REP-SIS-BAN-FE-V1): una factura por cobro de primas ejecutado, con encabezado, detalle por póliza y total, por rango de fecha del cobro.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). Documento: Facturación Electrónica.

 Entrada (context), toda opcional: desde y hasta (AAAA-MM-DD; por defecto, el mes en curso hasta hoy), soloPayload (true: arma y
 devuelve, no envía), limite (cantidad de facturas), continuar (el valor que devolvió la corrida anterior). El envío, la
 validación y la respuesta están en cmdInterconexionBase.

 Reglas
 - Factura = un cobro de primas con su transferencia ejecutada y sin reverso. Un detalle por póliza cobrada.
 - Lo cobrado se separa en prima (Price) e impuesto de seguros (OtiIs) con la proporción de la cuota; prima + impuesto = cobrado.
 - DocNumber = sucursal, punto de venta y número del cobro con diez dígitos. SystemRef = número del cobro.
 - Los datos fijos del emisor (sucursal, licencia, tipo de documento, forma de pago) están en sysKeys, en
   GlobalBank_Interconexion.factura.
 - Encabezado, Detalle y Total de un mismo grupo de facturas viajan en el mismo pedido.
*/
const Q = function (s) { return "N'" + String(s === null || s === undefined ? '' : s).replace(/'/g, "''") + "'"; };
const RANGO = function (c) { return `${c} >= CONVERT(datetime2, @d) AND ${c} < DATEADD(day, 1, CONVERT(datetime2, @h))`; };
const fe = JSON.parse(getKey('GlobalBank_Interconexion.factura'));

const COBRO = `g.reversalDate IS NULL AND ${RANGO('g.date')} AND EXISTS (SELECT 1 FROM AllocationInstallment i WHERE i.allocationId = g.id)
      AND EXISTS (SELECT 1 FROM Transfer t WHERE t.allocationId = g.id AND t.executed = 1 AND t.status = 1 AND t.reversalDate IS NULL)`;
const EMISOR = `${Q(fe.BranchCod)} AS BranchCod, ${Q(fe.POSCod)} AS POSCod, ${Q(fe.DocType)} AS DocType, ${Q(fe.CompanyLicCod)} AS CompanyLicCod,
      CONCAT(${Q(fe.BranchCod + '-' + fe.POSCod + '-')}, RIGHT(CONCAT('0000000000', g.id), 10)) AS DocNumber`;

const tablas = [
  {
    nombre: 'Encabezado',
    campos: 'BranchCod:s4! POSCod:s3! DocType:s2! SystemRef:s30! DocNumber:s40! DocDate:s10! CustomerName:s300! CustomerRUC:s26 CustomerType:s2! CustomerAddress:s300 CustomerLocationCod:s20 Email:s300 AddInfo1:s50 AddInfo2:s50 AddInfo3:s50 AddInfo4:s50 AddInfo5:s50 AddInfo6:s50 AddInfo7:s50 AddInfo8:s50 InvoiceNumber:s30 InvoiceNumberRefDate:d Cufe:s70 DoctoPrint:i! CompanyLicCod:s10!',
    sql: `SELECT g.id AS _k, ${EMISOR}, CAST(g.id AS varchar(30)) AS SystemRef, CONVERT(varchar(10), g.date, 105) AS DocDate,
      LTRIM(RTRIM(CONCAT(c.name, ' ', c.surname1, ' ', c.surname2))) AS CustomerName, COALESCE(NULLIF(c.nif, ''), NULLIF(c.cnp, ''), NULLIF(c.passport, ''), c.nationalId) AS CustomerRUC,
      ${Q(fe.CustomerType)} AS CustomerType, d.address1 AS CustomerAddress,
      NULLIF(COALESCE(NULLIF(d.sector, ''), CASE WHEN ISJSON(c.jCustomForms) = 1 THEN JSON_VALUE(c.jCustomForms, '$.sis9Maentes.ccorregi') END), '-1') AS CustomerLocationCod, c.email AS Email,
      ${Q(fe.AddInfo1)} AS AddInfo1, ${Q(fe.AddInfo2)} AS AddInfo2, CAST(NULL AS varchar(19)) AS InvoiceNumberRefDate, ${Number(fe.DoctoPrint) || 0} AS DoctoPrint
    FROM (SELECT TOP (@n) g.id, g.date FROM Allocation g WHERE g.id > @k AND ${COBRO} ORDER BY g.id) g
    CROSS APPLY (SELECT TOP 1 p.holderId FROM AllocationInstallment i JOIN LifePolicy p ON p.id = i.lifePolicyId WHERE i.allocationId = g.id ORDER BY i.id) h
    JOIN Contact c ON c.id = h.holderId
    OUTER APPLY (SELECT TOP 1 x.address1, x.sector FROM ContactAddress x WHERE x.contactId = c.id ORDER BY x.id) d ORDER BY g.id`
  },
  {
    nombre: 'Detalle',
    campos: 'Price:n15.6! Qty:n15.6! Code:s25! Desc:s500! Tax:i1! OtiIs:n15.6! OtiIsa:n15.6 Comments:s200 Cat1Code:s4 Dperc:n5.2 Damt:n18.2 BranchCod:s4! POSCod:s3! DocType:s2! DocNumber:s40! CompanyLicCod:s10!',
    sql: `SELECT g.id AS _k, ${EMISOR}, l.cobrado - l.impuesto AS Price, 1 AS Qty, p.code AS Code, r.name AS [Desc], 0 AS Tax, l.impuesto AS OtiIs, 0 AS OtiIsa
    FROM Allocation g
    CROSS APPLY (SELECT i.lifePolicyId, SUM(i.moneyInAmount) AS cobrado, SUM(ROUND(i.moneyInAmount * ISNULL(k.impuesto / NULLIF(k.total, 0), 0), 2)) AS impuesto
      FROM AllocationInstallment i
      OUTER APPLY (SELECT SUM(CASE WHEN y.detail LIKE 'Impuesto%' THEN y.amount ELSE 0 END) AS impuesto, SUM(y.amount) AS total FROM PayPlanDetail y WHERE y.payPlanId = i.payPlanId) k
      WHERE i.allocationId = g.id GROUP BY i.lifePolicyId) l
    JOIN LifePolicy p ON p.id = l.lifePolicyId LEFT JOIN Product r ON r.code = p.productCode
    WHERE g.id > @k AND g.id <= @kh AND ${COBRO} ORDER BY g.id, p.id`
  },
  {
    nombre: 'Total',
    campos: 'Amt:n15.2! Type:s2! Desc1:s30! BranchCod:s4! POSCod:s3! DocType:s2! DocNumber:s40! CompanyLicCod:s10!',
    sql: `SELECT g.id AS _k, ${EMISOR}, (SELECT SUM(i.moneyInAmount) FROM AllocationInstallment i WHERE i.allocationId = g.id) AS Amt, ${Q(fe.Type)} AS [Type], ${Q(fe.Desc1)} AS Desc1
    FROM Allocation g WHERE g.id > @k AND g.id <= @kh AND ${COBRO} ORDER BY g.id`
  }
];

const opciones = {desde: context.desde, hasta: context.hasta, soloPayload: context.soloPayload, limite: context.limite, continuar: context.continuar};
doCmd({cmd: 'ExeChain', data: {chain: 'cmdInterconexionBase', context: JSON.stringify({servicio: 'facturacion', juntas: true, tablas: tablas, opciones: opciones})}});
return ExeChain.ok ? ExeChain.outData : {ok: false, msg: ExeChain.msg};
