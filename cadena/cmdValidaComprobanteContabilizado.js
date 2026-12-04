//block
//noreplace
/*
 * @name cmdValidaComprobanteContabilizado
 * @version 2
 * @created 2026-11-11 (MSN-000108, AXX-8867)
 * @changed 2026-12-04 (MSN-000325, AXX-13571) v2: DELETE de un comprobante contabilizado SIN líneas se admite: no tiene
 *          importes y ReverseTransaction lo rechaza («no lines to reverse»); sin esta salida bloquea el cierre del mes.
 * @purpose Cadena de las reglas de bloqueo previas trgContabilizado*: rechaza modificar o eliminar un comprobante
 *          contabilizado (Transaction.status = 1), sus líneas y sus registros analíticos, por pantalla o por API.
 *          Revertir (ReverseTransaction), clonar (alta de un comprobante nuevo) y contabilizar (PostTransaction)
 *          no pasan por esta cadena.
 * @context El que arma el motor para una regla interceptora: { origin: { cmd, data }, sysOrganization }.
 * Sólo lee (getScalar): no llama comandos. Si algo falla, rechaza la operación (falla cerrada).
 * Criterios:
 *  - RepoTransaction UPDATE: rechaza si está contabilizado el comprobante, el dueño guardado de alguna línea incluida
 *    (o el transactionId que traiga la línea) o el dueño guardado de algún registro analítico incluido (Auxiliaries,
 *    Amounts, CostCenters). DELETE: el comprobante guardado. MERGE: rechazado mientras haya comprobantes
 *    contabilizados. ADD: sin validación (un alta no modifica comprobantes existentes; así se clona).
    DELETE de un comprobante contabilizado sin ninguna línea: admitido (v2).
 *  - RepoTransactionLineAmount/Aux/CostCenter ADD, UPDATE y DELETE: el comprobante dueño de la línea indicada
 *    (transactionLineId) y el de la fila guardada (id). MERGE: rechazado mientras haya comprobantes contabilizados.
 */
const MSG = 'El comprobante está contabilizado y no admite modificaciones. Solo se puede revertir (Reverse) o clonar.';
const ANALITICAS = {
  RepoTransactionLineAmount: 'TransactionLineAmount',
  RepoTransactionLineAux: 'TransactionLineAux',
  RepoTransactionLineCostCenter: 'TransactionLineCostCenter'
};
const HIJOS = { Auxiliaries: 'TransactionLineAux', Amounts: 'TransactionLineAmount', CostCenters: 'TransactionLineCostCenter' };
const LOTE = 1000; // ids por consulta: SQL Server admite hasta 2100 parámetros

let comando = '';
try {
  const origen = (context && context.origin) || {};
  comando = String(origen.cmd || '');
  return validar(comando, origen.data || {});
} catch (e) {
  const detalle = e && e.message ? e.message : String(e);
  return { ok: false, msg: 'No se pudo validar si el comprobante está contabilizado' + (comando ? ' (' + comando + ')' : '') + ': ' + detalle + '. La operación no se ejecutó.' };
}

function validar(cmd, datos) {
  if (cmd === 'RepoTransaction') return validarComprobante(datos);
  if (ANALITICAS[cmd]) return validarAnalitica(cmd, datos);
  return { ok: true, msg: 'Sin validación de comprobante contabilizado para ' + (cmd || 'este comando') + '.' };
}

function validarComprobante(datos) {
  const op = operacion(datos);
  if (op === 'MERGE') return hayContabilizados() ? rechazo() : { ok: true, msg: 'No hay comprobantes contabilizados.' };
  if (op !== 'UPDATE' && op !== 'DELETE') return { ok: true, msg: 'Operación ' + op + ' sin validación de comprobante contabilizado.' };
  const e = campo(datos, 'entity') || {};
  const id = entero(campo(e, 'id'));
  const comprobantes = conjunto();
  comprobantes.agregar(id);
  if (op === 'DELETE') {
    if (!contabilizado('t.id', comprobantes.lista)) return sinContabilizar(id);
    return sinLineas(id) ? { ok: true, msg: 'Comprobante ' + id + ' contabilizado sin líneas: no tiene importes y se puede eliminar.' } : rechazo();
  }
  const lineas = conjunto();
  const hijos = {};
  Object.keys(HIJOS).forEach(function (nombre) { hijos[HIJOS[nombre]] = conjunto(); });
  const lista = campo(e, 'Lines');
  if (Array.isArray(lista)) {
    for (const l of lista) {
      comprobantes.agregar(campo(l, 'transactionId'));
      lineas.agregar(campo(l, 'id'));
      for (const nombre of Object.keys(HIJOS)) {
        const filas = campo(l, nombre);
        if (Array.isArray(filas)) for (const f of filas) hijos[HIJOS[nombre]].agregar(campo(f, 'id'));
      }
    }
  }
  if (contabilizado('t.id', comprobantes.lista) || contabilizado('l.id', lineas.lista)) return rechazo();
  for (const tabla of Object.keys(hijos)) if (contabilizado('x.id', hijos[tabla].lista, tabla)) return rechazo();
  return sinContabilizar(id);
}

function validarAnalitica(cmd, datos) {
  const op = operacion(datos);
  if (op === 'MERGE') return hayContabilizados() ? rechazo() : { ok: true, msg: 'No hay comprobantes contabilizados.' };
  if (op !== 'ADD' && op !== 'UPDATE' && op !== 'DELETE') return { ok: true, msg: 'Operación ' + op + ' sin validación de comprobante contabilizado.' };
  const e = campo(datos, 'entity') || {};
  const lineas = conjunto();
  lineas.agregar(campo(e, 'transactionLineId'));
  const filas = conjunto();
  filas.agregar(campo(e, 'id'));
  if (contabilizado('l.id', lineas.lista) || contabilizado('x.id', filas.lista, ANALITICAS[cmd])) return rechazo();
  return { ok: true, msg: 'Línea de un comprobante sin contabilizar.' };
}

// ¿Algún comprobante contabilizado es dueño de estos ids? columna: 't.id' comprobantes, 'l.id' líneas, 'x.id' filas de tabla.
function contabilizado(columna, ids, tabla) {
  const desde = columna === 't.id' ? '[Transaction] t' :
    '[Transaction] t JOIN TransactionLine l ON l.transactionId = t.id' +
    (columna === 'x.id' ? ' JOIN ' + tabla + ' x ON x.transactionLineId = l.id' : '');
  for (let i = 0; i < ids.length; i += LOTE) {
    const r = getScalar('TOP 1 t.id FROM ' + desde + ' WHERE t.status = 1 AND ' + columna + ' IN @ids', { ids: ids.slice(i, i + LOTE) });
    if (r !== null && r !== undefined) return true;
  }
  return false;
}

// Un comprobante contabilizado sin líneas no tiene importes ni se puede revertir: borrarlo es la única salida.
function sinLineas(id) {
  if (!(id > 0)) return false;
  const r = getScalar('TOP 1 l.id FROM TransactionLine l WHERE l.transactionId IN @ids', { ids: [id] });
  return r === null || r === undefined;
}

function hayContabilizados() {
  const r = getScalar('TOP 1 t.id FROM [Transaction] t WHERE t.status = 1');
  return r !== null && r !== undefined;
}

function rechazo() {
  return { ok: false, msg: MSG };
}

function sinContabilizar(id) {
  return { ok: true, msg: 'Comprobante ' + id + ' sin contabilizar.' };
}

function conjunto() {
  const vistos = {};
  const lista = [];
  return {
    lista: lista,
    agregar: function (v) {
      const n = entero(v);
      if (n > 0 && !vistos[n]) {
        vistos[n] = true;
        lista.push(n);
      }
    }
  };
}

function operacion(datos) {
  return String(campo(datos, 'operation') || '').toUpperCase();
}

function campo(o, nombre) {
  if (o === null || o === undefined || typeof o !== 'object') return undefined;
  if (nombre in o) return o[nombre];
  const buscado = nombre.toLowerCase();
  const clave = Object.keys(o).find(function (k) { return k.toLowerCase() === buscado; });
  return clave === undefined ? undefined : o[clave];
}

// Un id fuera del rango int no existe en la base; descartarlo evita que getScalar falle (su error no se puede atrapar).
function entero(v) {
  const n = Number(v);
  return isFinite(n) && Math.abs(n) <= 2147483647 ? Math.trunc(n) : 0;
}
