//block
//noreplace
/**
 * Name: cmdContabilizaPagoTesoreriaDTO
 * Purpose: Contexto de la plantilla contable PagoTesoreria (solicitudes manuales de tesorería sin reclamo): variables
 *   de la solicitud, cada impuesto, deducción y retención como variable propia, y las líneas de la tabla
 *   cfgTransaccionesTesoreria del tipo de pago ya resueltas.
 * Author: aiden_mission_configurator
 */
/*
 * @created 2026-11-27
 * @param context.id Id de la solicitud de pago (ClaimPayment), sin reclamo.
 * @param context.simular true = la solicitud todavía no está ejecutada: lo manda cmdValidaAsientoSolicitudPago para
 *   simular el asiento antes de enviarla a aprobación. La plantilla no lo manda.
 * @test: { id: 23 }
 * @version 1.0 (2026-11-27, MSN-000285 / AXX-12159) Devuelve las variables de la solicitud con nombre
 *   (NumeroSolicitud, MontoCheque, MontoPago, Beneficiario, Concepto, NumeroReclamo, CodigoAsegurado, CodigoTipoPago,
 *   TipoPago, Moneda) y en lineas las filas de cfgTransaccionesTesoreria del tipo de pago (IdTransaccion,
 *   NombreTransaccion, Linea, VariableDebito, VariableCredito, CuentaContable, Descripcion) ya resueltas:
 *   VariableDebito y VariableCredito traen MontoCheque, MontoPago o un monto fijo que se contabiliza tal cual;
 *   Descripcion es texto con variables entre llaves, p. ej. {Concepto}. Devuelve [] si la solicitud tiene reclamo
 *   (la contabiliza PagoReclamo) o si su tipo de pago no está en la tabla (la contabiliza PagoSolicitudManual).
 *   Valida que la solicitud esté ejecutada, que las cuentas existan en el catálogo y que el asiento cuadre.
 * @version 1.1 (2026-12-04, MSN-000327 / AXX-13619) Cada impuesto, deducción o retención del catálogo
 *   ValueAddedCatalog es una variable de monto: Impuesto<código> (TAX), Deduccion<código> (DED), Retencion<código>
 *   (RET), con la suma de esas líneas de la solicitud y de sus hijas si es unificada (0 si no la tiene), más
 *   TotalImpuestos, TotalDeducciones y TotalRetenciones. Sirven en VariableDebito, VariableCredito y {Descripcion}
 *   de la tabla y en la plantilla (_Impuesto13, _TotalRetenciones). Devuelve también impuestos (variable, codigo,
 *   tipo, nombre, tasa, base, monto) para líneas con map. Con context.simular = true no exige que la solicitud
 *   esté ejecutada. Las variables anteriores no cambian.
 * @version 1.2 (2026-12-07, MSN-000331 / AXX-14031) MontoManual en VariableDebito o VariableCredito: el monto de esa
 *   línea lo ingresa el usuario en la solicitud (vista 82 CLPagos) y se guarda en ClaimPayment.jDetail como
 *   {"manualAmounts":[{key, line, side, amount, account, description}]}, con key = tipoPago-<tipo de pago>-<línea
 *   con dos dígitos> (p. ej. tipoPago-898-03) y side debit o credit. Cada línea toma el monto de su clave. Error que
 *   nombra línea y cuenta, al contabilizar y al simular (cmdValidaAsientoSolicitudPago): falta el monto, no es un
 *   número mayor que cero, quedó del otro lado o de otra cuenta, sobra un monto que ya no corresponde a una línea
 *   MontoManual del tipo de pago, o la línea tiene MontoManual en débito y crédito a la vez. MontoManual no cambia
 *   el bruto ni el total de la solicitud; el asiento tiene que cuadrar como siempre.
 */

/********************** Utilitarios ************************/

const TABLA_TRANSACCIONES = "cfgTransaccionesTesoreria";
const VARIABLES_MONTO_SOLICITUD = ["MontoCheque", "MontoPago"];
const VARIABLE_MANUAL = "MontoManual";
const LADOS_MANUAL = { debit: "débito", credit: "crédito" };
const PREFIJOS_IMPUESTO = { TAX: "Impuesto", DED: "Deduccion", RET: "Retencion" };
const TOTALES_IMPUESTO = { TAX: "TotalImpuestos", DED: "TotalDeducciones", RET: "TotalRetenciones" };

function texto(valor) {
  return valor === null || valor === undefined ? "" : String(valor).trim();
}

function redondear(valor) {
  return Math.round(((Number(valor) || 0) + Number.EPSILON) * 100) / 100;
}

function leerTabla(nombre) {
  doCmd({
    cmd: "GetFullTable",
    data: {
      table: nombre
    }
  });

  const respuesta = typeof GetFullTable === "undefined" ? null : GetFullTable;
  if (!respuesta || respuesta.ok === false)
    return null;

  const filas = Array.isArray(respuesta.outData) ? respuesta.outData : [];
  const encabezado = filas.length > 0 && Array.isArray(filas[0]) ? filas[0] : [];
  const registros = [];
  for (let i = 1; i < filas.length; i++) {
    const valores = Array.isArray(filas[i]) ? filas[i] : [];
    const registro = {};
    for (let j = 0; j < encabezado.length; j++)
      registro[texto(encabezado[j])] = valores[j];
    registros.push(registro);
  }
  return registros;
}

function nombreContacto(contactoId) {
  if (!(Number(contactoId) > 0))
    return "";

  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "Contact",
      filter: `id=${Number(contactoId)}`,
      fields: "name,middleName,surname1,surname2"
    }
  });

  const contacto = LoadEntity.outData;
  if (!contacto)
    return "";
  return [contacto.name, contacto.middleName, contacto.surname1, contacto.surname2]
    .map(texto)
    .filter(function (parte) { return parte != ""; })
    .join(" ");
}

function valorMonto(campo, variables, fila, nombresMonto) {
  const valor = texto(campo);
  if (valor == "")
    return 0;
  if (/^-?\d+(\.\d+)?$/.test(valor))
    return redondear(valor);
  if (nombresMonto.indexOf(valor) >= 0)
    return redondear(variables[valor]);
  throw new Error(`@La variable de monto "${valor}" de la línea ${texto(fila.Linea)} del tipo de pago ${texto(fila.IdTransaccion)} en la tabla ${TABLA_TRANSACCIONES} no existe. Use ${nombresMonto.concat([VARIABLE_MANUAL]).join(", ")} o un monto fijo`);
}

// Clave de un monto manual: tipo de pago y línea (dos dígitos), la misma que arma la vista 82 CLPagos.
function claveMontoManual(tipoPagoCode, linea) {
  const lineaTexto = texto(linea);
  const numero = Number(lineaTexto);
  const parte = lineaTexto != "" && Number.isInteger(numero) && numero >= 0
    ? (numero < 10 ? "0" : "") + numero
    : lineaTexto;
  return `tipoPago-${texto(tipoPagoCode)}-${parte}`;
}

// jDetail de la solicitud: {"manualAmounts":[...]}; cualquier otra forma (vacío, el arreglo de detalle nativo) no trae montos manuales.
function montosManualesDe(solicitud) {
  const detalle = texto(solicitud && solicitud.jDetail);
  if (detalle == "")
    return [];
  let leido = null;
  try {
    leido = JSON.parse(detalle);
  } catch (e) {
    return [];
  }
  if (!leido || Array.isArray(leido) || typeof leido !== "object")
    return [];
  return lista(leido.manualAmounts).filter(function (m) { return m && typeof m === "object"; });
}

function textoDescripcion(plantilla, variables, fila) {
  return texto(plantilla).replace(/\{(\w+)\}/g, function (marca, nombre) {
    if (!Object.prototype.hasOwnProperty.call(variables, nombre))
      throw `La variable {${nombre}} de la descripción de la línea ${texto(fila.Linea)} del tipo de pago ${texto(fila.IdTransaccion)} en la tabla ${TABLA_TRANSACCIONES} no existe`;
    return texto(variables[nombre]);
  });
}

function lista(valor) {
  if (Array.isArray(valor))
    return valor;
  if (valor && typeof valor.length === "number")
    return Array.prototype.slice.call(valor);
  return [];
}

function nombreVariableImpuesto(tipo, codigo) {
  const tipoTexto = texto(tipo).toUpperCase();
  const prefijo = PREFIJOS_IMPUESTO[tipoTexto] || ("Cargo" + tipoTexto.replace(/[^A-Za-z0-9]/g, ""));
  return prefijo + texto(codigo).replace(/[^A-Za-z0-9]/g, "");
}

// Una variable por fila del catálogo ValueAddedCatalog (0 si la solicitud no la tiene) y la suma de las líneas
// Taxes de la solicitud y de sus hijas; impuestos lista sólo los que tienen monto, para líneas con map.
function impuestosDeSolicitudes(solicitudes) {
  doCmd({
    cmd: "RepoValueAddedCatalog",
    data: {
      operation: "GET"
    }
  });

  const catalogo = typeof RepoValueAddedCatalog === "undefined" ? null : RepoValueAddedCatalog;
  if (!catalogo || catalogo.ok === false)
    throw new Error("@No se pudo leer el catálogo de impuestos, deducciones y retenciones (ValueAddedCatalog)");

  const variables = { TotalImpuestos: 0, TotalDeducciones: 0, TotalRetenciones: 0 };
  const detalle = {};
  const agregar = function (tipo, codigo, nombre, tasa) {
    const variable = nombreVariableImpuesto(tipo, codigo);
    if (!detalle[variable]) {
      detalle[variable] = { variable: variable, codigo: texto(codigo), tipo: texto(tipo).toUpperCase(), nombre: texto(nombre), tasa: Number(tasa) || 0, base: 0, monto: 0 };
      variables[variable] = 0;
    }
    return detalle[variable];
  };

  lista(catalogo.outData).forEach(function (fila) { agregar(fila.taxType, fila.code, fila.name, fila.rate); });

  lista(solicitudes).forEach(function (solicitud) {
    lista(solicitud.Taxes).forEach(function (linea) {
      const item = agregar(linea.taxType, linea.valueAddedCode, linea.taxName, linea.rate);
      const monto = Number(linea.amount) || 0;
      item.monto += monto;
      item.base += Number(linea.grossAmount) || 0;
      const total = TOTALES_IMPUESTO[item.tipo];
      if (total)
        variables[total] += monto;
    });
  });

  Object.keys(TOTALES_IMPUESTO).forEach(function (tipo) {
    variables[TOTALES_IMPUESTO[tipo]] = redondear(variables[TOTALES_IMPUESTO[tipo]]);
  });

  const impuestos = [];
  Object.keys(detalle).forEach(function (variable) {
    const item = detalle[variable];
    item.monto = redondear(item.monto);
    item.base = redondear(item.base);
    variables[variable] = item.monto;
    if (item.monto != 0)
      impuestos.push(item);
  });
  impuestos.sort(function (a, b) {
    if (a.tipo != b.tipo)
      return a.tipo < b.tipo ? -1 : 1;
    const numeroA = Number(a.codigo);
    const numeroB = Number(b.codigo);
    if (!isNaN(numeroA) && !isNaN(numeroB) && numeroA != numeroB)
      return numeroA - numeroB;
    return a.codigo < b.codigo ? -1 : (a.codigo > b.codigo ? 1 : 0);
  });

  return { variables: variables, impuestos: impuestos };
}

/********************** Datos de la solicitud de pago ************************/

log('Iniciando recuperación DTO pago tesorería');

const id = Number(context.id ?? 0);
if (!(id > 0))
  throw "No se recibió el id de la solicitud de pago";

const simular = context.simular === true || texto(context.simular).toLowerCase() == "true";

log('Recuperando datos del pago');

doCmd({
  cmd: "RepoClaimPayment",
  data: {
    operation: "GET",
    filter: `id=${id} OR parentId=${id}`,
    include: ["Taxes"]
  }
});

if (!RepoClaimPayment || RepoClaimPayment.ok === false)
  throw "No se pudo leer la solicitud de pago";

const solicitudes = Array.isArray(RepoClaimPayment.outData) ? RepoClaimPayment.outData : [];
const payment = solicitudes.find(function (s) { return Number(s.id) === id; });
if (!payment)
  throw "No se recuperó ninguna solicitud";

const esUnificada = texto(payment.producer).toUpperCase() == "MERGED";
const tieneReclamo = esUnificada
  ? solicitudes.some(function (s) { return Number(s.parentId) === id && Number(s.claimId) > 0; })
  : Number(payment.claimId) > 0;

if (tieneReclamo) {
  log('Solicitud de reclamo: la contabiliza PagoReclamo');
  return [];
}

const tipoPagoCode = texto(payment.paymentType);
if (tipoPagoCode == "")
  throw "Solicitud no posee un tipo de pago válido";

/********************** Transacciones del tipo de pago ************************/

log('Recuperando transacciones del tipo de pago');

const transacciones = leerTabla(TABLA_TRANSACCIONES);
if (!transacciones)
  throw `No se pudo leer la tabla ${TABLA_TRANSACCIONES}`;

const filasTipoPago = transacciones
  .filter(function (fila) { return texto(fila.IdTransaccion) == tipoPagoCode; })
  .sort(function (a, b) { return (Number(texto(a.Linea)) || 0) - (Number(texto(b.Linea)) || 0); });

if (filasTipoPago.length == 0) {
  log(`El tipo de pago ${tipoPagoCode} no está en ${TABLA_TRANSACCIONES}: lo contabiliza PagoSolicitudManual`);
  return [];
}

if (!simular && texto(payment.entityState) != "EXECUTED")
  throw `La solicitud ${id} no está ejecutada (estado ${texto(payment.entityState)}); se contabiliza al ejecutar el pago`;

/********************** Datos del tipo de pago ************************/

doCmd({
  cmd: "LoadEntity",
  data: {
    entity: "PaymentTypeCatalog",
    filter: `code='${tipoPagoCode}'`,
    fields: "name"
  }
});

const tipoPagoData = LoadEntity.outData;
if (!tipoPagoData)
  throw `El tipo de pago ${tipoPagoCode} no existe en el catálogo de tipos de pago`;

const tipoPago = texto(tipoPagoData.name);

/********************** Reclamo y asegurado ************************/

let numeroReclamo = "";
if (Number(payment.claimId) > 0) {
  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "Claim",
      filter: `id=${Number(payment.claimId)}`,
      fields: "code"
    }
  });
  numeroReclamo = LoadEntity.outData ? texto(LoadEntity.outData.code) : "";
}

let codigoAsegurado = "";
if (Number(payment.lifePolicyId) > 0) {
  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "LifePolicy",
      filter: `id=${Number(payment.lifePolicyId)}`,
      fields: "holderId"
    }
  });
  codigoAsegurado = LoadEntity.outData ? texto(LoadEntity.outData.holderId) : "";
}

/********************** Variables de la solicitud ************************/

log('Armando variables de la solicitud');

const montoCheque = redondear(payment.total);
const montoBruto = redondear(payment.grossAmount);

const variables = {
  NumeroSolicitud: id,
  MontoCheque: montoCheque,
  MontoPago: montoBruto != 0 ? montoBruto : montoCheque,
  Beneficiario: nombreContacto(payment.contactId),
  Concepto: texto(payment.concept),
  NumeroReclamo: numeroReclamo,
  CodigoAsegurado: codigoAsegurado,
  CodigoTipoPago: tipoPagoCode,
  TipoPago: tipoPago,
  Moneda: texto(payment.currency)
};

log('Armando variables de impuestos, deducciones y retenciones');

const impuestosSolicitud = impuestosDeSolicitudes(solicitudes);
const nombresImpuesto = Object.keys(impuestosSolicitud.variables).filter(function (nombre) {
  return !Object.prototype.hasOwnProperty.call(variables, nombre);
});
nombresImpuesto.forEach(function (nombre) { variables[nombre] = impuestosSolicitud.variables[nombre]; });
const nombresMonto = VARIABLES_MONTO_SOLICITUD.concat(nombresImpuesto);

/********************** Líneas del asiento ************************/

log('Resolviendo líneas de la tabla de transacciones');

const montosManuales = montosManualesDe(payment);
const montoManualPorClave = {};
montosManuales.forEach(function (m) {
  const clave = texto(m.key);
  if (clave != "" && !montoManualPorClave[clave])
    montoManualPorClave[clave] = m;
});
const clavesManualesUsadas = {};
const erroresManuales = [];

// Monto de una línea con MontoManual: el que el usuario guardó en la solicitud para este tipo de pago y esta línea.
// Un problema se anota (no corta) para informar todas las líneas juntas; la línea vale 0 mientras tanto.
function montoManualDeFila(fila, lado) {
  const linea = texto(fila.Linea);
  const cuenta = texto(fila.CuentaContable);
  const ladoTexto = LADOS_MANUAL[lado];
  const clave = claveMontoManual(tipoPagoCode, linea);
  clavesManualesUsadas[clave] = true;
  if (cuenta == "") {
    erroresManuales.push(`La línea ${linea} del tipo de pago ${tipoPagoCode} en la tabla ${TABLA_TRANSACCIONES} tiene ${VARIABLE_MANUAL} y no tiene cuenta contable.`);
    return 0;
  }
  const guardado = montoManualPorClave[clave];
  if (!guardado) {
    erroresManuales.push(`La línea ${linea} requiere un monto manual para la cuenta ${cuenta} (${ladoTexto}).`);
    return 0;
  }
  const ladoGuardado = texto(guardado.side).toLowerCase();
  if (ladoGuardado != lado) {
    erroresManuales.push(`El monto manual de la línea ${linea} se guardó como ${LADOS_MANUAL[ladoGuardado] || ladoGuardado || "sin lado"} y la tabla ${TABLA_TRANSACCIONES} ahora lo pide al ${ladoTexto} (cuenta ${cuenta}): edite la solicitud y vuelva a ingresarlo.`);
    return 0;
  }
  const cuentaGuardada = texto(guardado.account);
  if (cuentaGuardada != "" && cuentaGuardada != cuenta) {
    erroresManuales.push(`El monto manual de la línea ${linea} se ingresó para la cuenta ${cuentaGuardada} y la tabla ${TABLA_TRANSACCIONES} ahora usa la cuenta ${cuenta}: edite la solicitud y confirme el monto.`);
    return 0;
  }
  const montoTexto = texto(guardado.amount);
  const monto = typeof guardado.amount === "number" ? guardado.amount : (/^-?\d+(\.\d+)?$/.test(montoTexto) ? Number(montoTexto) : NaN);
  if (!isFinite(monto) || redondear(monto) < 0) {
    erroresManuales.push(`El monto manual de la línea ${linea} (cuenta ${cuenta}) debe ser un número mayor o igual que cero; tiene "${montoTexto}".`);
    return 0;
  }
  return redondear(monto);
}

const lineas = [];
for (let i = 0; i < filasTipoPago.length; i++) {
  const fila = filasTipoPago[i];
  const manualDebe = texto(fila.VariableDebito) == VARIABLE_MANUAL;
  const manualHaber = texto(fila.VariableCredito) == VARIABLE_MANUAL;
  if (manualDebe && manualHaber)
    throw new Error(`@La línea ${texto(fila.Linea)} del tipo de pago ${tipoPagoCode} en la tabla ${TABLA_TRANSACCIONES} tiene ${VARIABLE_MANUAL} en débito y en crédito a la vez: corrija la tabla`);
  const debe = manualDebe ? montoManualDeFila(fila, "debit") : valorMonto(fila.VariableDebito, variables, fila, nombresMonto);
  const haber = manualHaber ? montoManualDeFila(fila, "credit") : valorMonto(fila.VariableCredito, variables, fila, nombresMonto);
  if (debe == 0 && haber == 0)
    continue;

  const linea = texto(fila.Linea);
  if (debe != 0 && haber != 0)
    throw `La línea ${linea} del tipo de pago ${tipoPagoCode} en la tabla ${TABLA_TRANSACCIONES} tiene débito y crédito a la vez`;

  const cuenta = texto(fila.CuentaContable);
  if (cuenta == "")
    throw `La línea ${linea} del tipo de pago ${tipoPagoCode} en la tabla ${TABLA_TRANSACCIONES} no tiene cuenta contable`;

  lineas.push({
    linea: Number(linea) || i + 1,
    cuenta: cuenta,
    debe: debe,
    haber: haber,
    descripcion: textoDescripcion(fila.Descripcion, variables, fila)
  });
}

// el detalle guardado tiene que seguir correspondiendo a las líneas MontoManual actuales del tipo de pago
montosManuales.forEach(function (m) {
  const clave = texto(m.key);
  if (clave == "" || !clavesManualesUsadas[clave])
    erroresManuales.push(`La solicitud tiene un monto manual (${clave || "sin clave"}, línea ${texto(m.line) || "?"}) que ya no corresponde a una línea ${VARIABLE_MANUAL} del tipo de pago ${tipoPagoCode} en la tabla ${TABLA_TRANSACCIONES}: edite la solicitud y vuelva a guardar los montos.`);
});
if (erroresManuales.length > 0)
  throw new Error("@" + erroresManuales.join(" "));

if (lineas.length == 0) {
  log('La solicitud no tiene montos que contabilizar');
  return [];
}

/********************** Validación de cuentas ************************/

log('Validando cuentas contables');

const cuentasValidadas = {};
for (let i = 0; i < lineas.length; i++) {
  const cuenta = lineas[i].cuenta;
  if (cuentasValidadas[cuenta])
    continue;

  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "CatalogAccount",
      filter: `code='${cuenta.replace(/'/g, "''")}'`,
      fields: "code"
    }
  });

  if (!LoadEntity.outData)
    throw `La cuenta contable ${cuenta} (tipo de pago ${tipoPagoCode}, línea ${lineas[i].linea}) no existe en el catálogo de cuentas. Corríjala en la tabla ${TABLA_TRANSACCIONES}`;
  cuentasValidadas[cuenta] = true;
}

/********************** Cuadre del asiento ************************/

let totalDebe = 0;
let totalHaber = 0;
for (let i = 0; i < lineas.length; i++) {
  totalDebe += lineas[i].debe;
  totalHaber += lineas[i].haber;
}
totalDebe = redondear(totalDebe);
totalHaber = redondear(totalHaber);

if (totalDebe != totalHaber)
  throw new Error(`@El asiento del tipo de pago ${tipoPagoCode} (${tipoPago}) de la solicitud ${id} no cuadra: débitos ${totalDebe}, créditos ${totalHaber}. Revise las variables y los montos fijos de la tabla ${TABLA_TRANSACCIONES}` + (Object.keys(clavesManualesUsadas).length > 0 ? " y los montos manuales de la solicitud" : ""));

/********************** Retornando DTO ************************/

log('Retornando DTO');

return [Object.assign({}, variables, {
  impuestos: impuestosSolicitud.impuestos,
  lineas: lineas,
  totalDebe: totalDebe,
  totalHaber: totalHaber,
  tipoPagoCode: tipoPagoCode,
  tipoPago: tipoPago,
  code: "PagoTesoreria",
  referencia: `Pago Tesorería Solicitud # ${id}`,
  description: `Pago de Solicitud ${id} ${tipoPago}`,
  unique: `TX-PT#${id}`,
  id: id
})];
