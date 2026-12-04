//block
//noreplace
/**
 * Name: cmdRemoveRenewalOfferFromBatch
 * Purpose: Removes the selected rows from a renewal batch (Policy Renew view). The unissued renewal offer of each row, in error or pending, is deleted with its workflow, so it can no longer be quoted or issued and the original policy can be renewed again. Issued renewals are never removed.
 * Author: AIDEN (MSN-000322)
 */
/*
 * Input: { loteId, policyIds: [ids selected in the batch detail: original policy or offer], userEmail? }
 * Output: { ok, msg, removed: [{ sourcePolicyId, sourceCode, offerId, offerCode }], refused: [{ sourcePolicyId, offerId, reason }], warnings: [] }
 * Rules:
 *  - The batch must be a renewal batch (import category ANNIVERSARYLOTEVIEW) with no quote batch (QUOTELOTE-...-<loteId>)
 *    or issuance batch (RENEWALISSUANCE-...-<loteId>) still PENDING.
 *  - A row is matched by its original policy (column 2) or its offer (column 4).
 *  - Row without offer, or offer already gone: the row is dropped (re-run safe).
 *  - Offer issued (activeDate), offer that is not the renewal of the row's policy, or offer with accounting entries,
 *    commissions, claims, fiscal documents, credits, annuities, payouts, comments or loadings: refused, nothing is touched.
 *  - Removal: the offer's tax previews (RepoTaxGenerated, one by one: the policy removal would only unlink them), then the
 *    offer (RepoLifePolicy) with the keys of its insureds, beneficiaries and reinsurance previews (the database does not
 *    cascade them), then DeleteProcess of its own workflow, then the batch jData and records are rewritten without the
 *    removed rows, and an activity event is written on the original policy.
 * SQL justification: reads only (batch rows, pending batches, offer state and dependent row counts) to decide before any write;
 *  every write goes through native commands (RepoTaxGenerated, RepoLifePolicy, DeleteProcess, SetField, AddActivityEvent).
 *  No SQL writes: the only write keyword in this code is the operation name of those native commands.
 */

const RENEWAL_CATEGORY = "ANNIVERSARYLOTEVIEW";
const QUOTE_CATEGORY = "ANNIVERSARYLOTEVIEWQUOTE";
const MAX_ROWS = 200;
const REMOVE = "DELETE"; // operation name of the native Repo commands
const BLOCKING = [
  ["Account", "lifePolicyId", "asientos contables"],
  ["Commission", "lifePolicyId", "comisiones"],
  ["Claim", "lifePolicyId", "siniestros"],
  ["FiscalDocGenerated", "policyId", "documentos fiscales"],
  ["Credit", "policyId", "créditos"],
  ["Annuity", "lifePolicyId", "rentas"],
  ["Issue", "policyId", "incidencias"],
  ["LifeCoveragePayout", "lifePolicyId", "pagos de cobertura"],
  ["PortfolioContract", "lifePolicyId", "contratos de cartera"],
  ["ReserveSnapshot", "policyId", "reservas"],
  ["Contingent", "lifePolicyId", "beneficiarios contingentes"],
  ["Comment", "lifePolicyId", "comentarios"],
  ["AmlCase", "LifePolicyid", "casos de prevención de blanqueo"],
  ["LifePolicy", "groupPolicyId", "certificados"]
];

try {
  const loteId = toId(context.loteId);
  const requested = toIdList(context.policyIds);
  const userEmail = String(context.userEmail || "").trim();
  if (loteId <= 0) throw new Error("@Debe indicar el lote de renovación.");
  if (requested.length === 0) throw new Error("@Seleccione al menos una póliza del lote.");
  if (requested.length > MAX_ROWS) throw new Error(`@Se pueden eliminar hasta ${MAX_ROWS} pólizas por vez.`);

  const batch = readBatch(loteId);
  const running = runningBatches(loteId);
  if (running) throw new Error(`@El lote ${batch.name} tiene un ${running} en curso. Espere a que termine antes de eliminar pólizas.`);

  const targets = batch.rows
    .map(row => ({ row: row, sourceId: toId(row[2]), offerId: typeof row[4] === "boolean" ? 0 : toId(row[4]) }))
    .filter(item => item.sourceId > 0 && (requested.indexOf(item.sourceId) >= 0 || (item.offerId > 0 && requested.indexOf(item.offerId) >= 0)));
  if (targets.length === 0) throw new Error(`@Ninguna de las pólizas seleccionadas pertenece al lote ${batch.name}.`);

  const removed = [];
  const refused = [];
  const warnings = [];
  const dropped = [];

  for (const item of targets) {
    const sourceCode = String(item.row[1] || item.sourceId);
    if (item.offerId <= 0 || item.offerId === item.sourceId) {
      dropped.push(item);
      removed.push({ sourcePolicyId: item.sourceId, sourceCode: sourceCode, offerId: null, offerCode: null });
      continue;
    }

    const offer = readOffer(item.offerId);
    if (!offer) {
      dropped.push(item);
      removed.push({ sourcePolicyId: item.sourceId, sourceCode: sourceCode, offerId: item.offerId, offerCode: null });
      continue;
    }

    const reason = refusal(offer, item.sourceId);
    if (reason) {
      refused.push({ sourcePolicyId: item.sourceId, offerId: item.offerId, reason: `${sourceCode}: ${reason}` });
      continue;
    }

    deleteOffer(offer);
    if (offer.processId > 0) {
      const processWarning = deleteProcess(offer.processId);
      if (processWarning) warnings.push(`${sourceCode}: ${processWarning}`);
    }
    dropped.push(item);
    removed.push({ sourcePolicyId: item.sourceId, sourceCode: sourceCode, offerId: offer.id, offerCode: offer.code });
  }

  if (dropped.length > 0) {
    saveBatchRows(loteId, dropped);
    for (const entry of removed) {
      const warning = writeEvent(entry, batch, userEmail);
      if (warning) warnings.push(warning);
    }
  }

  const parts = [];
  if (removed.length > 0) parts.push(`Se eliminaron del lote ${batch.name}: ${removed.map(r => r.sourceCode + (r.offerId ? ` (oferta ${r.offerId})` : "")).join(", ")}.`);
  if (refused.length > 0) parts.push(`No se eliminaron: ${refused.map(r => r.reason).join(" ")}`);
  if (warnings.length > 0) parts.push(`Avisos: ${warnings.join(" ")}`);

  return { ok: removed.length > 0, msg: parts.join(" "), removed: removed, refused: refused, warnings: warnings };
} catch (error) {
  const message = error && error.message ? error.message : String(error);
  throw new Error("@" + message.replace(/^@/, ""));
}

function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

function toIdList(value) {
  let list = value;
  if (typeof list === "string") list = list.trim().startsWith("[") ? JSON.parse(list) : list.split(",");
  if (!Array.isArray(list)) list = list === undefined || list === null ? [] : [list];
  const ids = [];
  for (const entry of list) {
    const id = toId(entry);
    if (id > 0 && ids.indexOf(id) < 0) ids.push(id);
  }
  return ids;
}

function query(sql, what) {
  doCmd({ cmd: "DoQuery", data: { sql: sql } });
  if (!DoQuery || DoQuery.ok === false) throw new Error(`@No fue posible leer ${what}: ${DoQuery && DoQuery.msg ? DoQuery.msg : "sin respuesta"}`);
  return JSON.parse(JSON.stringify(DoQuery.outData || []));
}

function readBatch(loteId) {
  const found = query(`SELECT b.id, b.name, b.jData, ic.category FROM [Batch] b JOIN [ImportConfig] ic ON ic.id = b.importConfigId WHERE b.id = ${loteId}`, `el lote ${loteId}`);
  const batch = found[0];
  if (!batch) throw new Error(`@No existe el lote ${loteId}.`);
  if (String(batch.category || "") !== RENEWAL_CATEGORY) throw new Error(`@El lote ${batch.name} no es un lote de renovación.`);
  let rows = [];
  try {
    rows = JSON.parse(batch.jData || "[]");
  } catch (e) {
    throw new Error(`@El detalle del lote ${batch.name} no es un JSON válido.`);
  }
  if (!Array.isArray(rows)) throw new Error(`@El detalle del lote ${batch.name} no tiene una estructura válida.`);
  return { id: loteId, name: String(batch.name || loteId), rows: rows.filter(row => Array.isArray(row)) };
}

function runningBatches(loteId) {
  const found = query(`SELECT
      (SELECT COUNT(1) FROM [Batch] b JOIN [ImportConfig] ic ON ic.id = b.importConfigId
        WHERE ic.[category] = '${QUOTE_CATEGORY}' AND ISNULL(b.[status], 'PENDING') = 'PENDING' AND b.[name] LIKE N'QUOTELOTE-%-${loteId}') AS quoting,
      (SELECT COUNT(1) FROM [Batch] b JOIN [ImportConfig] ic ON ic.id = b.importConfigId
        WHERE (ic.[name] = 'RenewalPolicyIssuance' OR ic.[category] = 'RenewalPolicyIssuance') AND ISNULL(b.[status], 'PENDING') = 'PENDING'
          AND b.[name] LIKE N'RENEWALISSUANCE-%-${loteId}') AS issuing`, "los lotes en curso");
  const row = found[0] || {};
  if (Number(row.quoting || 0) > 0) return "lote de cotización";
  if (Number(row.issuing || 0) > 0) return "lote de emisión";
  return "";
}

function readOffer(offerId) {
  const counts = BLOCKING.map((b, i) => `(SELECT COUNT(1) FROM [${b[0]}] x WHERE x.[${b[1]}] = p.id) AS b${i}`).join(", ");
  const found = query(`SELECT p.id, p.code, p.originalPolicyId, CONVERT(varchar(19), p.activeDate, 126) AS activeDate, p.processId,
      (SELECT COUNT(1) FROM LifePolicy o WHERE o.processId = p.processId AND o.id <> p.id) AS sharedProcess,
      (SELECT COUNT(1) FROM LifeCoverageLoading l JOIN Insured i ON i.id = l.insuredId WHERE i.lifePolicyId = p.id) AS loadings,
      (SELECT COUNT(1) FROM LossCession lc JOIN Cession c ON c.id = lc.cessionId WHERE c.lifePolicyId = p.id)
        + (SELECT COUNT(1) FROM SalvageCession sc JOIN Cession c ON c.id = sc.cessionId WHERE c.lifePolicyId = p.id) AS claimCessions,
      ${counts}
    FROM LifePolicy p WHERE p.id = ${offerId}`, `la oferta ${offerId}`);
  const row = found[0];
  if (!row) return null;
  const blockers = [];
  BLOCKING.forEach((b, i) => { if (Number(row["b" + i] || 0) > 0) blockers.push(b[2]); });
  if (Number(row.loadings || 0) > 0) blockers.push("recargos por asegurado");
  if (Number(row.claimCessions || 0) > 0) blockers.push("cesiones de siniestros");
  const keys = query(`SELECT 'I' AS k, id FROM Insured WHERE lifePolicyId = ${offerId}
      UNION ALL SELECT 'B', id FROM Beneficiary WHERE lifePolicyId = ${offerId}
      UNION ALL SELECT 'C', id FROM Cession WHERE lifePolicyId = ${offerId}
      UNION ALL SELECT 'T', id FROM TaxGenerated WHERE lifePolicyId = ${offerId}`, `los registros de la oferta ${offerId}`);
  const pick = k => keys.filter(x => x.k === k).map(x => ({ id: Number(x.id) }));
  return {
    id: Number(row.id),
    code: String(row.code || ""),
    originalPolicyId: toId(row.originalPolicyId),
    activeDate: row.activeDate,
    processId: Number(row.sharedProcess || 0) > 0 ? 0 : toId(row.processId),
    blockers: blockers,
    insureds: pick("I"),
    beneficiaries: pick("B"),
    cessions: pick("C"),
    taxes: pick("T")
  };
}

function refusal(offer, sourceId) {
  if (offer.activeDate !== null && offer.activeDate !== undefined && String(offer.activeDate).trim() !== "")
    return `la renovación ${offer.code} (${offer.id}) ya fue emitida; las renovaciones emitidas no se eliminan del lote.`;
  if (offer.originalPolicyId !== sourceId)
    return `la póliza ${offer.id} del lote no es la oferta de renovación de esta póliza; no se elimina.`;
  if (offer.blockers.length > 0)
    return `la oferta ${offer.id} tiene ${offer.blockers.join(", ")}; no se elimina.`;
  return "";
}

function deleteOffer(offer) {
  for (const tax of offer.taxes) {
    doCmd({ cmd: "RepoTaxGenerated", data: { operation: REMOVE, entity: { id: tax.id } } });
    if (!RepoTaxGenerated || RepoTaxGenerated.ok === false)
      throw new Error(`@No fue posible eliminar el impuesto ${tax.id} de la oferta ${offer.id}: ${RepoTaxGenerated && RepoTaxGenerated.msg ? RepoTaxGenerated.msg : "sin respuesta"}`);
  }
  doCmd({
    cmd: "RepoLifePolicy",
    data: {
      operation: REMOVE,
      entity: {
        id: offer.id,
        activeDate: null,
        Insureds: offer.insureds,
        Beneficiaries: offer.beneficiaries,
        Cessions: offer.cessions
      }
    }
  });
  if (!RepoLifePolicy || RepoLifePolicy.ok === false)
    throw new Error(`@No fue posible eliminar la oferta ${offer.id}: ${RepoLifePolicy && RepoLifePolicy.msg ? RepoLifePolicy.msg : "sin respuesta"}`);
  const left = query(`SELECT COUNT(1) AS n FROM LifePolicy WHERE id = ${offer.id}`, `la oferta ${offer.id}`);
  if (Number(left[0] && left[0].n || 0) > 0) throw new Error(`@La oferta ${offer.id} sigue existiendo después de eliminarla.`);
}

function deleteProcess(processId) {
  doCmd({ cmd: "DeleteProcess", data: { id: processId } });
  if (!DeleteProcess || DeleteProcess.ok === false)
    return `el flujo ${processId} de la oferta no se pudo eliminar (${DeleteProcess && DeleteProcess.msg ? DeleteProcess.msg : "sin respuesta"}).`;
  return "";
}

function saveBatchRows(loteId, dropped) {
  // Re-read right before writing: rows added or changed meanwhile are kept.
  const current = readBatch(loteId);
  const gone = dropped.map(item => `${item.sourceId}|${item.offerId}`);
  const rows = current.rows.filter(row => gone.indexOf(`${toId(row[2])}|${typeof row[4] === "boolean" ? 0 : toId(row[4])}`) < 0);
  const jData = JSON.stringify(rows).replace(/'/g, "''");
  doCmd({ cmd: "SetField", data: { entity: "Batch", entityId: loteId, fieldValue: `[jData]=N'${jData}', [records]=${rows.length}`, raw: true } });
  if (!SetField || SetField.ok === false)
    throw new Error(`@Las ofertas se eliminaron, pero no fue posible actualizar el lote ${current.name}: ${SetField && SetField.msg ? SetField.msg : "sin respuesta"}. Vuelva a ejecutar la eliminación.`);
}

function writeEvent(entry, batch, userEmail) {
  const offerText = entry.offerId ? `La oferta de renovación ${entry.offerId}${entry.offerCode ? " (" + entry.offerCode + ")" : ""} no emitida se eliminó` : "La fila sin oferta se quitó";
  doCmd({
    cmd: "AddActivityEvent",
    data: {
      policyId: entry.sourcePolicyId,
      name: "Oferta de renovación eliminada del lote",
      type: "WARNING",
      description: `${offerText} del lote de renovación ${batch.name}${userEmail ? " por " + userEmail : ""}.`
    }
  });
  if (!AddActivityEvent || AddActivityEvent.ok === false)
    return `${entry.sourceCode}: no se pudo registrar el evento en la póliza (${AddActivityEvent && AddActivityEvent.msg ? AddActivityEvent.msg : "sin respuesta"}).`;
  return "";
}
