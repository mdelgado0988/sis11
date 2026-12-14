//block
//noreplace

/*
Name: cmdMassiveNotification
Description: Renders and sends one notification from a validated batch row.
Test mode: MSN-000003 (2026-12-14) reads whether test mode is on and the test address from table
cfgConfiguracionCorreoMasivo (managed from view 39). An explicit usarCorreoPrueba in the row or the context still wins.
*/

const CONFIG_TABLE = "cfgConfiguracionCorreoMasivo";
const TEST_MODE_ALLOWED_RECIPIENTS = [
  "lzuleta02@hotmail.com",
  "lzuleta1977@gmail.com",
  "michael.delgado@axxis-systems.com",
  "linneth.zuleta@aseguradoraglobal.com.pa"
];
const row = context && context.row ? context.row : {};
const tipoPlantilla = String(row.tipoPlantilla || "").trim();
const usuario = String(row.usuario || "").trim();
const poliza = String(row.poliza || "").trim();
const clienteId = Number(row.clienteId || 0);
const cliente = String(row.cliente || "").trim();
const apellidos = String(row.apellidos || "").trim();
const marca = String(row.marca || "").trim();
const placa = String(row.placa || "").trim();
const descripcion_objeto = String((row && (row["descripcion_objeto"] || row["descripcion"])) || "").trim();
const estadoEnvio = String(row.estadoEnvio || "").trim();
const rawTestFlag = row.usarCorreoPrueba !== undefined
  ? row.usarCorreoPrueba
  : (context && context.usarCorreoPrueba);

try {
  if (!tipoPlantilla) return { ok: false, msg: "La fila no contiene una plantilla de notificación." };
  if (!poliza) return { ok: false, msg: "La fila no contiene una póliza." };
  if (clienteId <= 0) return { ok: false, msg: "La fila no contiene un cliente válido." };

  const policyId = loadLatestPolicyId(poliza, clienteId);
  if (policyId <= 0) {
    return { ok: false, msg: "No se encontró la póliza validada " + poliza + " para registrar el envío." };
  }

  doCmd({
    cmd: "GetContacts",
    data: {
      operation: "GET",
      filter: "id = " + clienteId,
      include: ["Emails"]
    }
  });

  const contacts = GetContacts && Array.isArray(GetContacts.outData) ? GetContacts.outData : [];
  const contact = contacts.length ? contacts[0] : null;
  if (!contact) return { ok: false, msg: "No se encontró el cliente asociado a la póliza " + poliza + "." };

  const allClientEmails = getValidContactEmails(contact);
  const individual = String(row.destinatarioIndividual || "").toUpperCase() === "SI";
  const rowEmail = String(row.correo || "").trim().toLowerCase();
  // Legacy batches have one policy row: keep their existing all-address dispatch.
  // New batches have one address per row: never resend every address for every row.
  const clientEmails = individual && rowEmail
    ? allClientEmails.filter(function (email) { return email === rowEmail; })
    : allClientEmails;

  // AXX-1085: una póliza sin correo relacionado no bloquea el lote.
  // La fila se procesa, no se envía correo y queda registrada como "Sin correo".
  if (!clientEmails.length) {
    const skipMessage = "Notificación masiva NO enviada: la póliza " + poliza + " "
      + (individual && rowEmail ? "ya no tiene registrado el correo de esta fila. Plantilla: " : "no tiene un correo relacionado válido. Plantilla: ") + tipoPlantilla
      + (usuario ? ". Usuario de carga: " + usuario : "") + ".";

    doCmd({
      cmd: "AddComment",
      data: {
        msg: skipMessage,
        policyId: policyId
      }
    });

    return { ok: true, enviado: false, estadoEnvio: "Sin correo", msg: skipMessage };
  }

  // MSN-000003: modo de prueba y correo de prueba desde la tabla cfgConfiguracionCorreoMasivo (vista 39).
  // Un valor explícito en la fila o el contexto tiene prioridad; si falta, manda la tabla.
  // Con el modo de prueba activo y sin un correo de prueba válido no se envía nada.
  const testConfig = readTestMailConfig();
  const usarCorreoPrueba = rawTestFlag !== undefined
    ? parseFlag(rawTestFlag)
    : (testConfig.ok ? testConfig.enabled : true);
  const testRecipient = usarCorreoPrueba && testConfig.ok ? testConfig.email : "";
  if (usarCorreoPrueba && !isValidEmail(testRecipient)) {
    return {
      ok: false,
      msg: "No se envió la notificación de la póliza " + poliza + ": el modo de prueba está activo y "
        + (testConfig.ok
          ? "el correo de prueba de la tabla " + CONFIG_TABLE + " no es válido."
          : testConfig.msg)
    };
  }

  doCmd({
    cmd: "RepoHtmlTemplate",
    data: {
      operation: "GET",
      filter: "name = '" + escapeSql(tipoPlantilla) + "'"
    }
  });

  const templates = RepoHtmlTemplate && Array.isArray(RepoHtmlTemplate.outData)
    ? RepoHtmlTemplate.outData
    : [];
  const emailTemplate = templates.length ? templates[0] : null;
  if (!emailTemplate) {
    return { ok: false, msg: "No se encontró la plantilla " + tipoPlantilla + "." };
  }

  const templateBody = String(emailTemplate.template || "");
  const templateTitle = String(emailTemplate.description || "");
  if (!templateBody) return { ok: false, msg: "La plantilla seleccionada no contiene cuerpo de correo." };
  if (!templateTitle) return { ok: false, msg: "La plantilla seleccionada no contiene asunto de correo." };

  const templateContext = {
    tipoPlantilla: tipoPlantilla,
    usuario: usuario,
    poliza: poliza,
    cliente: cliente,
    apellidos: apellidos,
    marca: marca,
    placa: placa,
    descripcion_objeto: descripcion_objeto
  };

  doCmd({
    cmd: "RenderHtmlTemplate",
    data: {
      context: JSON.stringify(templateContext),
      template: templateBody
    }
  });
  if (!RenderHtmlTemplate || RenderHtmlTemplate.ok === false || !RenderHtmlTemplate.outData) {
    return { ok: false, msg: "No se pudo renderizar el cuerpo del correo para la póliza " + poliza + "." };
  }
  const emailBody = String(RenderHtmlTemplate.outData.result || "");

  doCmd({
    cmd: "RenderHtmlTemplate",
    data: {
      context: JSON.stringify(templateContext),
      template: templateTitle
    }
  });
  if (!RenderHtmlTemplate || RenderHtmlTemplate.ok === false || !RenderHtmlTemplate.outData) {
    return { ok: false, msg: "No se pudo renderizar el asunto del correo para la póliza " + poliza + "." };
  }
  const emailSubject = String(RenderHtmlTemplate.outData.result || "");

  const recipients = usarCorreoPrueba
    ? clientEmails.map(function (email) {
      return isTestModeAllowedRecipient(email) ? email : testRecipient;
    })
    : clientEmails;
  for (let i = 0; i < recipients.length; i++) {
    doCmd({
      cmd: "SendEmail",
      data: {
        email: recipients[i],
        subject: emailSubject,
        text: emailBody,
        attachments: [],
        names: []
      }
    });

    if (!SendEmail || SendEmail.ok === false) {
      return {
        ok: false,
        enviados: i,
        msg: SendEmail && SendEmail.msg
          ? SendEmail.msg
          : "No se pudo enviar el correo para la póliza " + poliza + "."
      };
    }
  }

  const commentMessage = (usarCorreoPrueba ? "Prueba de notificación masiva" : "Notificación masiva")
    + " enviada correctamente a " + clientEmails.length + " correo(s). Plantilla: "
    + tipoPlantilla
    + ". Correo(s) de la fila: " + clientEmails.join(", ")
    + (usarCorreoPrueba ? ". Destinatario de prueba: " + testRecipient : "")
    + (usuario ? ". Usuario de carga: " + usuario : "")
    + ".";

  doCmd({
    cmd: "AddComment",
    data: {
      msg: commentMessage,
      policyId: policyId
    }
  });

  if (!AddComment || AddComment.ok === false) {
    return {
      ok: false,
      msg: "El correo fue enviado, pero no se pudo registrar el comentario en la póliza " + poliza + "."
    };
  }

  return {
    ok: true,
    enviado: true,
    estadoEnvio: estadoEnvio || "Con correo",
    msg: (usarCorreoPrueba ? "Correos de prueba enviados únicamente a " + testRecipient : "Correos enviados a los contactos")
      + " (" + clientEmails.length + ")"
      + " y comentario registrado en la póliza " + poliza + "."
  };
} catch (error) {
  return {
    ok: false,
    msg: "Error enviando la notificación de la póliza " + poliza + ": " + error.toString()
  };
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function parseFlag(value) {
  if (value === undefined || value === null) return true;
  const text = typeof value === "string" ? value.trim().toLowerCase() : value;
  if (text === "") return true;
  return [false, 0, "0", "false", "no", "n", "off"].indexOf(text) === -1;
}

function readTestMailConfig() {
  doCmd({ cmd: "GetFullTable", data: { table: CONFIG_TABLE } });
  const matrix = GetFullTable && GetFullTable.ok !== false && Array.isArray(GetFullTable.outData)
    ? GetFullTable.outData
    : null;
  if (!matrix || !matrix.length) {
    return { ok: false, msg: "no se pudo leer la tabla " + CONFIG_TABLE + "." };
  }
  const header = (Array.isArray(matrix[0]) ? matrix[0] : []).map(function (name) {
    return String(name || "").trim().toLowerCase();
  });
  const enabledIndex = header.indexOf("correopruebahabilitado");
  const emailIndex = header.indexOf("correoprueba");
  if (enabledIndex < 0 || emailIndex < 0) {
    return { ok: false, msg: "la tabla " + CONFIG_TABLE + " no tiene las columnas correoPruebaHabilitado y correoPrueba." };
  }
  let values = null;
  for (let i = 1; i < matrix.length && !values; i++) {
    const candidate = matrix[i];
    if (Array.isArray(candidate) && candidate.some(function (cell) {
      return cell !== null && cell !== undefined && String(cell).trim() !== "";
    })) values = candidate;
  }
  if (!values) return { ok: false, msg: "la tabla " + CONFIG_TABLE + " no tiene la fila de configuración." };
  return {
    ok: true,
    enabled: parseFlag(values[enabledIndex]),
    email: String(values[emailIndex] === null || values[emailIndex] === undefined ? "" : values[emailIndex]).trim()
  };
}

function isTestModeAllowedRecipient(value) {
  const email = String(value || "").trim().toLowerCase();
  return TEST_MODE_ALLOWED_RECIPIENTS.indexOf(email) !== -1;
}

function getValidContactEmails(contact) {
  const candidates = [];
  if (contact) candidates.push(contact.email);
  const relatedEmails = contact && Array.isArray(contact.Emails) ? contact.Emails : [];
  relatedEmails.forEach(function (item) { candidates.push(item && (item.email || item.num)); });

  const unique = [];
  candidates.forEach(function (candidate) {
    const email = String(candidate || "").trim();
    const key = email.toLowerCase();
    if (isValidEmail(email) && unique.indexOf(key) === -1) unique.push(key);
  });
  return unique;
}

function escapeSql(value) {
  return String(value || "").replace(/'/g, "''");
}

function loadLatestPolicyId(policyCode, holderId) {
  doCmd({
    cmd: "LoadEntities",
    data: {
      entity: "LifePolicy",
      fields: "id,code,holderId,created",
      filter: "[code] = N'" + escapeSql(policyCode) + "' AND holderId = " + Number(holderId),
      noTracking: true
    }
  });

  const policies = LoadEntities && Array.isArray(LoadEntities.outData)
    ? LoadEntities.outData.slice()
    : [];

  policies.sort(function (left, right) {
    const rightDate = new Date(right.created || 0).getTime() || 0;
    const leftDate = new Date(left.created || 0).getTime() || 0;
    const dateDifference = rightDate - leftDate;
    if (dateDifference !== 0) return dateDifference;
    return Number(right.id || 0) - Number(left.id || 0);
  });

  return policies.length ? Number(policies[0].id || 0) : 0;
}
