//block
//noreplace
/**
 * Name: cmdValidaAsientoSolicitudPago
 * Purpose: Antes de enviar a aprobación una solicitud de pago manual (vista 82 CLPagos) simula, sin grabar nada, el
 *   asiento que generaría su ejecución: la misma plantilla que corre el disparador de ExeClaimPayment, su misma
 *   cadena de datos y las mismas fórmulas de línea, y dice si sería un asiento correcto y por qué no.
 * Author: aiden_mission_configurator
 */
/*
 * @created 2026-12-04 (MSN-000327 / AXX-13619, globaluat)
 * @param context.id Id de la solicitud de pago (ClaimPayment).
 * @test: { id: 463 }
 * Salida: { valid, id, template, chain, reference, lines: [{ order, account, accountName, debit, credit, comments }],
 *   totalDebit, totalCredit, errors: [texto], warnings: [texto] }. valid = sin errores.
 * Ruta (igual que la ejecución): la solicitud con reclamo la contabiliza PagoReclamo y no se valida aquí; un tipo de
 *   pago con filas en la tabla cfgTransaccionesTesoreria se contabiliza con PagoTesoreria (su cadena de datos recibe
 *   simular = true porque la solicitud aún no está ejecutada); el resto con PagoSolicitudManual.
 * Revisa: disparador activo de ExeClaimPayment con PagoSolicitudManual; plantilla existente, activa y con líneas; la
 *   cadena de datos que nombra la plantilla responde; cada línea con cuenta, monto numérico y no débito y crédito a la
 *   vez; cuentas en el catálogo y de detalle (de movimiento); débitos = créditos; al menos una línea con monto; mes
 *   contable actual abierto; un asiento ya existente con la misma clave o referencia es aviso (la plantilla no
 *   generaría otro). Las fórmulas se evalúan como el motor: cada guion bajo es context.
 * Efectos: ninguno. Sólo lee; nunca llama la cadena de datos de PagoSolicitudManual para un tipo de
 *   cfgTransaccionesTesoreria (esa cadena ejecuta PagoTesoreria).
 */

const TABLA_TRANSACCIONES = "cfgTransaccionesTesoreria";
const PLANTILLA_MANUAL = "PagoSolicitudManual";
const PLANTILLA_TESORERIA = "PagoTesoreria";
const CADENA_SIN_CEROS = "cmdPlantillaScanSinCeros";
const CLAVES_NO_SIMULADAS = ["xCurrency", "yCurrency", "zCurrency", "Amounts", "aux", "auxArray", "costCenters"];

const entrada = (typeof context === "string") ? JSON.parse(context) : (context || {});
const errores = [];
const avisos = [];

function texto(valor) {
  return valor === null || valor === undefined ? "" : String(valor).trim();
}

function centavos(valor) {
  return Math.round((Number(valor) || 0) * 100);
}

function lista(valor) {
  if (Array.isArray(valor))
    return valor;
  if (valor && typeof valor.length === "number")
    return Array.prototype.slice.call(valor);
  return [];
}

function plano(valor) {
  return valor === null || valor === undefined ? valor : JSON.parse(JSON.stringify(valor));
}

// el motor envuelve el error de una cadena en «Error computing formula. err -> <mensaje> formula -> <código>»
function mensajeDe(respuesta, porDefecto) {
  let msg = texto(respuesta && respuesta.msg);
  const envuelto = /err -> ([\s\S]*?)(?: formula -> [\s\S]*)?$/.exec(msg);
  if (envuelto)
    msg = texto(envuelto[1]);
  msg = msg.replace(/^(Error:\s*)+/i, "").replace(/^@/, "").replace(/^Scan command exception:\s*/i, "");
  return msg == "" ? porDefecto : msg;
}

function leerTabla(nombre) {
  doCmd({ cmd: "GetFullTable", data: { table: nombre } });
  const respuesta = typeof GetFullTable === "undefined" ? null : GetFullTable;
  if (!respuesta || respuesta.ok === false)
    return null;
  const filas = lista(respuesta.outData);
  const encabezado = filas.length > 0 ? lista(filas[0]) : [];
  const registros = [];
  for (let i = 1; i < filas.length; i++) {
    const valores = lista(filas[i]);
    const registro = {};
    for (let j = 0; j < encabezado.length; j++)
      registro[texto(encabezado[j])] = valores[j];
    registros.push(registro);
  }
  return registros;
}

const compiladas = {};
function evaluar(expresion, ctx) {
  if (typeof expresion === "number" || typeof expresion === "boolean")
    return expresion;
  const fuente = String(expresion);
  if (!compiladas[fuente])
    compiladas[fuente] = new Function("context", "return (" + fuente.replace(/_/g, "context.") + ");");
  return compiladas[fuente](ctx);
}

function resultado(extra) {
  return Object.assign({
    valid: errores.length == 0,
    id: id,
    errors: errores,
    warnings: avisos
  }, extra || {});
}

/********************** Solicitud ************************/

const id = Number(entrada.id);
if (!(id > 0) || Math.floor(id) !== id)
  throw new Error("@Indique el id de la solicitud de pago a validar");

doCmd({
  cmd: "RepoClaimPayment",
  data: {
    operation: "GET",
    filter: `id=${id} OR parentId=${id}`
  }
});

if (!RepoClaimPayment || RepoClaimPayment.ok === false)
  throw new Error("@No se pudo leer la solicitud de pago " + id);

const solicitudes = lista(RepoClaimPayment.outData);
const solicitud = solicitudes.find(function (s) { return Number(s.id) === id; });
if (!solicitud)
  throw new Error("@La solicitud de pago " + id + " no existe");

const esUnificada = texto(solicitud.producer).toUpperCase() == "MERGED";
const tieneReclamo = esUnificada
  ? solicitudes.some(function (s) { return Number(s.parentId) === id && Number(s.claimId) > 0; })
  : Number(solicitud.claimId) > 0;

if (tieneReclamo) {
  avisos.push("La solicitud es de reclamo: su asiento lo genera la plantilla PagoReclamo y no se valida aquí.");
  return resultado({ template: "PagoReclamo", lines: [], totalDebit: 0, totalCredit: 0 });
}

const tipoPagoCode = texto(solicitud.paymentType);
if (tipoPagoCode == "" || tipoPagoCode == "0") {
  errores.push("La solicitud no tiene tipo de pago: sin él no se puede saber con qué cuentas se contabiliza.");
  return resultado({ lines: [], totalDebit: 0, totalCredit: 0 });
}

/********************** Plantilla que la contabilizará ************************/

const transacciones = leerTabla(TABLA_TRANSACCIONES);
if (!transacciones)
  throw new Error("@No se pudo leer la tabla " + TABLA_TRANSACCIONES);

const esTesoreria = transacciones.some(function (fila) { return texto(fila.IdTransaccion) == tipoPagoCode; });
const plantillaCodigo = esTesoreria ? PLANTILLA_TESORERIA : PLANTILLA_MANUAL;

doCmd({
  cmd: "RepoTrigger",
  data: {
    operation: "GET",
    filter: "listensTo='ExeClaimPayment'"
  }
});

const disparadores = lista(typeof RepoTrigger === "undefined" || !RepoTrigger || RepoTrigger.ok === false ? [] : RepoTrigger.outData);
const disparadorActivo = disparadores.some(function (d) {
  return d.enabled === true && texto(d.action).indexOf("'" + PLANTILLA_MANUAL + "'") >= 0;
});
if (!disparadorActivo)
  errores.push("Al ejecutar el pago no se generaría asiento: no hay un disparador activo de ExeClaimPayment que corra la plantilla " + PLANTILLA_MANUAL + ".");

doCmd({
  cmd: "RepoTransactionTemplate",
  data: {
    operation: "GET",
    filter: "code='" + plantillaCodigo + "'"
  }
});

const plantilla = typeof RepoTransactionTemplate === "undefined" || !RepoTransactionTemplate || RepoTransactionTemplate.ok === false
  ? null
  : lista(RepoTransactionTemplate.outData)[0];

if (!plantilla) {
  errores.push("La plantilla contable " + plantillaCodigo + " no existe.");
  return resultado({ template: plantillaCodigo, lines: [], totalDebit: 0, totalCredit: 0 });
}
if (plantilla.active !== true)
  errores.push("La plantilla contable " + plantillaCodigo + " está inactiva: la ejecución no generaría el asiento.");

let configuracion = null;
try {
  configuracion = typeof plantilla.jConfig === "string" ? JSON.parse(plantilla.jConfig) : plano(plantilla.jConfig);
} catch (e) {
  configuracion = null;
}
const lineasPlantilla = configuracion ? lista(configuracion.Lines) : [];
if (!configuracion || lineasPlantilla.length == 0) {
  errores.push("La plantilla contable " + plantillaCodigo + " no tiene una configuración compilada con líneas (jConfig).");
  return resultado({ template: plantillaCodigo, lines: [], totalDebit: 0, totalCredit: 0 });
}

/********************** Cadena de datos de la plantilla ************************/

const scan = configuracion.scanCommand || {};
const scanData = scan.data || {};
let cadena = texto(scanData.chain);
let contextoTexto = typeof scanData.context === "string" ? scanData.context : JSON.stringify(scanData.context || {});
const conFiltroSinCeros = cadena == CADENA_SIN_CEROS;

if (texto(scan.cmd) != "ExeChain" || cadena == "") {
  errores.push("La plantilla " + plantillaCodigo + " no trae sus filas con una cadena (scanCommand ExeChain): no se puede simular.");
  return resultado({ template: plantillaCodigo, lines: [], totalDebit: 0, totalCredit: 0 });
}

const contextoEscaneo = { id: id };
try {
  if (conFiltroSinCeros) {
    const envoltura = evaluar(contextoTexto, contextoEscaneo);
    cadena = texto(envoltura && envoltura.chain);
    contextoTexto = typeof envoltura.context === "string" ? envoltura.context : JSON.stringify(envoltura.context || {});
  }
} catch (e) {
  errores.push("El scanCommand de la plantilla " + plantillaCodigo + " no se puede leer: " + texto(e && e.message ? e.message : e));
  return resultado({ template: plantillaCodigo, lines: [], totalDebit: 0, totalCredit: 0 });
}

let contextoCadena = null;
try {
  contextoCadena = plano(evaluar(contextoTexto, contextoEscaneo)) || {};
} catch (e) {
  errores.push("El contexto de la cadena " + cadena + " de la plantilla " + plantillaCodigo + " no se puede evaluar: " + texto(e && e.message ? e.message : e));
  return resultado({ template: plantillaCodigo, chain: cadena, lines: [], totalDebit: 0, totalCredit: 0 });
}
if (esTesoreria)
  contextoCadena.simular = true;

doCmd({
  cmd: "ExeChain",
  data: {
    chain: cadena,
    context: JSON.stringify(contextoCadena)
  }
});

if (!ExeChain || ExeChain.ok !== true) {
  errores.push(mensajeDe(ExeChain, "La cadena " + cadena + " no respondió"));
  return resultado({ template: plantillaCodigo, chain: cadena, lines: [], totalDebit: 0, totalCredit: 0 });
}

const respuestaCadena = plano(ExeChain.outData);
const filas = Array.isArray(respuestaCadena)
  ? respuestaCadena
  : (respuestaCadena !== null && typeof respuestaCadena === "object" ? [respuestaCadena] : []);

/********************** Líneas como las arma el motor ************************/

const lineasAsiento = [];
let referencia = "";
const usarClaveUnica = configuracion.uniqueKey !== undefined && configuracion.uniqueKey !== null && texto(configuracion.uniqueKey) != "";

for (let f = 0; f < filas.length; f++) {
  const ctx = plano(filas[f]) || {};
  const lineasFila = [];
  let debitoFila = 0;
  let creditoFila = 0;
  const actualizarDiferencia = function () {
    const diferencia = (debitoFila - creditoFila) / 100;
    ctx.diff = diferencia;
    ctx.diffDebit = diferencia < 0 ? -diferencia : 0;
    ctx.diffCredit = diferencia > 0 ? diferencia : 0;
  };
  actualizarDiferencia();

  let claveFila = "";
  try {
    claveFila = texto(evaluar(usarClaveUnica ? configuracion.uniqueKey : (configuracion.reference || "'NoRef'"), ctx));
  } catch (e) {
    errores.push("La " + (usarClaveUnica ? "clave (uniqueKey)" : "referencia") + " de la plantilla no se puede calcular: " + texto(e && e.message ? e.message : e));
  }

  const armarLinea = function (linea, numero) {
    const nombre = "línea " + (numero + 1) + " de la plantilla";
    ctx.lineNumber = lineasFila.length + 1;
    const cuenta = texto(evaluar(linea.account, ctx));
    const debito = linea.debit === undefined || linea.debit === null || texto(linea.debit) == "" ? 0 : evaluar(linea.debit, ctx);
    const credito = linea.credit === undefined || linea.credit === null || texto(linea.credit) == "" ? 0 : evaluar(linea.credit, ctx);
    if (typeof debito !== "number" || !isFinite(debito) || typeof credito !== "number" || !isFinite(credito)) {
      errores.push("La " + nombre + " no da un monto numérico (débito " + texto(debito) + ", crédito " + texto(credito) + ").");
      return;
    }
    let comentario = "";
    try {
      comentario = linea.comments === undefined || linea.comments === null ? "" : texto(evaluar(linea.comments, ctx));
    } catch (e) {
      avisos.push("El comentario de la " + nombre + " no se puede calcular: " + texto(e && e.message ? e.message : e));
    }
    let orden = lineasFila.length + 1;
    try {
      if (linea.order !== undefined && linea.order !== null && texto(linea.order) != "")
        orden = Number(evaluar(linea.order, ctx)) || orden;
    } catch (e) {
      orden = lineasFila.length + 1;
    }
    lineasFila.push({ order: orden, account: cuenta, debit: Math.round(debito * 100) / 100, credit: Math.round(credito * 100) / 100, comments: comentario, templateLine: numero + 1 });
    debitoFila += centavos(debito);
    creditoFila += centavos(credito);
    actualizarDiferencia();
  };

  for (let i = 0; i < lineasPlantilla.length; i++) {
    const linea = lineasPlantilla[i] || {};
    ctx.lineIndex = i;
    const noSimuladas = CLAVES_NO_SIMULADAS.filter(function (k) { return linea[k] !== undefined && linea[k] !== null; });
    if (noSimuladas.length > 0)
      avisos.push("La línea " + (i + 1) + " de la plantilla usa " + noSimuladas.join(", ") + ": esa parte no se simula.");
    try {
      if (linea.condition !== undefined && linea.condition !== null && texto(linea.condition) != "") {
        const condicion = evaluar(linea.condition, ctx);
        if (typeof condicion !== "boolean") {
          errores.push("La condición de la línea " + (i + 1) + " de la plantilla no da verdadero o falso: " + texto(linea.condition));
          continue;
        }
        if (!condicion)
          continue;
      }
      if (linea.map !== undefined && linea.map !== null && texto(linea.map) != "") {
        const elementos = evaluar(linea.map, ctx);
        if (!Array.isArray(elementos)) {
          errores.push("El map de la línea " + (i + 1) + " de la plantilla no da una lista: " + texto(linea.map));
          continue;
        }
        let indice = 0;
        for (let k = 0; k < elementos.length; k++) {
          ctx.item = elementos[k];
          ctx.mapIndex = indice;
          if (linea.mapCondition !== undefined && linea.mapCondition !== null && texto(linea.mapCondition) != "") {
            const pasa = evaluar(linea.mapCondition, ctx);
            if (typeof pasa !== "boolean") {
              errores.push("La mapCondition de la línea " + (i + 1) + " de la plantilla no da verdadero o falso: " + texto(linea.mapCondition));
              break;
            }
            if (!pasa)
              continue;
          }
          armarLinea(linea, i);
          indice++;
        }
      } else {
        armarLinea(linea, i);
      }
    } catch (e) {
      errores.push("La línea " + (i + 1) + " de la plantilla falla al calcularse: " + texto(e && e.message ? e.message : e));
    }
  }

  // con cmdPlantillaScanSinCeros, una fila cuyas líneas dan todas 0 no genera asiento
  const conMonto = lineasFila.some(function (l) { return l.debit != 0 || l.credit != 0; });
  if (conFiltroSinCeros && !conMonto)
    continue;

  lineasFila.forEach(function (l) {
    if (l.account == "")
      errores.push("La línea " + l.templateLine + " de la plantilla no tiene cuenta contable (el motor rechaza el asiento).");
    if (l.debit != 0 && l.credit != 0)
      errores.push("La línea " + l.templateLine + " de la plantilla tiene débito y crédito a la vez en la cuenta " + l.account + ".");
  });
  if (debitoFila != creditoFila)
    errores.push("El asiento no cuadra: débitos " + (debitoFila / 100).toFixed(2) + ", créditos " + (creditoFila / 100).toFixed(2) + ", diferencia " + ((debitoFila - creditoFila) / 100).toFixed(2) + ".");

  if (claveFila != "") {
    referencia = referencia == "" ? claveFila : referencia + ", " + claveFila;
    doCmd({
      cmd: "RepoTransaction",
      data: {
        operation: "GET",
        filter: "templateCode='" + plantillaCodigo + "' AND " + (usarClaveUnica ? "uniqueKey" : "reference") + "='" + claveFila.replace(/'/g, "''") + "'"
      }
    });
    const existentes = typeof RepoTransaction === "undefined" || !RepoTransaction || RepoTransaction.ok === false ? [] : lista(RepoTransaction.outData);
    if (existentes.length > 0)
      avisos.push("Ya existe el asiento " + texto(existentes[0].id) + " de la plantilla " + plantillaCodigo + " con " + (usarClaveUnica ? "la clave " : "la referencia ") + claveFila + ": al ejecutar, la plantilla no generará otro.");
  }

  lineasFila.forEach(function (l) { lineasAsiento.push(l); });
}

if (!lineasAsiento.some(function (l) { return l.debit != 0 || l.credit != 0; }))
  errores.push("La ejecución no generaría ningún asiento con montos para esta solicitud (tipo de pago " + tipoPagoCode + ", plantilla " + plantillaCodigo + ").");

/********************** Cuentas del catálogo ************************/

const cuentasVistas = {};
lineasAsiento.forEach(function (l) {
  if (l.account == "" || cuentasVistas[l.account] !== undefined)
    return;
  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "CatalogAccount",
      filter: "code='" + l.account.replace(/'/g, "''") + "'",
      fields: "code,name,isDetail"
    }
  });
  const cuenta = plano(LoadEntity.outData);
  cuentasVistas[l.account] = cuenta || null;
  if (!cuenta)
    errores.push("La cuenta contable " + l.account + " (línea " + l.templateLine + " de la plantilla) no existe en el catálogo de cuentas.");
  else if (cuenta.isDetail !== true)
    errores.push("La cuenta contable " + l.account + " (" + texto(cuenta.name) + ") no es de detalle: no admite movimientos.");
});
lineasAsiento.forEach(function (l) {
  const cuenta = cuentasVistas[l.account];
  l.accountName = cuenta ? texto(cuenta.name) : "";
});

/********************** Período contable ************************/

const hoy = new Date();
const anio = hoy.getUTCFullYear();
const mes = hoy.getUTCMonth() + 1;
doCmd({
  cmd: "LoadEntity",
  data: {
    entity: "Closure",
    filter: "year=" + anio + " AND month=" + mes + " AND status>0",
    fields: "id,organizationId"
  }
});
const cierre = plano(LoadEntity.outData);
if (cierre) {
  if (cierre.organizationId === null || cierre.organizationId === undefined)
    errores.push("El mes contable " + mes + "/" + anio + " está cerrado: el asiento no se podría registrar.");
  else
    avisos.push("El mes contable " + mes + "/" + anio + " está cerrado para la organización " + texto(cierre.organizationId) + ".");
}

/********************** Resultado ************************/

lineasAsiento.sort(function (a, b) { return a.order - b.order; });

let totalDebito = 0;
let totalCredito = 0;
lineasAsiento.forEach(function (l) {
  totalDebito += centavos(l.debit);
  totalCredito += centavos(l.credit);
});

return resultado({
  template: plantillaCodigo,
  chain: cadena,
  reference: referencia,
  lines: lineasAsiento,
  totalDebit: totalDebito / 100,
  totalCredit: totalCredito / 100
});
