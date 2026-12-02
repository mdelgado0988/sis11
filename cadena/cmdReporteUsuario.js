//block
//noreplace
/**
 * Name: cmdReporteUsuario
 * Purpose: Reportes de usuario (vista ReportesUsuario): catálogo por área de los reportes de detalle configurados en la tabla
 *   cfgReportesUsuarioConfig, valores de sus listas, consulta paginada en pantalla y generación del Excel por lotes con avance;
 *   cada exportación queda registrada (ConfigStore, categoría ReporteUsuarioExportacion) con tiempo, registros, filtros y archivo.
 * Author: AIDEN (MSN-000288, AXX-12841), 2026-12-01
 */
/*
 * Inputs: context = { accion: 'catalogo' } | { accion: 'opciones', codigo, parametro, valores }
 *   | { accion: 'consultar', codigo, valores, pagina, tamano, total } | { accion: 'iniciar', codigo, valores, etiquetas }
 *   | { accion: 'lote', exportacionId, lote } | { accion: 'archivo', exportacionId, parte, nombre, url, bytes, filas, final }
 *   | { accion: 'cancelar' | 'fallo', exportacionId, mensaje } | { accion: 'exportaciones', codigo, limite }
 *   | { accion: 'descargar', exportacionId }.
 * Output: { ok, msg, outData }. Un error no lanza: vuelve como { ok: false, msg }.
 * Flujo: «iniciar» cuenta los registros con los filtros y crea el registro en GENERANDO; la vista pide cada «lote» (página
 *   OFFSET/FETCH en un orden total: «Ordenar por» más el desempate calculado), lo escribe en el Excel y ve el avance; cada parte
 *   del archivo se guarda con UploadBytes y «archivo» la anota; la última deja el registro LISTO con segundos y registros.
 *   «descargar» solo lee lo guardado. Un registro sin avance por 10 minutos pasa a INTERRUMPIDA.
 * Parámetros: se declaran con su tipo (DECLARE @x tipo = literal validado); nunca se concatena texto del usuario sin escapar.
 * Columnas: las visibles de la configuración, en su orden. Si la tabla cfgReportesUsuarioPresentaciones (codigo, parametro,
 *   valores separados por coma, nombre, columnas [{campo, titulo}]) tiene una fila del reporte cuyo parámetro trae uno de esos
 *   valores, se muestran esas columnas en ese orden, en pantalla y en el Excel (MSN-000301: FACTURACIONHISTORICA por ramo).
 * Permisos: ninguno propio (pedido de la misión); el lote y el archivo solo los puede enviar quien inició la exportación.
 * SQL justification: DoQuery ejecuta las consultas de solo lectura de la tabla de configuración (validadas: un único SELECT
 *   sin escritura) y lee esa tabla, la de presentaciones de columnas, el perfil (compañía, desfase horario) y los registros de
 *   exportación por campos de su JSON; ningún comando nativo ejecuta una consulta configurada por páginas ni filtra ConfigStore
 *   por su JSON.
 */

/**********************
** Núcleo SQL: declaraciones tipadas, conteo, página y plan de orden (compartido por las dos cadenas)
**********************/
var TIPOS_SQL = {
    'datetime': 'fecha', 'date': 'fecha', 'nvarchar(10)': 'texto', 'nvarchar(4000)': 'texto', 'nvarchar(max)': 'texto',
    'int': 'entero', 'smallint': 'entero', 'bigint': 'entero', 'decimal(38,10)': 'decimal', 'bit': 'logico'
};
var NOMBRE_VAR = /^[A-Za-z][A-Za-z0-9_]{0,59}$/;

function texto(v) {
    return v === null || v === undefined ? '' : String(v);
}

function vacio(v) {
    return v === null || v === undefined || String(v).replace(/^\s+|\s+$/g, '') === '';
}

function pad2(n) {
    return (n < 10 ? '0' : '') + n;
}

/** Hoy en la hora local del ambiente (Main.timeOffset, -5 en globaluat), como yyyy-MM-dd. */
function hoyLocal(offsetHoras) {
    var d = new Date(Date.now() + (Number(offsetHoras) || 0) * 3600000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}

/** Valor por defecto: literal o dinámico (hoy, inicioMes, finMes, inicioAnio, anioActual, mesActual). */
function valorDefecto(p, offsetHoras) {
    var d = texto(p.defecto);
    if (!d) return '';
    var h = hoyLocal(offsetHoras), y = Number(h.substring(0, 4)), m = Number(h.substring(5, 7));
    if (d === 'hoy') return h;
    if (d === 'inicioMes') return h.substring(0, 8) + '01';
    if (d === 'finMes') return y + '-' + pad2(m) + '-' + pad2(new Date(Date.UTC(y, m, 0)).getUTCDate());
    if (d === 'inicioAnio') return y + '-01-01';
    if (d === 'anioActual') return String(y);
    if (d === 'mesActual') return String(m);
    return d;
}

function fechaIso(v, nombre) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(texto(v));
    if (!m) throw new Error('@El parámetro ' + nombre + ' necesita una fecha (aaaa-mm-dd): ' + texto(v).substring(0, 40));
    var mes = Number(m[2]), dia = Number(m[3]);
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) throw new Error('@Fecha inválida en ' + nombre + ': ' + texto(v).substring(0, 40));
    return { fecha: m[1] + '-' + m[2] + '-' + m[3], completa: m[1] + '-' + m[2] + '-' + m[3] + 'T' + (m[4] || '00') + ':' + (m[5] || '00') + ':' + (m[6] || '00') };
}

/** Literal SQL tipado para el valor de un parámetro. Nunca concatena texto sin escapar. */
function literal(p, v, offsetHoras) {
    var t = texto(p.sqlTipo || 'nvarchar(4000)').toLowerCase();
    if (!TIPOS_SQL[t]) throw new Error('@Tipo SQL no admitido en ' + p.nombre + ': ' + t);
    if (vacio(v)) v = valorDefecto(p, offsetHoras);
    if (vacio(v)) {
        if (p.requerido) throw new Error('@Falta el parámetro obligatorio: ' + (p.etiqueta || p.nombre));
        return p.vacio === 'texto' && TIPOS_SQL[t] === 'texto' ? "N''" : 'NULL';
    }
    var s = texto(v).replace(/^\s+|\s+$/g, '');
    if (TIPOS_SQL[t] === 'fecha') return "CONVERT(" + t + ", '" + fechaIso(s, p.nombre).completa + "', 126)";
    if (TIPOS_SQL[t] === 'entero') {
        if (!/^-?\d{1,18}$/.test(s)) throw new Error('@El parámetro ' + (p.etiqueta || p.nombre) + ' necesita un número entero.');
        return s;
    }
    if (TIPOS_SQL[t] === 'decimal') {
        if (!/^-?\d{1,24}(\.\d{1,10})?$/.test(s)) throw new Error('@El parámetro ' + (p.etiqueta || p.nombre) + ' necesita un número.');
        return s;
    }
    if (TIPOS_SQL[t] === 'logico') return /^(1|true|s|si|sí|y|yes)$/i.test(s) ? '1' : '0';
    if (p.formato === 'yyyy-MM-dd') s = fechaIso(s, p.nombre).fecha;
    if (s.length > 4000) s = s.substring(0, 4000);
    return "N'" + s.replace(/\u0000/g, '').replace(/'/g, "''") + "'";
}

/** DECLARE de cada parámetro con su tipo y su valor. */
function declaraciones(params, valores, offsetHoras) {
    var out = [];
    for (var i = 0; i < params.length; i++) {
        var p = params[i];
        if (!NOMBRE_VAR.test(texto(p.nombre))) throw new Error('@Nombre de parámetro inválido: ' + p.nombre);
        out.push('DECLARE @' + p.nombre + ' ' + texto(p.sqlTipo || 'nvarchar(4000)').toLowerCase() + ' = ' + literal(p, valores ? valores[p.nombre] : null, offsetHoras) + ';');
    }
    return out.join('\n');
}

/** Lista de parámetros para sys.dm_exec_describe_first_result_set (sin valores). */
function firma(params) {
    var out = [];
    for (var i = 0; i < params.length; i++) {
        if (!NOMBRE_VAR.test(texto(params[i].nombre))) throw new Error('@Nombre de parámetro inválido: ' + params[i].nombre);
        out.push('@' + params[i].nombre + ' ' + texto(params[i].sqlTipo || 'nvarchar(4000)').toLowerCase());
    }
    return out.join(', ');
}

/** Texto sin comentarios ni literales, de igual largo, para analizar la estructura. */
function estructura(sql) {
    return texto(sql).replace(/--[^\n]*/g, function (m) { return new Array(m.length + 1).join(' '); })
        .replace(/\/\*[\s\S]*?\*\//g, function (m) { return new Array(m.length + 1).join(' '); })
        .replace(/N?'(?:[^']|'')*'/g, function (m) { return "'" + new Array(Math.max(0, m.length - 1)).join('x') + "'"; });
}

/** Posición del ORDER BY de primer nivel (fuera de paréntesis), o -1. */
function ordenFinal(sql) {
    var s = estructura(sql), nivel = 0, ultimo = -1, re = /[()]|\border\s+by\b/gi, m;
    while ((m = re.exec(s))) {
        if (m[0] === '(') nivel++;
        else if (m[0] === ')') nivel--;
        else if (nivel === 0) ultimo = m.index;
    }
    return ultimo;
}

/** Lectura únicamente: rechaza lo que pueda escribir o ejecutar otra cosa. */
function validarConsulta(sql) {
    var s = estructura(sql);
    if (!/^\s*select\b/i.test(s)) throw new Error('@La consulta debe empezar con SELECT (sin WITH ni DECLARE).');
    var m = /\b(insert|update|delete|merge|drop|alter|create|truncate|exec|execute|grant|revoke|deny|backup|restore|dbcc|shutdown|kill|openrowset|opendatasource|openquery|xp_\w+|sp_\w+|waitfor|reconfigure|declare)\b/i.exec(s);
    if (m) throw new Error('@La consulta no puede usar ' + m[1].toUpperCase() + ': solo se admiten lecturas.');
    if (/\binto\s+[#@\[\w]/i.test(s)) throw new Error('@La consulta no puede usar INTO: solo se admiten lecturas.');
    if (/;\s*\S/.test(s)) throw new Error('@La consulta debe ser una sola sentencia (sin ; intermedios).');
    if (ordenFinal(sql) >= 0) throw new Error('@Quite el ORDER BY final de la consulta y escríbalo en «Ordenar por».');
    return true;
}

/** Alias de las columnas numeradas con ROW_NUMBER() sin PARTITION BY, en una consulta sin UNION. */
function aliasNumerados(consulta) {
    var s = estructura(consulta), out = [];
    if (/\bunion\b/i.test(s)) return out;
    var re = /row_number\s*\(\s*\)\s*over\s*\(((?:[^()]|\([^()]*\))*)\)\s*(?:as\s+\w+\s*\)\s*)?(?:as\s+)?\[?(\w+)\]?/gi, m;
    while ((m = re.exec(s))) if (!/partition\s+by/i.test(m[1])) out.push(m[2]);
    return out;
}

/**
 * Verdadero si «Ordenar por» es una sola columna numerada con ROW_NUMBER() sin PARTITION BY en una consulta sin UNION:
 * ese orden ya es total y no necesita desempate.
 */
function ordenYaUnico(consulta, ordenarPor) {
    var o = texto(ordenarPor).replace(/[\[\]\s]/g, '').toLowerCase();
    if (!/^\w+$/.test(o)) return false;
    var a = aliasNumerados(consulta);
    for (var i = 0; i < a.length; i++) if (a[i].toLowerCase() === o) return true;
    return false;
}

/** Orden de los lotes: «Ordenar por» del reporte seguido del desempate calculado (posiciones de columna). */
function ordenCompleto(cfg) {
    var a = texto(cfg.ordenarPor).replace(/^\s+|\s+$/g, ''), b = texto(cfg.desempate).replace(/^\s+|\s+$/g, '');
    return a && b ? a + ', ' + b : (a || b || '1');
}

function sinPuntoYComa(sql) {
    return texto(sql).replace(/[\s;]+$/, '');
}

function sqlConteo(cfg, decl) {
    return decl + '\nSELECT COUNT_BIG(*) AS total FROM (\n' + sinPuntoYComa(cfg.consulta) + '\n) rpu_q';
}

function sqlPagina(cfg, decl, desde, filas) {
    return decl + '\n' + sinPuntoYComa(cfg.consulta) + '\nORDER BY ' + ordenCompleto(cfg) + '\nOFFSET ' + Math.max(0, Math.floor(Number(desde) || 0)) +
        ' ROWS FETCH NEXT ' + Math.max(1, Math.floor(Number(filas) || 1)) + ' ROWS ONLY';
}

/** Elementos de primer nivel de una lista separada por comas (respeta paréntesis, corchetes y literales). */
function partirLista(s) {
    var e = estructura(s), out = [], nivel = 0, ini = 0, corchete = false;
    for (var i = 0; i < e.length; i++) {
        var ch = e.charAt(i);
        if (corchete) { if (ch === ']') corchete = false; }
        else if (ch === '[') corchete = true;
        else if (ch === '(') nivel++;
        else if (ch === ')') nivel--;
        else if (ch === ',' && nivel === 0) { out.push(texto(s).substring(ini, i)); ini = i + 1; }
    }
    out.push(texto(s).substring(ini));
    var limpio = [];
    for (var k = 0; k < out.length; k++) if (!vacio(out[k])) limpio.push(out[k].replace(/^\s+|\s+$/g, ''));
    return limpio;
}

var NO_ORDENABLE = /^(text|ntext|image|xml|geography|geometry)\b/i;
/**
 * Orden sobre la tabla temporal (solo ve las columnas del resultado): los elementos de «Ordenar por» que nombran una
 * columna del resultado y después cada columna ordenable restante, por nombre (el orden de la configuración es el de
 * presentación, no el del resultado), así el orden es total.
 */
function ordenTemporal(cfg) {
    var cols = cfg.columnas || [], pos = {}, usados = {}, out = [], i;
    var nombre = function (c) { return '[' + texto(c.campo).replace(/\]/g, ']]') + ']'; };
    for (i = 0; i < cols.length; i++) pos[texto(cols[i].campo).toLowerCase()] = i;
    var items = partirLista(cfg.ordenarPor);
    for (i = 0; i < items.length; i++) {
        var m = /^(?:\[([^\]]+)\]|([A-Za-z_]\w*))(?:\s+(asc|desc))?$/i.exec(items[i]);
        if (!m) continue;
        var k = pos[(m[1] || m[2]).toLowerCase()];
        if (k === undefined || usados[k]) continue;
        usados[k] = true;
        out.push(nombre(cols[k]) + (m[3] && m[3].toLowerCase() === 'desc' ? ' DESC' : ''));
    }
    for (i = 0; i < cols.length; i++) if (!usados[i] && !NO_ORDENABLE.test(texto(cols[i].tipoSql))) out.push(nombre(cols[i]));
    return out.length ? out.join(', ') : '1';
}

/**
 * Consulta calculada primero sin ordenar, con un plan de primeras filas, en una tabla temporal; después ordenada y paginada.
 * Para consultas cuyo plan completo es lento aunque devuelvan pocas filas. filas = 0: todas desde «desde».
 */
function sqlPaginaTemporal(cfg, decl, desde, filas) {
    var d = Math.max(0, Math.floor(Number(desde) || 0)), n = Math.max(0, Math.floor(Number(filas) || 0));
    return decl + "\nIF OBJECT_ID('tempdb..#rpu') IS NOT NULL DROP TABLE #rpu;\nSELECT * INTO #rpu FROM (\n" + sinPuntoYComa(cfg.consulta) +
        '\n) rpu_q OPTION (FAST 1);\nSELECT * FROM #rpu ORDER BY ' + ordenTemporal(cfg) +
        (n ? '\nOFFSET ' + d + ' ROWS FETCH NEXT ' + n + ' ROWS ONLY' : d ? '\nOFFSET ' + d + ' ROWS' : '') + ';\nDROP TABLE #rpu;';
}

/** Página de un lote o de la pantalla con la estrategia del reporte. */
function sqlLote(cfg, decl, desde, filas) {
    return cfg.materializar === 'S' ? sqlPaginaTemporal(cfg, decl, desde, filas) : sqlPagina(cfg, decl, desde, filas);
}

function diaUtc(s) {
    return Date.UTC(Number(s.substring(0, 4)), Number(s.substring(5, 7)) - 1, Number(s.substring(8, 10)));
}

function diaTexto(ms) {
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}

/**
 * Lotes por fechas: subrangos de días del par «desde,hasta[,excl]» del reporte, de tamaño pensado para que cada uno
 * traiga cerca de «tam» registros. Sin «excl» la consulta incluye los dos días ([a,b], el siguiente empieza en b+1);
 * con «excl» el «hasta» es el primer día que no entra ([a,b), el siguiente empieza en b). null cuando el reporte no lo
 * usa, falta una de las fechas o el total cabe en un lote.
 */
function ventanasDeFechas(cfg, valores, total, tam, offsetHoras) {
    var par = texto(cfg.lotePorFechas).replace(/\s+/g, '').split(',');
    if (par.length < 2 || par.length > 3 || total <= tam) return null;
    var excl = par[2] === 'excl';
    var pd = null, ph = null, i;
    for (i = 0; i < cfg.parametros.length; i++) {
        if (cfg.parametros[i].nombre === par[0]) pd = cfg.parametros[i];
        if (cfg.parametros[i].nombre === par[1]) ph = cfg.parametros[i];
    }
    if (!pd || !ph) return null;
    var vd = valores[pd.nombre], vh = valores[ph.nombre];
    if (vacio(vd)) vd = valorDefecto(pd, offsetHoras);
    if (vacio(vh)) vh = valorDefecto(ph, offsetHoras);
    if (vacio(vd) || vacio(vh)) return null;
    var DIA = 86400000, a = diaUtc(fechaIso(vd, pd.nombre).fecha), b = diaUtc(fechaIso(vh, ph.nombre).fecha);
    if (b <= a) return null;
    var dias = Math.round((b - a) / DIA) + (excl ? 0 : 1);
    var paso = Math.max(1, Math.floor(dias * tam / Math.max(1, total)));
    var out = [];
    for (var ini = a; excl ? ini < b : ini <= b; ini += paso * DIA) {
        out.push([diaTexto(ini), diaTexto(excl ? Math.min(b, ini + paso * DIA) : Math.min(b, ini + (paso - 1) * DIA))]);
    }
    return { desde: pd.nombre, hasta: ph.nombre, excl: excl, rangos: out };
}

/** Columnas del primer resultado sin ejecutar la consulta (también detecta errores de compilación). */
function sqlColumnas() {
    return 'SELECT column_ordinal AS orden, name AS campo, system_type_name AS tipoSql, error_number AS err, error_message AS errMsg ' +
        'FROM sys.dm_exec_describe_first_result_set(@rpuSql, @rpuFirma, 0) ORDER BY column_ordinal';
}

/**
 * Plan de desempate: agrega las posiciones de columna que no repiten una clave de «Ordenar por», para que el orden sea total
 * y los lotes (OFFSET/FETCH) no repitan ni salten filas. Solo compila (describe), no ejecuta la consulta.
 */
function sqlDesempate() {
    return 'DECLARE @k int = 1, @acc nvarchar(max) = N\'\', @e int, @t nvarchar(max);\n' +
        'WHILE @k <= @rpuN BEGIN\n' +
        '  SET @t = @rpuSql + NCHAR(10) + N\'ORDER BY \' + CASE WHEN @rpuOrden = N\'\' THEN N\'\' ELSE @rpuOrden + N\', \' END + CASE WHEN @acc = N\'\' THEN N\'\' ELSE @acc + N\', \' END + CAST(@k AS nvarchar(10));\n' +
        '  SET @e = NULL;\n' +
        '  SELECT @e = MAX(error_number) FROM sys.dm_exec_describe_first_result_set(@t, @rpuFirma, 0);\n' +
        '  IF @e IS NULL SET @acc = CASE WHEN @acc = N\'\' THEN N\'\' ELSE @acc + N\', \' END + CAST(@k AS nvarchar(10));\n' +
        '  SET @k = @k + 1;\n' +
        'END\n' +
        'SELECT @acc AS desempate';
}

/** Tipo de columna para la grilla y el Excel a partir del tipo SQL. */
function tipoColumna(tipoSql) {
    var t = texto(tipoSql).toLowerCase();
    if (/^(tinyint|smallint|int|bigint)/.test(t)) return 'entero';
    if (/^(decimal|numeric|money|smallmoney|float|real)/.test(t)) return 'decimal';
    if (/^(date)$/.test(t)) return 'fecha';
    if (/^(datetime|smalldatetime|datetime2|datetimeoffset)/.test(t)) return 'fechaHora';
    if (/^bit/.test(t)) return 'logico';
    return 'texto';
}

/**********************
** Constantes comunes
**********************/
var TABLA = 'cfgReportesUsuarioConfig';
var TABLA_PRESENTACIONES = 'cfgReportesUsuarioPresentaciones';
var CAT = 'ReporteUsuarioExportacion';
var COLUMNAS_TABLA = ['codigo', 'area', 'nombre', 'descripcion', 'reporteOrigen', 'consulta', 'ordenarPor', 'desempate', 'parametros', 'columnas', 'tamanoLote', 'lotePorFechas', 'materializar', 'activo', 'posicion'];
var COLUMNAS_JSON = { parametros: true, columnas: true };
var TIPOS_PARAMETRO = { fecha: 'Fecha', texto: 'Texto', entero: 'Número entero', decimal: 'Número con decimales', lista: 'Lista', cliente: 'Cliente (autocompletar)', polizaId: 'Póliza (autocompletar, envía el ID)', caja: 'Caja (autocompletar)' };
var TIPOS_COLUMNA = { texto: 1, entero: 1, decimal: 1, fecha: 1, fechaHora: 1, logico: 1 };
var MAX_FILAS = 1000000;
var FILAS_POR_ARCHIVO = 200000;
var MINUTOS_SIN_AVANCE = 10;
// El servidor corta cada solicitud a los 240 s (504): todo el SQL de una solicitud debe terminar antes, con margen.
var LIMITE_SOLICITUD = 220;
var INICIO_SOLICITUD = Date.now();
/** Segundos de SQL que le quedan a esta solicitud. */
function plazoSql() { return Math.max(5, Math.floor(LIMITE_SOLICITUD - (Date.now() - INICIO_SOLICITUD) / 1000)); }

/**********************
** Utilidades
**********************/
function leerContexto(c) {
    var v = c;
    if (typeof v === 'string') {
        try { v = JSON.parse(v); } catch (e) { v = {}; }
    }
    return v || {};
}

function leerJson(t, defecto) {
    if (t === null || t === undefined || t === '') return defecto;
    if (typeof t !== 'string') return t;
    try { var v = JSON.parse(t); return v === null || v === undefined ? defecto : v; } catch (e) { return defecto; }
}

function limpiar(err) {
    var t = String(err && err.message ? err.message : err);
    t = t.replace(/^Error computing formula\.?\s*/i, '').replace(/^err\s*->\s*/i, '').replace(/^Error:\s*/, '');
    var i = t.indexOf(' formula ->');
    if (i > 0) t = t.substring(0, i);
    t = t.replace(/^@*cmd\w+:\s*/, '');
    while (t.charAt(0) === '@') t = t.substring(1);
    return t.replace(/:\s*@/g, ': ').replace(/^Database error:\s*/i, 'Error de base de datos: ').trim();
}

function ascii(t) {
    return String(t).replace(/[\u007f-\uffff]/g, function (ch) { return '\\u' + ('0000' + ch.charCodeAt(0).toString(16)).slice(-4); });
}

function iso() {
    return new Date().toISOString();
}

function entero(v, min, max, defecto) {
    var n = Math.floor(Number(v));
    if (!isFinite(n)) n = defecto;
    return Math.max(min, Math.min(max, n));
}

/** Huella corta de un texto (FNV-1a de 32 bits) para detectar cambios concurrentes. */
function huella(s) {
    var h = 0x811c9dc5;
    s = String(s);
    for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
}

function sql(texto, params, timeout) {
    var p = params || {};
    var vacios = true;
    for (var k in p) if (p.hasOwnProperty(k)) { vacios = false; break; }
    if (vacios) p = { rpcDoQuery: 1 };
    doCmd({ cmd: 'DoQuery', data: { sql: texto, params: p, timeout: timeout || 60 } });
    if (!DoQuery.ok && /timeout expired|tiempo de espera/i.test(String(DoQuery.msg))) {
        throw new Error('@La consulta no terminó dentro del límite de 4 minutos por solicitud. Acote el rango de fechas o los filtros; si persiste, el administrador puede reducir los registros por lote, usar lotes por fechas o calcular antes de ordenar.');
    }
    if (!DoQuery.ok) throw new Error('@' + limpiar(DoQuery.msg));
    return DoQuery.outData || [];
}

function usuarioActual() {
    doCmd({ cmd: 'GetCurrentUser', data: {} });
    if (!GetCurrentUser.ok || !GetCurrentUser.outData) throw new Error('@No se pudo identificar al usuario: ' + limpiar(GetCurrentUser.msg));
    var u = GetCurrentUser.outData;
    return { email: String(u.email || ''), nombre: String(u.nombre || u.name || u.email || '') };
}

var AMBIENTE = null;
/** Compañía y desfase horario del perfil de configuración (Main.company, Main.timeOffset). */
function ambiente() {
    if (AMBIENTE) return AMBIENTE;
    var r = sql("SELECT TOP 1 JSON_VALUE(configJson, '$.Main.company') AS empresa, JSON_VALUE(configJson, '$.Main.timeOffset') AS tz FROM ConfigProfile WHERE active = 1 ORDER BY CASE WHEN code = 'DEFAULT' THEN 0 ELSE 1 END");
    var tz = r.length ? Number(r[0].tz) : 0;
    AMBIENTE = { empresa: r.length ? texto(r[0].empresa) : '', tz: isFinite(tz) ? tz : 0 };
    return AMBIENTE;
}

/** Fecha y hora local del ambiente como dd/MM/yyyy HH:mm, y compacta para nombres de archivo. */
function horaLocal() {
    var d = new Date(Date.now() + ambiente().tz * 3600000);
    var t = pad2(d.getUTCDate()) + '/' + pad2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
    var c = d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds());
    return { texto: t, compacto: c };
}

/**********************
** Tabla de configuración (BPM: primera fila = encabezado, celdas de texto)
**********************/
function leerTabla() {
    var r = sql('SELECT TOP 1 id, data FROM [Table] WHERE name = @n ORDER BY id', { n: TABLA });
    if (!r.length) throw new Error('@No existe la tabla de configuración ' + TABLA + '.');
    var datos = leerJson(r[0].data, []);
    var cab = datos.length ? datos[0] : [];
    var filas = [];
    for (var i = 1; i < datos.length; i++) {
        var d = datos[i];
        if (!d || !d.length) continue;
        var o = {};
        for (var k = 0; k < cab.length; k++) {
            var c = cab[k];
            if (!c) continue;
            o[c] = COLUMNAS_JSON[c] ? leerJson(d[k], []) : texto(d[k]);
        }
        if (vacio(o.codigo)) continue;
        o.marca = huella(JSON.stringify(d));
        filas.push(o);
    }
    return { id: Number(r[0].id), filas: filas };
}

function filaDeTabla(f) {
    var d = [];
    for (var k = 0; k < COLUMNAS_TABLA.length; k++) {
        var c = COLUMNAS_TABLA[k];
        d.push(COLUMNAS_JSON[c] ? JSON.stringify(f[c] || []) : texto(f[c]));
    }
    return d;
}

function escribirTabla(t) {
    var datos = [COLUMNAS_TABLA.slice(0)];
    for (var i = 0; i < t.filas.length; i++) datos.push(filaDeTabla(t.filas[i]));
    doCmd({ cmd: 'AddOrUpdateTable', data: { id: t.id, name: TABLA, data: JSON.stringify(datos) } });
    if (!AddOrUpdateTable.ok) throw new Error('@No se pudo guardar la tabla ' + TABLA + ': ' + limpiar(AddOrUpdateTable.msg));
}

function buscarReporte(t, codigo, soloActivo) {
    var c = texto(codigo).toUpperCase();
    for (var i = 0; i < t.filas.length; i++) {
        if (t.filas[i].codigo.toUpperCase() === c) {
            if (soloActivo && t.filas[i].activo !== 'S') throw new Error('@El reporte ' + c + ' está inactivo.');
            return t.filas[i];
        }
    }
    throw new Error('@No existe el reporte ' + c + ' en la configuración.');
}

/**********************
** Registro de exportaciones (ConfigStore, categoría ReporteUsuarioExportacion)
**********************/
function leerExportacion(id) {
    var n = Number(id);
    if (!(n > 0) || n % 1 !== 0) throw new Error('@Identificador de exportación inválido: ' + id);
    var r = sql('SELECT id, configJson FROM ConfigStore WHERE id = @id AND category = @c', { id: n, c: CAT });
    if (!r.length) throw new Error('@No existe la exportación ' + n + '.');
    var e = leerJson(r[0].configJson, {});
    e.id = n;
    return e;
}

function sinId(o) {
    var c = {};
    for (var k in o) if (o.hasOwnProperty(k) && k !== 'id') c[k] = o[k];
    return c;
}

function agregarExportacion(e) {
    var nombre = e.codigo + ' ' + e.inicio;
    doCmd({ cmd: 'RepoConfigStore', data: { operation: 'ADD', entity: { name: nombre, category: CAT, config: '', configJson: ascii(JSON.stringify(sinId(e))) } } });
    if (!RepoConfigStore.ok) throw new Error('@No se pudo registrar la exportación: ' + limpiar(RepoConfigStore.msg));
    var o = RepoConfigStore.outData;
    if (o && o.length) o = o[0];
    if (o && o.id) return Number(o.id);
    var r = sql('SELECT TOP 1 id FROM ConfigStore WHERE category = @c AND name = @n ORDER BY id DESC', { c: CAT, n: nombre });
    if (!r.length) throw new Error('@No se encontró la exportación recién registrada.');
    return Number(r[0].id);
}

function guardarExportacion(e) {
    var txt = ascii(JSON.stringify(sinId(e)));
    doCmd({ cmd: 'SetField', data: { entity: 'ConfigStore', entityId: Number(e.id), fieldValue: "configJson='" + txt.replace(/'/g, "''") + "'", raw: true } });
    if (!SetField.ok) throw new Error('@No se pudo actualizar la exportación ' + e.id + ': ' + limpiar(SetField.msg));
}

/** Vista pública de una exportación (sin los valores crudos de los filtros). */
function exportacionPublica(e) {
    return { id: e.id, codigo: e.codigo, reporte: e.reporte, area: e.area, usuario: e.usuario, usuarioNombre: e.usuarioNombre, estado: e.estado,
        filtrosTexto: e.filtrosTexto, total: e.total, lotes: e.lotes, lote: e.lote, procesados: e.procesados, porcentaje: e.porcentaje,
        inicio: e.inicio, actualizado: e.actualizado, fin: e.fin, segundos: e.segundos, archivos: e.archivos || [], bytes: e.bytes || 0,
        mensaje: e.mensaje || '', descargas: e.descargas || 0, generadoTexto: e.generadoTexto };
}

/** Marca INTERRUMPIDA la generación que lleva más de MINUTOS_SIN_AVANCE sin avanzar (pestaña cerrada o red caída). */
function revisarVencida(e) {
    if (e.estado !== 'GENERANDO') return e;
    var t = Date.parse(e.actualizado || e.inicio || '');
    if (isNaN(t) || Date.now() - t < MINUTOS_SIN_AVANCE * 60000) return e;
    e.estado = 'INTERRUMPIDA';
    e.mensaje = 'La generación no avanzó en ' + MINUTOS_SIN_AVANCE + ' minutos (se cerró la vista o se cortó la conexión). Genérela de nuevo.';
    e.fin = iso();
    guardarExportacion(e);
    return e;
}

function listarExportaciones(codigo, limite) {
    var where = 'category = @c';
    var p = { c: CAT, n: entero(limite, 1, 200, 30) };
    if (!vacio(codigo)) { where += " AND JSON_VALUE(configJson, '$.codigo') = @cod"; p.cod = texto(codigo).toUpperCase(); }
    var r = sql('SELECT TOP (@n) id, configJson FROM ConfigStore WHERE ' + where + ' ORDER BY id DESC', p);
    var out = [];
    for (var i = 0; i < r.length; i++) {
        var e = leerJson(r[i].configJson, {});
        e.id = Number(r[i].id);
        out.push(exportacionPublica(revisarVencida(e)));
    }
    return out;
}

/**********************
** Catálogo y parámetros para la vista ReportesUsuario
**********************/
function miles(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function parametroPublico(p) {
    return { nombre: p.nombre, etiqueta: p.etiqueta || p.nombre, tipo: p.tipo, requerido: !!p.requerido, defecto: texto(p.defecto),
        valorInicial: valorDefecto(p, ambiente().tz), formato: p.formato || '', ayuda: p.ayuda || '', valorCliente: p.valorCliente || '',
        conLista: !!((p.lista && !vacio(p.lista.sql)) || (p.opciones && p.opciones.length)), dependeDe: p.lista && p.lista.dependeDe ? p.lista.dependeDe : '' };
}

/** La fila de cfgReportesUsuarioPresentaciones del reporte cuyo parámetro trae uno de sus valores, o null. */
function presentacion(cfg, valores) {
    if (!valores) return null;
    var r = sql('SELECT TOP 1 data FROM [Table] WHERE name = @n ORDER BY id', { n: TABLA_PRESENTACIONES });
    if (!r.length) return null;
    var datos = leerJson(r[0].data, []), cab = datos.length ? datos[0] : [], pos = {}, k;
    for (k = 0; k < cab.length; k++) pos[texto(cab[k]).replace(/^\s+|\s+$/g, '')] = k;
    if (pos.codigo === undefined || pos.parametro === undefined || pos.valores === undefined || pos.columnas === undefined) return null;
    var codigo = texto(cfg.codigo).toUpperCase();
    for (var i = 1; i < datos.length; i++) {
        var d = datos[i];
        if (!d || texto(d[pos.codigo]).replace(/^\s+|\s+$/g, '').toUpperCase() !== codigo) continue;
        var v = texto(valores[texto(d[pos.parametro]).replace(/^\s+|\s+$/g, '')]).replace(/^\s+|\s+$/g, '');
        if (vacio(v)) continue;
        var lista = texto(d[pos.valores]).split(',');
        for (k = 0; k < lista.length; k++) {
            if (lista[k].replace(/^\s+|\s+$/g, '') === v) return { nombre: pos.nombre === undefined ? '' : texto(d[pos.nombre]), columnas: leerJson(d[pos.columnas], []) };
        }
    }
    return null;
}

function columnaPublica(c, titulo) {
    return { campo: c.campo, titulo: titulo || c.titulo || c.campo, tipo: c.tipo || 'texto', formato: c.formato || '', total: !!c.total };
}

/** Columnas a mostrar: las de la presentación que aplica a los valores (solo campos configurados) o las visibles. */
function columnasPublicas(cfg, valores) {
    var out = [], i, p = presentacion(cfg, valores);
    if (p && p.columnas && p.columnas.length) {
        var def = {};
        for (i = 0; i < cfg.columnas.length; i++) def[texto(cfg.columnas[i].campo).toLowerCase()] = cfg.columnas[i];
        for (i = 0; i < p.columnas.length; i++) {
            var x = p.columnas[i] || {}, c = def[texto(x.campo).toLowerCase()];
            if (c) out.push(columnaPublica(c, texto(x.titulo)));
        }
        if (out.length) return out;
    }
    for (i = 0; i < cfg.columnas.length; i++) if (cfg.columnas[i].visible !== false) out.push(columnaPublica(cfg.columnas[i], ''));
    return out;
}

function catalogo(t) {
    var reportes = [];
    for (var i = 0; i < t.filas.length; i++) {
        var f = t.filas[i];
        if (f.activo !== 'S') continue;
        var ps = [];
        for (var k = 0; k < f.parametros.length; k++) ps.push(parametroPublico(f.parametros[k]));
        reportes.push({ codigo: f.codigo, area: f.area, nombre: f.nombre, descripcion: f.descripcion, posicion: Number(f.posicion) || 0,
            parametros: ps, columnas: columnasPublicas(f), tamanoLote: Number(f.tamanoLote) || 5000 });
    }
    reportes.sort(function (a, b) { return a.area < b.area ? -1 : a.area > b.area ? 1 : a.posicion - b.posicion || (a.nombre < b.nombre ? -1 : 1); });
    return { empresa: ambiente().empresa, reportes: reportes, maxFilas: MAX_FILAS, filasPorArchivo: FILAS_POR_ARCHIVO };
}

function buscarParametro(cfg, nombre) {
    for (var i = 0; i < cfg.parametros.length; i++) if (cfg.parametros[i].nombre === nombre) return cfg.parametros[i];
    throw new Error('@El reporte ' + cfg.codigo + ' no tiene el parámetro ' + nombre + '.');
}

/** Valores de una lista: la consulta propia del parámetro (valor, etiqueta, orden opcional) o sus opciones fijas. */
function opcionesParametro(cfg, nombre, valores) {
    var p = buscarParametro(cfg, nombre);
    var out = [], vistos = {}, i;
    if (p.opciones && p.opciones.length) {
        for (i = 0; i < p.opciones.length; i++) out.push({ valor: texto(p.opciones[i].valor), etiqueta: texto(p.opciones[i].etiqueta || p.opciones[i].valor) });
        return out;
    }
    if (!p.lista || vacio(p.lista.sql)) return out;
    var r = sql(p.lista.sql, null, 60);
    var dep = texto(p.lista.dependeDe), campoFiltro = texto(p.lista.campoFiltro);
    var filtro = dep && campoFiltro ? texto((valores || {})[dep]) : '';
    var conOrden = r.length > 0 && r[0].orden !== undefined && r[0].orden !== null;
    for (i = 0; i < r.length; i++) {
        var row = r[i];
        if (filtro && texto(row[campoFiltro]) !== filtro) continue;
        var v = texto(row[p.lista.valor]);
        if (vistos['k' + v]) continue;
        vistos['k' + v] = true;
        var et = row[p.lista.etiqueta];
        out.push({ valor: v, etiqueta: vacio(et) ? (v === '' ? 'Todos' : v) : texto(et), orden: conOrden ? Number(row.orden) : i });
    }
    if (conOrden) out.sort(function (a, b) { return a.orden - b.orden; });
    for (i = 0; i < out.length; i++) delete out[i].orden;
    return out;
}

/** Solo los parámetros declarados, como texto. */
function valoresDeclarados(cfg, valores) {
    var v = {};
    for (var i = 0; i < cfg.parametros.length; i++) {
        var n = cfg.parametros[i].nombre;
        v[n] = texto(valores ? valores[n] : '').substring(0, 4000);
    }
    return v;
}

function fechaTexto(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto(s));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : texto(s);
}

/** Filtros usados, legibles: «Etiqueta: valor | …», con la etiqueta de la lista que eligió el usuario. */
function textoFiltros(cfg, valores, etiquetas) {
    var partes = [];
    for (var i = 0; i < cfg.parametros.length; i++) {
        var p = cfg.parametros[i];
        var v = texto(valores[p.nombre]);
        if (vacio(v)) v = valorDefecto(p, ambiente().tz);
        var m;
        if (vacio(v)) m = p.tipo === 'fecha' ? '(sin fecha)' : 'Todos';
        else if (p.tipo === 'fecha') m = fechaTexto(v);
        else if (etiquetas && !vacio(etiquetas[p.nombre])) m = texto(etiquetas[p.nombre]).substring(0, 150);
        else m = v.substring(0, 150);
        partes.push((p.etiqueta || p.nombre) + ': ' + m);
    }
    return partes.length ? partes.join(' | ') : 'Sin filtros';
}

/** Filas como arreglos en el orden de los campos pedidos (respuesta más liviana). */
function copiarFilas(campos, filas) {
    var out = [];
    for (var i = 0; i < filas.length; i++) {
        var r = filas[i], a = [];
        for (var k = 0; k < campos.length; k++) {
            var v = r[campos[k]];
            a.push(v === undefined ? null : v);
        }
        out.push(a);
    }
    return out;
}

function camposDe(columnas) {
    var c = [];
    for (var i = 0; i < columnas.length; i++) c.push(columnas[i].campo);
    return c;
}

/**********************
** Ver en pantalla: conteo (primera página) y página ordenada
**********************/
function consultar(t, c) {
    var cfg = buscarReporte(t, c.codigo, true);
    var valores = valoresDeclarados(cfg, c.valores);
    var decl = declaraciones(cfg.parametros, valores, ambiente().tz);
    var tam = entero(c.tamano, 10, 200, 50), pag = entero(c.pagina, 0, 100000000, 0);
    var t0 = Date.now(), total;
    if (pag > 0 && !vacio(c.total) && Number(c.total) >= 0) total = Number(c.total);
    else total = Number(sql(sqlConteo(cfg, decl), null, plazoSql())[0].total);
    var cols = columnasPublicas(cfg, valores);
    var filas = total > pag * tam ? sql(sqlLote(cfg, decl, pag * tam, tam), null, plazoSql()) : [];
    return { total: total, pagina: pag, tamano: tam, columnas: cols, filas: copiarFilas(camposDe(cols), filas), ms: Date.now() - t0 };
}

/**********************
** Generación por lotes: iniciar (conteo, plan de lotes y registro), lote (página + avance), archivo (parte guardada), cerrar.
** Cada lote es una página de la consulta con el orden total del reporte; en los reportes con «lotePorFechas» cada
** subrango de días es su propia consulta (el costo de cada lote depende de sus filas, no del total).
**********************/
function iniciar(t, c, u) {
    var cfg = buscarReporte(t, c.codigo, true);
    var valores = valoresDeclarados(cfg, c.valores);
    var amb = ambiente();
    var decl = declaraciones(cfg.parametros, valores, amb.tz);
    var t0 = Date.now();
    var total = Number(sql(sqlConteo(cfg, decl), null, plazoSql())[0].total);
    var msConteo = Date.now() - t0;
    if (total > MAX_FILAS) throw new Error('@Con estos filtros el reporte devuelve ' + miles(total) + ' registros y el máximo por exportación es ' + miles(MAX_FILAS) + '. Acote los filtros.');
    var tam = entero(cfg.tamanoLote, 100, 20000, 5000);
    var ventanas = ventanasDeFechas(cfg, valores, total, tam, amb.tz);
    var hora = horaLocal();
    var cols = columnasPublicas(cfg, valores);
    var campos = camposDe(cols);
    var numeradas = ventanas ? aliasNumerados(cfg.consulta) : [], renumerar = -1;
    for (var i = 0; i < campos.length; i++) for (var j = 0; j < numeradas.length; j++) if (renumerar < 0 && campos[i].toLowerCase() === numeradas[j].toLowerCase()) renumerar = i;
    var e = { codigo: cfg.codigo, reporte: cfg.nombre, area: cfg.area, usuario: u.email, usuarioNombre: u.nombre, valores: valores,
        filtrosTexto: textoFiltros(cfg, valores, c.etiquetas || {}), estado: 'GENERANDO', total: total, tamanoLote: tam,
        modo: (ventanas ? 'fechas' : 'paginas') + (cfg.materializar === 'S' ? '+temporal' : ''), ventanas: ventanas, renumerar: renumerar, base: 0,
        lotes: ventanas ? ventanas.rangos.length : Math.ceil(total / tam), lote: 0, procesados: 0, porcentaje: 0,
        siguiente: total > 0 ? { v: 0, d: 0 } : null, inicio: iso(), actualizado: iso(), generadoTexto: hora.texto,
        msConteo: msConteo, msLotes: 0, campos: campos, archivos: [], bytes: 0, descargas: 0, mensaje: '' };
    e.id = agregarExportacion(e);
    e.archivoBase = 'ReporteUsuario_' + cfg.codigo.replace(/[^A-Za-z0-9_]/g, '_').substring(0, 60) + '_' + e.id + '_' + hora.compacto;
    guardarExportacion(e);
    return { exportacion: exportacionPublica(e), siguiente: e.siguiente, archivoBase: e.archivoBase, columnas: cols, filasPorArchivo: FILAS_POR_ARCHIVO,
        encabezado: { titulo: cfg.nombre, area: cfg.area, empresa: amb.empresa, generadoPor: u.nombre + (u.email && u.email !== u.nombre ? ' (' + u.email + ')' : ''),
            generado: hora.texto, filtros: e.filtrosTexto } };
}

function exportacionPropia(id, u) {
    var e = leerExportacion(id);
    if (e.usuario && u.email && e.usuario.toLowerCase() !== u.email.toLowerCase()) throw new Error('@La exportación ' + e.id + ' es de ' + e.usuario + '.');
    return e;
}

/** Un lote: solo el que sigue (v = subrango de fechas, d = desde qué fila), así ningún registro se repite ni se salta. */
function lote(t, c, u) {
    var e = exportacionPropia(c.exportacionId, u);
    if (e.estado !== 'GENERANDO') throw new Error('@La exportación ' + e.id + ' está ' + e.estado + '.');
    var sig = e.siguiente, v = entero(c.v, 0, 1000000, -1), d = entero(c.d, 0, 100000000, -1);
    if (!sig || v !== sig.v || d !== sig.d) throw new Error('@Lote inesperado (' + c.v + ', ' + c.d + '): el que sigue es ' + (sig ? '(' + sig.v + ', ' + sig.d + ')' : 'ninguno') + '.');
    var cfg = buscarReporte(t, e.codigo, false);
    var valores = JSON.parse(JSON.stringify(e.valores || {}));
    var rangos = e.ventanas ? e.ventanas.rangos : null;
    if (rangos) {
        valores[e.ventanas.desde] = rangos[v][0];
        valores[e.ventanas.hasta] = rangos[v][1];
    }
    var decl = declaraciones(cfg.parametros, valores, ambiente().tz);
    var tam = Number(e.tamanoLote);
    var t0 = Date.now();
    var filas = sql(sqlLote(cfg, decl, d, tam), null, plazoSql());
    var ms = Date.now() - t0;
    var datos = copiarFilas(e.campos || camposDe(columnasPublicas(cfg, e.valores || {})), filas);
    var base = Number(e.base) || 0, k = Number(e.renumerar);
    if (rangos && base > 0 && k >= 0) for (var i = 0; i < datos.length; i++) if (datos[i][k] !== null && isFinite(Number(datos[i][k]))) datos[i][k] = Number(datos[i][k]) + base;
    e.lote = (Number(e.lote) || 0) + 1;
    e.procesados = (Number(e.procesados) || 0) + filas.length;
    if (filas.length >= tam) e.siguiente = { v: v, d: d + tam };
    else if (rangos && v + 1 < rangos.length) { e.base = base + d + filas.length; e.siguiente = { v: v + 1, d: 0 }; }
    else e.siguiente = null;
    if (e.siguiente && e.procesados >= MAX_FILAS) {
        e.siguiente = null;
        e.mensaje = 'Se alcanzó el máximo de ' + miles(MAX_FILAS) + ' registros por exportación.';
    }
    if (e.lotes < e.lote + (e.siguiente ? 1 : 0)) e.lotes = e.lote + (e.siguiente ? 1 : 0);
    e.porcentaje = e.total ? Math.min(99, Math.floor(e.procesados * 100 / e.total)) : 99;
    e.msLotes = (Number(e.msLotes) || 0) + ms;
    e.actualizado = iso();
    guardarExportacion(e);
    return { lote: e.lote, ms: ms, filas: datos, siguiente: e.siguiente, exportacion: exportacionPublica(e) };
}

function segundosDesde(inicio) {
    var a = Date.parse(inicio || '');
    return isNaN(a) ? null : Math.round((Date.now() - a) / 100) / 10;
}

function archivo(c, u) {
    var e = exportacionPropia(c.exportacionId, u);
    if (e.estado !== 'GENERANDO') throw new Error('@La exportación ' + e.id + ' está ' + e.estado + '.');
    var nombre = texto(c.nombre);
    if (!e.archivoBase || nombre.indexOf(e.archivoBase) !== 0 || !/^[A-Za-z0-9_.-]+\.xlsx$/.test(nombre)) throw new Error('@Nombre de archivo inesperado: ' + nombre.substring(0, 120));
    e.archivos = e.archivos || [];
    e.archivos.push({ parte: entero(c.parte, 1, 1000, e.archivos.length + 1), nombre: nombre, archivo: 'uploaded/' + nombre, url: texto(c.url).substring(0, 500),
        bytes: Number(c.bytes) || 0, filas: Number(c.filas) || 0 });
    var bytes = 0, filas = 0;
    for (var i = 0; i < e.archivos.length; i++) { bytes += e.archivos[i].bytes; filas += e.archivos[i].filas; }
    e.bytes = bytes;
    e.actualizado = iso();
    if (c.final) {
        e.estado = 'LISTO';
        e.porcentaje = 100;
        e.procesados = filas;
        e.fin = iso();
        e.segundos = segundosDesde(e.inicio);
        if (filas !== e.total) e.mensaje = 'El archivo tiene ' + miles(filas) + ' registros y el conteo inicial fue ' + miles(e.total) + ' (los datos cambiaron durante la generación).';
    }
    guardarExportacion(e);
    return exportacionPublica(e);
}

function cerrar(c, u, estado) {
    var e = exportacionPropia(c.exportacionId, u);
    if (e.estado !== 'GENERANDO') return exportacionPublica(e);
    e.estado = estado;
    e.mensaje = texto(c.mensaje).substring(0, 500) || (estado === 'CANCELADA' ? 'Cancelada por ' + u.nombre + '.' : 'La generación falló.');
    e.fin = iso();
    e.segundos = segundosDesde(e.inicio);
    e.actualizado = e.fin;
    guardarExportacion(e);
    return exportacionPublica(e);
}

function descargar(c, u) {
    var e = leerExportacion(c.exportacionId);
    if (e.estado !== 'LISTO') throw new Error('@La exportación ' + e.id + ' está ' + e.estado + '; no hay archivo para descargar.');
    e.descargas = (Number(e.descargas) || 0) + 1;
    e.ultimaDescarga = iso();
    e.ultimaDescargaPor = u.email;
    guardarExportacion(e);
    return exportacionPublica(e);
}

/**********************
** Entrada
**********************/
var ctx = leerContexto(context);
try {
    var accion = texto(ctx.accion);
    var salida;
    if (accion === 'catalogo') salida = catalogo(leerTabla());
    else if (accion === 'opciones') salida = opcionesParametro(buscarReporte(leerTabla(), ctx.codigo, true), texto(ctx.parametro), ctx.valores || {});
    else if (accion === 'consultar') salida = consultar(leerTabla(), ctx);
    else if (accion === 'iniciar') salida = iniciar(leerTabla(), ctx, usuarioActual());
    else if (accion === 'lote') salida = lote(leerTabla(), ctx, usuarioActual());
    else if (accion === 'archivo') salida = archivo(ctx, usuarioActual());
    else if (accion === 'cancelar') salida = cerrar(ctx, usuarioActual(), 'CANCELADA');
    else if (accion === 'fallo') salida = cerrar(ctx, usuarioActual(), 'ERROR');
    else if (accion === 'exportaciones') salida = listarExportaciones(ctx.codigo, ctx.limite);
    else if (accion === 'descargar') salida = descargar(ctx, usuarioActual());
    else throw new Error('@Acción no reconocida: ' + accion);
    return { ok: true, msg: 'OK', outData: salida };
} catch (err) {
    return { ok: false, msg: limpiar(err) };
}
