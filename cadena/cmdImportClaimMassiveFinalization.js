//block
//noreplace
/*
  @Autor: AIDEN (MSN-000312), a pedido de Michael Delgado.
  @Name: cmdImportClaimMassiveFinalization
  @Email: michael.delgado@axxis-systems.com
  @Fecha: 2026.12.03
  @Description: Operación por fila del import «Finalización Masiva de Reclamos» (botón «Finalizar Reclamos» de la vista 47).
    Cada fila es un reclamo [Id Reclamo, Reclamo]. Antes de finalizarlo valida:
      1. que no esté finalizado (etapa 7 FINALIZADO o F Finalizado);
      2. que su etapa permita finalizarlo (no ANULADO 4, RECHAZADO 5, Rechazado R ni DECLINADO 13);
      3. que no tenga pagos (IN) registrados pendientes de solicitud de cheque (estado 0 pendiente de aprobación o 1 aprobado,
         con importe sin solicitar);
      4. lo mismo para los gastos (EX);
      5. que no tenga órdenes de compra pendientes: en borrador, o activas con saldo (aprobado - pagado, como la vista 48);
      6. que no tenga saldo de reserva pendiente (saldo de pagos o de gastos distinto de 0, cadena cmdClaimReserveBalance).
    Si pasa, lo lleva a la etapa 7 FINALIZADO con SetClaimStage y registra el evento «Finalizado» del reclamo con la fecha y el
    usuario que lanzó el proceso (como cmdUpdateClaimStage). Si no pasa, la fila falla (throw «@…») con todos los motivos y
    el reclamo queda sin cambios: el detalle queda en el lote del import.
    Autorización: el usuario que creó y lanzó el lote tiene que ser miembro de uno de los grupos de AUTHORIZED_GROUPS.
  @Version: 1.0
  @Parameters:
    Fila (DoBatch): {"row":{"claimId":"540","code":"R-AU-000540"},"batchId":1200,"configId":90,"configName":"…","extra":{"user":"…"}}
    {"accion":"autorizacion"}                   -> {ok, autorizado, usuario, grupos} del usuario que llama
    {"accion":"validar","claimIds":[540,539]}   -> {ok, data:[{claimId, code, etapa, finalizable, motivos}]} sin grabar nada
*/

const IMPORT_NAME = "Finalización Masiva de Reclamos";
const FINAL_STAGE = "7";
const FINAL_STAGES = ["7", "F"];
const BLOCKED_STAGES = ["4", "5", "R", "13"];
const AUTHORIZED_GROUPS = [
  { id: 5, name: "Gerencia de Siniestros" },
  { id: 6, name: "Administradores" },
  { id: 8, name: "Admin Axxis" }
];
const MAX_IDS = 500;
const args = typeof context === "string" ? JSON.parse(context || "{}") : (context || {});

if (args.accion === "autorizacion") {
  try {
    doCmd({ cmd: "GetCurrentUser", data: {} });
    const current = GetCurrentUser.ok ? plain(GetCurrentUser.outData) || {} : {};
    const email = String(current.email || "").trim();
    const groups = email ? authorizedGroupsOf(email) : [];
    return { ok: true, msg: groups.length ? "Autorizado" : "Sin autorización", autorizado: groups.length > 0, usuario: email,
      grupos: groups, gruposHabilitados: AUTHORIZED_GROUPS.map(function (g) { return g.name; }) };
  } catch (error) {
    return { ok: false, msg: errorText(error), autorizado: false };
  }
}

if (args.accion === "validar") {
  try {
    const ids = readIds(args.claimIds);
    const results = validateClaims(ids);
    return { ok: true, msg: results.length + " reclamo(s) validado(s)", data: ids.map(function (id) { return results.find(function (r) { return r.claimId === id; }); }) };
  } catch (error) {
    return { ok: false, msg: errorText(error), data: [] };
  }
}

let label = "";
try {
  const row = args.row && typeof args.row === "object" ? args.row : null;
  if (!row) fail("Contexto inválido: se esperaba la fila del lote o una acción (autorizacion, validar).");
  const claimId = Number(String(row.claimId === undefined || row.claimId === null ? "" : row.claimId).trim());
  label = String(row.code || "").trim() || ("id " + String(row.claimId || "").trim());
  if (!Number.isSafeInteger(claimId) || claimId <= 0) fail("El identificador del reclamo no es válido.");
  label = String(row.code || "").trim() || ("id " + claimId);

  const batch = loadBatch(Number(args.batchId), claimId);
  const launcher = batch.user;
  const extraUser = args.extra && typeof args.extra === "object" ? String(args.extra.user || "").trim() : "";
  const users = [launcher];
  if (extraUser && extraUser.toUpperCase() !== "SUPERVISOR" && extraUser.toLowerCase() !== launcher.toLowerCase()) users.push(extraUser);
  users.forEach(function (user) {
    if (!authorizedGroupsOf(user).length) {
      fail("El usuario " + user + " no tiene autorización para finalizar reclamos (grupos habilitados: "
        + AUTHORIZED_GROUPS.map(function (g) { return g.name; }).join(", ") + ").");
    }
  });

  const check = validateClaims([claimId])[0];
  label = check.code || label;
  if (!check.finalizable) fail(check.motivos.join(" | "));

  doCmd({ cmd: "SetClaimStage", data: { claimId: claimId, stageCode: FINAL_STAGE } });
  if (!SetClaimStage.ok) fail("El sistema no actualizó la etapa del reclamo: " + SetClaimStage.msg);

  const description = "Cierre del reclamo - Finalización masiva, lote " + batch.id;
  doCmd({ cmd: "DoQuery", data: { sql: "INSERT INTO ClaimEvent (claimId, name, description, type, [user], date) VALUES ("
    + claimId + ", N'Finalizado', N'" + sql(description) + "', 'FILE', N'" + sql(launcher) + "', SYSUTCDATETIME())" } });
  const eventNote = DoQuery.ok ? "" : " No se pudo registrar el evento de finalización: " + DoQuery.msg;
  return { ok: true, msg: "Reclamo " + label + " finalizado por " + launcher + "." + eventNote, claimId: claimId };
} catch (error) {
  throw new Error("@Reclamo " + (label || "sin identificar") + ": " + errorText(error).replace(/^@/, ""));
}

// ---------------------------------------------------------------- helpers

function fail(message) { throw new Error(message); }

function errorText(error) { return error && error.message ? error.message : String(error); }

function plain(value) { return value === undefined || value === null ? value : JSON.parse(JSON.stringify(value)); }

function sql(value) { return String(value).replace(/'/g, "''"); }

function query(text) {
  doCmd({ cmd: "DoQuery", data: { sql: text } });
  if (!DoQuery.ok) fail("Consulta fallida: " + DoQuery.msg);
  return plain(DoQuery.outData) || [];
}

function money(value, currency) {
  const n = Math.round(Number(value || 0) * 100) / 100;
  const parts = Math.abs(n).toFixed(2).split(".");
  return (currency ? currency + " " : "") + (n < 0 ? "-" : "") + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + parts[1];
}

function readIds(list) {
  if (!Array.isArray(list) || !list.length) fail("Indique los reclamos (claimIds).");
  const seen = {};
  const ids = [];
  list.forEach(function (value) {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id <= 0) fail("Identificador de reclamo inválido: " + value);
    if (!seen[id]) { seen[id] = true; ids.push(id); }
  });
  if (ids.length > MAX_IDS) fail("Se pueden validar hasta " + MAX_IDS + " reclamos por llamada.");
  return ids;
}

function authorizedGroupsOf(email) {
  const ids = AUTHORIZED_GROUPS.map(function (g) { return g.id; }).join(",");
  const rows = query("SELECT DISTINCT g.id, g.name FROM UsrGroupMembership m JOIN UsrGroup g ON g.id = m.usrGroupId WHERE m.usrEmail = N'"
    + sql(email) + "' AND g.id IN (" + ids + ")");
  return rows.map(function (r) { return r.name; });
}

function loadBatch(batchId, claimId) {
  if (!Number.isSafeInteger(batchId) || batchId <= 0) fail("La finalización se ejecuta sólo desde el import «" + IMPORT_NAME + "».");
  const rows = query("SELECT b.id, b.[user] AS usuario, ic.name AS importacion, "
    + "(SELECT COUNT(1) FROM OPENJSON(CASE WHEN ISJSON(b.jData) = 1 THEN b.jData ELSE '[]' END) v "
    + "WHERE TRY_CAST(JSON_VALUE(v.value, '$[0]') AS int) = " + claimId + ") AS filas "
    + "FROM Batch b JOIN ImportConfig ic ON ic.id = b.importConfigId WHERE b.id = " + batchId);
  const batch = rows[0];
  if (!batch) fail("No existe el lote " + batchId + ".");
  if (batch.importacion !== IMPORT_NAME) fail("El lote " + batchId + " no pertenece al import «" + IMPORT_NAME + "».");
  if (!(Number(batch.filas) > 0)) fail("El reclamo no forma parte del lote " + batchId + ".");
  const user = String(batch.usuario || "").trim();
  if (!user || user.toUpperCase() === "SUPERVISOR") fail("El lote " + batchId + " no registra el usuario que lo creó.");
  return { id: batchId, user: user };
}

function validateClaims(ids) {
  const list = ids.join(",");
  const claims = query("SELECT c.id, c.code, c.stageCode, st.name AS stageName, pol.currency AS moneda, "
    + "(SELECT COUNT(1) FROM LifeCoveragePayout x WHERE x.claimId = c.id AND x.reserveType = 'IN' AND x.payed > 0 AND x.status IN (0, 1)) AS pagosPend, "
    + "(SELECT ISNULL(SUM(x.payed - ISNULL(x.requestedAmount, 0)), 0) FROM LifeCoveragePayout x WHERE x.claimId = c.id AND x.reserveType = 'IN' AND x.payed > 0 AND x.status IN (0, 1)) AS pagosPendMonto, "
    + "(SELECT COUNT(1) FROM LifeCoveragePayout x WHERE x.claimId = c.id AND x.reserveType = 'IN' AND x.payed > 0 AND x.status = 0) AS pagosSinAprobar, "
    + "(SELECT COUNT(1) FROM LifeCoveragePayout x WHERE x.claimId = c.id AND x.reserveType = 'EX' AND x.payed > 0 AND x.status IN (0, 1)) AS gastosPend, "
    + "(SELECT ISNULL(SUM(x.payed - ISNULL(x.requestedAmount, 0)), 0) FROM LifeCoveragePayout x WHERE x.claimId = c.id AND x.reserveType = 'EX' AND x.payed > 0 AND x.status IN (0, 1)) AS gastosPendMonto, "
    + "(SELECT COUNT(1) FROM LifeCoveragePayout x WHERE x.claimId = c.id AND x.reserveType = 'EX' AND x.payed > 0 AND x.status = 0) AS gastosSinAprobar "
    + "FROM Claim c LEFT JOIN ClaimStage st ON st.code = c.stageCode LEFT JOIN LifePolicy pol ON pol.id = c.lifePolicyId WHERE c.id IN (" + list + ")");
  const orders = query("SELECT o.id, o.claimId, o.status, ISNULL(o.approvedAmount, 0) AS approved, o.currency, "
    + "ISNULL((SELECT SUM(CASE WHEN a.cnt > 1 AND a.totalQ > 0 AND j.totalQuoted IS NOT NULL THEN x.payed * j.totalQuoted / a.totalQ ELSE x.payed END) "
    + "FROM LifeCoveragePayout x "
    + "CROSS APPLY (SELECT TOP 1 TRY_CAST(JSON_VALUE(v.value, '$.totalQuoted') AS decimal(18, 4)) AS totalQuoted "
    + "FROM OPENJSON(CASE WHEN ISJSON(x.jAffectedObjects) = 1 AND LEFT(LTRIM(x.jAffectedObjects), 1) = '[' THEN x.jAffectedObjects ELSE '[]' END) v "
    + "WHERE TRY_CAST(JSON_VALUE(v.value, '$.repairOrderId') AS int) = o.id) j "
    + "CROSS APPLY (SELECT COUNT(1) AS cnt, SUM(CASE WHEN TRY_CAST(JSON_VALUE(v.value, '$.totalQuoted') AS decimal(18, 4)) > 0 "
    + "THEN TRY_CAST(JSON_VALUE(v.value, '$.totalQuoted') AS decimal(18, 4)) ELSE 0 END) AS totalQ "
    + "FROM OPENJSON(CASE WHEN ISJSON(x.jAffectedObjects) = 1 AND LEFT(LTRIM(x.jAffectedObjects), 1) = '[' THEN x.jAffectedObjects ELSE '[]' END) v "
    + "WHERE TRY_CAST(JSON_VALUE(v.value, '$.repairOrderId') AS int) > 0) a "
    + "WHERE x.claimId = o.claimId AND x.reserveType = 'IN'), 0) AS paid "
    + "FROM RepairOrder o WHERE o.claimId IN (" + list + ") AND o.status IN ('DRAFT', 'ACTIVE') ORDER BY o.id");
  doCmd({ cmd: "ExeChain", data: { chain: "cmdClaimReserveBalance", context: JSON.stringify({ claimIds: ids }) } });
  const balanceOut = plain(ExeChain.outData);
  const balance = Array.isArray(balanceOut) ? balanceOut[0] : balanceOut;
  if (!ExeChain.ok || !balance || balance.ok !== true || !Array.isArray(balance.data)) {
    fail("No se pudo calcular el saldo de reserva: " + ((balance && balance.msg) || ExeChain.msg));
  }
  return ids.map(function (id) {
    const claim = claims.find(function (c) { return Number(c.id) === id; });
    if (!claim) return { claimId: id, code: null, etapa: null, finalizable: false, motivos: ["El reclamo no existe."] };
    const reasons = [];
    const stage = String(claim.stageCode || "").trim().toUpperCase();
    const stageText = stage ? stage + " " + (claim.stageName || "") : "sin etapa";
    const currency = claim.moneda || "";
    if (FINAL_STAGES.indexOf(stage) >= 0) {
      reasons.push("El reclamo ya está finalizado (etapa " + stageText.trim() + ").");
    } else if (BLOCKED_STAGES.indexOf(stage) >= 0) {
      reasons.push("La etapa actual del reclamo (" + stageText.trim() + ") no permite finalizarlo.");
    }
    if (Number(claim.pagosPend) > 0) {
      reasons.push("Tiene " + claim.pagosPend + " pago(s) aplicado(s) pendiente(s) de solicitud de cheque por "
        + money(claim.pagosPendMonto, currency) + (Number(claim.pagosSinAprobar) > 0 ? " (" + claim.pagosSinAprobar + " pendiente(s) de aprobación)" : "") + ".");
    }
    if (Number(claim.gastosPend) > 0) {
      reasons.push("Tiene " + claim.gastosPend + " gasto(s) aplicado(s) pendiente(s) de solicitud de cheque por "
        + money(claim.gastosPendMonto, currency) + (Number(claim.gastosSinAprobar) > 0 ? " (" + claim.gastosSinAprobar + " pendiente(s) de aprobación)" : "") + ".");
    }
    const pending = orders.filter(function (o) { return Number(o.claimId) === id; }).map(function (o) {
      if (o.status === "DRAFT") return "RO-" + o.id + " en borrador";
      const left = Math.round((Number(o.approved) - Number(o.paid || 0)) * 100) / 100;
      return left > 0.005 ? "RO-" + o.id + " con saldo " + money(left, o.currency || currency) : "";
    }).filter(function (text) { return text; });
    if (pending.length) reasons.push("Tiene órdenes de compra pendientes: " + pending.join(", ") + ".");
    const b = balance.data.find(function (row) { return Number(row.claimId) === id; });
    if (b && (Math.abs(Number(b.saldoPagos)) > 0.005 || Math.abs(Number(b.saldoGastos)) > 0.005)) {
      reasons.push("Tiene saldo de reserva pendiente de " + money(b.saldo, currency) + " (pagos " + money(b.saldoPagos, currency)
        + ", gastos " + money(b.saldoGastos, currency) + ").");
    }
    return { claimId: id, code: claim.code || null, etapa: stageText.trim(), finalizable: reasons.length === 0, motivos: reasons };
  });
}
