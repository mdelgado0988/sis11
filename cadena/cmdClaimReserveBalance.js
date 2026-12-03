//block
//noreplace
/*
  @Autor: AIDEN (MSN-000312), a pedido de Michael Delgado.
  @Name: cmdClaimReserveBalance
  @Email: michael.delgado@axxis-systems.com
  @Fecha: 2026.12.03
  @Description: Saldo de reserva de uno o varios reclamos con su desglose. Mismo cálculo que «Datos de Valoración» de la
    vista 48 (InformaciónResumenDelReclamo):
      Reservas       = suma de «reserved» de los movimientos de reserva (payed = 0), pagos (IN) y gastos (EX), todos los estados.
      Pagos          = suma de «payed» de los movimientos IN con pago (los reversos netean con su pago original).
      Gastos         = suma de «payed» de los movimientos EX con pago, sin los revertidos (estado 2).
      Saldo          = Reservas - Pagos - Gastos (Saldo de pagos = reserva IN - pagos; Saldo de gastos = reserva EX - gastos).
      Recuperaciones = suma del neto de las recuperaciones del reclamo: se informan, no se restan del saldo (como la vista 48).
      Pago real / deducible: «Pagado + deducible» = pagos + deducible de los pagos positivos; «Menos deducible»; «Pago real» = pagos.
    Sólo lectura. La usan la vista 47 (columna «Saldo Reserva» y su detalle) y cmdImportClaimMassiveFinalization (validación
    «sin saldo de reserva pendiente»).
  @Version: 1.0
  @Parameters:
    {"claimIds":[540, 539]}   (o {"claimId":540}; hasta 500 reclamos por llamada)
  @Returns:
    {ok, msg, data:[{claimId, code, moneda, reservaPagos, reservaGastos, reservaTotal, pagoBruto, deducible, pagos, gastos,
      recuperaciones, saldoPagos, saldoGastos, saldo, tieneGastos, tieneRecuperaciones}]}
*/

const MAX_IDS = 500;
const args = typeof context === "string" ? JSON.parse(context || "{}") : (context || {});

try {
  const ids = readIds(args);
  if (!ids.length) return { ok: true, msg: "Sin reclamos", data: [] };
  const sql = `SELECT c.id AS claimId, c.code AS code, pol.currency AS moneda,
  ROUND(ISNULL(p.reservaPagos, 0), 2) AS reservaPagos,
  ROUND(ISNULL(p.reservaGastos, 0), 2) AS reservaGastos,
  ROUND(ISNULL(p.pagos, 0), 2) AS pagos,
  ROUND(ISNULL(p.deducible, 0), 2) AS deducible,
  ROUND(ISNULL(p.gastos, 0), 2) AS gastos,
  ISNULL(p.filasGasto, 0) AS filasGasto,
  ROUND(ISNULL(r.recuperaciones, 0), 2) AS recuperaciones,
  ISNULL(r.filasRecuperacion, 0) AS filasRecuperacion
FROM Claim c
LEFT JOIN LifePolicy pol ON pol.id = c.lifePolicyId
OUTER APPLY (SELECT
    SUM(CASE WHEN x.payed = 0 AND x.reserveType = 'IN' THEN x.reserved ELSE 0 END) AS reservaPagos,
    SUM(CASE WHEN x.payed = 0 AND x.reserveType = 'EX' THEN x.reserved ELSE 0 END) AS reservaGastos,
    SUM(CASE WHEN x.reserveType = 'IN' THEN x.payed ELSE 0 END) AS pagos,
    SUM(CASE WHEN x.reserveType = 'IN' AND x.payed > 0 THEN ISNULL(x.deductible, 0) ELSE 0 END) AS deducible,
    SUM(CASE WHEN x.reserveType = 'EX' AND ISNULL(x.status, -1) <> 2 THEN x.payed ELSE 0 END) AS gastos,
    SUM(CASE WHEN x.reserveType = 'EX' AND x.payed <> 0 AND ISNULL(x.status, -1) <> 2 THEN 1 ELSE 0 END) AS filasGasto
  FROM LifeCoveragePayout x WHERE x.claimId = c.id) p
OUTER APPLY (SELECT SUM(s.netIncome) AS recuperaciones, COUNT(1) AS filasRecuperacion FROM Salvage s WHERE s.claimId = c.id) r
WHERE c.id IN (${ids.join(",")})`;
  doCmd({ cmd: "DoQuery", data: { sql: sql } });
  if (!DoQuery.ok) throw new Error("No se pudo calcular el saldo de reserva: " + DoQuery.msg);
  const rows = JSON.parse(JSON.stringify(DoQuery.outData || []));
  const byId = {};
  rows.forEach(function (row) { byId[Number(row.claimId)] = row; });
  const data = [];
  ids.forEach(function (id) {
    const row = byId[id];
    if (!row) return;
    const reservaPagos = round2(row.reservaPagos), reservaGastos = round2(row.reservaGastos);
    const pagos = round2(row.pagos), gastos = round2(row.gastos), deducible = round2(row.deducible);
    data.push({
      claimId: id,
      code: row.code || null,
      moneda: row.moneda || null,
      reservaPagos: reservaPagos,
      reservaGastos: reservaGastos,
      reservaTotal: round2(reservaPagos + reservaGastos),
      pagoBruto: round2(pagos + deducible),
      deducible: deducible,
      pagos: pagos,
      gastos: gastos,
      recuperaciones: round2(row.recuperaciones),
      saldoPagos: round2(reservaPagos - pagos),
      saldoGastos: round2(reservaGastos - gastos),
      saldo: round2(reservaPagos + reservaGastos - pagos - gastos),
      tieneGastos: Number(row.filasGasto) > 0,
      tieneRecuperaciones: Number(row.filasRecuperacion) > 0
    });
  });
  const missing = ids.filter(function (id) { return !byId[id]; });
  return { ok: true, msg: data.length + " reclamo(s)" + (missing.length ? "; no existen: " + missing.join(", ") : ""), data: data };
} catch (error) {
  return { ok: false, msg: error && error.message ? error.message : String(error), data: [] };
}

function readIds(source) {
  let list = Array.isArray(source.claimIds) ? source.claimIds : [];
  if (!list.length && source.claimId !== undefined && source.claimId !== null && source.claimId !== "") list = [source.claimId];
  const seen = {};
  const ids = [];
  list.forEach(function (value) {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Identificador de reclamo inválido: " + value);
    if (!seen[id]) { seen[id] = true; ids.push(id); }
  });
  if (ids.length > MAX_IDS) throw new Error("Se pueden consultar hasta " + MAX_IDS + " reclamos por llamada.");
  return ids;
}

function round2(value) {
  const n = Number(value);
  if (!isFinite(n)) return 0;
  const r = Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
  return r === 0 ? 0 : r;
}
