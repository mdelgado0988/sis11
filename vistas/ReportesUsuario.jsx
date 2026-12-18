/**
 * @author aiden_mission_configurator (AIDEN Missions)
 * @name ReportesUsuario
 * @version 1.0.1
 * @created 2026-12-01
 * @mission MSN-000288 (globaluat) / AXX-12841
 * @purpose Reportes de usuario de detalle, con el diseño del Visualizador por área (vista 69): se elige un área, se
 *          listan sus reportes y al generar uno se piden sus parámetros dinámicamente (cliente y póliza por ID con
 *          autocompletar, código de póliza como texto, fechas con el DatePicker de antd). «Ver en pantalla» muestra el
 *          resultado en una grilla paginada por la consulta; «Generar Excel» corre por lotes con avance, llena el Excel
 *          (formato estándar: encabezado, detalle y pie) mientras avanza, lo guarda en el repositorio de archivos y deja
 *          el registro de la exportación (tiempo, registros y filtros). La descarga lee el archivo guardado.
 *          Configuración: tabla cfgReportesUsuarioConfig (vista ReportesUsuarioConfiguracion). Cadena cmdReporteUsuario.
 * @changes 1.0.1 (2026-12-17, MSN-000038 / AXX-16233): el guardado del Excel en el repositorio (UploadBytes) se reintenta
 *          hasta 3 veces (esperas de 2 s y 5 s) antes de dar ERROR; una conexión cortada con el servidor de documentos
 *          ya no pierde una exportación completa. El archivo se sobrescribe por nombre, así que reintentar no duplica.
 */
(() => {
  const CHAIN = 'cmdReporteUsuario';
  const ICONS = {"reload":{"vb":"64 64 896 896","paths":["M909.1 209.3l-56.4 44.1C775.8 155.1 656.2 92 521.9 92 290 92 102.3 279.5 102 511.5 101.7 743.7 289.8 932 521.9 932c181.3 0 335.8-115 394.6-276.1 1.5-4.2-.7-8.9-4.9-10.3l-56.7-19.5a8 8 0 00-10.1 4.8c-1.8 5-3.8 10-5.9 14.9-17.3 41-42.1 77.8-73.7 109.4A344.77 344.77 0 01655.9 829c-42.3 17.9-87.4 27-133.8 27-46.5 0-91.5-9.1-133.8-27A341.5 341.5 0 01279 755.2a342.16 342.16 0 01-73.7-109.4c-17.9-42.4-27-87.4-27-133.9s9.1-91.5 27-133.9c17.3-41 42.1-77.8 73.7-109.4 31.6-31.6 68.4-56.4 109.3-73.8 42.3-17.9 87.4-27 133.8-27 46.5 0 91.5 9.1 133.8 27a341.5 341.5 0 01109.3 73.8c9.9 9.9 19.2 20.4 27.8 31.4l-60.2 47a8 8 0 003 14.1l175.6 43c5 1.2 9.9-2.6 9.9-7.7l.8-180.9c-.1-6.6-7.8-10.3-13-6.2z"]},"search":{"vb":"64 64 896 896","paths":["M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1-56.6-56.7-132-87.9-212.1-87.9s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412c0 80.1 31.3 155.5 87.9 212.1C256.5 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0011.6 0l43.6-43.5a8.2 8.2 0 000-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z"]},"filter":{"vb":"64 64 896 896","paths":["M880.1 154H143.9c-24.5 0-39.8 26.7-27.5 48L349 597.4V838c0 17.7 14.2 32 31.8 32h262.4c17.6 0 31.8-14.3 31.8-32V597.4L907.7 202c12.2-21.3-3.1-48-27.6-48zM603.4 798H420.6V642h182.9v156zm9.6-236.6l-9.5 16.6h-183l-9.5-16.6L212.7 226h598.6L613 561.4z"]},"delete":{"vb":"64 64 896 896","paths":["M360 184h-8c4.4 0 8-3.6 8-8v8h304v-8c0 4.4 3.6 8 8 8h-8v72h72v-80c0-35.3-28.7-64-64-64H352c-35.3 0-64 28.7-64 64v80h72v-72zm504 72H160c-17.7 0-32 14.3-32 32v32c0 4.4 3.6 8 8 8h60.4l24.7 523c1.6 34.1 29.8 61 63.9 61h454c34.2 0 62.3-26.8 63.9-61l24.7-523H888c4.4 0 8-3.6 8-8v-32c0-17.7-14.3-32-32-32zM731.3 840H292.7l-24.2-512h487l-24.2 512z"]},"plus":{"vb":"64 64 896 896","paths":["M482 152h60q8 0 8 8v704q0 8-8 8h-60q-8 0-8-8V160q0-8 8-8z","M192 474h672q8 0 8 8v60q0 8-8 8H160q-8 0-8-8v-60q0-8 8-8z"]},"save":{"vb":"64 64 896 896","paths":["M893.3 293.3L730.7 130.7c-7.5-7.5-16.7-13-26.7-16V112H144c-17.7 0-32 14.3-32 32v736c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V338.5c0-17-6.7-33.2-18.7-45.2zM384 184h256v104H384V184zm456 656H184V184h136v136c0 17.7 14.3 32 32 32h320c17.7 0 32-14.3 32-32V205.8l136 136V840zM512 442c-79.5 0-144 64.5-144 144s64.5 144 144 144 144-64.5 144-144-64.5-144-144-144zm0 224c-44.2 0-80-35.8-80-80s35.8-80 80-80 80 35.8 80 80-35.8 80-80 80z"]}};
  const ACTION_ICONS = {
    eye: 'M512 160C291.2 160 102.4 304 32 512c70.4 208 259.2 352 480 352s409.6-144 480-352c-70.4-208-259.2-352-480-352zm0 640c-159.2 0-288-128.8-288-288s128.8-288 288-288 288 128.8 288 288-128.8 288-288 288zm0-480c-106 0-192 86-192 192s86 192 192 192 192-86 192-192-86-192-192-192zm0 320c-70.7 0-128-57.3-128-128s57.3-128 128-128 128 57.3 128 128-57.3 128-128 128z',
    download: 'M512 96c-22 0-40 18-40 40v432L332 428c-16-16-42-16-58 0s-16 42 0 58l208 208c16 16 42 16 58 0l208-208c16-16 16-42 0-58s-42-16-58 0L552 568V136c0-22-18-40-40-40zm352 672H160c-22 0-40 18-40 40v80c0 22 18 40 40 40h704c22 0 40-18 40-40v-80c0-22-18-40-40-40z',
    excel: 'M854.6 288.6L639.4 73.4c-6-6-14.1-9.4-22.6-9.4H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V311.3c0-8.5-3.4-16.7-9.4-22.7zM790.2 326H602V137.8L790.2 326zm1.8 562H232V136h302v216c0 23.2 18.8 42 42 42h216v494zM514.1 580.1l-61.8-102.4c-2.2-3.6-6.1-5.8-10.3-5.8h-38.4c-2.3 0-4.5.6-6.4 1.9-5.6 3.5-7.3 10.9-3.7 16.6l82.3 130.4-83.4 132.8a12.04 12.04 0 0010.2 18.4h34.5c4.2 0 8-2.2 10.2-5.7L510 664.8l62.3 101.4c2.2 3.6 6.1 5.7 10.2 5.7H620c2.3 0 4.5-.7 6.5-1.9 5.6-3.6 7.2-11 3.6-16.6l-84-130.4 85.3-132.5a12.04 12.04 0 00-10.1-18.5h-35.7c-4.2 0-8.1 2.2-10.3 5.8l-61.2 102.3z',
    history: 'M536.1 273H488c-4.4 0-8 3.6-8 8v275.3c0 2.6 1.2 5 3.3 6.5l165.3 120.7c3.6 2.6 8.6 1.9 11.2-1.7l28.6-39c2.7-3.7 1.9-8.7-1.7-11.2L544.1 528.5V281c0-4.4-3.6-8-8-8zm219.8 75.2l156.8 38.3c5 1.2 9.9-2.6 9.9-7.7l.8-161.5c0-6.7-7.7-10.5-12.9-6.3L752.9 334.1a8 8 0 003 14.1zm167.7 301.1l-56.7-19.5a8 8 0 00-10.1 4.8c-1.9 5.1-3.9 10.1-6 15.1-17.8 42.1-43.3 80-75.9 112.5a353 353 0 01-112.5 75.9 352.18 352.18 0 01-137.7 27.8c-47.8 0-94.1-9.3-137.7-27.8a353 353 0 01-112.5-75.9c-32.5-32.5-58-70.4-75.9-112.5A353.44 353.44 0 01171 512c0-47.8 9.3-94.2 27.8-137.8 17.8-42.1 43.3-80 75.9-112.5a353 353 0 01112.5-75.9C430.6 167.3 477 158 524.8 158s94.1 9.3 137.7 27.8A353 353 0 01775 261.7c10.2 10.3 19.8 21 28.6 32.3l59.8-46.8C784.7 146.6 662.2 81.9 524.6 82 285 82.1 92.6 276.7 95 516.4 97.4 751.9 288.9 942 524.8 942c185.5 0 343.5-117.6 403.7-282.3 1.5-4.2-.7-8.9-4.9-10.4z'
  };

  function Ic(props) {
    const def = ICONS[props.name];
    return (
      <span role="img" aria-label={props.name} className={'anticon anticon-' + props.name} style={props.style}>
        <svg viewBox={def.vb} focusable="false" data-icon={props.name} width="1em" height="1em" fill="currentColor" aria-hidden="true">
          {def.paths.map((d, i) => <path key={i} d={d} />)}
        </svg>
      </span>
    );
  }

  function ActionIcon(props) {
    return (
      <span role="img" aria-label={props.name} className={'anticon anticon-' + props.name} style={props.style}>
        <svg viewBox="0 0 1024 1024" focusable="false" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d={ACTION_ICONS[props.name]} />
        </svg>
      </span>
    );
  }

  const byText = (a, b) => String(a).localeCompare(String(b), 'es', { sensitivity: 'base' });
  const ESTADO_CUENTA_CLIENTE = 'estadocuentacliente';
  const AREA_GENERAL = 'General';
  const normalizarNombreReporte = value => String(value || '').replace(/\.repx$/i, '').trim().toLowerCase();
  const esEstadoCuentaCliente = reporte => reporte && (
    reporte.nativoInteligenciaNegocio === true
      || normalizarNombreReporte(reporte.codigo || reporte.fileName) === ESTADO_CUENTA_CLIENTE
  );
  // EstadoCuentaCliente is the only native report exposed here. Its execution must continue
  // through #/reportview, exactly as it does in InteligenciaNegocio; the remaining rows stay
  // backed by cmdReporteUsuario.
  const parametrosEstadoCuentaCliente = [
    { nombre: 'holderId', etiqueta: 'Id Pagador', tipo: 'cliente', requerido: false, valorInicial: '', valorCliente: 'id', ayuda: 'Cliente: busca por nombre, identificación, COBIS o ID. Se enviará el ID del cliente.' },
    { nombre: 'policyId', etiqueta: 'Id Póliza', tipo: 'polizaId', requerido: false, valorInicial: '', ayuda: 'Póliza: busca por código o ID. Se enviará el ID de la póliza.' },
    { nombre: 'FechaDesde', etiqueta: 'Fecha Desde', tipo: 'fecha', requerido: false, valorInicial: '' },
    { nombre: 'FechaHasta', etiqueta: 'Fecha Hasta', tipo: 'fecha', requerido: false, valorInicial: '' },
    { nombre: 'FechaCorte', etiqueta: 'Fecha Corte', tipo: 'fecha', requerido: false, valorInicial: '' },
  ];
  const reporteEstadoCuentaCliente = native => {
    const fileName = native && native.fileName ? native.fileName : 'EstadoCuentaCliente';
    return {
      codigo: fileName.replace(/\.repx$/i, ''),
      area: native && native.area ? String(native.area).trim() : AREA_GENERAL,
      nombre: native && (native.name || native.displayName) || 'Estado Cuenta Cliente',
      descripcion: native && native.description || 'Estado de cuenta del cliente',
      posicion: 0,
      parametros: parametrosEstadoCuentaCliente.map(p => Object.assign({}, p)),
      columnas: [],
      tamanoLote: 0,
      nativoInteligenciaNegocio: true,
      fileName: fileName,
      reporteNativo: native,
    };
  };
  const AREA_AVATAR_COLORS = ['#1677ff', '#13a8a8', '#52a41a', '#d46b08', '#722ed1', '#c41d7f', '#2f54eb', '#389e0d'];
  const areaAvatarColor = area => {
    const hash = Array.from(String(area)).reduce((total, character) => total + character.charCodeAt(0), 0);
    return AREA_AVATAR_COLORS[hash % AREA_AVATAR_COLORS.length];
  };
  const vacio = v => v === undefined || v === null || String(v).trim() === '';
  const miles = n => Math.round(Number(n) || 0).toLocaleString('en-US');
  const ESTADOS = { GENERANDO: 'processing', LISTO: 'success', ERROR: 'error', CANCELADA: 'default', INTERRUMPIDA: 'warning' };

  // Sin respuesta legible (exe devuelve «error» solo cuando la solicitud no llegó o no volvió JSON: típicamente el límite de
  // 4 minutos por solicitud del servidor).
  const SIN_RESPUESTA = 'El servidor no respondió a tiempo: cada solicitud tiene un límite de 4 minutos. Acote el rango de fechas o los filtros; si el reporte sigue sin responder, pida al administrador que revise su consulta.';
  // ExeChain devuelve el resultado de la cadena en outData: { ok, msg, outData }.
  function llamar(ctx) {
    return exe('ExeChain', { chain: CHAIN, context: JSON.stringify(ctx) }).then(res => {
      if (res && res.error) throw new Error(SIN_RESPUESTA);
      if (!res || res.ok === false) throw new Error((res && res.msg) || 'Sin respuesta del servidor');
      const r = res.outData;
      if (!r || r.ok === false || r.outData === undefined) throw new Error((r && r.msg) || 'Sin respuesta del servidor');
      return r.outData;
    });
  }

  /* Texto de una celda en pantalla, con el formato de la columna */
  function decimalesDe(formato, tipo) {
    const m = /0\.(0+)/.exec(String(formato || ''));
    if (m) return m[1].length;
    return tipo === 'decimal' ? 2 : 0;
  }
  function textoCelda(col, v) {
    if (v === null || v === undefined || v === '') return '';
    if (col.tipo === 'entero' || col.tipo === 'decimal') {
      const n = Number(v);
      if (!isFinite(n)) return String(v);
      const d = decimalesDe(col.formato, col.tipo);
      return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    if (col.tipo === 'fecha' || col.tipo === 'fechaHora') {
      const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(v));
      if (!m) return String(v);
      const f = String(col.formato || '');
      if (/^h{1,2}:mm/i.test(f)) return moment(String(v).substring(0, 19)).format(/AM\/PM/i.test(f) ? 'h:mm A' : 'HH:mm');
      const fecha = m[3] + '/' + m[2] + '/' + m[1];
      if (col.tipo === 'fecha' && !/h/i.test(f)) return fecha;
      return fecha + ' ' + (m[4] || '00') + ':' + (m[5] || '00') + (/ss/.test(f) ? ':' + (m[6] || '00') : '');
    }
    if (col.tipo === 'logico') return v === true || v === 1 || v === '1' || v === 'true' ? 'Sí' : 'No';
    return String(v);
  }
  function anchoColumna(col) {
    const base = col.tipo === 'fecha' ? 100 : col.tipo === 'fechaHora' ? 140 : col.tipo === 'entero' ? 100 : col.tipo === 'decimal' ? 130 : 160;
    return Math.max(base, Math.min(320, String(col.titulo).length * 8 + 24));
  }

  /* XLSX-INICIO: libro de Excel escrito aquí mismo, lote a lote, comprimido con CompressionStream */
  const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const FORMATO_DEFECTO = { entero: '#,##0', decimal: '#,##0.00', fecha: 'dd/mm/yyyy', fechaHora: 'dd/mm/yyyy hh:mm' };
  const FORMATO_NATIVO = { '0': 1, '0.00': 2, '#,##0': 3, '#,##0.00': 4 };
  const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  function letraColumna(i) {
    let s = '';
    i += 1;
    while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }
  function xmlTexto(v) {
    return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function serialExcel(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(v));
    if (!m) return null;
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return Math.round((ms - Date.UTC(1899, 11, 30)) / 1000) / 86400;
  }
  function celdaTexto(ref, s, texto) {
    return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xmlTexto(texto) + '</t></is></c>';
  }
  /* estilos: 0 normal, 1 texto, 2 encabezado de columnas, 3 título, 4 datos del encabezado, 5 etiqueta de totales;
     luego, por cada formato numérico o de fecha distinto, el estilo del detalle y el de su total */
  function estilosLibro(cols) {
    const ids = {}, propios = [], lista = [];
    let siguiente = 164;
    cols.forEach(c => {
      if (!c.fmt || ids[c.fmt] !== undefined) return;
      ids[c.fmt] = FORMATO_NATIVO[c.fmt] !== undefined ? FORMATO_NATIVO[c.fmt] : siguiente++;
      if (FORMATO_NATIVO[c.fmt] === undefined) propios.push(c.fmt);
      lista.push(c.fmt);
    });
    const indice = {};
    lista.forEach((f, k) => { indice[f] = 6 + 2 * k; });
    cols.forEach(c => { c.s = c.fmt ? indice[c.fmt] : 1; c.st = c.fmt ? indice[c.fmt] + 1 : 5; c.alin = c.tipo === 'entero' || c.tipo === 'decimal' ? 'right' : 'center'; });
    let xfs = '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="1" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1"/>';
    lista.forEach(f => {
      const al = /[dmyh]/i.test(f) && !/#/.test(f) ? 'center' : 'right';
      xfs += '<xf numFmtId="' + ids[f] + '" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="' + al + '" vertical="top"/></xf>';
      xfs += '<xf numFmtId="' + ids[f] + '" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' + al + '"/></xf>';
    });
    return XML_DECL + '<styleSheet xmlns="' + NS_MAIN + '">' +
      (propios.length ? '<numFmts count="' + propios.length + '">' + propios.map(f => '<numFmt numFmtId="' + ids[f] + '" formatCode="' + xmlTexto(f) + '"/>').join('') + '</numFmts>' : '') +
      '<fonts count="4"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="14"/><name val="Calibri"/><family val="2"/></font><font><sz val="10"/><color rgb="FF595959"/><name val="Calibri"/><family val="2"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFBFBFBF"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FF8C8C8C"/></left><right style="thin"><color rgb="FF8C8C8C"/></right><top style="thin"><color rgb="FF8C8C8C"/></top><bottom style="thin"><color rgb="FF8C8C8C"/></bottom><diagonal/></border>' +
      '<border><left/><right/><top style="thin"><color auto="1"/></top><bottom style="double"><color auto="1"/></bottom><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + (6 + 2 * lista.length) + '">' + xfs + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }
  function filaXml(cols, fila, r, sumas) {
    let x = '<row r="' + r + '">';
    for (let k = 0; k < cols.length; k++) {
      const c = cols[k], v = fila[k];
      if (v === null || v === undefined || v === '') continue;
      const ref = c.letra + r;
      if (c.tipo === 'entero' || c.tipo === 'decimal') {
        const n = typeof v === 'number' ? v : Number(v);
        if (isFinite(n)) { x += '<c r="' + ref + '" s="' + c.s + '"><v>' + n + '</v></c>'; if (c.total) sumas[k] += n; continue; }
      } else if (c.tipo === 'fecha' || c.tipo === 'fechaHora') {
        const d = serialExcel(v);
        if (d !== null) { x += '<c r="' + ref + '" s="' + c.s + '"><v>' + d + '</v></c>'; continue; }
      } else if (c.tipo === 'logico') {
        x += celdaTexto(ref, 1, v === true || v === 1 || v === '1' || v === 'true' ? 'Sí' : 'No');
        continue;
      }
      x += celdaTexto(ref, 1, v);
    }
    return x + '</row>';
  }
  function anchosExcel(cols, filas) {
    return cols.map((c, k) => {
      let w = Math.min(40, String(c.titulo).length + 2);
      for (let i = 0; i < filas.length && i < 500; i++) {
        const v = filas[i][k];
        if (v === null || v === undefined) continue;
        const largo = c.tipo === 'fecha' ? 10 : c.tipo === 'fechaHora' ? 16 : c.tipo === 'entero' || c.tipo === 'decimal' ? textoCelda(c, v).length : String(v).length;
        if (largo + 2 > w) w = largo + 2;
      }
      return Math.max(8, Math.min(60, w));
    });
  }
  function encabezadoPie(texto) {
    return xmlTexto(String(texto).replace(/&/g, '&&').substring(0, 120));
  }

  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(crc, bytes) {
    let c = (crc ^ 0xFFFFFFFF) >>> 0;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  /* una parte del paquete: comprimida mientras se escribe si el navegador puede, guardada sin comprimir si no */
  function zipPart(name) {
    const enc = new TextEncoder();
    const p = { name: name, crc: 0, size: 0, csize: 0, method: 0, chunks: [], writer: null, pump: null };
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const reader = cs.readable.getReader();
        p.writer = cs.writable.getWriter();
        p.method = 8;
        p.pump = (async function () {
          for (;;) {
            const got = await reader.read();
            if (got.done) return;
            p.chunks.push(got.value);
            p.csize += got.value.length;
          }
        })();
      } catch (e) { p.writer = null; p.method = 0; }
    }
    p.write = async function (text) {
      const b = enc.encode(text);
      p.crc = crc32(p.crc, b);
      p.size += b.length;
      if (p.writer) await p.writer.write(b);
      else { p.chunks.push(b); p.csize += b.length; }
    };
    p.close = async function () { if (p.writer) { await p.writer.close(); await p.pump; } };
    return p;
  }
  async function textPart(name, text) { const p = zipPart(name); await p.write(text); await p.close(); return p; }
  function u16(v) { return [v & 255, (v >>> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function zipBlob(parts) {
    const out = [], central = [];
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    let offset = 0, cdSize = 0;
    parts.forEach(p => {
      const name = new TextEncoder().encode(p.name);
      const local = new Uint8Array([0x50, 0x4b, 0x03, 0x04].concat(u16(20), u16(0), u16(p.method), u16(time), u16(date), u32(p.crc), u32(p.csize), u32(p.size), u16(name.length), u16(0)));
      out.push(local, name);
      p.chunks.forEach(c => { out.push(c); });
      const cd = new Uint8Array([0x50, 0x4b, 0x01, 0x02].concat(u16(20), u16(20), u16(0), u16(p.method), u16(time), u16(date), u32(p.crc), u32(p.csize), u32(p.size), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)));
      central.push(cd, name);
      cdSize += cd.length + name.length;
      offset += local.length + name.length + p.csize;
    });
    const end = new Uint8Array([0x50, 0x4b, 0x05, 0x06].concat(u16(0), u16(0), u16(parts.length), u16(parts.length), u32(cdSize), u32(offset), u16(0)));
    return new Blob(out.concat(central, [end]), { type: XLSX_MIME });
  }

  /* Un archivo (parte) del reporte. enc = { titulo, empresa, generadoPor, generado, filtros }; info = { parte, multi, desde, totalReporte } */
  function nuevoLibro(columnas, enc, info) {
    const cols = columnas.map((c, i) => Object.assign({}, c, {
      letra: letraColumna(i),
      fmt: c.tipo === 'texto' || c.tipo === 'logico' ? '' : (c.formato || FORMATO_DEFECTO[c.tipo] || '')
    }));
    const estilos = estilosLibro(cols);
    const ultima = cols.length ? cols[cols.length - 1].letra : 'A';
    const hoja = zipPart('xl/worksheets/sheet1.xml');
    const libro = { filas: 0, r: 6, abierta: false, sumas: cols.map(() => 0) };
    const abrir = async function (muestra) {
      const anchos = anchosExcel(cols, muestra);
      const lineaParte = info.multi ? ' · Parte ' + info.parte + ', desde el registro ' + miles(info.desde) : '';
      let x = XML_DECL + '<worksheet xmlns="' + NS_MAIN + '" xmlns:r="' + NS_REL + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="6" topLeftCell="A7" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A7" sqref="A7"/></sheetView></sheetViews>' +
        '<sheetFormatPr defaultRowHeight="15"/><cols>' + anchos.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>';
      x += '<row r="1" ht="21" customHeight="1">' + celdaTexto('A1', 3, enc.titulo) + '</row>';
      x += '<row r="2">' + celdaTexto('A2', 4, enc.empresa || '') + '</row>';
      x += '<row r="3">' + celdaTexto('A3', 4, 'Generado por ' + enc.generadoPor + ' el ' + enc.generado) + '</row>';
      x += '<row r="4">' + celdaTexto('A4', 4, 'Filtros: ' + enc.filtros) + '</row>';
      x += '<row r="5">' + celdaTexto('A5', 4, 'Total del reporte: ' + miles(info.totalReporte) + ' registros' + lineaParte) + '</row>';
      x += '<row r="6" ht="30" customHeight="1">' + cols.map(c => celdaTexto(c.letra + '6', 2, c.titulo)).join('') + '</row>';
      await hoja.write(x);
      libro.abierta = true;
    };
    libro.comprimido = () => hoja.csize;
    libro.agregar = async function (filas) {
      if (!libro.abierta) await abrir(filas);
      let buf = '';
      for (let i = 0; i < filas.length; i++) {
        libro.r++;
        libro.filas++;
        buf += filaXml(cols, filas[i], libro.r, libro.sumas);
        if (buf.length > 262144) { await hoja.write(buf); buf = ''; }
      }
      if (buf) await hoja.write(buf);
    };
    libro.cerrar = async function () {
      if (!libro.abierta) await abrir([]);
      const ultimaDato = libro.r;
      let r = libro.r + 1, x = '';
      if (cols.some(c => c.total)) {
        const primera = cols.findIndex(c => !c.total);
        x += '<row r="' + r + '">';
        cols.forEach((c, k) => {
          if (c.total) x += '<c r="' + c.letra + r + '" s="' + c.st + '"><v>' + Number(libro.sumas[k].toFixed(6)) + '</v></c>';
          else if (k === primera) x += celdaTexto(c.letra + r, 5, 'Totales');
        });
        x += '</row>';
        r++;
      }
      x += '<row r="' + r + '">' + celdaTexto('A' + r, 5, 'Total de registros: ' + miles(libro.filas)) + '</row>';
      x += '</sheetData><autoFilter ref="A6:' + ultima + ultimaDato + '"/>' +
        '<pageMargins left="0.4" right="0.4" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>' +
        '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
        '<headerFooter><oddHeader>&amp;L&amp;"-,Bold"' + encabezadoPie(enc.titulo) + '&amp;R' + encabezadoPie(enc.empresa || '') + '</oddHeader>' +
        '<oddFooter>&amp;L' + encabezadoPie('Generado por ' + enc.generadoPor + ' el ' + enc.generado) + '&amp;R' + encabezadoPie('Página ') + '&amp;P' + encabezadoPie(' de ') + '&amp;N</oddFooter></headerFooter></worksheet>';
      await hoja.write(x);
      await hoja.close();
      const libroXml = XML_DECL + '<workbook xmlns="' + NS_MAIN + '" xmlns:r="' + NS_REL + '"><bookViews><workbookView/></bookViews><sheets><sheet name="Reporte" sheetId="1" r:id="rId1"/></sheets>' +
        '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Reporte!$A$6:$' + ultima + '$' + ultimaDato + '</definedName>' +
        '<definedName name="_xlnm.Print_Titles" localSheetId="0">Reporte!$6:$6</definedName></definedNames></workbook>';
      const tipos = XML_DECL + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
      const raiz = XML_DECL + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
      const rels = XML_DECL + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
      const partes = [await textPart('[Content_Types].xml', tipos), await textPart('_rels/.rels', raiz), await textPart('xl/workbook.xml', libroXml),
        await textPart('xl/_rels/workbook.xml.rels', rels), await textPart('xl/styles.xml', estilos), hoja];
      return zipBlob(partes);
    };
    return libro;
  }
  /* XLSX-FIN */

  function blobADataUrl(blob) {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => resolve(String(lector.result));
      lector.onerror = () => reject(new Error('No se pudo leer el archivo generado.'));
      lector.readAsDataURL(blob);
    });
  }
  function guardarEnEquipo(blob, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 1500);
  }
  function base64ABlob(b64, tipo) {
    const s = atob(String(b64).replace(/^data:[^,]*,/, ''));
    const bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    return new Blob([bytes], { type: tipo });
  }
  const MAX_COMPRIMIDO = 12000000;

  /* Contactos y cajas: mismas búsquedas que la vista 69 */
  const contactName = contact => contact && (contact.FullName || contact.fullName || contact.name || [contact.firstName, contact.middleName, contact.surname1, contact.surname2].filter(Boolean).join(' ')) || '';
  const contactIdentification = contact => contact && (contact.cnp || contact.nif || contact.passport || contact.identification || '') || '';
  const contactLabel = contact => {
    const id = contact && contact.id != null ? 'ID ' + contact.id : '';
    const identification = contactIdentification(contact);
    const cobis = contact && contact.nationalId != null ? 'COBIS ' + contact.nationalId : '';
    return [contactName(contact), id, identification, cobis].filter(Boolean).join(' | ');
  };
  const contactFilter = text => {
    const value = String(text || '').trim().replace(/'/g, "''");
    if (!value) return '';
    const nameExpression = "RTRIM(ISNULL([name],''))+' '+RTRIM(ISNULL(middleName,''))+' '+RTRIM(ISNULL(surname1,''))+' '+RTRIM(ISNULL(surname2,''))";
    const like = "LIKE N'%" + value + "%'";
    return '(' + nameExpression + ' ' + like + " OR ISNULL(cnp,'') " + like + " OR ISNULL(nif,'') " + like + " OR ISNULL(nationalId,'') " + like + (/^\d+$/.test(value) ? ' OR id = ' + value : '') + ')';
  };
  const cashDeskLabel = desk => {
    const branch = desk && (desk.Branch || desk.branch);
    const branchText = branch && (branch.name || branch.code || branch.id) || desk && (desk.branchCode || desk.branch) || '-';
    const cashier = desk && (desk.user || desk.cashier || desk.cashierEmail || desk.email || desk.User && (desk.User.name || desk.User.email));
    const code = desk && desk.code && String(desk.code) !== String(desk.id) ? 'Código: ' + desk.code : '';
    return ['Caja ' + (desk && desk.id != null ? desk.id : ''), code, 'Sucursal: ' + branchText, 'Cajero: ' + (cashier || '-')].filter(Boolean).join(' | ');
  };
  const cashDeskFilter = text => {
    const value = String(text || '').trim().replace(/'/g, "''");
    if (!value) return '';
    const like = "LIKE N'%" + value + "%'";
    return '(id = ' + (/^\d+$/.test(value) ? value : '0') + ' OR branchCode ' + like + ' OR [user] ' + like + ')';
  };
  const policyFilter = text => {
    const value = String(text || '').trim().replace(/'/g, "''");
    if (!value) return '';
    return "(code LIKE N'%" + value + "%'" + (/^\d+$/.test(value) ? ' OR id = ' + value : '') + ')';
  };
  const DEFECTOS = { hoy: 'hoy', inicioMes: 'inicio del mes', finMes: 'fin del mes', inicioAnio: 'inicio del año', anioActual: 'año actual', mesActual: 'mes actual' };
  function pista(p) {
    if (p.ayuda) return p.ayuda;
    if (p.tipo === 'caja') return 'Caja: busca por código, sucursal o cajero. Se enviará el ID de la caja.';
    if (p.tipo === 'polizaId') return 'Póliza: busca por código o ID. Se enviará el ID de la póliza.';
    if (p.tipo === 'cliente') {
      return p.valorCliente === 'id' ? 'Cliente: busca por nombre, identificación, COBIS o ID. Se enviará el ID del cliente.'
        : 'Cliente: escribe o elige (nombre, identificación, COBIS o ID). Se enviará ' + (p.valorCliente === 'identificacion' ? 'la identificación.' : 'el nombre.');
    }
    const base = p.requerido ? 'Obligatorio' : (p.tipo === 'fecha' ? 'Opcional' : 'Opcional (vacío = todos)');
    return DEFECTOS[p.defecto] ? base + '. Por defecto: ' + DEFECTOS[p.defecto] + '.' : base;
  }

  return function ReportesUsuario() {
    const [catalogo, setCatalogo] = useState({ reportes: [], empresa: '', filasPorArchivo: 200000 });
    const [loading, setLoading] = useState(false);
    const [area, setArea] = useState(undefined);
    const [busqueda, setBusqueda] = useState('');
    const [filtros, setFiltros] = useState({ visible: false, reporte: null, valores: {}, etiquetas: {}, opciones: {}, cargando: {} });
    const [pantalla, setPantalla] = useState({ visible: false, reporte: null, valores: {}, etiquetas: {}, columnas: [], filas: [], total: 0, pagina: 0, tamano: 50, cargando: false, ms: 0, error: '' });
    const [gen, setGen] = useState({ visible: false });
    const [hist, setHist] = useState({ visible: false, reporte: null, filas: [], cargando: false });
    const [descargando, setDescargando] = useState(0);
    const [reloj, setReloj] = useState(0);
    const genRef = React.useRef(null);
    const ultimosRef = React.useRef({});
    const opcionesRef = React.useRef({});
    const busquedasRef = React.useRef({});
    const workspaceRef = React.useRef(null);
    const tableViewportRef = React.useRef(null);
    const [workspaceHeight, setWorkspaceHeight] = useState(480);
    const [tableScrollY, setTableScrollY] = useState(280);

    useEffect(() => { cargarCatalogo(); }, []);

    useEffect(() => {
      const updateTableHeight = () => {
        const workspace = workspaceRef.current;
        const viewport = tableViewportRef.current;
        if (workspace) setWorkspaceHeight(Math.max(360, Math.floor(window.innerHeight - workspace.getBoundingClientRect().top - 42)));
        if (!viewport) return;
        const workspaceBottom = workspace ? workspace.getBoundingClientRect().bottom : window.innerHeight;
        setTableScrollY(Math.max(220, Math.floor(workspaceBottom - viewport.getBoundingClientRect().top - 100)));
      };
      updateTableHeight();
      window.addEventListener('resize', updateTableHeight);
      return () => window.removeEventListener('resize', updateTableHeight);
    }, [area, loading, workspaceHeight]);

    /* mientras genera: reloj del avance y aviso al cerrar la pestaña */
    useEffect(() => {
      if (!gen.visible || !gen.activo) return undefined;
      const timer = setInterval(() => setReloj(Date.now()), 1000);
      const aviso = e => { e.preventDefault(); e.returnValue = 'Se está generando un Excel.'; return e.returnValue; };
      window.addEventListener('beforeunload', aviso);
      return () => { clearInterval(timer); window.removeEventListener('beforeunload', aviso); };
    }, [gen.visible, gen.activo]);

    /* historial: se refresca solo mientras alguna exportación está generándose */
    useEffect(() => {
      if (!hist.visible || !hist.filas.some(e => e.estado === 'GENERANDO')) return undefined;
      const timer = setTimeout(() => cargarHistorial(hist.reporte, true), 5000);
      return () => clearTimeout(timer);
    }, [hist.visible, hist.filas]);

    function cargarCatalogo() {
      setLoading(true);
      llamar({ accion: 'catalogo' }).then(c => {
        // The native catalog is read only to locate this one report and its area. All
        // configured ReportesUsuario entries remain exactly as returned by the chain.
        return exe('GetReports').then(res => {
          const nativos = res && res.ok !== false ? (res.outData || []) : [];
          const native = nativos.find(r => normalizarNombreReporte(r && r.fileName) === ESTADO_CUENTA_CLIENTE);
          const reportes = (c.reportes || []).slice();
          const yaConfigurado = reportes.some(r => normalizarNombreReporte(r && (r.codigo || r.fileName)) === ESTADO_CUENTA_CLIENTE);
          if (native && !yaConfigurado) reportes.push(reporteEstadoCuentaCliente(native));
          return Object.assign({}, c, { reportes: reportes });
        }).catch(() => c);
      }).then(c => setCatalogo(c)).catch(e => A.message.error(e.message)).then(() => setLoading(false));
    }

    const reportes = catalogo.reportes || [];
    const areas = Array.from(new Set(reportes.map(r => r.area))).sort(byText);
    const texto = busqueda.trim().toLowerCase();
    const filas = (area ? reportes.filter(r => r.area === area) : [])
      .filter(r => !texto || (r.nombre + ' ' + r.descripcion + ' ' + r.codigo).toLowerCase().indexOf(texto) >= 0);

    /* ---------- parámetros ---------- */
    function cargarOpciones(rep, p, valores) {
      const pedido = (opcionesRef.current[p.nombre] || 0) + 1;
      opcionesRef.current[p.nombre] = pedido;
      setFiltros(f => Object.assign({}, f, { cargando: Object.assign({}, f.cargando, { [p.nombre]: true }) }));
      llamar({ accion: 'opciones', codigo: rep.codigo, parametro: p.nombre, valores: valores })
        .then(lista => {
          if (opcionesRef.current[p.nombre] !== pedido) return;
          setFiltros(f => {
            const etiquetas = Object.assign({}, f.etiquetas);
            const elegido = lista.find(o => o.valor === String(f.valores[p.nombre] == null ? '' : f.valores[p.nombre]));
            if (elegido) etiquetas[p.nombre] = elegido.etiqueta;
            return Object.assign({}, f, { etiquetas: etiquetas, opciones: Object.assign({}, f.opciones, { [p.nombre]: lista }), cargando: Object.assign({}, f.cargando, { [p.nombre]: false }) });
          });
        })
        .catch(e => {
          if (opcionesRef.current[p.nombre] !== pedido) return;
          A.message.error(p.etiqueta + ': ' + e.message);
          setFiltros(f => Object.assign({}, f, { cargando: Object.assign({}, f.cargando, { [p.nombre]: false }) }));
        });
    }

    function abrirFiltros(rep) {
      const previo = ultimosRef.current[rep.codigo];
      const valores = {}, etiquetas = {};
      rep.parametros.forEach(p => {
        valores[p.nombre] = previo && previo.valores[p.nombre] !== undefined ? previo.valores[p.nombre] : (p.valorInicial || '');
        if (previo && previo.etiquetas[p.nombre] !== undefined) etiquetas[p.nombre] = previo.etiquetas[p.nombre];
      });
      opcionesRef.current = {};
      setFiltros({ visible: true, reporte: rep, valores: valores, etiquetas: etiquetas, opciones: {}, cargando: {} });
      rep.parametros.filter(p => p.tipo === 'lista' && p.conLista).forEach(p => cargarOpciones(rep, p, valores));
    }

    function cambiarValor(p, valor, etiqueta) {
      const rep = filtros.reporte;
      const valores = Object.assign({}, filtros.valores, { [p.nombre]: valor == null ? '' : valor });
      const etiquetas = Object.assign({}, filtros.etiquetas);
      if (etiqueta === undefined || etiqueta === null || etiqueta === '') delete etiquetas[p.nombre];
      else etiquetas[p.nombre] = etiqueta;
      const dependientes = rep.parametros.filter(q => q.dependeDe === p.nombre);
      dependientes.forEach(q => { valores[q.nombre] = ''; delete etiquetas[q.nombre]; });
      setFiltros(f => Object.assign({}, f, { valores: valores, etiquetas: etiquetas }));
      dependientes.forEach(q => cargarOpciones(rep, q, valores));
    }

    function buscar(p, textoBuscado) {
      const q = String(textoBuscado || '').trim();
      const clave = p.nombre;
      const minimo = p.tipo === 'caja' ? 2 : 2;
      if (q.length < minimo && !/^\d+$/.test(q)) {
        setFiltros(f => Object.assign({}, f, { opciones: Object.assign({}, f.opciones, { [clave]: [] }) }));
        return;
      }
      const pedido = (busquedasRef.current[clave] || 0) + 1;
      busquedasRef.current[clave] = pedido;
      setFiltros(f => Object.assign({}, f, { cargando: Object.assign({}, f.cargando, { [clave]: true }) }));
      let promesa;
      if (p.tipo === 'caja') {
        promesa = exe('RepoTransferWorkspace', { operation: 'GET', include: ['Branch'], filter: cashDeskFilter(q), size: 15, page: 0 })
          .then(r => (r && r.ok !== false ? (r.outData || []) : []).map(d => ({ valor: String(d.id), etiqueta: cashDeskLabel(d) })));
      } else if (p.tipo === 'polizaId') {
        promesa = exe('RepoLifePolicy', { operation: 'GET', filter: policyFilter(q), size: 15, page: 0 })
          .then(r => (r && r.ok !== false ? (r.outData || []) : []).map(x => ({ valor: String(x.id), etiqueta: x.code + (x.holderName ? ' | ' + x.holderName : '') + ' | ID ' + x.id })));
      } else {
        promesa = exe('GetContacts', { operation: 'GET', filter: contactFilter(q), size: 15 })
          .then(r => (r && r.ok !== false ? (r.outData || []) : []).map(c => ({
            valor: String(p.valorCliente === 'id' ? c.id : p.valorCliente === 'identificacion' ? contactIdentification(c) : contactName(c)),
            etiqueta: contactLabel(c)
          })).filter(o => o.valor !== ''));
      }
      promesa.then(lista => {
        if (busquedasRef.current[clave] !== pedido) return;
        setFiltros(f => Object.assign({}, f, { opciones: Object.assign({}, f.opciones, { [clave]: lista }), cargando: Object.assign({}, f.cargando, { [clave]: false }) }));
      }).catch(() => {
        if (busquedasRef.current[clave] !== pedido) return;
        setFiltros(f => Object.assign({}, f, { cargando: Object.assign({}, f.cargando, { [clave]: false }) }));
      });
    }

    function renderControl(p) {
      const valor = filtros.valores[p.nombre];
      const opciones = filtros.opciones[p.nombre] || [];
      const cargando = !!filtros.cargando[p.nombre];
      if (p.tipo === 'fecha') {
        return <A.DatePicker
          style={{ width: '100%' }}
          format="DD/MM/YYYY"
          value={vacio(valor) ? undefined : moment(String(valor).substring(0, 10), 'YYYY-MM-DD')}
          onChange={d => cambiarValor(p, d ? d.format('YYYY-MM-DD') : '')}
        />;
      }
      if (p.tipo === 'lista') {
        return <A.Select
          style={{ width: '100%' }}
          value={vacio(valor) && !opciones.some(o => o.valor === '') ? undefined : String(valor == null ? '' : valor)}
          allowClear={!p.requerido}
          showSearch
          loading={cargando}
          optionFilterProp="label"
          placeholder={p.requerido ? 'Seleccione' : 'Todos'}
          onChange={v => { const o = opciones.find(x => x.valor === v); cambiarValor(p, v, o ? o.etiqueta : ''); }}>
          {opciones.map(o => <A.Select.Option key={'k' + o.valor} value={o.valor} label={o.etiqueta}>{o.etiqueta}</A.Select.Option>)}
        </A.Select>;
      }
      if (p.tipo === 'caja' || p.tipo === 'polizaId' || (p.tipo === 'cliente' && p.valorCliente === 'id')) {
        const etiqueta = filtros.etiquetas[p.nombre];
        const lista = !vacio(valor) && etiqueta && !opciones.some(o => o.valor === String(valor)) ? [{ valor: String(valor), etiqueta: etiqueta }].concat(opciones) : opciones;
        return <A.Select
          style={{ width: '100%' }}
          value={vacio(valor) ? undefined : String(valor)}
          showSearch
          allowClear
          filterOption={false}
          optionLabelProp="label"
          loading={cargando}
          placeholder="Escribe para buscar"
          onSearch={s => buscar(p, s)}
          onChange={v => { const o = lista.find(x => x.valor === v); cambiarValor(p, v, o ? o.etiqueta : ''); }}
          notFoundContent={cargando ? <A.Spin size="small" /> : 'Escribe al menos 2 caracteres o un ID'}>
          {lista.map(o => <A.Select.Option key={'k' + o.valor} value={o.valor} label={o.etiqueta}>{o.etiqueta}</A.Select.Option>)}
        </A.Select>;
      }
      if (p.tipo === 'cliente') {
        return <A.AutoComplete
          style={{ width: '100%' }}
          value={valor == null ? '' : String(valor)}
          onSearch={s => { cambiarValor(p, s, s); buscar(p, s); }}
          onSelect={v => cambiarValor(p, v, v)}
          onChange={v => cambiarValor(p, v, v)}
          allowClear
          placeholder="Todos"
          options={opciones.map(o => ({ value: o.valor, label: o.etiqueta }))}
        />;
      }
      if (p.tipo === 'entero' || p.tipo === 'decimal') {
        return <A.InputNumber
          style={{ width: '100%' }}
          precision={p.tipo === 'entero' ? 0 : undefined}
          value={vacio(valor) ? null : Number(valor)}
          onChange={v => cambiarValor(p, v === null || v === undefined || v === '' ? '' : String(v))}
        />;
      }
      return <A.Input style={{ width: '100%' }} value={valor == null ? '' : valor} allowClear placeholder={p.requerido ? '' : 'Todos'} onChange={e => cambiarValor(p, e.target.value)} />;
    }

    function valoresListos() {
      const rep = filtros.reporte;
      const faltan = rep.parametros.filter(p => p.requerido && vacio(filtros.valores[p.nombre]));
      if (faltan.length) {
        A.message.error('Completa los parámetros obligatorios: ' + faltan.map(p => p.etiqueta).join(', '));
        return null;
      }
      const fechas = rep.parametros.filter(p => p.tipo === 'fecha' && !vacio(filtros.valores[p.nombre]));
      const desde = fechas.find(p => /desde|inicio|start|ini|fini/i.test(p.nombre));
      const hasta = fechas.find(p => /hasta|fin$|final|end|ffin/i.test(p.nombre) && p !== desde);
      if (desde && hasta && String(filtros.valores[desde.nombre]) > String(filtros.valores[hasta.nombre])) {
        A.message.error(desde.etiqueta + ' es posterior a ' + hasta.etiqueta + '.');
        return null;
      }
      if (esEstadoCuentaCliente(rep)) {
        const valorPorNombre = nombre => {
          const clave = Object.keys(filtros.valores).find(k => String(k).toLowerCase() === nombre.toLowerCase());
          return clave === undefined ? undefined : filtros.valores[clave];
        };
        const tieneValor = value => value !== undefined && value !== null && String(value).trim() !== '';
        const desdeCliente = valorPorNombre('FechaDesde');
        const hastaCliente = valorPorNombre('FechaHasta');
        const corteCliente = valorPorNombre('FechaCorte');
        if (tieneValor(desdeCliente) !== tieneValor(hastaCliente)) {
          A.message.error('Para Estado de cuenta de un cliente, completa Fecha Desde y Fecha Hasta o indica Fecha Corte.');
          return null;
        }
        if (!tieneValor(corteCliente) && !tieneValor(desdeCliente)) {
          A.message.error('Para Estado de cuenta de un cliente, indica un rango de fechas o una Fecha Corte.');
          return null;
        }
      }
      const listo = { reporte: rep, valores: Object.assign({}, filtros.valores), etiquetas: Object.assign({}, filtros.etiquetas) };
      ultimosRef.current[rep.codigo] = { valores: listo.valores, etiquetas: listo.etiquetas };
      return listo;
    }

    function abrirEstadoCuentaCliente(listo) {
      const report = listo.reporte;
      const values = listo.valores || {};
      const reportName = report.fileName || report.codigo || 'EstadoCuentaCliente';
      const isStatementDate = name => ['fechadesde', 'fechahasta', 'fechacorte'].indexOf(String(name || '').toLowerCase()) >= 0;
      const pairs = Object.keys(values).filter(name => values[name] !== undefined && values[name] !== null).map(name => {
        const raw = values[name];
        const value = isStatementDate(name) && String(raw == null ? '' : raw).trim() === ''
          ? '(none)'
          : raw && typeof raw.format === 'function'
            ? raw.format(isStatementDate(name) ? 'YYYY-MM-DD' : 'YYYY-MM-DDTHH:mm:ss')
            : isStatementDate(name) && /^\d{4}-\d{2}-\d{2}/.test(String(raw || ''))
              ? String(raw).slice(0, 10)
              : raw;
        return name + '=' + encodeURIComponent(Array.isArray(value) ? value.join(',') : value);
      });
      const url = '#/reportview/' + reportName + (pairs.length ? '/' + pairs.join('&') : '');
      console.debug('[ReportesUsuario] parámetros de EstadoCuentaCliente', { report: reportName, values: values, url: url });
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    function abrirNativoDesdeFiltros() {
      const listo = valoresListos();
      if (!listo) return;
      setFiltros(f => Object.assign({}, f, { visible: false }));
      abrirEstadoCuentaCliente(listo);
    }

    /* ---------- ver en pantalla ---------- */
    function consultarPagina(base, pagina, total) {
      setPantalla(s => Object.assign({}, s, base, { visible: true, cargando: true, error: '' }));
      llamar({ accion: 'consultar', codigo: base.reporte.codigo, valores: base.valores, pagina: pagina, tamano: 50, total: pagina > 0 ? total : '' })
        .then(r => setPantalla(s => Object.assign({}, s, { columnas: r.columnas, filas: r.filas, total: r.total, pagina: r.pagina, tamano: r.tamano, ms: r.ms, cargando: false })))
        .catch(e => setPantalla(s => Object.assign({}, s, { cargando: false, error: e.message })));
    }
    function verEnPantalla() {
      const listo = valoresListos();
      if (!listo) return;
      if (esEstadoCuentaCliente(listo.reporte)) {
        setFiltros(f => Object.assign({}, f, { visible: false }));
        abrirEstadoCuentaCliente(listo);
        return;
      }
      setFiltros(f => Object.assign({}, f, { visible: false }));
      setPantalla({ visible: true, reporte: listo.reporte, valores: listo.valores, etiquetas: listo.etiquetas, columnas: [], filas: [], total: 0, pagina: 0, tamano: 50, cargando: true, ms: 0, error: '' });
      consultarPagina(listo, 0, 0);
    }

    /* ---------- generar Excel por lotes ---------- */
    function avance(exp, extra) {
      setGen(g => Object.assign({}, g, { exportacion: exp || g.exportacion }, extra || {}));
    }
    function esperar(ms) {
      return new Promise(function (resolver) { setTimeout(resolver, ms); });
    }
    async function subirArchivo(nombre, datos, parteTexto) {
      const esperas = [0, 2000, 5000];
      let ultimo = 'sin respuesta';
      for (let intento = 1; intento <= esperas.length; intento++) {
        if (esperas[intento - 1] > 0) {
          avance(null, { texto: 'El repositorio no respondió; reintentando el guardado' + parteTexto + ' (intento ' + intento + ' de ' + esperas.length + ')…' });
          await esperar(esperas[intento - 1]);
        }
        let up = null;
        try {
          up = await exe('UploadBytes', { fileName: nombre, bytes: datos });
        } catch (e) {
          up = { ok: false, msg: e && e.message ? e.message : String(e) };
        }
        if (up && up.ok !== false && up.outData && up.outData.docServerOk !== false) return up;
        ultimo = (up && (up.msg || (up.outData && up.outData.docServerMsg))) || 'sin respuesta';
      }
      throw new Error('No se pudo guardar el archivo en el repositorio (' + esperas.length + ' intentos): ' + ultimo);
    }
    async function guardarParte(exp, ini, libro, parte, multi, final) {
      const parteTexto = multi ? ' (parte ' + parte + ')' : '';
      avance(null, { texto: 'Guardando el archivo' + parteTexto + ' en el repositorio…' });
      const blob = await libro.cerrar();
      const nombre = ini.archivoBase + (multi ? '_parte' + parte : '') + '.xlsx';
      const datos = await blobADataUrl(blob);
      const up = await subirArchivo(nombre, datos, parteTexto);
      return llamar({ accion: 'archivo', exportacionId: exp.id, parte: parte, nombre: nombre, url: up.outData.url, bytes: blob.size, filas: libro.filas, final: final });
    }
    async function generarExcel(listo) {
      if (genRef.current) { A.message.warning('Ya hay un Excel generándose en esta vista.'); return; }
      const control = { cancelar: false };
      genRef.current = control;
      const inicio = Date.now();
      setGen({ visible: true, activo: true, reporte: listo.reporte, inicio: inicio, estado: 'CONTANDO', texto: 'Contando los registros con los filtros…', exportacion: null, parte: 1 });
      let exp = null;
      try {
        const ini = await llamar({ accion: 'iniciar', codigo: listo.reporte.codigo, valores: listo.valores, etiquetas: listo.etiquetas });
        exp = ini.exportacion;
        const porArchivo = ini.filasPorArchivo || 200000;
        const multi = exp.total > porArchivo;
        let parte = 1, hechos = 0;
        let libro = nuevoLibro(ini.columnas, ini.encabezado, { parte: 1, multi: multi, desde: 1, totalReporte: exp.total });
        let cursor = ini.siguiente;
        avance(exp, { estado: 'GENERANDO', texto: cursor ? 'Leyendo el lote 1 de ' + exp.lotes + '…' : 'Sin registros: armando el archivo…' });
        while (cursor) {
          if (control.cancelar) {
            exp = await llamar({ accion: 'cancelar', exportacionId: exp.id });
            avance(exp, { activo: false, estado: 'CANCELADA', texto: 'Generación cancelada.' });
            return;
          }
          const res = await llamar({ accion: 'lote', exportacionId: exp.id, v: cursor.v, d: cursor.d });
          exp = res.exportacion;
          cursor = res.siguiente;
          const lote = res.filas;
          let i = 0;
          while (i < lote.length) {
            const trozo = lote.slice(i, i + Math.max(1, porArchivo - libro.filas));
            await libro.agregar(trozo);
            i += trozo.length;
            const lleno = libro.filas >= porArchivo || libro.comprimido() > MAX_COMPRIMIDO;
            if (lleno && (i < lote.length || cursor)) {
              exp = await guardarParte(exp, ini, libro, parte, true, false);
              parte++;
              libro = nuevoLibro(ini.columnas, ini.encabezado, { parte: parte, multi: true, desde: hechos + i + 1, totalReporte: exp.total });
            }
          }
          hechos += lote.length;
          avance(exp, { parte: parte, texto: cursor ? 'Leyendo el lote ' + (exp.lote + 1) + ' de ' + Math.max(exp.lotes, exp.lote + 1) + '…' : 'Armando el archivo…' });
        }
        exp = await guardarParte(exp, ini, libro, parte, multi || parte > 1, true);
        avance(exp, { activo: false, estado: 'LISTO', texto: 'Excel listo y guardado en el repositorio.' });
        if (hist.visible) cargarHistorial(hist.reporte, true);
      } catch (e) {
        const msg = e && e.message ? e.message : String(e);
        if (exp && exp.id) llamar({ accion: 'fallo', exportacionId: exp.id, mensaje: msg }).then(x => avance(x)).catch(() => {});
        avance(null, { activo: false, estado: 'ERROR', texto: msg });
      } finally {
        genRef.current = null;
      }
    }
    function pedirExcel() {
      const listo = valoresListos();
      if (!listo) return;
      if (esEstadoCuentaCliente(listo.reporte)) {
        setFiltros(f => Object.assign({}, f, { visible: false }));
        abrirEstadoCuentaCliente(listo);
        return;
      }
      setFiltros(f => Object.assign({}, f, { visible: false }));
      generarExcel(listo);
    }

    /* ---------- exportaciones guardadas ---------- */
    function cargarHistorial(rep, silencioso) {
      setHist(h => Object.assign({}, h, { visible: true, reporte: rep, cargando: !silencioso }));
      llamar({ accion: 'exportaciones', codigo: rep ? rep.codigo : '', limite: 50 })
        .then(lista => setHist(h => Object.assign({}, h, { filas: lista, cargando: false })))
        .catch(e => { A.message.error(e.message); setHist(h => Object.assign({}, h, { cargando: false })); });
    }
    async function descargar(exp) {
      setDescargando(exp.id);
      try {
        const e = await llamar({ accion: 'descargar', exportacionId: exp.id });
        const archivos = e.archivos || [];
        for (let i = 0; i < archivos.length; i++) {
          const r = await exe('GetFile', { fileName: archivos[i].archivo });
          if (!r || r.ok === false || !r.outData || !r.outData.base64) throw new Error('No se pudo leer ' + archivos[i].nombre + ': ' + ((r && r.msg) || 'archivo no disponible'));
          guardarEnEquipo(base64ABlob(r.outData.base64, XLSX_MIME), archivos[i].nombre);
        }
      } catch (err) {
        A.message.error(err.message);
      }
      setDescargando(0);
    }

    const segundos = s => s == null ? '' : s < 60 ? Math.round(s) + ' s' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' s';
    const tamano = b => !b ? '' : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
    const fechaLocal = iso => iso ? moment(iso).format('DD/MM/YYYY HH:mm') : '';
    const exp = gen.exportacion;
    const transcurrido = gen.inicio ? ((gen.activo ? Math.max(reloj, Date.now()) : (exp && exp.fin ? Date.parse(exp.fin) : Date.now())) - gen.inicio) / 1000 : 0;

    const columnasPantalla = pantalla.columnas.map((c, k) => ({
      title: c.titulo, key: 'c' + k, width: anchoColumna(c), ellipsis: true,
      align: c.tipo === 'entero' || c.tipo === 'decimal' ? 'right' : c.tipo === 'texto' ? 'left' : 'center',
      render: (v, fila) => textoCelda(c, fila.f[k])
    }));
    const anchoPantalla = columnasPantalla.reduce((s, c) => s + c.width, 0);

    return (
      <div className="business-intelligence-page reportes-usuario-page">
        <style>{`
          body:has(.business-intelligence-page) .ant-page-header,
          body:has(.business-intelligence-page) .page-header {
            background: #edf5ff !important;
            border: 1px solid #8da9c2 !important;
            border-radius: 6px !important;
            box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 1px 3px rgba(31,45,61,.14);
          }
          body:has(.business-intelligence-page) .ant-page-header-heading {
            padding-bottom: 8px;
            border-bottom: 1px solid #b8cbe0;
          }
          .bi-report-grid .ant-table-container {
            border: 1px solid #cbd1d8;
            border-radius: 0;
          }
          .bi-report-grid .ant-table-thead > tr > th {
            background: #bfbfbf;
            border-bottom: 1px solid #cbd1d8;
            border-right: 1px solid #cbd1d8;
            padding: 5px 8px;
            color: #262626;
            font-size: 13px;
            line-height: 20px;
          }
          .bi-report-grid .ant-table-thead > tr > th:last-child {
            border-right: 0;
          }
          .bi-report-grid .ant-table-tbody > tr > td {
            border-bottom: 1px solid #cbd1d8;
            border-right: 0;
            padding: 5px 8px;
            font-size: 13px;
            line-height: 20px;
          }
          .bi-report-grid .ant-table-tbody > tr:hover > td {
            background: #b7d7ff !important;
          }
          .bi-report-grid .ant-table-body {
            overflow-x: scroll !important;
            overflow-y: scroll !important;
            scrollbar-gutter: stable;
            min-height: var(--bi-grid-body-height);
            box-sizing: border-box;
          }
          .bi-parameter-modal .bi-parameter-form {
            width: 100%;
          }
          .bi-parameter-modal .bi-parameter-row {
            display: flex;
            align-items: flex-start;
            width: 100%;
            margin-bottom: 10px;
          }
          .bi-parameter-modal .bi-parameter-label {
            flex: 0 0 260px;
            width: 260px;
            padding: 5px 12px 0 0;
            color: #262626;
            line-height: 20px;
          }
          .bi-parameter-modal .bi-parameter-required {
            margin-right: 4px;
            color: #ff4d4f;
          }
          .bi-parameter-modal .bi-parameter-control {
            flex: 1 1 0;
            min-width: 0;
          }
          .bi-parameter-modal .bi-parameter-control .ant-input,
          .bi-parameter-modal .bi-parameter-control .ant-input-number,
          .bi-parameter-modal .bi-parameter-control .ant-picker,
          .bi-parameter-modal .bi-parameter-control .ant-select {
            width: 100% !important;
          }
          .bi-parameter-modal .bi-parameter-hint {
            margin-top: 3px;
            color: #8c8c8c;
            line-height: 20px;
          }
          .bi-parameter-modal .ant-input,
          .bi-parameter-modal .ant-input-number,
          .bi-parameter-modal .ant-picker,
          .bi-parameter-modal .ant-select-selector {
            border: 1px solid #b8c4d1 !important;
            border-radius: 4px !important;
            box-shadow: none !important;
          }
          .bi-parameter-modal .ant-input:hover,
          .bi-parameter-modal .ant-input-number:hover,
          .bi-parameter-modal .ant-picker:hover,
          .bi-parameter-modal .ant-select:not(.ant-select-disabled):hover .ant-select-selector {
            border-color: #7f9fc8 !important;
          }
          .bi-parameter-modal .ant-input:focus,
          .bi-parameter-modal .ant-input-number-focused,
          .bi-parameter-modal .ant-picker-focused,
          .bi-parameter-modal .ant-select-focused .ant-select-selector {
            border-color: #1677ff !important;
            box-shadow: 0 0 0 2px rgba(22,119,255,.12) !important;
          }
          .ru-result-grid .ant-table-thead > tr > th {
            background: #bfbfbf;
            border-right: 1px solid #cbd1d8;
            padding: 5px 8px;
            font-size: 12px;
            line-height: 18px;
            white-space: normal;
          }
          .ru-result-grid .ant-table-tbody > tr > td {
            padding: 4px 8px;
            font-size: 12px;
            line-height: 18px;
            border-bottom: 1px solid #e3e7ec;
          }
          .ru-result-grid .ant-table-tbody > tr:hover > td {
            background: #b7d7ff !important;
          }
          .ru-filtros {
            color: #595959;
            background: #f4f8fc;
            border: 1px solid #cbd1d8;
            padding: 6px 10px;
            margin-bottom: 8px;
            font-size: 12px;
          }
          @media (max-width: 620px) {
            .bi-parameter-modal .bi-parameter-row {
              display: block;
            }
            .bi-parameter-modal .bi-parameter-label {
              width: auto;
              padding: 0 0 4px;
            }
          }
        `}</style>
        <DefaultPage
          title="Reportes de usuario"
          icon="profile"
          extra={
            <div style={{ display: 'flex', gap: 8 }}>
              <A.Button icon={<ActionIcon name="history" />} onClick={() => cargarHistorial(null)}>Exportaciones</A.Button>
            </div>
          }>
          <div ref={workspaceRef} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, width: '100%', maxWidth: '100%', height: workspaceHeight, minHeight: 360, alignItems: 'stretch', overflow: 'hidden' }}>
            <section style={{ flex: '0 1 280px', minWidth: 240, minHeight: 0 }}>
              <A.List
                bordered
                header={<div style={{ margin: -12, padding: '12px 16px', borderBottom: '1px solid #7f9fc8', background: '#f4f8fc' }}><strong>Área</strong></div>}
                loading={loading && !reportes.length}
                dataSource={areas}
                locale={{ emptyText: 'No hay áreas configuradas' }}
                style={{ height: '100%', border: '2px solid #7f9fc8', borderRadius: 4, overflow: 'hidden' }}
                renderItem={item => {
                  const selected = item === area;
                  const count = reportes.filter(r => r.area === item).length;
                  return (
                    <A.List.Item
                      onClick={() => setArea(item)}
                      style={{
                        cursor: 'pointer',
                        background: selected ? '#e6f4ff' : undefined,
                        borderBottom: '1px solid #b7c9df',
                        borderLeft: selected ? '3px solid #1890ff' : '3px solid transparent',
                        paddingLeft: selected ? 13 : 16,
                      }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <A.Avatar size={24} style={{ flexShrink: 0, backgroundColor: selected ? '#1890ff' : areaAvatarColor(item), fontSize: 13 }}>
                          {item.charAt(0).toUpperCase()}
                        </A.Avatar>
                        <span style={{ color: selected ? '#0050b3' : undefined, fontWeight: selected ? 600 : undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item}</span>
                      </span>
                      <A.Badge count={count} overflowCount={999} style={{ backgroundColor: selected ? '#1890ff' : '#8c8c8c' }} />
                    </A.List.Item>
                  );
                }}
              />
            </section>
            <section style={{ display: 'flex', flex: '1 1 640px', flexDirection: 'column', minWidth: 0, minHeight: 0, maxWidth: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2, padding: '4px 0', background: '#e6f4ff', border: '1px solid #cbd1d8', borderRadius: 0 }}>
                <strong style={{ marginLeft: 4 }}>{area || 'Reportes'}</strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 8 }}>
                  <A.Input
                    allowClear
                    size="small"
                    style={{ width: 220 }}
                    prefix={<Ic name="search" style={{ color: '#8c8c8c' }} />}
                    placeholder="Buscar reporte"
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                  />
                  <A.Tooltip title="Actualizar">
                    <A.Button type="link" icon={<Ic name="reload" />} onClick={() => cargarCatalogo()}>Actualizar</A.Button>
                  </A.Tooltip>
                </div>
              </div>
              <div ref={tableViewportRef} style={{ flex: '1 1 auto', width: '100%', maxWidth: '100%', minHeight: 0, overflow: 'hidden' }}>
                <A.Table
                  className="bi-report-grid"
                  dataSource={filas}
                  loading={loading}
                  rowKey="codigo"
                  tableLayout="fixed"
                  scroll={{ x: 900, y: tableScrollY }}
                  pagination={{ pageSize: 50, showSizeChanger: false }}
                  style={{ '--bi-grid-body-height': tableScrollY + 'px' }}
                  onRow={r => ({ onDoubleClick: () => abrirFiltros(r) })}
                  locale={area ? undefined : { emptyText: 'Seleccione un área para ver sus reportes' }}>
                  <A.Table.Column title="Nombre" dataIndex="nombre" width={300} render={(v, r) => <span><strong>{v}</strong><br /><A.Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.codigo}</A.Typography.Text></span>} />
                  <A.Table.Column
                    title="Descripción"
                    dataIndex="descripcion"
                    width={300}
                    render={value => (
                      <A.Tooltip title={value || ''} placement="topLeft">
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value || '-'}</span>
                      </A.Tooltip>
                    )}
                  />
                  <A.Table.Column title="Parámetros" width={95} align="center" render={(v, r) => r.parametros.length} />
                  <A.Table.Column
                    title="Acción"
                    width={205}
                    align="center"
                    render={(v, r) => (
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
                        <A.Tooltip title="Generar: pide los parámetros">
                          <A.Button type="link" size="small" icon={<ActionIcon name="eye" />} onClick={() => abrirFiltros(r)}>Generar</A.Button>
                        </A.Tooltip>
                        {!esEstadoCuentaCliente(r) && <A.Tooltip title="Exportaciones guardadas">
                          <A.Button type="link" size="small" style={{ minWidth: 24, padding: '0 4px' }} aria-label="Exportaciones" icon={<ActionIcon name="history" />} onClick={() => cargarHistorial(r)} />
                        </A.Tooltip>}
                      </div>
                    )}
                  />
                </A.Table>
              </div>
            </section>
          </div>

          <A.Modal
            className="bi-parameter-modal"
            title={'Filtros de ' + (filtros.reporte ? filtros.reporte.nombre : '')}
            visible={filtros.visible}
            onCancel={() => setFiltros(f => Object.assign({}, f, { visible: false }))}
            maskClosable={false}
            width={760}
            footer={[
              <A.Button key="close" onClick={() => setFiltros(f => Object.assign({}, f, { visible: false }))}>Cerrar</A.Button>,
              ...(filtros.reporte && esEstadoCuentaCliente(filtros.reporte)
                ? [<A.Button key="native" type="primary" icon={<ActionIcon name="eye" />} onClick={abrirNativoDesdeFiltros}>Abrir reporte</A.Button>]
                : [
                  <A.Button key="screen" icon={<ActionIcon name="eye" />} onClick={verEnPantalla}>Ver en pantalla</A.Button>,
                  <A.Button key="excel" type="primary" icon={<ActionIcon name="excel" />} onClick={pedirExcel}>Generar Excel</A.Button>
                ])
            ]}>
            {filtros.reporte && (
              <A.Typography.Paragraph type="secondary">
                {filtros.reporte.descripcion || filtros.reporte.nombre} <A.Typography.Text code>{filtros.reporte.codigo}</A.Typography.Text>
              </A.Typography.Paragraph>
            )}
            {filtros.reporte && filtros.reporte.parametros.length === 0 && <A.Empty description="Este reporte no pide parámetros" />}
            {filtros.reporte && filtros.reporte.parametros.length > 0 && (
              <div className="bi-parameter-form">
                {filtros.reporte.parametros.map(p => (
                  <div className="bi-parameter-row" key={p.nombre}>
                    <div className="bi-parameter-label">
                      {p.requerido ? <span className="bi-parameter-required">*</span> : null}
                      {p.etiqueta}
                    </div>
                    <div className="bi-parameter-control">
                      {renderControl(p)}
                      <div className="bi-parameter-hint">{pista(p)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </A.Modal>

          <A.Modal
            title={pantalla.reporte ? pantalla.reporte.nombre : ''}
            visible={pantalla.visible}
            onCancel={() => setPantalla(s => Object.assign({}, s, { visible: false }))}
            maskClosable={false}
            width="96%"
            style={{ top: 20 }}
            footer={[
              <A.Button key="filters" icon={<Ic name="filter" />} onClick={() => { setPantalla(s => Object.assign({}, s, { visible: false })); abrirFiltros(pantalla.reporte); }}>Cambiar filtros</A.Button>,
              <A.Button key="close" onClick={() => setPantalla(s => Object.assign({}, s, { visible: false }))}>Cerrar</A.Button>,
              <A.Button key="excel" type="primary" icon={<ActionIcon name="excel" />} disabled={pantalla.cargando || !!pantalla.error}
                onClick={() => { setPantalla(s => Object.assign({}, s, { visible: false })); generarExcel({ reporte: pantalla.reporte, valores: pantalla.valores, etiquetas: pantalla.etiquetas }); }}>
                Generar Excel
              </A.Button>
            ]}>
            {pantalla.reporte && (
              <div className="ru-filtros">
                {pantalla.reporte.parametros.map(p => {
                  const v = pantalla.valores[p.nombre];
                  const e = pantalla.etiquetas[p.nombre];
                  const t2 = vacio(v) ? (p.tipo === 'fecha' ? '(sin fecha)' : 'Todos') : p.tipo === 'fecha' ? moment(String(v).substring(0, 10)).format('DD/MM/YYYY') : (e || v);
                  return <span key={p.nombre} style={{ marginRight: 16 }}><strong>{p.etiqueta}:</strong> {t2}</span>;
                })}
                {pantalla.reporte.parametros.length === 0 && 'Sin filtros'}
              </div>
            )}
            {pantalla.error && <A.Alert type="error" showIcon message="No se pudo consultar el reporte" description={pantalla.error} style={{ marginBottom: 8 }} />}
            <A.Table
              className="ru-result-grid"
              size="small"
              bordered
              loading={pantalla.cargando}
              columns={columnasPantalla}
              dataSource={pantalla.filas.map((f, i) => ({ key: pantalla.pagina * pantalla.tamano + i, f: f }))}
              tableLayout="fixed"
              scroll={{ x: Math.max(900, anchoPantalla), y: 'calc(100vh - 360px)' }}
              pagination={{
                current: pantalla.pagina + 1,
                pageSize: pantalla.tamano,
                total: pantalla.total,
                showSizeChanger: false,
                showTotal: (total, rango) => miles(rango[0]) + '–' + miles(rango[1]) + ' de ' + miles(total) + ' registros',
                onChange: p => consultarPagina({ reporte: pantalla.reporte, valores: pantalla.valores, etiquetas: pantalla.etiquetas }, p - 1, pantalla.total)
              }}
            />
          </A.Modal>

          <A.Modal
            title={'Generar Excel: ' + (gen.reporte ? gen.reporte.nombre : '')}
            visible={gen.visible}
            closable={!gen.activo}
            maskClosable={false}
            keyboard={false}
            onCancel={() => { if (!gen.activo) setGen({ visible: false }); }}
            width={620}
            footer={gen.activo ? [
              <A.Button key="cancel" danger disabled={gen.cancelando} onClick={() => { if (genRef.current) genRef.current.cancelar = true; avance(null, { cancelando: true, texto: 'Cancelando al terminar el lote en curso…' }); }}>Cancelar</A.Button>
            ] : [
              <A.Button key="hist" icon={<ActionIcon name="history" />} onClick={() => { setGen({ visible: false }); cargarHistorial(gen.reporte); }}>Exportaciones</A.Button>,
              <A.Button key="close" onClick={() => setGen({ visible: false })}>Cerrar</A.Button>,
              gen.estado === 'LISTO' && exp ? <A.Button key="down" type="primary" icon={<ActionIcon name="download" />} loading={descargando === exp.id} onClick={() => descargar(exp)}>Descargar</A.Button> : null
            ]}>
            {exp && <div className="ru-filtros"><strong>Filtros:</strong> {exp.filtrosTexto}</div>}
            <A.Progress
              percent={exp ? exp.porcentaje : 0}
              status={gen.estado === 'ERROR' ? 'exception' : gen.estado === 'LISTO' ? 'success' : gen.activo ? 'active' : 'normal'}
            />
            <div style={{ margin: '8px 0', color: gen.estado === 'ERROR' ? '#cf1322' : '#262626' }}>{gen.texto}</div>
            <A.Descriptions size="small" column={2} bordered>
              <A.Descriptions.Item label="Registros">{exp ? miles(exp.procesados) + ' de ' + miles(exp.total) : '…'}</A.Descriptions.Item>
              <A.Descriptions.Item label="Lote">{exp ? (exp.lote || 0) + ' de ' + exp.lotes : '…'}</A.Descriptions.Item>
              <A.Descriptions.Item label="Tiempo">{segundos(exp && exp.segundos != null && !gen.activo ? exp.segundos : transcurrido)}</A.Descriptions.Item>
              <A.Descriptions.Item label="Archivo">{exp && exp.archivos && exp.archivos.length ? exp.archivos.length + (exp.archivos.length === 1 ? ' parte, ' : ' partes, ') + tamano(exp.bytes) : gen.parte > 1 ? 'parte ' + gen.parte : '…'}</A.Descriptions.Item>
            </A.Descriptions>
            {exp && exp.mensaje && gen.estado === 'LISTO' && <A.Alert style={{ marginTop: 8 }} type="warning" showIcon message={exp.mensaje} />}
            {exp && <div style={{ marginTop: 8, color: '#8c8c8c', fontSize: 12 }}>Exportación N° {exp.id} · iniciada {fechaLocal(exp.inicio)}</div>}
          </A.Modal>

          <A.Modal
            title={'Exportaciones' + (hist.reporte ? ': ' + hist.reporte.nombre : ' recientes')}
            visible={hist.visible}
            onCancel={() => setHist(h => Object.assign({}, h, { visible: false }))}
            width={1100}
            footer={[
              <A.Button key="reload" icon={<Ic name="reload" />} onClick={() => cargarHistorial(hist.reporte)}>Actualizar</A.Button>,
              <A.Button key="close" onClick={() => setHist(h => Object.assign({}, h, { visible: false }))}>Cerrar</A.Button>
            ]}>
            <A.Table
              className="ru-result-grid"
              size="small"
              rowKey="id"
              loading={hist.cargando}
              dataSource={hist.filas}
              pagination={{ pageSize: 10, showSizeChanger: false }}
              scroll={{ x: 1050 }}
              locale={{ emptyText: 'Sin exportaciones' }}>
              <A.Table.Column title="N°" dataIndex="id" width={70} />
              <A.Table.Column title="Inicio" dataIndex="inicio" width={125} render={v => fechaLocal(v)} />
              {!hist.reporte && <A.Table.Column title="Reporte" dataIndex="reporte" width={200} ellipsis />}
              <A.Table.Column title="Usuario" dataIndex="usuarioNombre" width={150} ellipsis render={(v, r) => <A.Tooltip title={r.usuario}>{v || r.usuario}</A.Tooltip>} />
              <A.Table.Column title="Estado" dataIndex="estado" width={130} render={(v, r) => (
                <A.Tooltip title={r.mensaje || ''}>
                  <A.Badge status={ESTADOS[v] || 'default'} text={v === 'GENERANDO' ? v + ' ' + (r.porcentaje || 0) + '%' : v} />
                </A.Tooltip>
              )} />
              <A.Table.Column title="Registros" dataIndex="total" width={95} align="right" render={v => v == null ? '' : miles(v)} />
              <A.Table.Column title="Tiempo" dataIndex="segundos" width={85} align="right" render={v => segundos(v)} />
              <A.Table.Column title="Filtros" dataIndex="filtrosTexto" ellipsis render={v => <A.Tooltip title={v} placement="topLeft"><span>{v}</span></A.Tooltip>} />
              <A.Table.Column title="Archivo" width={120} align="center" render={(v, r) => r.estado === 'LISTO'
                ? <A.Button type="link" size="small" icon={<ActionIcon name="download" />} loading={descargando === r.id} onClick={() => descargar(r)}>{(r.archivos || []).length > 1 ? r.archivos.length + ' partes' : tamano(r.bytes)}</A.Button>
                : null} />
            </A.Table>
          </A.Modal>
        </DefaultPage>
      </div>
    );
  };
})()
