//block
//noreplace
/**
Name: cmdConfiguracionCorreoMasivo
Purpose: Lee y guarda la configuración del correo de prueba de las notificaciones masivas (vista 39 NotificacionesMasivas) en la tabla cfgConfiguracionCorreoMasivo: si el modo de prueba está habilitado y cuál es el correo de prueba. La cadena 814 cmdMassiveNotification la lee en cada envío.
Author: AIDEN (MSN-000003, 2026-12-14)
*/
/*
Entrada (context): { accion: "leer" } | { accion: "guardar", habilitado: true|false, correo: "texto" }
Salida: { ok, msg, outData: { habilitado: boolean, correo: string } }
Reglas: con el modo de prueba habilitado el correo es obligatorio; un correo escrito debe tener formato válido (texto@dominio.ext).
Sólo cambia las dos celdas de la primera fila de datos; el resto de la tabla queda igual.
SQL justification: DoQuery lee la fila de [Table] por nombre, sin seguimiento, para obtener su id antes de AddOrUpdateTable
(GetFullTable no da el id y deja la tabla en seguimiento, y el AddOrUpdateTable siguiente fallaría en la misma petición).
*/

const CONFIG_TABLE = "cfgConfiguracionCorreoMasivo";
const ENABLED_COLUMN = "correoPruebaHabilitado";
const EMAIL_COLUMN = "correoPrueba";
const input = context && typeof context === "object" ? context : {};
const accion = String(input.accion || "leer").trim().toLowerCase();

try {
  const stored = readStored();
  if (!stored.ok) return { ok: false, msg: stored.msg };
  const current = currentValues(stored.rows, stored.layout);

  if (accion === "leer") return { ok: true, msg: "OK", outData: current };
  if (accion !== "guardar") return { ok: false, msg: "Acción no válida: " + accion + "." };

  if (input.habilitado === undefined || input.habilitado === null || String(input.habilitado).trim() === "") {
    return { ok: false, msg: "Indique si el correo de prueba está habilitado." };
  }
  const habilitado = parseFlag(input.habilitado);
  const correo = String(input.correo === undefined || input.correo === null ? "" : input.correo).trim();
  if (habilitado && !correo) {
    return { ok: false, msg: "Con el correo de prueba habilitado debe indicar el correo de prueba." };
  }
  if (correo && !isValidEmail(correo)) {
    return { ok: false, msg: "El correo de prueba no tiene un formato válido: " + correo };
  }

  const rows = JSON.parse(stored.data);
  const layout = stored.layout;
  if (layout.rowIndex < 0) {
    const fresh = [];
    for (let c = 0; c < rows[0].length; c++) fresh.push("");
    rows.splice(1, 0, fresh);
    layout.rowIndex = 1;
  }
  rows[layout.rowIndex][layout.enabledIndex] = habilitado ? "SI" : "NO";
  rows[layout.rowIndex][layout.emailIndex] = correo;
  const nextData = JSON.stringify(rows);
  if (nextData === stored.data) {
    return { ok: true, msg: "La configuración no cambió.", outData: { habilitado: habilitado, correo: correo } };
  }

  doCmd({
    cmd: "AddOrUpdateTable",
    operation: "UPDATE",
    data: { id: stored.id, name: CONFIG_TABLE, data: nextData }
  });
  if (!AddOrUpdateTable || AddOrUpdateTable.ok === false) {
    return { ok: false, msg: "No se pudo guardar la configuración: " + (AddOrUpdateTable && AddOrUpdateTable.msg ? AddOrUpdateTable.msg : "sin respuesta") };
  }

  const after = readStored();
  if (!after.ok || after.data !== nextData) {
    return { ok: false, msg: "La configuración se envió pero la relectura de la tabla " + CONFIG_TABLE + " no coincide." };
  }
  return {
    ok: true,
    msg: habilitado
      ? "Modo de prueba habilitado: los correos se enviarán a " + correo + "."
      : "Modo de prueba deshabilitado: los correos se enviarán a los clientes.",
    outData: currentValues(after.rows, after.layout)
  };
} catch (error) {
  return { ok: false, msg: "Error en la configuración del correo de prueba: " + error.toString() };
}

function readStored() {
  doCmd({
    cmd: "DoQuery",
    data: { sql: "SELECT id, name, data FROM [Table] WHERE name = N'" + CONFIG_TABLE + "'" }
  });
  const found = DoQuery && DoQuery.ok !== false && Array.isArray(DoQuery.outData) ? DoQuery.outData : [];
  if (found.length !== 1) {
    return { ok: false, msg: found.length ? "Hay más de una tabla " + CONFIG_TABLE + "." : "No existe la tabla " + CONFIG_TABLE + "." };
  }
  const data = String(found[0].data || "");
  let rows = null;
  try { rows = JSON.parse(data); } catch (e) { rows = null; }
  if (!Array.isArray(rows) || !rows.length || !Array.isArray(rows[0])) {
    return { ok: false, msg: "La tabla " + CONFIG_TABLE + " no tiene un formato válido." };
  }
  const header = rows[0].map(function (name) { return String(name || "").trim().toLowerCase(); });
  const enabledIndex = header.indexOf(ENABLED_COLUMN.toLowerCase());
  const emailIndex = header.indexOf(EMAIL_COLUMN.toLowerCase());
  if (enabledIndex < 0 || emailIndex < 0) {
    return { ok: false, msg: "La tabla " + CONFIG_TABLE + " no tiene las columnas " + ENABLED_COLUMN + " y " + EMAIL_COLUMN + "." };
  }
  let rowIndex = -1;
  for (let i = 1; i < rows.length && rowIndex < 0; i++) {
    if (Array.isArray(rows[i]) && rows[i].some(function (cell) {
      return cell !== null && cell !== undefined && String(cell).trim() !== "";
    })) rowIndex = i;
  }
  return { ok: true, id: Number(found[0].id), data: data, rows: rows, layout: { enabledIndex: enabledIndex, emailIndex: emailIndex, rowIndex: rowIndex } };
}

function currentValues(rows, layout) {
  if (layout.rowIndex < 0) return { habilitado: true, correo: "" };
  const values = rows[layout.rowIndex];
  const correo = values[layout.emailIndex];
  return {
    habilitado: parseFlag(values[layout.enabledIndex]),
    correo: String(correo === null || correo === undefined ? "" : correo).trim()
  };
}

function parseFlag(value) {
  if (value === undefined || value === null) return true;
  const text = typeof value === "string" ? value.trim().toLowerCase() : value;
  if (text === "") return true;
  return [false, 0, "0", "false", "no", "n", "off"].indexOf(text) === -1;
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}
