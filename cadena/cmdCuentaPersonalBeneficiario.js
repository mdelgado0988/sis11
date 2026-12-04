//block
//noreplace
/**
 * Name: cmdCuentaPersonalBeneficiario
 * Purpose: Vista 82 CLPagos, solicitud de pago: si el beneficiario elegido no tiene ninguna cuenta, le crea la cuenta
 *   «Personal» (de tránsito, en la moneda de la solicitud) y devuelve sus cuentas para el combo Cuenta Destino.
 * Author: aiden_mission_configurator
 */
/*
 * @created 2026-12-04 (MSN-000327 / AXX-13619, globaluat)
 * @param context.contactId Id del contacto beneficiario.
 * @param context.currency Moneda de la solicitud; vacía = Main.defaultCurrency.
 * @test: { contactId: 390, currency: "USD" }
 * Salida: { created, accountId, accounts: [{ id, accNo, name, currency, type }] }. accountId es la cuenta a
 *   preseleccionar cuando el contacto tiene exactamente una; si tiene varias, null.
 * Efectos: sólo cuando el contacto no tiene ninguna cuenta: RepoAccount ADD { holderId, name y accNo "Personal",
 *   type TRANSIT, currency }, la misma forma que las cuentas «Personal» ya creadas a mano en globaluat (cuenta 65).
 *   Con cuentas, sólo lee: una segunda llamada no crea otra.
 */

const NOMBRE_CUENTA = "Personal";

const entrada = (typeof context === "string") ? JSON.parse(context) : (context || {});

function texto(valor) {
  return valor === null || valor === undefined ? "" : String(valor).trim();
}

function lista(valor) {
  if (Array.isArray(valor))
    return valor;
  if (valor && typeof valor.length === "number")
    return Array.prototype.slice.call(valor);
  return [];
}

function resumen(cuenta) {
  return {
    id: Number(cuenta.id),
    accNo: texto(cuenta.accNo),
    name: texto(cuenta.name),
    currency: texto(cuenta.currency),
    type: texto(cuenta.type)
  };
}

function cuentasDelContacto(contactoId) {
  doCmd({
    cmd: "RepoAccount",
    data: {
      operation: "GET",
      filter: `holderId=${contactoId}`
    }
  });
  if (!RepoAccount || RepoAccount.ok === false)
    throw new Error("@No se pudieron leer las cuentas del beneficiario " + contactoId);
  return lista(RepoAccount.outData).map(resumen);
}

/********************** Beneficiario ************************/

const contactId = Number(entrada.contactId);
if (!(contactId > 0) || Math.floor(contactId) !== contactId)
  throw new Error("@Seleccione un beneficiario válido");

doCmd({
  cmd: "LoadEntity",
  data: {
    entity: "Contact",
    filter: `id=${contactId}`,
    fields: "id"
  }
});
if (!LoadEntity.outData)
  throw new Error("@El beneficiario " + contactId + " no existe");

const cuentas = cuentasDelContacto(contactId);
if (cuentas.length > 0) {
  return {
    created: false,
    accountId: cuentas.length == 1 ? cuentas[0].id : null,
    accounts: cuentas
  };
}

/********************** Cuenta «Personal» ************************/

let moneda = texto(entrada.currency);
if (moneda == "") {
  doCmd({ cmd: "GetConfig", data: { path: "$.Main.defaultCurrency" } });
  moneda = GetConfig && GetConfig.ok !== false ? texto(GetConfig.outData) : "";
}
if (moneda == "")
  throw new Error("@Elija la moneda de la solicitud antes del beneficiario: sin ella no se puede crear su cuenta");

log(`El beneficiario ${contactId} no tiene cuentas: se crea la cuenta ${NOMBRE_CUENTA} en ${moneda}`);

doCmd({
  cmd: "RepoAccount",
  data: {
    operation: "ADD",
    entity: {
      holderId: contactId,
      name: NOMBRE_CUENTA,
      accNo: NOMBRE_CUENTA,
      type: "TRANSIT",
      currency: moneda,
      openingAmount: 0
    }
  }
});
if (!RepoAccount || RepoAccount.ok === false)
  throw new Error("@No se pudo crear la cuenta " + NOMBRE_CUENTA + " del beneficiario " + contactId + ": " + texto(RepoAccount && RepoAccount.msg));

const creada = resumen(lista(RepoAccount.outData)[0] || {});
if (!(creada.id > 0))
  throw new Error("@La cuenta " + NOMBRE_CUENTA + " del beneficiario " + contactId + " no devolvió su id");

return {
  created: true,
  accountId: creada.id,
  accounts: [creada]
};
