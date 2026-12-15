//block
//noreplace
/**
 * @chain    cmdImportClaimMassiveGeneric
 * @category MASIVO
 * @purpose  Operación por fila del import «Carga Masiva Reclamos Genérico». No hay validación previa: la fila se
 *           valida completa y, si es correcta, se crea el reclamo (sin reservas) con el mismo payload que la vista 48
 *           InformaciónResumenDelReclamo y, por cada cobertura marcada en cober15/cober39, su objeto afectado (vehículo
 *           asegurado de la póliza). Una fila con errores se rechaza con TODOS sus motivos (también los mensajes del
 *           sistema al crear el reclamo).
 *           - Póliza: Id Poliza = código de la póliza; si el código tiene varias versiones, la vigente a la fecha del
 *             siniestro. Contacto del reclamo = contratante (o primer asegurado), como la vista.
 *           - Causa = evento asegurado (código o descripción), validado contra InsuredEventCatalog y la tabla
 *             SysInsuredEventsPerCoverage del producto; la razón del evento y el claimType (mode) salen del evento.
 *           - Ocurrencia: sólo fecha (DD/MM/AAAA, AAAA-MM-DD, … o número de Excel) + Hora opcional (08:00 a. m. por
 *             defecto), en la hora local del ambiente (Main.timeOffset) guardada como instante UTC, como la vista.
 *           - Catálogos por código o descripción: estado, sucursal, ramo, evento, ajustador, país,
 *             provincia y ciudad.
 * @context  { row:{fSiniestro, hora, fNotificacion, statSin, usuario, edadConductor, lugar, descripcionSiniestro,
 *           culpabilidad, responsable, cdgocaus, cdgosucu, cdgoramo, numepoli, idPoliza, ajustador, observaciones,
 *           cdgoPais, cdgociu1, cdgoest1, cober15, cober39}, batchId, simulate? }
 *           simulate:true valida la fila y devuelve el reclamo que se crearía, sin grabar nada.
 * @mission  MSN-000088 (globaluat) — 2026-10-21. Base: cmdImportClaimMassive (MSN-000047) y la cadena 851.
 * @mission  MSN-000135 (globaluat) — 2026-11-03: referencia del lote en el reclamo. El campo oculto loteCargaMasiva de
 *           «Detalle del Siniestro» (formulario 371) guarda {loteId, fila, importacionId, importacion}: fila = posición del
 *           registro en el lote (la numeración de «Ver detalles» de la vista 63). Usa batchId, configId y configName del
 *           contexto que arma DoBatch; sin lote (ExeChain directo) no hay referencia. La vista 63 lo lee con cmdListBatchClaims.
 * @mission  MSN-000142 rev.2 (globaluat) — 2026-11-05: usuario que lanzó la carga. La cola de DoBatch corre la fila
 *           como SUPERVISOR; al terminar, lo que la fila creó pasa al usuario que ejecutó el lote (extra.user o Batch.user),
 *           como en la renovación (cmdRenewalPolicyIssuance): ver lcuRestoreUser al final.
 * @mission  MSN-000146 (globaluat) — 2026-11-05: la columna usuario se llama «Reclamante» (antes «Usuario») y es obligatoria:
 *           Afectado, Asegurado o Tercera Persona, el selector «Reclamante» de la vista 48 (tipoReclamante de «Detalle del
 *           Siniestro»). Una fila sin valor, o con otro valor, se rechaza.
 * @mission  MSN-000024 (globaluat) — 2026-12-15: la sucursal (cdgosucu) ya no se compara con la de la póliza (no hay relación
 *           entre ellas); sólo se valida que exista en el catálogo de sucursales y se guarda en jMap.cargaMasiva.
 * @mission  MSN-000024 (globaluat) — 2026-12-15: objetos afectados. Por cada cobertura marcada en cober15/cober39 el reclamo
 *           nace con el objeto afectado que configura CustomClaimAffectedObjectConfig (misma regla que la vista 48) en
 *           jCustomForms.ObjetosAfectados. El vehículo asegurado (frmOAAutomovilAsegurado) se llena desde la póliza como
 *           lo hace ese formulario en el reclamo: vehículo DTAUT (el primero si hay varios) y asegurado principal. Sin
 *           coberturas marcadas no se crea objeto; una cobertura sin regla, u otro formulario, tampoco (lo dice el mensaje).
 */

const TAG = "Reclamo";
const IMPORT_NAME = "Carga Masiva Reclamos Genérico";
const DEFAULT_COUNTRY = "591";
const DEFAULT_OFFSET = -5;
const DEFAULT_STAGE = { code: "1", name: "NOTIFICADO" };
const DEFAULT_HOUR = 8;
const MOTOR_LOB = "6";
const DESGRAVAMEN_LOB = "20";
const DESGRAVAMEN_PRODUCT = "vid-desemp";
const DETAIL_SECTION = "Detalle del Siniestro";
const EXTRA_SECTION = "InformacionResumenDelReclamo";
const BATCH_FIELD = "loteCargaMasiva";
const CLAIMANT_TYPES = ["Afectado", "Asegurado", "Tercera Persona"];
const AFFECTED_SECTION = "ObjetosAfectados";
const AFFECTED_TABLE = "CustomClaimAffectedObjectConfig";
const VEHICLE_AFFECTED_FORM = "frmOAAutomovilAsegurado";
const VEHICLE_OBJECT_CODE = "DTAUT";
const VEHICLE_OBJECT_FORM_ID = 655;
const VEHICLE_FROM_OBJECT = ["cmbtipo", "cmbUsoAuto", "cmbMarca", "cmbModelo", "tbplaca", "tbVIN", "txtAnioAuto",
  "txtColorAuto", "tbseriemotor", "tbseriechasis", "tbextras"];
const formCache = {};   // GetForms por id (antes del bloque principal: una const declarada después no existe al llamarse)
const FIELDS = ["fSiniestro", "hora", "fNotificacion", "statSin", "usuario", "edadConductor", "lugar",
  "descripcionSiniestro", "culpabilidad", "responsable", "cdgocaus", "cdgosucu", "cdgoramo", "numepoli",
  "idPoliza", "ajustador", "observaciones", "cdgoPais", "cdgociu1", "cdgoest1", "cober15", "cober39"];
const LABELS = {
  fSiniestro: "Fecha del siniestro", hora: "Hora del siniestro", fNotificacion: "Fecha de notificación",
  statSin: "Estado del siniestro", usuario: "Reclamante", edadConductor: "Edad del conductor",
  lugar: "Lugar del siniestro", descripcionSiniestro: "Descripción del siniestro", culpabilidad: "Indicador de culpabilidad",
  responsable: "Responsable del siniestro", cdgocaus: "Código de causa (evento asegurado)", cdgosucu: "Código de sucursal",
  cdgoramo: "Código de ramo", numepoli: "Número de póliza", idPoliza: "Id Poliza", ajustador: "Ajustador",
  observaciones: "Observaciones", cdgoPais: "Código de país", cdgociu1: "Código de ciudad",
  cdgoest1: "Código de provincia o estado", cober15: "Valor auxiliar de cobertura 15", cober39: "Valor auxiliar de cobertura 39"
};
const COVERAGE_FIELDS = [{ field: "cober15", code: "15" }, { field: "cober39", code: "39" }];

const args = typeof context === "string" ? JSON.parse(context || "{}") : (context || {});
const errors = [];

try {
  const raw = args.row || {};
  const r = {};
  FIELDS.forEach(f => { r[f] = (raw[f] === null || raw[f] === undefined) ? "" : String(raw[f]).trim(); });

  // Una fila de encabezado que llegue como dato no es un reclamo.
  if (["FSINIESTRO", "FECHA DEL SINIESTRO"].indexOf(norm(r.fSiniestro)) !== -1 || ["IDPOLIZA", "ID POLIZA"].indexOf(norm(r.idPoliza)) !== -1) {
    return { ok: true, msg: "Encabezado omitido." };
  }

  const offset = timeOffset();
  const now = Date.now();
  const today = localDay(now, offset);

  // 1. Fechas: ocurrencia (sólo fecha + hora opcional) y notificación
  const occurrence = parseOccurrence(r.fSiniestro, r.hora, offset);
  const notificationDate = required(r.fNotificacion, LABELS.fNotificacion) ? parseDate(r.fNotificacion, LABELS.fNotificacion) : null;
  if (occurrence && occurrence.date > today) errors.push(`${LABELS.fSiniestro} ${show(occurrence.date)} no puede ser posterior a hoy (${show(today)}).`);
  else if (occurrence && occurrence.ms > now) errors.push(`${LABELS.fSiniestro} ${show(occurrence.date)} ${occurrence.hhmm} es posterior a la hora actual.`);
  if (notificationDate && notificationDate > today) errors.push(`${LABELS.fNotificacion} ${show(notificationDate)} no puede ser posterior a hoy (${show(today)}).`);
  if (occurrence && notificationDate && notificationDate < occurrence.date) errors.push(`${LABELS.fNotificacion} ${show(notificationDate)} no puede ser anterior a la ${LABELS.fSiniestro.toLowerCase()} ${show(occurrence.date)}.`);

  // 2. Póliza por su código (Id Poliza): la versión vigente a la fecha del siniestro
  const policy = findPolicy(r.idPoliza, occurrence);

  // 3. Catálogos (código o descripción)
  const stage = r.statSin
    ? pick(query("SELECT code, name FROM ClaimStage WHERE ISNULL(disabled,0)=0"), r.statSin, LABELS.statSin, "estado de reclamo")
    : DEFAULT_STAGE;
  // MSN-000024: la sucursal del archivo no tiene relación con la de la póliza; sólo se valida que exista en el catálogo.
  if (r.cdgosucu) pick(query("SELECT code, name FROM Branch"), r.cdgosucu, LABELS.cdgosucu, "sucursal");
  if (policy && r.cdgoramo) {
    const lobs = query("SELECT code, name FROM Lob").map(x => ({ code: x.code, name: x.name, alias: String(x.name || "").replace(/^\s*\d+\s*-\s*/, "") }));
    const lob = pick(lobs, r.cdgoramo, LABELS.cdgoramo, "ramo");
    if (lob && codeKey(lob.code) !== codeKey(policy.lob)) errors.push(`${LABELS.cdgoramo} ${r.cdgoramo} no corresponde al ramo de la póliza ${policy.code} (${policy.lob}).`);
  }
  const event = policy && required(r.cdgocaus, LABELS.cdgocaus) ? resolveEvent(r.cdgocaus, policy.productCode) : null;
  const adjuster = r.ajustador ? findAdjuster(r.ajustador) : null;
  const claimantType = findClaimantType(r.usuario);
  const geo = resolveGeo(r.cdgoPais, r.cdgoest1, r.cdgociu1);

  // 4. Datos de auto de la información adicional (la vista sólo los permite en ramo 6)
  const guilty = r.culpabilidad ? yesNo(r.culpabilidad, LABELS.culpabilidad) : false;
  const responsible = r.responsable ? findResponsible(r.responsable) : null;
  const driverAge = r.edadConductor ? age(r.edadConductor) : "";
  if (policy && String(policy.lob).trim() !== MOTOR_LOB && (guilty || responsible || driverAge)) {
    errors.push(`${LABELS.culpabilidad}, ${LABELS.responsable} y ${LABELS.edadConductor} sólo aplican a pólizas de ramo ${MOTOR_LOB} (Automóvil); la póliza ${policy.code} es de ramo ${policy.lob}.`);
  }

  // 5. Coberturas elegibles: todas las de la póliza (como la vista) o sólo las de cober15/cober39 con valor
  const coverages = policy ? eligibleCoverages(policy, r) : [];
  // 5b. Objetos afectados de las coberturas marcadas, según CustomClaimAffectedObjectConfig (MSN-000024)
  const affected = policy && coverages.marked ? affectedObjects(policy, coverages) : { instances: [], text: "" };

  // 6. Desgravamen: una póliza no puede tener otro reclamo del mismo asegurado
  //    en cualquiera de las mismas coberturas. Esta regla sólo aplica a vid-desemp.
  if (policy && isDesgravamen(policy) && coverages.length && errors.length === 0) {
    checkDesgravamenDuplicates(policy, coverages);
  }

  // 7. Numeración: sin el contador de Main.claimCode el sistema guardaría el reclamo SIN número.
  if (policy) checkClaimCounters(policy.productCode);

  if (errors.length) fail(errors.join(" | "));

  // 8. Formularios del reclamo, como los guarda la vista 48
  const values = {
    ajustadorName: adjuster ? adjuster.name : "",
    ajustadorEmail: adjuster ? (adjuster.email || "") : "",
    hiddenAjustador: adjuster ? String(adjuster.id) : "",
    descripcion: r.observaciones,
    tipoReclamante: claimantType,
    culpable: guilty,
    asegurador: responsible === "asegurador",
    pagador: responsible === "pagador",
    otro: responsible === "otro",
    edadConductor: driverAge,
    cmbProvincia: geo.state ? String(geo.state.code) : "",
    cmbMunicipio: geo.city ? String(geo.city.code) : "",
    lugar: r.lugar,
    loteCargaMasiva: batchReference()
  };
  const jCustomForms = withBatchField(buildCustomForms(values, affected.instances), values.loteCargaMasiva);

  // 9. Reclamo (mismo payload que la vista 48 al crear)
  const notification = notificationDate === occurrence.date ? occurrence.iso : utcIso(notificationDate, 0, 0, offset);
  const claimerId = Number(policy.claimerId);
  const entity = {
    lifePolicyId: Number(policy.id),
    claimerId: claimerId,
    nameOfPatient: String(claimerId),
    eventReason: event.reason.code,
    InsuredEvent: event.insured,
    elegibleCoverages: coverages.map(c => Number(c.id)).join(","),
    claimType: event.insured.mode,
    stageCode: String(stage.code),
    occurrence: occurrence.iso,
    notification: notification,
    created: notification,
    id: 0,
    description: r.descripcionSiniestro,
    jCustomForms: jCustomForms,
    contactId: claimerId,
    jMap: JSON.stringify({ cargaMasiva: {
      importacion: IMPORT_NAME, batchId: args.batchId || null, idPoliza: r.idPoliza, numepoli: r.numepoli,
      cdgosucu: r.cdgosucu, cdgoramo: r.cdgoramo, usuario: r.usuario, cdgoPais: geo.country ? String(geo.country.code) : "",
      cober15: r.cober15, cober39: r.cober39
    } })
  };
  const summary = `póliza ${policy.code} (id ${policy.id}), evento ${event.insured.code} ${event.insured.name}, razón ${event.reason.code}, tipo ${event.insured.mode}, estado ${stage.code} ${stage.name}, ocurrencia ${show(occurrence.date)} ${occurrence.hhmm}${affected.text}`;
  if (args.simulate === true) return { ok: true, msg: `Fila válida (simulación, no se grabó): ${summary}.`, entity: entity };

  doCmd({ cmd: "RepoClaim", data: { operation: "ADD", entity: entity } });
  if (!RepoClaim.ok) {
    const addMsg = translate(RepoClaim.msg);
    const partial = findClaim(policy.id, occurrence.stamp16, event.insured.code);
    if (partial) fail(`El reclamo quedó creado con id ${partial.id}${partial.code ? " (" + partial.code + ")" : ""} pero el sistema informó un error: ${addMsg}. Revíselo antes de volver a cargar la fila.`);
    fail(`El sistema no creó el reclamo: ${addMsg}`);
  }
  const created = firstRow(RepoClaim.outData) || {};
  const claimId = created.id;
  const claimCode = created.code || claimId;
  const lcuNote = lcuRestoreUser("Claim", claimId);
  return { ok: true, msg: `Reclamo ${claimCode} creado (id ${claimId}): ${summary}.${lcuNote}`, claimId: claimId, code: claimCode };

} catch (error) {
  const reason = error && error.message ? error.message : String(error);
  throw new Error(`@${TAG}: ${reason.replace(/^@/, "")}`);
}

// ---------------------------------------------------------------- helpers

function fail(message) { throw new Error(message); }

function required(value, label) {
  if (value) return true;
  errors.push(`El campo ${label} es obligatorio.`);
  return false;
}

function sql(value) { return String(value).replace(/'/g, "''"); }

function query(text) {
  doCmd({ cmd: "DoQuery", data: { sql: text } });
  if (!DoQuery.ok) fail(`Consulta fallida: ${DoQuery.msg}`);
  return JSON.parse(JSON.stringify(DoQuery.outData || []));
}

function firstRow(data) {
  if (!data) return null;
  if (typeof data.length === "number") return data.length ? JSON.parse(JSON.stringify(data[0])) : null;
  return JSON.parse(JSON.stringify(data));
}

function norm(value) {
  const map = { "Á": "A", "É": "E", "Í": "I", "Ó": "O", "Ú": "U", "Ü": "U", "Ñ": "N" };
  return String(value === null || value === undefined ? "" : value).trim().toUpperCase()
    .replace(/[ÁÉÍÓÚÜÑ]/g, c => map[c]).replace(/\s+/g, " ");
}

// Código numérico sin ceros a la izquierda (la sucursal «001» del banco es la 1).
function codeKey(value) {
  const text = norm(value);
  return /^\d+$/.test(text) ? String(Number(text)) : text;
}

function idKey(value) { return String(value === null || value === undefined ? "" : value).replace(/[\s\-.]/g, "").toUpperCase(); }

// Busca por código y, si no, por descripción (sin distinguir mayúsculas, tildes ni espacios de relleno).
function pick(rows, value, label, what) {
  const key = codeKey(value);
  let found = rows.filter(x => codeKey(x.code) === key);
  if (!found.length) found = rows.filter(x => norm(x.name) === norm(value) || (x.alias && norm(x.alias) === norm(value)));
  if (found.length === 1) return found[0];
  if (found.length > 1) errors.push(`${label} '${value}' es ambiguo: coincide con ${found.length} registros de ${what} (${found.map(x => x.code).join(", ")}). Use el código.`);
  else errors.push(`${label} '${value}' no existe como ${what} (ni por código ni por descripción).`);
  return null;
}

function show(day) { return day ? `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}` : ""; }

function pad(n) { const t = String(n); return t.length < 2 ? "0" + t : t; }

// Zona del negocio: Main.timeOffset (horas respecto de UTC; Panamá = -5).
function timeOffset() {
  doCmd({ cmd: "GetConfig", data: { path: "$.Main.timeOffset" } });
  const value = GetConfig.ok ? Number(GetConfig.outData) : NaN;
  return Number.isFinite(value) && Math.abs(value) <= 14 ? value : DEFAULT_OFFSET;
}

function localDay(ms, offset) { return new Date(ms + offset * 3600000).toISOString().slice(0, 10); }

// Día + hora local del negocio → instante UTC (lo mismo que hace la vista con la hora del navegador).
function utcIso(day, hour, minute, offset) {
  const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7)), d = Number(day.slice(8, 10));
  return new Date(Date.UTC(y, m - 1, d, hour, minute, 0) - offset * 3600000).toISOString();
}

// Fechas: DD/MM/AAAA (también con - o .), D/M/AA, AAAA-MM-DD, AAAA/MM/DD o número de serie de Excel.
// Sólo se toma la fecha: una hora pegada a la fecha se ignora (la hora va en su propia columna).
function parseDate(value, label) {
  const text = String(value).trim();
  let y, m, d, match;
  if ((match = text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})(?:[ T].*)?$/))) { d = +match[1]; m = +match[2]; y = +match[3]; }
  else if ((match = text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2})(?:[ T].*)?$/))) { d = +match[1]; m = +match[2]; y = 2000 + Number(match[3]); }
  else if ((match = text.match(/^(\d{4})[\-\/.](\d{1,2})[\-\/.](\d{1,2})(?:[ T].*)?$/))) { y = +match[1]; m = +match[2]; d = +match[3]; }
  else if (/^\d{5}(\.\d+)?$/.test(text)) {
    const serial = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(text)) * 86400000);
    y = serial.getUTCFullYear(); m = serial.getUTCMonth() + 1; d = serial.getUTCDate();
  } else { errors.push(`${label} '${text}' no tiene un formato de fecha válido (DD/MM/AAAA o AAAA-MM-DD).`); return null; }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) { errors.push(`${label} '${text}' no es una fecha válida.`); return null; }
  return `${y}-${pad(m)}-${pad(d)}`;
}

// Hora (opcional): HH:mm 24 h, h:mm am/pm (también «a. m.»), HHmm, «8» / «8 am» o fracción de día de Excel. Vacía = 08:00.
function parseHour(value) {
  if (!value) return { hour: DEFAULT_HOUR, minute: 0 };
  let text = String(value).trim().toLowerCase().replace(/\s+/g, " ")
    .replace(/a\.?\s?m\.?$/, "am").replace(/p\.?\s?m\.?$/, "pm");
  const inline = text.match(/(\d{1,2}:\d{2})(?::\d{2}(?:\.\d+)?)?\s*(am|pm)?$/);
  if (/[ T]/.test(text) && inline) text = inline[1] + (inline[2] ? " " + inline[2] : "");
  let hour, minute, match;
  if (/^0?\.\d+$/.test(text)) {
    const mins = Math.round(Number(text) * 1440) % 1440;
    hour = Math.floor(mins / 60); minute = mins % 60;
  } else if ((match = text.match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(am|pm)?$/)) || (match = text.match(/^(\d{1,2})(\d{2})\s*(am|pm)?$/)) || (match = text.match(/^(\d{1,2})()\s*(am|pm)?$/))) {
    hour = Number(match[1]); minute = Number(match[2] || 0);
    if (match[3]) {
      if (hour < 1 || hour > 12) { errors.push(`${LABELS.hora} '${value}' no es válida.`); return null; }
      hour = match[3] === "pm" ? (hour % 12) + 12 : hour % 12;
    }
  } else { errors.push(`${LABELS.hora} '${value}' no tiene un formato válido (HH:mm, por ejemplo 08:00 o 2:30 pm).`); return null; }
  if (hour > 23 || minute > 59) { errors.push(`${LABELS.hora} '${value}' no es válida.`); return null; }
  return { hour: hour, minute: minute };
}

function parseOccurrence(dateText, hourText, offset) {
  const day = required(dateText, LABELS.fSiniestro) ? parseDate(dateText, LABELS.fSiniestro) : null;
  const time = parseHour(hourText);
  if (!day || !time) return null;
  const iso = utcIso(day, time.hour, time.minute, offset);
  return { date: day, hhmm: `${pad(time.hour)}:${pad(time.minute)}`, iso: iso, ms: Date.parse(iso), stamp16: iso.slice(0, 16) };
}

// Póliza por código (Id Poliza). Con varias versiones del mismo código, la que cubre la fecha del siniestro.
function findPolicy(codeText, occurrence) {
  if (!required(codeText, LABELS.idPoliza)) return null;
  const cols = "id, code, lob, productCode, branchCode, active, holderId, inactiveReason, policyVersion, " +
    "CONVERT(varchar(19), start, 126) startText, CONVERT(varchar(19), [end], 126) endText";
  const rows = query(`SELECT ${cols} FROM LifePolicy WHERE code=N'${sql(codeText)}' ORDER BY id`);
  if (!rows.length) { errors.push(`${LABELS.idPoliza} '${codeText}' no existe como código de póliza.`); return null; }
  const covers = p => {
    if (!occurrence) return true;
    const start = p.startText ? Date.parse(p.startText + "Z") : NaN;
    const end = p.endText ? Date.parse(p.endText + "Z") : NaN;
    return (!Number.isFinite(start) || start <= occurrence.ms) && (!Number.isFinite(end) || occurrence.ms < end);
  };
  const period = p => `${show(String(p.startText || "").slice(0, 10))} al ${show(String(p.endText || "").slice(0, 10))}`;
  let policy = null;
  if (rows.length === 1) {
    policy = rows[0];
    if (!covers(policy)) { errors.push(`La ${LABELS.fSiniestro.toLowerCase()} ${show(occurrence.date)} está fuera de la vigencia de la póliza ${policy.code} (${period(policy)}).`); return null; }
  } else {
    let candidates = rows.filter(covers);
    if (candidates.length > 1) {
      const active = candidates.filter(p => p.active === true || p.active === 1);
      if (active.length) candidates = active;
    }
    if (candidates.length === 1) policy = candidates[0];
    else if (!candidates.length) { errors.push(`Ninguna versión de la póliza ${codeText} cubre la ${LABELS.fSiniestro.toLowerCase()} ${show(occurrence.date)} (versiones: ${rows.map(p => "id " + p.id + " del " + period(p)).join("; ")}).`); return null; }
    else { errors.push(`${LABELS.idPoliza} '${codeText}' tiene ${candidates.length} versiones vigentes a la fecha del siniestro (ids ${candidates.map(p => p.id).join(", ")}); no se puede elegir una.`); return null; }
  }
  if (!(policy.active === true || policy.active === 1)) errors.push(`La póliza ${policy.code} (id ${policy.id}) no está vigente${policy.inactiveReason ? ": " + policy.inactiveReason : ""}.`);
  let claimerId = Number(policy.holderId) || 0;
  if (!claimerId) {
    const insured = query(`SELECT TOP 1 contactId FROM Insured WHERE lifePolicyId=${Number(policy.id)} AND contactId IS NOT NULL ORDER BY id`);
    claimerId = insured.length ? Number(insured[0].contactId) : 0;
  }
  if (!claimerId) { errors.push(`La póliza ${policy.code} no tiene contratante ni asegurado para usar como reclamante.`); return null; }
  policy.claimerId = claimerId;
  return policy;
}

function yesNo(value, label) {
  const key = norm(value);
  if (["1", "S", "SI", "Y", "YES", "X", "TRUE", "VERDADERO", "CULPABLE"].indexOf(key) !== -1) return true;
  if (["0", "N", "NO", "FALSE", "FALSO", "NO CULPABLE"].indexOf(key) !== -1) return false;
  errors.push(`${label} '${value}' debe ser 1 (culpable) o 0 (no culpable).`);
  return false;
}

function findResponsible(value) {
  const options = { A: "asegurador", ASEGURADOR: "asegurador", ASEGURADO: "asegurador", P: "pagador", PAGADOR: "pagador", O: "otro", OTRO: "otro", TERCERO: "otro" };
  const hit = options[norm(value)];
  if (hit) return hit;
  errors.push(`${LABELS.responsable} '${value}' debe ser Asegurador (A), Pagador (P) u Otro (O).`);
  return null;
}

function age(value) {
  const text = String(value).trim();
  if (text === "0") return "";
  if (!/^\d{1,3}$/.test(text) || Number(text) < 14 || Number(text) > 110) { errors.push(`${LABELS.edadConductor} '${value}' no es una edad válida (14 a 110).`); return ""; }
  return String(Number(text));
}

// «Reclamante» de la vista 48 (tipoReclamante de «Detalle del Siniestro»): Afectado, Asegurado o Tercera Persona.
function findClaimantType(value) {
  if (!value) { errors.push(`${LABELS.usuario} es obligatorio: Afectado, Asegurado o Tercera Persona.`); return ""; }
  const key = norm(value);
  const hit = CLAIMANT_TYPES.find(t => norm(t) === key) || (key === "TERCERO" ? "Tercera Persona" : null);
  if (hit) return hit;
  errors.push(`${LABELS.usuario} '${value}' debe ser Afectado, Asegurado o Tercera Persona.`);
  return "";
}

// Ajustador: contacto con rol ADJ, por código (id), identificación (cédula / documento), nombre o correo.
function findAdjuster(value) {
  const rows = query("SELECT c.id, CASE WHEN c.isPerson = 0 THEN c.surname2 ELSE c.name + ' ' + c.surname1 END name, c.email, c.cnp, c.nationalId, c.passport FROM Contact c WHERE EXISTS (SELECT 1 FROM ContactRole r WHERE r.contactId = c.id AND r.role = 'ADJ')");
  const key = norm(value), doc = idKey(value);
  let found = /^\d+$/.test(key) ? rows.filter(x => String(x.id) === key) : [];
  if (!found.length && doc) found = rows.filter(x => [x.cnp, x.nationalId, x.passport].some(v => v && idKey(v) === doc));
  if (!found.length) found = rows.filter(x => norm(x.name) === key || norm(x.email) === key);
  if (found.length === 1) return found[0];
  errors.push(found.length > 1
    ? `${LABELS.ajustador} '${value}' es ambiguo (contactos ${found.map(x => x.id).join(", ")}); use el código del contacto.`
    : `${LABELS.ajustador} '${value}' no es un contacto con rol de ajustador (ni por código, ni por identificación, ni por nombre).`);
  return null;
}

// La causa es el evento asegurado; la razón sale de la tabla SysInsuredEventsPerCoverage del producto (como la vista).
function resolveEvent(value, productCode) {
  const reasons = query("SELECT code, name, ISNULL(disabled,0) disabled FROM EventReasonCatalog");
  const events = query("SELECT code, name, mode, ISNULL(disabled,0) disabled, hasHealthProcedures FROM InsuredEventCatalog");
  doCmd({ cmd: "GetFullTable", data: { table: "SysInsuredEventsPerCoverage", filter: "1=1" } });
  if (!GetFullTable.ok) fail(`No se pudo leer la tabla SysInsuredEventsPerCoverage: ${GetFullTable.msg}`);
  const matrix = JSON.parse(JSON.stringify(GetFullTable.outData || []));
  const header = (matrix[0] || []).map(h => String(h).trim());
  const iProduct = header.indexOf("Product"), iReason = header.indexOf("EventReason"), iEvents = header.indexOf("InsuredEvents");
  const mapping = {};
  matrix.slice(1).forEach(row => {
    if (String(row[iProduct] || "").trim() !== String(productCode).trim()) return;
    const reason = String(row[iReason] || "").trim();
    if (!reason) return;
    mapping[reason] = (mapping[reason] || []).concat(String(row[iEvents] || "").split(",").map(s => s.trim()).filter(Boolean));
  });
  const active = x => !(x.disabled === true || x.disabled === 1);
  const scopeReasons = reasons.filter(x => active(x) && mapping[x.code]);
  const scopeEvents = events.filter(e => active(e) && scopeReasons.some(x => mapping[x.code].indexOf(e.code) !== -1));
  if (!scopeEvents.length) { errors.push(`El producto ${productCode} no tiene eventos asegurados configurados para reclamos (tabla SysInsuredEventsPerCoverage).`); return null; }
  const key = norm(value);
  let matches = scopeEvents.filter(x => norm(x.code) === key);
  if (!matches.length) matches = scopeEvents.filter(x => norm(x.name) === key);
  if (matches.length !== 1) {
    if (matches.length > 1) errors.push(`${LABELS.cdgocaus} '${value}' es ambiguo (${matches.map(x => x.code).join(", ")}); use el código.`);
    else {
      const known = events.some(x => norm(x.code) === key || norm(x.name) === key);
      const valid = scopeEvents.map(x => `${x.code} ${String(x.name).trim()}`);
      errors.push(`${LABELS.cdgocaus} '${value}' ${known ? "existe en el catálogo de eventos asegurados pero no está configurado" : "no existe como evento asegurado"} para el producto ${productCode} (válidos: ${valid.slice(0, 30).join(", ")}${valid.length > 30 ? ", …" : ""}).`);
    }
    return null;
  }
  const insured = matches[0];
  const owners = scopeReasons.filter(x => mapping[x.code].indexOf(insured.code) !== -1);
  if (owners.length !== 1) {
    errors.push(`El evento asegurado ${insured.code} tiene ${owners.length} razones de evento configuradas para el producto ${productCode} (${owners.map(x => x.code).join(", ")}); no se puede calcular la razón.`);
    return null;
  }
  const mode = String(insured.mode || "").trim();
  if (!mode) { errors.push(`El evento asegurado ${insured.code} no tiene tipo de reclamo (mode) configurado.`); return null; }
  return {
    reason: owners[0],
    insured: { code: String(insured.code).trim(), name: String(insured.name).trim(), mode: mode, disabled: false, hasHealthProcedures: insured.hasHealthProcedures === true || insured.hasHealthProcedures === 1 }
  };
}

// País (por defecto Panamá, el de la vista), provincia del país y ciudad de la provincia; código o descripción.
function resolveGeo(countryText, stateText, cityText) {
  const result = { country: null, state: null, city: null };
  result.country = pick(query("SELECT code, name FROM CountryCatalog"), countryText || DEFAULT_COUNTRY, LABELS.cdgoPais, "país");
  if (!result.country || (!stateText && !cityText)) return result;
  const states = query(`SELECT code, name FROM StateCatalog WHERE countryCode=N'${sql(result.country.code)}'`);
  if (stateText) result.state = pick(states, stateText, LABELS.cdgoest1, `provincia de ${result.country.name}`);
  if (!cityText || (stateText && !result.state)) return result;
  const stateCodes = result.state ? [result.state.code] : states.map(s => s.code);
  if (!stateCodes.length) { errors.push(`${LABELS.cdgociu1} '${cityText}': el país ${result.country.name} no tiene provincias.`); return result; }
  const cities = query(`SELECT code, name, stateCode FROM CityCatalog WHERE stateCode IN (${stateCodes.map(c => "N'" + sql(c) + "'").join(",")})`);
  result.city = pick(cities, cityText, LABELS.cdgociu1, result.state ? `ciudad de ${result.state.name}` : `ciudad de ${result.country.name}`);
  if (result.city && !result.state) result.state = states.find(s => String(s.code) === String(result.city.stateCode)) || null;
  return result;
}

// Valor auxiliar de cobertura: vacío, 0 o N = no afectada; un importe > 0, S o X = afectada.
function flagged(value, label) {
  const key = norm(value);
  if (!key || ["N", "NO", "FALSE", "FALSO"].indexOf(key) !== -1) return false;
  if (["S", "SI", "Y", "YES", "X", "TRUE", "VERDADERO"].indexOf(key) !== -1) return true;
  const text = key.replace(/\s/g, "");
  const normalized = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text) ? text.replace(/,/g, "") : text.replace(",", ".");
  if (/^\d+(\.\d+)?$/.test(normalized)) return Number(normalized) > 0;
  errors.push(`${label} '${value}' debe ser un importe mayor o igual a 0 (o S/N).`);
  return false;
}

function eligibleCoverages(policy, r) {
  const rows = query(`SELECT id, code FROM LifeCoverage WHERE lifePolicyId=${Number(policy.id)}`);
  const marked = COVERAGE_FIELDS.filter(f => flagged(r[f.field], LABELS[f.field]));
  let chosen = rows;
  if (marked.length) {
    chosen = [];
    marked.forEach(f => {
      const hit = rows.filter(c => String(c.code).trim() === f.code);
      if (!hit.length) errors.push(`${LABELS[f.field]}: la póliza ${policy.code} no tiene la cobertura ${f.code}.`);
      chosen = chosen.concat(hit);
    });
  }
  const seen = {};
  chosen = chosen.filter(c => Number(c.id) > 0 && !seen[c.id] && (seen[c.id] = true));
  if (!chosen.length && !marked.length) errors.push(`La póliza ${policy.code} no tiene coberturas para el reclamo.`);
  chosen.marked = marked.length > 0;
  return chosen;
}

// Claim.customForms del perfil: una sección por formulario, con sus campos y userData, como los serializa la vista.
// Los objetos afectados van en su propia sección (ObjetosAfectados), como los guarda la vista 48.
function buildCustomForms(values, affectedInstances) {
  doCmd({ cmd: "GetConfig", data: { path: "$.Claim.customForms" } });
  const entries = JSON.parse(JSON.stringify(GetConfig.outData || []));
  const outer = {};
  entries.forEach(entry => {
    if (!entry || !entry.name || !entry.formId) return;
    const form = formById(entry.formId, `de la sección ${entry.name}`);
    outer[entry.name] = JSON.stringify(fillFields(JSON.parse(form.json), values));
  });
  if (!outer[DETAIL_SECTION] || !outer[EXTRA_SECTION]) fail(`Claim.customForms debe tener las secciones «${DETAIL_SECTION}» y «${EXTRA_SECTION}».`);
  if (affectedInstances && affectedInstances.length) outer[AFFECTED_SECTION] = JSON.stringify(affectedInstances);
  return JSON.stringify(outer);
}

// Campos de un formulario con su userData, como los serializa la vista: checkbox-group ["true"] o [], el resto [texto].
function fillFields(fields, values) {
  fields.forEach(field => {
    if (!field || !field.name || field.type === "header" || field.type === "paragraph") return;
    const has = Object.prototype.hasOwnProperty.call(values, field.name);
    if (field.type === "checkbox-group") field.userData = has && values[field.name] === true ? ["true"] : [];
    else field.userData = [has && values[field.name] !== null && values[field.name] !== undefined ? String(values[field.name]) : ""];
  });
  return fields;
}

function formById(formId, what) {
  const key = String(Number(formId));
  if (!formCache[key]) {
    doCmd({ cmd: "GetForms", data: { filter: `id=${Number(formId)}` } });
    const form = firstRow(GetForms.outData);
    if (!form || !form.json) fail(`No se encontró el formulario ${formId} ${what}.`);
    formCache[key] = form;
  }
  return formCache[key];
}

// Objetos afectados de las coberturas marcadas (MSN-000024), como los guarda la vista 48 en jCustomForms.ObjetosAfectados:
// [{key:"AffectedObject_<cobertura>_<formulario>_<n>", coverageId, formId, description, formName, fields}]. Regla de la vista:
// filas activas de CustomClaimAffectedObjectConfig del ramo de la póliza, producto y cobertura exactos o «*»; por formulario
// gana la más específica. Sólo el vehículo asegurado (frmOAAutomovilAsegurado) se llena desde la póliza; una cobertura sin
// regla, u otro formulario, no crea objeto y queda dicho en el mensaje de la fila.
function affectedObjects(policy, coverages) {
  const out = { instances: [], text: "" };
  const rules = affectedRules(policy);
  if (!rules) return out;
  const created = [];
  const notes = [];
  let vehicle = null;
  coverages.forEach(coverage => {
    const code = String(coverage.code === null || coverage.code === undefined ? "" : coverage.code).trim();
    const winners = affectedRulesFor(rules, String(policy.productCode || "").trim(), code);
    if (!winners.length) { notes.push(`la cobertura ${code} no tiene objeto afectado configurado en ${AFFECTED_TABLE}`); return; }
    winners.forEach(rule => {
      const form = formById(rule.formId, `del objeto afectado «${rule.description}»`);
      if (form.name !== VEHICLE_AFFECTED_FORM) {
        notes.push(`el objeto afectado «${rule.description}» (formulario ${rule.formId}) de la cobertura ${code} no se toma de la póliza: agréguelo en el reclamo`);
        return;
      }
      if (!vehicle) {
        vehicle = insuredVehicle(policy);
        if (vehicle.note) notes.push(vehicle.note);
      }
      out.instances.push({
        key: `AffectedObject_${Number(coverage.id)}_${rule.formId}_1`, coverageId: Number(coverage.id), formId: rule.formId,
        description: rule.description, formName: form.name, fields: fillFields(JSON.parse(form.json), vehicle.values)
      });
      created.push(`${rule.description}${vehicle.values.tbplaca ? ` placa ${vehicle.values.tbplaca}` : ""} en la cobertura ${code}`);
    });
  });
  if (created.length) out.text += `, objeto afectado: ${created.join("; ")}`;
  if (notes.length) out.text += ` (aviso: ${notes.join("; ")})`;
  return out;
}

function positiveId(value) { const n = Number(value); return Number.isSafeInteger(n) && n > 0; }

// Filas activas de CustomClaimAffectedObjectConfig del ramo de la póliza. Una tabla con filas inválidas tampoco la acepta
// la vista del reclamo: la fila se rechaza.
function affectedRules(policy) {
  const tables = query(`SELECT [data] FROM [Table] WHERE [name]=N'${AFFECTED_TABLE}'`);
  let matrix = null;
  if (tables.length === 1) { try { matrix = JSON.parse(tables[0].data); } catch (e) { matrix = null; } }
  if (!Array.isArray(matrix) || !Array.isArray(matrix[0])) {
    errors.push(`No se encontró una configuración de objetos afectados válida (${AFFECTED_TABLE}).`);
    return null;
  }
  const text = v => String(v === null || v === undefined ? "" : v).trim();
  const index = {};
  matrix[0].forEach((header, i) => { index[text(header).toLowerCase()] = i; });
  const missing = ["Lob", "ProductCode", "CoverageCode", "FormId", "Description", "MaxObjects", "Active"].filter(h => index[h.toLowerCase()] === undefined);
  if (missing.length) { errors.push(`${AFFECTED_TABLE} no tiene la columna ${missing.join(", ")}.`); return null; }
  const lob = text(policy.lob);
  const rules = [];
  let invalid = 0;
  matrix.slice(1).forEach(row => {
    if (!Array.isArray(row) || row.length !== matrix[0].length) { invalid++; return; }
    const cell = name => row[index[name]];
    const active = cell("active") === true ? "true" : cell("active") === false ? "false" : text(cell("active")).toLowerCase();
    const rule = { lob: text(cell("lob")), product: text(cell("productcode")), coverage: text(cell("coveragecode")),
      formId: Number(cell("formid")), description: text(cell("description")), max: text(cell("maxobjects")) };
    if ((active !== "true" && active !== "false") || !rule.lob || !rule.product || !rule.coverage || !rule.description
      || !positiveId(rule.formId) || (rule.max !== "" && !positiveId(rule.max))) { invalid++; return; }
    if (active === "true" && rule.lob === lob) rules.push(rule);
  });
  if (invalid) { errors.push(`${AFFECTED_TABLE} tiene ${invalid} fila(s) inválida(s): corríjala antes de cargar coberturas afectadas.`); return null; }
  return rules;
}

// Reglas de una cobertura: por formulario, la más específica (producto y cobertura exactos pesan más que «*»).
function affectedRulesFor(rules, productCode, coverageCode) {
  const score = rule => Number(rule.product !== "*") + Number(rule.coverage !== "*");
  const winners = {};
  rules.filter(rule => (rule.product === "*" || rule.product === productCode) && (rule.coverage === "*" || rule.coverage === coverageCode))
    .forEach(rule => {
      const current = winners[rule.formId];
      if (!current || score(rule) > score(current)) { winners[rule.formId] = rule; return; }
      if (score(rule) === score(current) && (rule.description !== current.description || rule.max !== current.max)) {
        errors.push(`${AFFECTED_TABLE} tiene reglas en conflicto para la cobertura ${coverageCode} y el formulario ${rule.formId}.`);
      }
    });
  return Object.keys(winners).map(k => winners[k]).sort((a, b) => a.description.localeCompare(b.description));
}

// Vehículo asegurado y asegurado principal de la póliza, con los mismos valores que pone frmOAAutomovilAsegurado en el
// reclamo: objeto DTAUT (el primero por id si hay varios), datos del vehículo tal como están en la póliza, y propietario y
// conductor = asegurado principal (rol 0; si no hay, el primero).
function insuredVehicle(policy) {
  const vehicles = query(`SELECT o.id, o.jValues FROM InsuredObject o JOIN ObjectDefinition d ON d.id=o.objectDefinitionId
    WHERE o.lifePolicyId=${Number(policy.id)} AND (UPPER(d.code)='${VEHICLE_OBJECT_CODE}' OR d.formId=${VEHICLE_OBJECT_FORM_ID}) ORDER BY o.id`);
  const vehicle = vehicles[0] || null;
  const v = vehicle ? objectValues(vehicle.jValues) : {};
  const insureds = query(`SELECT id, contactId, role FROM Insured WHERE lifePolicyId=${Number(policy.id)} ORDER BY id`);
  const main = insureds.filter(i => String(i.role) === "0" || i.role === "MainInsured")[0] || insureds[0] || null;
  let contact = null;
  if (main && positiveId(main.contactId)) {
    doCmd({ cmd: "GetContacts", data: { filter: `id=${Number(main.contactId)}`, size: 1 } });
    contact = GetContacts.ok ? firstRow(GetContacts.outData) : null;
  }
  const name = contact ? plainText(contact.FullName || [contact.name, contact.middleName, contact.surname1, contact.surname2].filter(Boolean).join(" ")) : "";
  const values = {};
  VEHICLE_FROM_OBJECT.forEach(n => { values[n] = v[n] || ""; });
  values.oaPropietario = name;
  values.oaCod = contact ? plainText(contact.cnp || contact.nationalId || contact.passport || contact.nif || "") : "";
  values.oaConductor = name;
  values.oaContactId = contact && contact.id ? String(contact.id) : "";
  values.oaInsuredObjectId = vehicle ? String(vehicle.id) : "";
  values.oaPolicyId = String(policy.id);
  let note = "";
  if (!vehicle) note = `la póliza ${policy.code} no tiene vehículo asegurado (${VEHICLE_OBJECT_CODE}): el objeto afectado sólo lleva los datos del asegurado`;
  else if (vehicles.length > 1) note = `la póliza ${policy.code} tiene ${vehicles.length} vehículos: se tomó el primero (objeto ${vehicle.id}), como en el reclamo`;
  return { values: values, note: note };
}

// Valores de un objeto asegurado: el primer userData de cada campo, sin las opciones sin valor («option-N»).
function objectValues(raw) {
  let list = [];
  try { list = JSON.parse(raw || "[]"); } catch (e) { list = []; }
  const out = {};
  (Array.isArray(list) ? list : []).forEach(f => {
    if (!f || !f.name || !Array.isArray(f.userData) || !f.userData.length) return;
    const v = f.userData[0];
    if (v === null || v === undefined || /^option-\d+$/.test(String(v))) return;
    out[f.name] = String(v).trim();
  });
  return out;
}

// Texto como lo muestra la pantalla: entidades HTML decodificadas y espacios colapsados.
function plainText(value) {
  const named = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
  return String(value === null || value === undefined ? "" : value)
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, k) => {
      if (k[0] === "#") return String.fromCharCode(k[1] === "x" || k[1] === "X" ? parseInt(k.slice(2), 16) : Number(k.slice(1)));
      const hit = named[k.toLowerCase()];
      return hit === undefined ? m : hit;
    })
    .replace(/\s+/g, " ").trim();
}

function findClaim(policyId, stamp16, eventCode) {
  const rows = query(`SELECT TOP 1 id, code FROM Claim WHERE lifePolicyId=${Number(policyId)} AND CONVERT(varchar(16), occurrence, 126)='${sql(stamp16)}' AND ISNULL(insuredEvent,'')=N'${sql(eventCode)}' ORDER BY id DESC`);
  return rows.length ? rows[0] : null;
}

function isDesgravamen(policy) {
  return codeKey(policy.lob) === codeKey(DESGRAVAMEN_LOB) && norm(policy.productCode) === norm(DESGRAVAMEN_PRODUCT);
}

// Unicidad de Desgravamen: misma póliza + mismo asegurado + misma cobertura.
// En el genérico el asegurado es el claimerId que se resuelve desde la póliza.
function checkDesgravamenDuplicates(policy, coverages) {
  const rows = query(`SELECT id, code, claimerId, elegibleCoverages FROM Claim WHERE lifePolicyId=${Number(policy.id)} AND claimerId=${Number(policy.claimerId)}`);
  const requested = coverages.map(c => Number(c.id)).filter(Number.isSafeInteger);
  rows.forEach(claim => {
    const existing = String(claim.elegibleCoverages || "").split(",")
      .map(v => Number(String(v).trim())).filter(Number.isSafeInteger);
    const overlap = requested.filter(id => existing.indexOf(id) !== -1);
    if (!overlap.length) return;
    const codes = overlap.map(id => {
      const coverage = coverages.find(c => Number(c.id) === id);
      return coverage ? String(coverage.code).trim() : String(id);
    });
    errors.push(`Ya existe el reclamo ${claim.code || claim.id} (id ${claim.id}) de la póliza ${policy.code} para el asegurado ${policy.claimerId} en la cobertura(s) ${codes.join(", ")}.`);
  });
}

function checkClaimCounters(productCode) {
  const rows = query(`SELECT JSON_VALUE(configJson,'$.Main.claimCode') claimCode FROM Product WHERE code=N'${sql(productCode)}' AND ISJSON(configJson)=1`);
  const formula = rows.length ? String(rows[0].claimCode || "") : "";
  const pattern = /counter\s*:\s*['"]([^'"]+)['"]/g;
  let match;
  while ((match = pattern.exec(formula)) !== null) {
    if (!query(`SELECT code FROM Counter WHERE code=N'${sql(match[1])}'`).length) {
      errors.push(`El producto ${productCode} no tiene el contador de numeración de reclamos '${match[1]}': el reclamo quedaría sin número. Configure el contador antes de cargar esta fila.`);
    }
  }
}

function translate(message) {
  const text = String(message || "");
  const known = [
    [/Occurrence date must be before today/i, "La fecha de ocurrencia no puede ser posterior a hoy"],
    [/Notification date must be before today/i, "La fecha de notificación no puede ser posterior a hoy"],
    [/Occurrence date must be after policy start date/i, "La fecha de ocurrencia es anterior al inicio de la póliza"],
    [/Policy is inactive since/i, "La póliza está inactiva"],
    [/Policy not found/i, "La póliza no existe"]
  ];
  const hit = known.find(k => k[0].test(text));
  return hit ? `${hit[1]} (${text})` : text;
}

// ---------------------------------------------------------------- referencia del lote (MSN-000135)

// Referencia del lote para el campo oculto loteCargaMasiva de «Detalle del Siniestro». Vacía sin lote.
function batchReference() {
  const batchId = Number(args.batchId);
  if (!Number.isSafeInteger(batchId) || batchId <= 0) return "";
  const configId = Number(args.configId);
  const validConfig = Number.isSafeInteger(configId) && configId > 0;
  return JSON.stringify({
    loteId: batchId,
    fila: validConfig ? batchRow(batchId, configId) : null,
    importacionId: validConfig ? configId : null,
    importacion: String(args.configName || IMPORT_NAME)
  });
}

// Posición (1, 2, …) del registro en el lote, la misma numeración de «Ver detalles»: la fila del lote cuyas celdas son las
// que recibió esta corrida. Con filas idénticas en el lote, la primera que todavía no tenga reclamo.
function batchRow(batchId, configId) {
  const config = query(`SELECT jMappings FROM ImportConfig WHERE id=${configId}`);
  let mappings = [];
  try { mappings = JSON.parse(config.length && config[0].jMappings ? String(config[0].jMappings) : "[]"); } catch (e) { mappings = []; }
  const raw = args.row || {};
  const conditions = [];
  (Array.isArray(mappings) ? mappings : []).forEach((mapping, index) => {
    if (!Array.isArray(mapping) || mapping.length < 3) return;
    const field = String(mapping[2] || "");
    if (!field || String(mapping[1] || "").trim() || field.indexOf("[") !== -1) return;
    const value = raw[field];
    conditions.push(value === null || value === undefined
      ? `JSON_VALUE(j.value, '$[${index}]') IS NULL`
      : `JSON_VALUE(j.value, '$[${index}]') = N'${sql(String(value))}'`);
  });
  if (!conditions.length) return null;
  const candidates = query(`SELECT CAST(j.[key] AS int) + 1 AS fila FROM Batch b CROSS APPLY OPENJSON(CASE WHEN ISJSON(b.jData) = 1 THEN b.jData ELSE '[]' END) j WHERE b.id = ${batchId} AND ${conditions.join(" AND ")} ORDER BY CAST(j.[key] AS int)`)
    .map(x => Number(x.fila)).filter(Number.isSafeInteger);
  if (candidates.length <= 1) return candidates.length ? candidates[0] : null;
  const taken = batchClaimRows(batchId);
  const free = candidates.filter(f => taken.indexOf(f) === -1);
  return free.length ? free[0] : candidates[0];
}

// Filas del lote que ya tienen un reclamo con su referencia.
function batchClaimRows(batchId) {
  return query(`SELECT f.val FROM Claim c CROSS APPLY OPENJSON(CASE WHEN ISJSON(c.jCustomForms) = 1 THEN c.jCustomForms ELSE '{}' END) WITH (det nvarchar(max) '$."${DETAIL_SECTION}"') d CROSS APPLY OPENJSON(CASE WHEN ISJSON(d.det) = 1 THEN d.det ELSE '[]' END) WITH (name nvarchar(200) '$.name', val nvarchar(4000) '$.userData[0]') f WHERE c.jCustomForms LIKE N'%${BATCH_FIELD}%' AND f.name = N'${BATCH_FIELD}' AND ISJSON(f.val) = 1 AND JSON_VALUE(f.val, '$.loteId') = '${batchId}'`)
    .map(x => { try { return Number(JSON.parse(x.val).fila); } catch (e) { return NaN; } })
    .filter(Number.isSafeInteger);
}

// Si el formulario de «Detalle del Siniestro» no trae el campo oculto, se agrega igual para no perder la referencia.
function withBatchField(raw, reference) {
  if (!reference) return raw;
  const outer = JSON.parse(raw);
  const fields = JSON.parse(outer[DETAIL_SECTION] || "[]");
  if (fields.some(f => f && f.name === BATCH_FIELD)) return raw;
  fields.push({ type: "hidden", name: BATCH_FIELD, label: "Lote de carga masiva", access: false, userData: [reference] });
  outer[DETAIL_SECTION] = JSON.stringify(fields);
  return JSON.stringify(outer);
}

// ---------------------------------------------------------------------------------------------
// MSN-000142 rev.2: usuario que lanzó la carga. La cola de DoBatch corre la fila como SUPERVISOR, así que el proceso, sus
// pasos y los eventos (y en pólizas también el documento fiscal y el asiento) nacen con SUPERVISOR. Como en la renovación
// (cadena 799), al terminar se pasan al usuario que ejecutó el lote: extra.user o, si falta o es SUPERVISOR, Batch.user.
// Sólo las marcas que siguen en SUPERVISOR de lo que esta fila creó; AuditLog no se toca. Devuelve "" o el aviso para msg.

function lcuRestoreUser(kind, id) {
  try {
    const entityId = Number(id);
    if (!Number.isSafeInteger(entityId) || entityId <= 0) return "";
    const user = lcuLauncher();
    if (!user) return "";
    const u = user.replace(/'/g, "''");
    const sql = kind === "Claim"
      ? `DECLARE @proc int = (SELECT processId FROM Claim WHERE id = ${entityId});
UPDATE Proceso SET usuario = N'${u}' WHERE id = @proc AND usuario = 'SUPERVISOR';
UPDATE ProcesoPaso SET [user] = N'${u}' WHERE procesoId = @proc AND [user] = 'SUPERVISOR';
UPDATE ClaimEvent SET [user] = N'${u}' WHERE claimId = ${entityId} AND [user] = 'SUPERVISOR';`
      : `DECLARE @proc int = (SELECT processId FROM LifePolicy WHERE id = ${entityId});
UPDATE Proceso SET usuario = N'${u}' WHERE id = @proc AND usuario = 'SUPERVISOR';
UPDATE ProcesoPaso SET [user] = N'${u}' WHERE procesoId = @proc AND [user] = 'SUPERVISOR';
UPDATE PolicyEvent SET [user] = N'${u}' WHERE lifePolicyId = ${entityId} AND [user] = 'SUPERVISOR';
UPDATE FiscalDocGenerated SET [user] = N'${u}' WHERE policyId = ${entityId} AND [user] = 'SUPERVISOR';
UPDATE [Transaction] SET [user] = N'${u}' WHERE entity = 'LifePolicy' AND entityId = ${entityId} AND [user] = 'SUPERVISOR';`;
    doCmd({ cmd: "DoQuery", data: { sql: sql } });
    if (typeof DoQuery === "undefined" || !DoQuery || DoQuery.ok === false) {
      return ` No se pudo registrar a ${user} como usuario: ${(DoQuery && DoQuery.msg) || "error"}.`;
    }
    return "";
  } catch (e) {
    return ` No se pudo registrar el usuario de la carga: ${e && e.message ? e.message : e}.`;
  }
}

function lcuLauncher() {
  const extra = args.extra && typeof args.extra === "object" ? args.extra : {};
  const own = String(extra.user || "").trim();
  if (own && own.toUpperCase() !== "SUPERVISOR") return own;
  const batchId = Number(args.batchId);
  if (!Number.isSafeInteger(batchId) || batchId <= 0) return "";
  doCmd({ cmd: "DoQuery", data: { sql: `SELECT [user] AS usuario FROM Batch WHERE id = ${batchId}` } });
  const rows = typeof DoQuery !== "undefined" && DoQuery && DoQuery.ok !== false && Array.isArray(DoQuery.outData) ? DoQuery.outData : [];
  const user = String((rows[0] || {}).usuario || "").trim();
  return user.toUpperCase() === "SUPERVISOR" ? "" : user;
}
