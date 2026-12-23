//block
//noreplace
/** Name: cmdInterconexionBase
 * Purpose: Envía a la API de réplicas de Global Bank las tablas que arma cada comando de interconexión. Lee la conexión de sysKeys con getKey, consulta por lotes, ajusta cada campo al tipo del documento, valida el payload, lo envía con el token del banco y cuenta la respuesta. Sin conexión, valida el payload y lo informa.
 * Author: AIDEN (MSN-000058)
 */
/* Versión 1.0.0 (2026-12-23, MSN-000058). No se ejecuta sola: la llaman los seis comandos cmd…Interconexion.

 Entrada (context)
 - servicio: nombre de la configuración en GlobalBank_Interconexion.configuraciones (replica1, registroOro...).
 - juntas: true si todas las tablas viajan en el mismo pedido (factura: encabezado, detalle y total).
 - tablas: [{nombre, campos, sql, forma, lista, respaldo, varias}]
     campos    "nombre:tipo" separados por espacio, en el orden del documento. Tipo: i int, w smallint, t tinyint,
               i26 numeric(26,0), n numérico, n17.2 numeric(17,2), s texto, s23 texto de 23, d fecha, b booleano;
               "!" al final = requerido.
     sql       consulta con @n (filas), @k (último _k leído), @kh (tope de _k), @d y @h (rango de fechas). Devuelve _k (número
               creciente), _x (ID_EXTERNO, opcional), _f (formulario del objeto, opcional), _s (respaldo, opcional) y una
               columna por campo mapeado, con el nombre del campo.
     forma     {campo: nombre del control en el formulario _f}
     lista     control de _f que guarda una lista: sale una fila por elemento y forma apunta a las claves del elemento.
     traducir  {campo: {TEXTO: código}}: el valor que guarda SISos pasa al código que viaja.
     respaldo  true: el campo sin valor se toma de _s, el registro original de SIS9.
     varias    true: un mismo _k puede devolver varias filas.
 - opciones: lo que recibió el comando: desde, hasta, tablas, soloPayload, limite, continuar.

 Valores por defecto (pedido de la misión): número 0, texto vacío, fecha actual. Una fecha que la consulta devuelve en NULL
 es un hecho que no ocurrió (una anulación, por ejemplo) y viaja en null si el documento lo permite.

 SQL justification: las consultas las arma cada comando y solo leen; cada tabla se lee por lotes con _k creciente.
*/
const RAIZ = 'GlobalBank_Interconexion';
const ESTADOS_HTTP = [400, 401, 403, 404, 405, 409, 413, 415, 422, 429, 500, 502, 503, 504];
const TOPES = {t: [0, 255], w: [-32768, 32767], i: [-2147483648, 2147483647]};
const TODO = 9000000000000000;

function texto(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function plano(v) { return v === null || v === undefined ? null : JSON.parse(JSON.stringify(v)); }
function objeto(v) {
  if (v === null || v === undefined || v === '') return null;
  try { return typeof v === 'string' ? JSON.parse(v) : plano(v); } catch (e) { return null; }
}
function sumar(mapa, clave) { mapa[clave] = (mapa[clave] || 0) + 1; }
function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r % 4) + 8).toString(16);
  });
}

// ---------- campos ----------
function leerCampos(def) {
  return def.trim().split(/\s+/).map(function (parte) {
    const m = /^(.+):([a-z])(\d+)?(?:\.(\d+))?(!)?$/.exec(parte);
    if (!m) throw new Error('Definición de campo no válida: ' + parte);
    return {n: m[1], t: m[2], largo: m[3] ? Number(m[3]) : 0, dec: m[4] ? Number(m[4]) : 0, req: m[5] === '!'};
  });
}

function numero(c, v, st) {
  // "121,000.00" y "12-COMERCIO" (código y nombre en una misma opción) son números
  let x = typeof v === 'number' ? v : Number(texto(v).replace(/,/g, '').replace(/^(\d+)\s*-\s*\D.*$/, '$1'));
  if (typeof v === 'boolean') x = v ? 1 : 0;
  if (isNaN(x) || !isFinite(x)) { sumar(st.noNumericos, c.n); return 0; }
  if (c.t === 'n') {
    if (c.largo) {
      const p = Math.pow(10, c.dec);
      x = Math.round(x * p) / p;
      if (Math.abs(x) >= Math.pow(10, c.largo - c.dec)) sumar(st.fueraDeRango, c.n);
    }
    return x;
  }
  x = Math.trunc(x);
  const tope = c.largo ? null : TOPES[c.t];
  if (tope ? (x < tope[0] || x > tope[1]) : Math.abs(x) >= Math.pow(10, c.largo)) sumar(st.fueraDeRango, c.n);
  return x;
}

function fecha(c, v, st) {
  if (v === null) return c.req ? st.ahora : null;
  const s = v instanceof Date ? v.toISOString() : texto(v);
  if (!s) return st.ahora;
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}:\d{2}))?/.exec(s);
  if (!m) { sumar(st.fechasNoValidas, c.n); return st.ahora; }
  return m[1] + 'T' + (m[2] || '00:00:00');
}

function convertir(c, v, st) {
  if (c.t === 'd') return fecha(c, v, st);
  if (c.t === 'b') return v === true || v === 1 || /^(1|true|s|si|sí|y|yes)$/i.test(texto(v));
  if (c.t === 's') {
    let s = texto(v);
    if (c.largo && s.length > c.largo) { s = s.slice(0, c.largo); sumar(st.recortados, c.n); }
    if (!s && c.req) sumar(st.requeridosVacios, c.n);
    return s;
  }
  return texto(v) === '' ? 0 : numero(c, v, st);
}

// valores de un formulario guardado: [{name, userData:[valor], values:[{value, selected}], value}]
function leerForma(crudo) {
  const salida = {};
  const campos = objeto(crudo);
  if (!campos) return salida;
  if (!Array.isArray(campos)) {
    // varios formularios en un solo objeto (los del siniestro): {formulario: "[...]"}
    Object.keys(campos).forEach(function (k) {
      const interno = typeof campos[k] === 'string' && campos[k].charAt(0) === '[' ? objeto(campos[k]) : null;
      if (Array.isArray(interno)) Object.assign(salida, leerForma(interno)); else salida[k] = campos[k];
    });
    return salida;
  }
  campos.forEach(function (f) {
    if (!f || !f.name) return;
    const sel = Array.isArray(f.values) ? f.values.filter(function (x) { return x.selected; })[0] : null;
    const v = Array.isArray(f.userData) && f.userData.length ? f.userData[0] : (sel ? sel.value : f.value);
    // option-1 es la opción sin configurar del diseñador de formularios, no un dato
    salida[f.name] = /^option-\d+$/.test(texto(v)) ? '' : v;
  });
  return salida;
}

function armarFila(t, fila, valores, sufijo, st) {
  const forma = t.forma || {};
  const respaldo = t.respaldo ? (objeto(fila._s) || {}) : {};
  const r = {};
  if (fila._x !== undefined && fila._x !== null) r.ID_EXTERNO = typeof fila._x === 'number' ? fila._x : texto(fila._x) + sufijo;
  t.def.forEach(function (c) {
    let v = forma[c.n] ? valores[forma[c.n]] : fila[c.n];
    if (forma[c.n] && texto(v) === '') v = fila[c.n];
    if (t.respaldo && (v === undefined || v === null || v === '') && respaldo[c.n] !== undefined && respaldo[c.n] !== null) v = respaldo[c.n];
    const codigos = (t.traducir || {})[c.n];
    if (codigos && codigos[texto(v).toUpperCase()] !== undefined) v = codigos[texto(v).toUpperCase()];
    r[c.n] = convertir(c, v, st);
  });
  if (r.ID_EXTERNO !== undefined) {
    if (st.ids[r.ID_EXTERNO]) sumar(st.repetidos, 'ID_EXTERNO');
    st.ids[r.ID_EXTERNO] = true;
  }
  return r;
}

function armarLote(t, filas, st) {
  const cuerpo = [];
  filas.forEach(function (fila) {
    const valores = t.forma || t.lista ? leerForma(fila._f) : {};
    if (!t.lista) { cuerpo.push(armarFila(t, fila, valores, '', st)); return; }
    (objeto(valores[t.lista]) || []).forEach(function (item, i) { cuerpo.push(armarFila(t, fila, item, '_' + (i + 1), st)); });
  });
  return cuerpo;
}

// ---------- entrada ----------
const pedido = plano(context) || {};
const op = objeto(pedido.opciones) || {};
const cfg = objeto(getKey(RAIZ));
if (!cfg || !cfg.url) return {ok: false, msg: 'Falta la clave ' + RAIZ + ' en sysKeys.'};
const configuracion = (cfg.configuraciones || {})[pedido.servicio];
if (!configuracion) return {ok: false, msg: 'Falta ' + RAIZ + '.configuraciones.' + pedido.servicio + ' en sysKeys.'};

const inicio = Date.now();
const ahora = new Date(inicio + Number(cfg.zonaHoraria || 0) * 3600000).toISOString().slice(0, 19);
const hasta = texto(op.hasta) || ahora.slice(0, 10);
const desde = texto(op.desde) || ahora.slice(0, 8) + '01';
const esFecha = function (s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return !!m && Number(m[2]) >= 1 && Number(m[2]) <= 12 && Number(m[3]) >= 1 && Number(m[3]) <= new Date(Number(m[1]), Number(m[2]), 0).getDate();
};
if (!esFecha(desde) || !esFecha(hasta)) return {ok: false, msg: 'desde y hasta van con formato AAAA-MM-DD.'};
if (desde > hasta) return {ok: false, msg: 'La fecha desde (' + desde + ') es posterior a la fecha hasta (' + hasta + ').'};

const soloPayload = op.soloPayload === true || op.soloPayload === 'true';
const limite = parseInt(op.limite, 10) > 0 ? parseInt(op.limite, 10) : 0;
const porLote = parseInt(cfg.filasPorLote, 10) || 200;
const pedidas = Array.isArray(op.tablas) ? op.tablas.map(function (x) { return texto(x).toLowerCase(); }) : [];
const conocidas = pedido.tablas.map(function (t) { return t.nombre.toLowerCase(); });
const ajenas = pedidas.filter(function (x) { return conocidas.indexOf(x) < 0; });
if (ajenas.length) return {ok: false, msg: 'Tablas que este comando no envía: ' + ajenas.join(', ') + '.'};
const tablas = pedido.tablas.filter(function (t) { return pedido.juntas || !pedidas.length || pedidas.indexOf(t.nombre.toLowerCase()) >= 0; });
let continuar = objeto(op.continuar);
if (continuar && conocidas.indexOf(texto(continuar.tabla).toLowerCase()) < 0) return {ok: false, msg: 'continuar.tabla no es una tabla de este comando.'};

const resumen = tablas.map(function (t) {
  t.def = leerCampos(t.campos);
  t.st = {ahora: ahora, ids: {}, repetidos: {}, noNumericos: {}, fueraDeRango: {}, fechasNoValidas: {}, recortados: {}, requeridosVacios: {}};
  t.res = {tabla: t.nombre, registros: 0, lotes: 0, enviados: 0, insertados: 0, actualizados: 0, rechazados: 0};
  return t.res;
});
const conexion = {intentada: false, ok: null, detalle: soloPayload ? 'No se intentó: soloPayload.' : ''};
const fallas = [];
const rechazos = [];
const muestra = [];
let siguiente = null;
let lecturaRota = false;
let token = null;

// ---------- envío ----------
function pedirToken(nuevo) {
  conexion.intentada = true;
  doCmd({cmd: 'ExeChain', data: {chain: cfg.cadenaToken, context: JSON.stringify({authKey: cfg.authKey, forceRefresh: nuevo})}});
  const r = plano(ExeChain.outData) || {};
  if (ExeChain.ok && r.ok && r.token) { token = (r.tokenType || 'Bearer') + ' ' + r.token; return true; }
  conexion.ok = false;
  conexion.detalle = 'Token: ' + texto(r.msg || ExeChain.msg);
  return false;
}

function pedir(cuerpo) {
  const encabezados = Object.assign({}, cfg.encabezados, {authorization: token, 'message-id': uuid()});
  doCmd({cmd: 'DoRequest', data: {url: cfg.url, verb: cfg.metodo, data: cuerpo, headers: encabezados, timeout: Number(cfg.timeout) || 60, allowedStatusCodes: ESTADOS_HTTP}});
  const o = plano(DoRequest.outData);
  if (!DoRequest.ok) return {estado: 0, msg: texto(DoRequest.msg)};
  if (o && o.statusCode && o.responseHeaders) return {estado: o.statusCode, cuerpo: objeto(o.responseBody)};
  return {estado: 200, cuerpo: o};
}

function enviar(grupo, cuerpo) {
  if (!token && !pedirToken(false)) return false;
  let r = pedir(cuerpo);
  if (r.estado === 401) {
    if (!pedirToken(true)) return false;
    r = pedir(cuerpo);
  }
  const b = r.cuerpo;
  if (!b || typeof b.success !== 'boolean') {
    conexion.ok = false;
    conexion.detalle = 'API: ' + (r.estado ? 'HTTP ' + r.estado + (r.estado === 403 ? ', acceso bloqueado antes de llegar al servicio' : ', respuesta sin el formato del documento') : r.msg);
    return false;
  }
  conexion.ok = true;
  conexion.detalle = 'HTTP ' + r.estado;
  if (!b.success) {
    fallas.push({tabla: grupo.map(function (t) { return t.nombre; }).join(', '), error: (b.errors || []).map(function (e) { return e.code + ': ' + e.message; }).join('; ')});
    return true;
  }
  const filas = Array.isArray(b.response) ? b.response : ((b.response || {}).dbResponse || []);
  grupo.forEach(function (t, i) { t.res.enviados += cuerpo.tables[i].body.length; });
  filas.forEach(function (f) {
    const t = grupo.filter(function (x) { return x.nombre.toLowerCase() === texto(f.tabla).toLowerCase(); })[0] || grupo[0];
    if (f.estado === 1) t.res.insertados++;
    else if (f.estado === 2) t.res.actualizados++;
    else {
      t.res.rechazados++;
      if (rechazos.length < 50) rechazos.push({tabla: t.nombre, ID_EXTERNO: f.IdExterno, Id: f.Id, resultado: f.resultado});
    }
  });
  return true;
}

// ---------- lectura por lotes ----------
function consultar(t, k, n, kh) {
  doCmd({cmd: 'DoQuery', data: {sql: t.sql, timeout: 120, params: {k: k, n: n, kh: kh, d: desde, h: hasta}}});
  if (!DoQuery.ok) throw new Error('No se pudo leer ' + t.nombre + ': ' + texto(DoQuery.msg));
  return plano(DoQuery.outData) || [];
}

// una consulta puede traer más filas que un lote (varias coberturas por póliza): se envían en trozos
function partir(cuerpo) {
  if (cuerpo.tables.length > 1) return [cuerpo];
  const t = cuerpo.tables[0];
  const trozos = [];
  for (let i = 0; i < t.body.length; i += porLote) trozos.push({id: cuerpo.id, tables: [{name: t.name, body: t.body.slice(i, i + porLote)}]});
  return trozos;
}

function procesar(grupo) {
  const guia = grupo[0];
  let k = continuar ? Number(continuar.k) || 0 : 0;
  continuar = null;
  let leidas = 0;
  let sinConexion = 0;
  while (true) {
    if (Date.now() - inicio > (Number(cfg.segundosMaximos) || 240) * 1000) { siguiente = {tabla: guia.nombre, k: k}; return false; }
    const n = limite ? Math.min(porLote, limite - leidas) : porLote;
    if (n <= 0) return true;
    const filas = consultar(guia, k, n, TODO);
    if (!filas.length) return true;
    const previo = k;
    k = Number(filas[filas.length - 1]._k);
    leidas += filas.length;
    const cuerpo = {id: configuracion, tables: grupo.map(function (t, i) {
      const lote = armarLote(t, i ? consultar(t, previo, 1000000, k) : filas, t.st);
      t.res.registros += lote.length;
      if (lote.length) t.res.lotes++;
      return {name: t.nombre, body: lote};
    })};
    if (cuerpo.tables[0].body.length) {
      if (soloPayload) { if (muestra.length < 40) muestra.push(cuerpo); }
      else {
        const antes = fallas.length;
        const trozos = partir(cuerpo);
        for (let i = 0; i < trozos.length && conexion.ok !== false; i++) {
          enviar(grupo, trozos[i]);
          if (fallas.length > antes) return true;
        }
      }
      const ultimo = !guia.varias && filas.length < n;
      if (conexion.ok === false && !ultimo && ++sinConexion >= (Number(cfg.lotesSinConexion) || 2)) { guia.res.parcial = true; return true; }
    }
    if (!guia.varias && filas.length < n) return true;
  }
}

try {
  const grupos = pedido.juntas ? [tablas] : tablas.map(function (t) { return [t]; });
  let empezar = !continuar;
  const desdeTabla = continuar ? texto(continuar.tabla).toLowerCase() : '';
  for (let i = 0; i < grupos.length; i++) {
    if (!empezar && grupos[i][0].nombre.toLowerCase() !== desdeTabla) continue;
    empezar = true;
    if (!procesar(grupos[i])) break;
  }
} catch (e) {
  lecturaRota = true;
  fallas.push({tabla: '', error: texto(e && e.message ? e.message : e)});
}

// ---------- resultado ----------
let errores = 0;
tablas.forEach(function (t) {
  const v = {};
  ['repetidos', 'fueraDeRango', 'fechasNoValidas', 'noNumericos', 'recortados', 'requeridosVacios'].forEach(function (x, i) {
    if (!Object.keys(t.st[x]).length) return;
    v[x] = t.st[x];
    if (i < 3) errores++;
  });
  if (Object.keys(v).length) t.res.revision = v;
});
const total = resumen.reduce(function (a, r) { return a + r.registros; }, 0);
const valido = errores === 0 && !lecturaRota;
const rechazados = resumen.reduce(function (a, r) { return a + r.rechazados; }, 0);
let msg = total + ' registros en ' + resumen.filter(function (r) { return r.registros; }).length + ' tablas. Payload ' + (valido ? 'válido' : 'con observaciones') + '. ';
if (soloPayload) msg += 'Solo se armó, no se envió.';
else if (conexion.ok === false) msg += 'No se envió: sin conexión con el banco (' + conexion.detalle + ').';
else if (conexion.ok) msg += 'Enviado; ' + rechazados + ' rechazados por el banco' + (fallas.length ? ' y ' + fallas.length + ' tablas devueltas con error' : '') + '.';
else msg += 'No había nada que enviar.';
if (lecturaRota) msg += ' Se interrumpió la lectura: ver fallas.';
if (siguiente) msg += ' Quedan registros: volver a ejecutar con continuar.';

const salida = {
  ok: valido && !fallas.length && conexion.ok !== false && !rechazados,
  msg: msg,
  configuracion: configuracion,
  periodo: {desde: desde, hasta: hasta},
  conexion: conexion,
  payloadValido: valido,
  completo: !siguiente && !resumen.some(function (r) { return r.parcial; }),
  tablas: resumen
};
if (siguiente) salida.continuar = siguiente;
if (fallas.length) salida.fallas = fallas;
if (rechazos.length) salida.rechazos = rechazos;
if (soloPayload) salida.payload = muestra;
return salida;
