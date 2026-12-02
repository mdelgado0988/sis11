//block
//noreplace
/**
 * Name: cmdReporteUsuarioConfiguracion
 * Purpose: Mantenimiento de los reportes de usuario (vista ReportesUsuarioConfiguracion): lista los reportes por área, valida y
 *   guarda en la tabla cfgReportesUsuarioConfig la consulta, el orden, los parámetros (tipo, lista, valor por defecto) y las
 *   columnas (detectadas sin ejecutar la consulta), calcula el desempate que hace estables los lotes, mantiene las
 *   presentaciones por valor de un filtro (cfgReportesUsuarioPresentaciones) y prueba una consulta o una lista sin guardar.
 * Author: AIDEN (MSN-000288, AXX-12841), 2026-12-01
 */
/*
 * Inputs: context = { accion: 'listar' } | { accion: 'columnas', fila } | { accion: 'guardar', fila, codigoOriginal, marca }
 *   | { accion: 'eliminar', codigo, marca } | { accion: 'probar', fila, valores } | { accion: 'probarLista', sql }
 *   | { accion: 'exportaciones', codigo, limite }.
 * Output: { ok, msg, outData }. Un error no lanza: vuelve como { ok: false, msg }.
 * Reglas: la consulta es un único SELECT de solo lectura sin ORDER BY final (si lo trae, pasa a «Ordenar por»); columnas con
 *   nombre único; parámetros con nombre de variable válido y tipo SQL admitido. «marca» (huella de la fila) evita pisar el
 *   cambio de otra persona. El desempate agrega posiciones de columna que compilan tras «Ordenar por» (solo describe, no ejecuta).
 * Presentaciones (MSN-000301): «listar» devuelve en cada fila sus presentaciones { parametro, valores, nombre, columnas
 *   [{ campo, titulo }] } y su marca; «guardar» con fila.presentaciones las valida contra los parámetros y las columnas
 *   detectadas y reemplaza las del reporte en cfgReportesUsuarioPresentaciones (sin el campo, las conserva; si cambia el
 *   código, las traslada); «eliminar» también las borra. cmdReporteUsuario las aplica al consultar y exportar.
 * Permisos: ninguno propio (pedido de la misión).
 * SQL justification: DoQuery describe la consulta (sys.dm_exec_describe_first_result_set), calcula el desempate, prueba la
 *   consulta o la lista (solo lectura validada), lee la tabla de configuración y cuenta las exportaciones por reporte desde el
 *   JSON de ConfigStore; ningún comando nativo hace estas lecturas.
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
var CAT = 'ReporteUsuarioExportacion';
var COLUMNAS_TABLA = ['codigo', 'area', 'nombre', 'descripcion', 'reporteOrigen', 'consulta', 'ordenarPor', 'desempate', 'parametros', 'columnas', 'tamanoLote', 'lotePorFechas', 'materializar', 'activo', 'posicion'];
var COLUMNAS_JSON = { parametros: true, columnas: true };
var TABLA_PRESENTACIONES = 'cfgReportesUsuarioPresentaciones';
var COLUMNAS_PRESENTACION = ['codigo', 'parametro', 'valores', 'nombre', 'columnas'];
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
** Presentaciones: columnas según el valor de un parámetro (tabla cfgReportesUsuarioPresentaciones, la lee cmdReporteUsuario)
**********************/
/** La tabla con su encabezado; cada fila conserva su arreglo original para reescribir intactas las de otros reportes. */
function leerPresentaciones() {
    var r = sql('SELECT TOP 1 id, data FROM [Table] WHERE name = @n ORDER BY id', { n: TABLA_PRESENTACIONES });
    var out = { id: r.length ? Number(r[0].id) : 0, cab: COLUMNAS_PRESENTACION.slice(0), filas: [] };
    if (!r.length) return out;
    var datos = leerJson(r[0].data, []), pos = {}, k;
    if (datos.length && datos[0] && datos[0].length) out.cab = datos[0];
    for (k = 0; k < out.cab.length; k++) pos[texto(out.cab[k]).replace(/^\s+|\s+$/g, '')] = k;
    for (k = 0; k < COLUMNAS_PRESENTACION.length; k++) {
        if (pos[COLUMNAS_PRESENTACION[k]] === undefined) throw new Error('@La tabla ' + TABLA_PRESENTACIONES + ' no tiene la columna ' + COLUMNAS_PRESENTACION[k] + '.');
    }
    out.pos = pos;
    for (var i = 1; i < datos.length; i++) {
        var d = datos[i];
        if (!d || !d.length) continue;
        out.filas.push({ codigo: texto(d[pos.codigo]).replace(/^\s+|\s+$/g, '').toUpperCase(), parametro: texto(d[pos.parametro]), valores: texto(d[pos.valores]),
            nombre: texto(d[pos.nombre]), columnas: leerJson(d[pos.columnas], []), d: d });
    }
    return out;
}

function presentacionesDe(tp, codigo) {
    var c = texto(codigo).toUpperCase(), out = [];
    for (var i = 0; i < tp.filas.length; i++) if (tp.filas[i].codigo === c) out.push(tp.filas[i]);
    return out;
}

function presentacionPublica(p) {
    return { parametro: p.parametro, valores: p.valores, nombre: p.nombre, columnas: p.columnas };
}

function marcaPresentaciones(lista) {
    var a = [];
    for (var i = 0; i < lista.length; i++) a.push(lista[i].d);
    return huella(JSON.stringify(a));
}

/** Presentaciones del reporte en la fila (para la vista): la lista pública y su marca de concurrencia. */
function conPresentaciones(f, tp) {
    var ps = presentacionesDe(tp, f.codigo), out = [];
    for (var i = 0; i < ps.length; i++) out.push(presentacionPublica(ps[i]));
    f.presentaciones = out;
    f.marcaPresentaciones = marcaPresentaciones(ps);
    return f;
}

/**
 * Valida las presentaciones contra la fila ya normalizada (parámetros y columnas detectadas): nombre, un parámetro del
 * reporte, valores sin repetir entre presentaciones del mismo parámetro y columnas existentes, sin repetir.
 */
function normalizarPresentaciones(lista, fila) {
    if (!lista || typeof lista.length !== 'number') throw new Error('@Las presentaciones deben ser una lista.');
    if (lista.length > 50) throw new Error('@Un reporte admite hasta 50 presentaciones.');
    var params = {}, cols = {}, usados = {}, out = [], i, k;
    for (i = 0; i < fila.parametros.length; i++) params[texto(fila.parametros[i].nombre).toLowerCase()] = fila.parametros[i];
    for (i = 0; i < fila.columnas.length; i++) cols[texto(fila.columnas[i].campo).toLowerCase()] = fila.columnas[i];
    for (i = 0; i < lista.length; i++) {
        var p = lista[i] || {};
        var nombre = recortar(p.nombre, 100, 'el nombre de la presentación ' + (i + 1), true);
        var par = params[texto(p.parametro).replace(/^\s+|\s+$/g, '').toLowerCase()];
        if (!par) throw new Error('@La presentación «' + nombre + '» debe usar uno de los parámetros del reporte.');
        var crudos = typeof p.valores === 'string' ? p.valores.split(',') : (p.valores && typeof p.valores.length === 'number' ? p.valores : []);
        var valores = [], vistos = {};
        for (k = 0; k < crudos.length; k++) {
            var v = texto(crudos[k]).replace(/^\s+|\s+$/g, '');
            if (!v || vistos[v]) continue;
            if (v.length > 100 || v.indexOf(',') >= 0) throw new Error('@Valor inválido en la presentación «' + nombre + '»: ' + v.substring(0, 100));
            var clave = par.nombre.toLowerCase() + '\u0001' + v;
            if (usados[clave]) throw new Error('@El valor ' + v + ' de ' + (par.etiqueta || par.nombre) + ' está en dos presentaciones: «' + usados[clave] + '» y «' + nombre + '».');
            usados[clave] = nombre;
            vistos[v] = true;
            valores.push(v);
        }
        if (!valores.length) throw new Error('@La presentación «' + nombre + '» necesita al menos un valor de ' + (par.etiqueta || par.nombre) + '.');
        var columnas = [], tomadas = {}, lc = p.columnas && typeof p.columnas.length === 'number' ? p.columnas : [];
        if (lc.length > 300) throw new Error('@La presentación «' + nombre + '» admite hasta 300 columnas.');
        for (k = 0; k < lc.length; k++) {
            var x = lc[k] || {}, c = cols[texto(x.campo).toLowerCase()];
            if (!c) throw new Error('@La presentación «' + nombre + '» usa la columna ' + texto(x.campo) + ', que la consulta no devuelve. Quítela o vuelva a detectar las columnas.');
            if (tomadas[c.campo.toLowerCase()]) throw new Error('@La presentación «' + nombre + '» repite la columna ' + c.campo + '.');
            tomadas[c.campo.toLowerCase()] = true;
            columnas.push({ campo: c.campo, titulo: recortar(x.titulo, 120, 'el título de ' + c.campo + ' en «' + nombre + '»', false) });
        }
        if (!columnas.length) throw new Error('@La presentación «' + nombre + '» necesita al menos una columna.');
        out.push({ parametro: par.nombre, valores: valores.join(','), nombre: nombre, columnas: columnas });
    }
    return out;
}

/**
 * Reemplaza las presentaciones de un reporte (código anterior y nuevo) en su lugar; las de otros reportes quedan intactas.
 * No escribe si la tabla no cambia (guardar un reporte sin tocar sus presentaciones no reescribe la tabla).
 */
function escribirPresentaciones(tp, codigoAnterior, codigoNuevo, nuevas) {
    var a = texto(codigoAnterior).toUpperCase(), n = texto(codigoNuevo).toUpperCase();
    var pos = tp.pos || { codigo: 0, parametro: 1, valores: 2, nombre: 3, columnas: 4 };
    var datos = [tp.cab.slice(0)], antes = [tp.cab.slice(0)], puestas = false, i;
    var armar = function () {
        for (var k = 0; k < nuevas.length; k++) {
            var d = [];
            for (var j = 0; j < tp.cab.length; j++) d.push('');
            d[pos.codigo] = n;
            d[pos.parametro] = nuevas[k].parametro;
            d[pos.valores] = nuevas[k].valores;
            d[pos.nombre] = nuevas[k].nombre;
            d[pos.columnas] = JSON.stringify(nuevas[k].columnas);
            datos.push(d);
        }
        puestas = true;
    };
    for (i = 0; i < tp.filas.length; i++) {
        antes.push(tp.filas[i].d);
        var c = tp.filas[i].codigo;
        if (c === a || c === n) { if (!puestas) armar(); continue; }
        datos.push(tp.filas[i].d);
    }
    if (!puestas) armar();
    var json = JSON.stringify(datos);
    if (tp.id ? json === JSON.stringify(antes) : datos.length === 1) return;
    var data = { name: TABLA_PRESENTACIONES, data: json };
    if (tp.id) data.id = tp.id;
    doCmd({ cmd: 'AddOrUpdateTable', data: data });
    if (!AddOrUpdateTable.ok) throw new Error('@No se pudo guardar la tabla ' + TABLA_PRESENTACIONES + ': ' + limpiar(AddOrUpdateTable.msg));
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
** Validación de una fila de configuración
**********************/
var DEFECTOS_FECHA = { hoy: 1, inicioMes: 1, finMes: 1, inicioAnio: 1 };
var SQL_POR_TIPO = { fecha: 'datetime', texto: 'nvarchar(4000)', entero: 'int', decimal: 'decimal(38,10)', lista: 'nvarchar(4000)', cliente: 'int', polizaId: 'int', caja: 'int' };

function recortar(v, max, etiqueta, requerido) {
    var s = texto(v).replace(/^\s+|\s+$/g, '');
    if (requerido && !s) throw new Error('@Falta ' + etiqueta + '.');
    if (s.length > max) throw new Error('@' + etiqueta + ' admite hasta ' + max + ' caracteres.');
    return s;
}

/** Solo lectura y sin ; para «Ordenar por»; las listas admiten ORDER BY final. */
function validarFragmento(t, etiqueta) {
    var s = estructura(t);
    var m = /\b(insert|update|delete|merge|drop|alter|create|truncate|exec|execute|grant|revoke|deny|backup|restore|dbcc|shutdown|kill|openrowset|opendatasource|openquery|xp_\w+|sp_\w+|waitfor|reconfigure|declare|select|union|offset|fetch)\b/i.exec(s);
    if (m) throw new Error('@' + etiqueta + ' no puede usar ' + m[1].toUpperCase() + '.');
    if (/;/.test(s)) throw new Error('@' + etiqueta + ' no puede usar ;.');
    var nivel = 0;
    for (var i = 0; i < s.length; i++) {
        if (s.charAt(i) === '(') nivel++;
        else if (s.charAt(i) === ')' && --nivel < 0) break;
    }
    if (nivel !== 0) throw new Error('@' + etiqueta + ' tiene paréntesis sin cerrar.');
}

function validarLista(t, etiqueta) {
    var corte = ordenFinal(t);
    validarConsulta(corte >= 0 ? t.substring(0, corte) : t);
    if (corte >= 0) validarFragmento(t.substring(corte).replace(/^\s*order\s+by\s+/i, ''), etiqueta + ' (ORDER BY)');
}

function normalizarParametros(lista) {
    if (!lista || typeof lista.length !== 'number') throw new Error('@Los parámetros deben ser una lista.');
    var out = [], vistos = {}, i;
    for (i = 0; i < lista.length; i++) {
        var p = lista[i] || {};
        var n = texto(p.nombre).replace(/^[\s@]+|\s+$/g, '');
        if (!NOMBRE_VAR.test(n)) throw new Error('@Nombre de parámetro inválido: «' + n + '». Use letras, números y guion bajo, empezando por letra (sin @).');
        if (vistos[n.toLowerCase()]) throw new Error('@El parámetro ' + n + ' está repetido.');
        vistos[n.toLowerCase()] = true;
        var tipo = texto(p.tipo) || 'texto';
        if (!TIPOS_PARAMETRO[tipo]) throw new Error('@Tipo de parámetro no admitido en ' + n + ': ' + tipo);
        var sqlTipo = (texto(p.sqlTipo) || SQL_POR_TIPO[tipo]).toLowerCase();
        if (!TIPOS_SQL[sqlTipo]) throw new Error('@Tipo SQL no admitido en ' + n + ': ' + sqlTipo);
        var q = { nombre: n, etiqueta: recortar(p.etiqueta, 80, 'La etiqueta de ' + n, false) || n, tipo: tipo, sqlTipo: sqlTipo, requerido: !!p.requerido,
            defecto: recortar(p.defecto, 100, 'El valor por defecto de ' + n, false) };
        if (tipo === 'fecha' && q.defecto && !DEFECTOS_FECHA[q.defecto] && !/^\d{4}-\d{2}-\d{2}$/.test(q.defecto)) {
            throw new Error('@El valor por defecto de ' + n + ' debe ser una fecha aaaa-mm-dd o uno de: hoy, inicioMes, finMes, inicioAnio.');
        }
        if (q.defecto && q.defecto !== 'anioActual' && q.defecto !== 'mesActual' && !DEFECTOS_FECHA[q.defecto]) literal(q, q.defecto, 0);
        if (texto(p.formato) === 'yyyy-MM-dd') q.formato = 'yyyy-MM-dd';
        if (texto(p.vacio) === 'texto') q.vacio = 'texto';
        if (tipo === 'cliente') {
            q.valorCliente = { id: 1, nombre: 1, identificacion: 1 }[texto(p.valorCliente)] ? texto(p.valorCliente) : 'id';
        }
        if (tipo === 'lista') {
            var l = p.lista || {};
            var ops = p.opciones && p.opciones.length ? p.opciones : null;
            if (ops) {
                q.opciones = [];
                for (var k = 0; k < ops.length; k++) q.opciones.push({ valor: texto(ops[k].valor), etiqueta: texto(ops[k].etiqueta || ops[k].valor) });
            } else {
                var s = texto(l.sql).replace(/^\s+|\s+$/g, '');
                if (!s) throw new Error('@La lista ' + n + ' necesita una consulta o valores fijos.');
                validarLista(s, 'La consulta de la lista ' + n);
                q.lista = { sql: s, valor: recortar(l.valor, 128, 'La columna valor de la lista ' + n, true), etiqueta: recortar(l.etiqueta, 128, 'La columna etiqueta de la lista ' + n, true) };
                if (!vacio(l.dependeDe)) {
                    q.lista.dependeDe = texto(l.dependeDe);
                    q.lista.campoFiltro = recortar(l.campoFiltro, 128, 'La columna de filtro de la lista ' + n, true);
                }
            }
        }
        var ayuda = recortar(p.ayuda, 300, 'La ayuda de ' + n, false);
        if (ayuda) q.ayuda = ayuda;
        out.push(q);
    }
    for (i = 0; i < out.length; i++) {
        if (out[i].lista && out[i].lista.dependeDe && !vistos[out[i].lista.dependeDe.toLowerCase()]) {
            throw new Error('@La lista ' + out[i].nombre + ' depende de ' + out[i].lista.dependeDe + ', que no es un parámetro del reporte.');
        }
    }
    return out;
}

function normalizarFila(f) {
    var o = {};
    o.codigo = texto(f.codigo).replace(/^\s+|\s+$/g, '').toUpperCase();
    if (!/^[A-Z0-9_]{2,60}$/.test(o.codigo)) throw new Error('@El código debe tener de 2 a 60 caracteres: letras, números o guion bajo.');
    o.area = recortar(f.area, 60, 'El área', true);
    o.nombre = recortar(f.nombre, 150, 'El nombre', true);
    o.descripcion = recortar(f.descripcion, 500, 'La descripción', false);
    o.reporteOrigen = recortar(f.reporteOrigen, 200, 'El reporte de origen', false);
    var consulta = texto(f.consulta).replace(/^\s+|[\s;]+$/g, '');
    var ordenar = recortar(f.ordenarPor, 1000, '«Ordenar por»', false);
    var corte = ordenFinal(consulta);
    if (corte >= 0) {
        if (!ordenar) ordenar = consulta.substring(corte).replace(/^\s*order\s+by\s+/i, '').replace(/^\s+|\s+$/g, '');
        consulta = consulta.substring(0, corte).replace(/\s+$/, '');
    }
    if (!consulta) throw new Error('@Falta la consulta.');
    validarConsulta(consulta);
    if (ordenar) validarFragmento(ordenar, '«Ordenar por»');
    o.consulta = consulta;
    o.ordenarPor = ordenar;
    o.desempate = '';
    o.parametros = normalizarParametros(f.parametros || []);
    o.columnas = f.columnas || [];
    o.tamanoLote = String(entero(f.tamanoLote, 100, 20000, 5000));
    o.lotePorFechas = normalizarLotePorFechas(f.lotePorFechas, o.parametros);
    o.materializar = texto(f.materializar) === 'S' ? 'S' : 'N';
    o.activo = texto(f.activo) === 'N' ? 'N' : 'S';
    o.posicion = String(entero(f.posicion, 0, 9999, 0));
    return o;
}

/** «desde,hasta[,excl]»: dos parámetros de fecha distintos del reporte (excl: el «hasta» no entra), o vacío (lotes por páginas). */
function normalizarLotePorFechas(v, parametros) {
    var s = texto(v).replace(/\s+/g, '');
    if (!s) return '';
    var par = s.split(',');
    if (par.length < 2 || par.length > 3 || par[0] === par[1] || (par.length === 3 && par[2] !== 'excl')) throw new Error('@«Lotes por fechas» necesita dos parámetros de fecha distintos: desde y hasta.');
    for (var k = 0; k < 2; k++) {
        var ok = false;
        for (var i = 0; i < parametros.length; i++) if (parametros[i].nombre === par[k] && parametros[i].tipo === 'fecha') ok = true;
        if (!ok) throw new Error('@«Lotes por fechas»: ' + par[k] + ' no es un parámetro de fecha del reporte.');
    }
    return par.join(',');
}

/**********************
** Columnas (sin ejecutar) y plan de orden
**********************/
function describir(consulta, parametros) {
    var r = sql(sqlColumnas(), { rpuSql: consulta, rpuFirma: firma(parametros) }, 120);
    var out = [], vistos = {};
    for (var i = 0; i < r.length; i++) {
        if (r[i].err !== null && r[i].err !== undefined) throw new Error('@La consulta no compila: ' + texto(r[i].errMsg));
        var c = texto(r[i].campo);
        if (!c) throw new Error('@La columna ' + r[i].orden + ' no tiene nombre: póngale un alias.');
        if (vistos[c.toLowerCase()]) throw new Error('@La columna «' + c + '» está repetida: use otro alias.');
        vistos[c.toLowerCase()] = true;
        out.push({ campo: c, tipoSql: texto(r[i].tipoSql) });
    }
    if (!out.length) throw new Error('@La consulta no devuelve columnas.');
    return out;
}

var FORMATO_POR_TIPO = { entero: '#,##0', decimal: '#,##0.00', fecha: 'dd/mm/yyyy', fechaHora: 'dd/mm/yyyy hh:mm' };

/**
 * Columnas detectadas, conservando título, formato, total, visibilidad y el orden de presentación de las que ya
 * existían; las nuevas van al final, en el orden de la consulta, y las que la consulta ya no devuelve se quitan.
 */
function mezclarColumnas(detectadas, anteriores) {
    var prev = {}, idx = {}, i;
    for (i = 0; i < (anteriores || []).length; i++) {
        if (!anteriores[i] || !anteriores[i].campo) continue;
        prev[String(anteriores[i].campo).toLowerCase()] = anteriores[i];
        idx[String(anteriores[i].campo).toLowerCase()] = i;
    }
    var out = [];
    for (i = 0; i < detectadas.length; i++) {
        var d = detectadas[i], a = prev[d.campo.toLowerCase()];
        var tipo = tipoColumna(d.tipoSql);
        var c = { campo: d.campo, titulo: a && !vacio(a.titulo) ? texto(a.titulo).substring(0, 120) : d.campo, tipo: tipo, tipoSql: d.tipoSql };
        var formato = a && a.tipo === tipo && !vacio(a.formato) ? texto(a.formato).substring(0, 40) : (FORMATO_POR_TIPO[tipo] || '');
        if (formato && tipo !== 'texto' && tipo !== 'logico') c.formato = formato;
        if (a && a.total && (tipo === 'entero' || tipo === 'decimal')) c.total = true;
        c.visible = a ? a.visible !== false : true;
        out.push({ c: c, k: a ? idx[d.campo.toLowerCase()] : 100000 + i });
    }
    out.sort(function (x, y) { return x.k - y.k; });
    var cols = [];
    for (i = 0; i < out.length; i++) cols.push(out[i].c);
    return cols;
}

function planDesempate(fila, nColumnas) {
    if (ordenYaUnico(fila.consulta, fila.ordenarPor)) return '';
    var r = sql(sqlDesempate(), { rpuSql: fila.consulta, rpuFirma: firma(fila.parametros), rpuOrden: fila.ordenarPor, rpuN: nColumnas }, plazoSql());
    return r.length ? texto(r[0].desempate) : '';
}

/**********************
** Acciones
**********************/
function listar(t) {
    var stats = {};
    var r = sql("SELECT JSON_VALUE(configJson, '$.codigo') AS codigo, COUNT(*) AS n, MAX(id) AS ultima FROM ConfigStore WHERE category = @c GROUP BY JSON_VALUE(configJson, '$.codigo')", { c: CAT });
    for (var i = 0; i < r.length; i++) stats[texto(r[i].codigo)] = { exportaciones: Number(r[i].n), ultima: Number(r[i].ultima) };
    var tp = leerPresentaciones();
    var areas = {}, lista = [];
    for (i = 0; i < t.filas.length; i++) {
        var f = t.filas[i];
        areas[f.area] = (areas[f.area] || 0) + 1;
        var s = stats[f.codigo] || { exportaciones: 0, ultima: null };
        f.exportaciones = s.exportaciones;
        f.ultimaExportacion = s.ultima;
        lista.push(conPresentaciones(f, tp));
    }
    var nombres = [];
    for (var a in areas) if (areas.hasOwnProperty(a)) nombres.push(a);
    nombres.sort();
    return { tabla: TABLA, tablaId: t.id, tablaPresentaciones: TABLA_PRESENTACIONES, tablaPresentacionesId: tp.id, filas: lista, areas: nombres, tiposParametro: TIPOS_PARAMETRO, tiposSql: TIPOS_SQL, filasPorArchivo: FILAS_POR_ARCHIVO, maxFilas: MAX_FILAS };
}

function columnas(c) {
    var f = normalizarFila(c.fila || {});
    return { columnas: mezclarColumnas(describir(f.consulta, f.parametros), f.columnas), consulta: f.consulta, ordenarPor: f.ordenarPor };
}

function guardar(t, c) {
    var entrada = c.fila || {};
    var f = normalizarFila(entrada);
    var detectadas = describir(f.consulta, f.parametros);
    f.columnas = mezclarColumnas(detectadas, f.columnas);
    var original = texto(c.codigoOriginal).toUpperCase(), i, pos = -1;
    for (i = 0; i < t.filas.length; i++) {
        var cod = t.filas[i].codigo.toUpperCase();
        if (original && cod === original) pos = i;
        else if (cod === f.codigo) throw new Error('@Ya existe otro reporte con el código ' + f.codigo + '.');
    }
    if (original && pos < 0) throw new Error('@El reporte ' + original + ' ya no existe: otra persona lo eliminó. Recargue la lista.');
    if (pos >= 0 && texto(c.marca) !== t.filas[pos].marca) throw new Error('@Otra persona modificó el reporte ' + original + ' mientras lo editaba. Recargue y vuelva a aplicar sus cambios.');
    var tp = leerPresentaciones();
    var anteriores = presentacionesDe(tp, original || f.codigo), nuevas = null;
    if (entrada.presentaciones !== undefined && entrada.presentaciones !== null) {
        if (pos >= 0 && texto(entrada.marcaPresentaciones) !== marcaPresentaciones(anteriores)) {
            throw new Error('@Otra persona modificó las presentaciones del reporte ' + original + ' mientras lo editaba. Recargue y vuelva a aplicar sus cambios.');
        }
        nuevas = normalizarPresentaciones(entrada.presentaciones, f);
    } else if (original && original !== f.codigo && anteriores.length) {
        nuevas = [];
        for (i = 0; i < anteriores.length; i++) nuevas.push(presentacionPublica(anteriores[i]));
    }
    var t0 = Date.now();
    f.desempate = planDesempate(f, detectadas.length);
    var msPlan = Date.now() - t0;
    if (pos >= 0) t.filas[pos] = f;
    else t.filas.push(f);
    escribirTabla(t);
    if (nuevas) escribirPresentaciones(tp, original || f.codigo, f.codigo, nuevas);
    var nueva = leerTabla();
    var guardada = conPresentaciones(buscarReporte(nueva, f.codigo, false), leerPresentaciones());
    return { fila: guardada, msPlan: msPlan };
}

function eliminar(t, c) {
    var codigo = texto(c.codigo).toUpperCase(), pos = -1;
    for (var i = 0; i < t.filas.length; i++) if (t.filas[i].codigo.toUpperCase() === codigo) pos = i;
    if (pos < 0) throw new Error('@El reporte ' + codigo + ' no existe.');
    if (texto(c.marca) !== t.filas[pos].marca) throw new Error('@Otra persona modificó el reporte ' + codigo + '. Recargue antes de eliminarlo.');
    t.filas.splice(pos, 1);
    escribirTabla(t);
    var tp = leerPresentaciones();
    if (presentacionesDe(tp, codigo).length) escribirPresentaciones(tp, codigo, codigo, []);
    return { eliminado: codigo };
}

/** Prueba sin guardar: columnas, conteo y las primeras filas con los valores dados. */
function probar(c) {
    var f = normalizarFila(c.fila || {});
    var cols = mezclarColumnas(describir(f.consulta, f.parametros), f.columnas);
    var decl = declaraciones(f.parametros, c.valores || {}, ambiente().tz);
    var t0 = Date.now();
    var total = Number(sql(sqlConteo(f, decl), null, plazoSql())[0].total);
    var msConteo = Date.now() - t0;
    t0 = Date.now();
    var filas = sql(sqlLote({ consulta: f.consulta, ordenarPor: f.ordenarPor, desempate: '', materializar: f.materializar, columnas: cols }, decl, 0, 20), null, plazoSql());
    var campos = [];
    for (var i = 0; i < cols.length; i++) campos.push(cols[i].campo);
    var datos = [];
    for (i = 0; i < filas.length; i++) {
        var a = [];
        for (var k = 0; k < campos.length; k++) a.push(filas[i][campos[k]] === undefined ? null : filas[i][campos[k]]);
        datos.push(a);
    }
    return { columnas: cols, total: total, filas: datos, msConteo: msConteo, msPagina: Date.now() - t0 };
}

function probarLista(c) {
    var s = texto(c.sql).replace(/^\s+|[\s;]+$/g, '');
    validarLista(s, 'La consulta de la lista');
    var r = sql(s, null, 60);
    var out = [];
    for (var i = 0; i < r.length && i < 200; i++) out.push(r[i]);
    var cols = [];
    if (r.length) for (var k in r[0]) cols.push(k);
    return { total: r.length, columnas: cols, filas: out };
}

/**********************
** Entrada
**********************/
var ctx = leerContexto(context);
try {
    var accion = texto(ctx.accion);
    var salida;
    if (accion === 'listar') salida = listar(leerTabla());
    else if (accion === 'columnas') salida = columnas(ctx);
    else if (accion === 'guardar') salida = guardar(leerTabla(), ctx);
    else if (accion === 'eliminar') salida = eliminar(leerTabla(), ctx);
    else if (accion === 'probar') salida = probar(ctx);
    else if (accion === 'probarLista') salida = probarLista(ctx);
    else if (accion === 'exportaciones') salida = listarExportaciones(ctx.codigo, ctx.limite);
    else throw new Error('@Acción no reconocida: ' + accion);
    return { ok: true, msg: 'OK', outData: salida };
} catch (err) {
    return { ok: false, msg: limpiar(err) };
}
