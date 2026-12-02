/**
 * @author aiden_mission_configurator (AIDEN Missions)
 * @name ReportesUsuarioConfiguracion
 * @version 1.1.0
 * @created 2026-12-01
 * @mission MSN-000288 (globaluat) / AXX-12841; 1.1.0: MSN-000301 (globaluat) / AXX-13173, presentaciones por valor de filtro
 * @purpose Administración de los reportes de usuario: navega los reportes por área (como el Visualizador) y mantiene,
 *          en un formulario, la consulta, el orden de los lotes, los parámetros (tipo, lista, autocompletar de cliente,
 *          póliza o caja, valor por defecto), las columnas (título, formato, total, visible), el tamaño de lote y el
 *          estado activo. Prueba la consulta y las listas sin guardar y muestra las exportaciones de cada reporte.
 *          Guarda en la tabla cfgReportesUsuarioConfig con la cadena cmdReporteUsuarioConfiguracion, que valida la
 *          consulta (un SELECT de solo lectura), detecta las columnas sin ejecutarla y recalcula el desempate.
 *          Pestaña Presentaciones: otras columnas (orden y títulos) cuando un filtro trae ciertos valores, p. ej. Ramo = 6;
 *          se guardan con el reporte en la tabla cfgReportesUsuarioPresentaciones, que aplica cmdReporteUsuario.
 */
(() => {
  const CHAIN = 'cmdReporteUsuarioConfiguracion';
  const ICONS = {"reload":{"vb":"64 64 896 896","paths":["M909.1 209.3l-56.4 44.1C775.8 155.1 656.2 92 521.9 92 290 92 102.3 279.5 102 511.5 101.7 743.7 289.8 932 521.9 932c181.3 0 335.8-115 394.6-276.1 1.5-4.2-.7-8.9-4.9-10.3l-56.7-19.5a8 8 0 00-10.1 4.8c-1.8 5-3.8 10-5.9 14.9-17.3 41-42.1 77.8-73.7 109.4A344.77 344.77 0 01655.9 829c-42.3 17.9-87.4 27-133.8 27-46.5 0-91.5-9.1-133.8-27A341.5 341.5 0 01279 755.2a342.16 342.16 0 01-73.7-109.4c-17.9-42.4-27-87.4-27-133.9s9.1-91.5 27-133.9c17.3-41 42.1-77.8 73.7-109.4 31.6-31.6 68.4-56.4 109.3-73.8 42.3-17.9 87.4-27 133.8-27 46.5 0 91.5 9.1 133.8 27a341.5 341.5 0 01109.3 73.8c9.9 9.9 19.2 20.4 27.8 31.4l-60.2 47a8 8 0 003 14.1l175.6 43c5 1.2 9.9-2.6 9.9-7.7l.8-180.9c-.1-6.6-7.8-10.3-13-6.2z"]},"search":{"vb":"64 64 896 896","paths":["M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1-56.6-56.7-132-87.9-212.1-87.9s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412c0 80.1 31.3 155.5 87.9 212.1C256.5 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0011.6 0l43.6-43.5a8.2 8.2 0 000-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z"]},"filter":{"vb":"64 64 896 896","paths":["M880.1 154H143.9c-24.5 0-39.8 26.7-27.5 48L349 597.4V838c0 17.7 14.2 32 31.8 32h262.4c17.6 0 31.8-14.3 31.8-32V597.4L907.7 202c12.2-21.3-3.1-48-27.6-48zM603.4 798H420.6V642h182.9v156zm9.6-236.6l-9.5 16.6h-183l-9.5-16.6L212.7 226h598.6L613 561.4z"]},"delete":{"vb":"64 64 896 896","paths":["M360 184h-8c4.4 0 8-3.6 8-8v8h304v-8c0 4.4 3.6 8 8 8h-8v72h72v-80c0-35.3-28.7-64-64-64H352c-35.3 0-64 28.7-64 64v80h72v-72zm504 72H160c-17.7 0-32 14.3-32 32v32c0 4.4 3.6 8 8 8h60.4l24.7 523c1.6 34.1 29.8 61 63.9 61h454c34.2 0 62.3-26.8 63.9-61l24.7-523H888c4.4 0 8-3.6 8-8v-32c0-17.7-14.3-32-32-32zM731.3 840H292.7l-24.2-512h487l-24.2 512z"]},"plus":{"vb":"64 64 896 896","paths":["M482 152h60q8 0 8 8v704q0 8-8 8h-60q-8 0-8-8V160q0-8 8-8z","M192 474h672q8 0 8 8v60q0 8-8 8H160q-8 0-8-8v-60q0-8 8-8z"]},"save":{"vb":"64 64 896 896","paths":["M893.3 293.3L730.7 130.7c-7.5-7.5-16.7-13-26.7-16V112H144c-17.7 0-32 14.3-32 32v736c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V338.5c0-17-6.7-33.2-18.7-45.2zM384 184h256v104H384V184zm456 656H184V184h136v136c0 17.7 14.3 32 32 32h320c17.7 0 32-14.3 32-32V205.8l136 136V840zM512 442c-79.5 0-144 64.5-144 144s64.5 144 144 144 144-64.5 144-144-64.5-144-144-144zm0 224c-44.2 0-80-35.8-80-80s35.8-80 80-80 80 35.8 80 80-35.8 80-80 80z"]}};
  const ACTION_ICONS = {
    edit: 'M880 256l-112-112c-16-16-42-16-58 0L240 614l-32 146c-4 20 14 38 34 34l146-32 470-470c16-16 16-42 0-58zM352 690l-58 12 12-58 404-404 46 46-404 404zm450-450l-46-46 42-42 46 46-42 42z',
    play: 'M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm0 820c-205.4 0-372-166.6-372-372s166.6-372 372-372 372 166.6 372 372-166.6 372-372 372zm144.1-383.6L431.4 336.9c-10.6-7.7-25.4-.2-25.4 12.9v324.3c0 13.1 14.8 20.6 25.4 12.9l224.7-163.4c8.8-6.4 8.8-19.6 0-26.2z',
    up: 'M868 545.5L536.1 163a31.96 31.96 0 00-48.3 0L156 545.5a7.97 7.97 0 006 13.2h81c4.6 0 9-2 12.1-5.5L474 300.9V864c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V300.9l218.9 252.3c3 3.5 7.4 5.5 12.1 5.5h81c6.8 0 10.5-8 6-13.2z',
    down: 'M862 465.3h-81c-4.6 0-9 2-12.1 5.5L550 723.1V160c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v563.1L255.1 470.8c-3-3.5-7.4-5.5-12.1-5.5h-81c-6.8 0-10.5 8.1-6 13.2L487.9 861a31.96 31.96 0 0048.3 0L868 478.5c4.5-5.2.8-13.2-6-13.2z',
    scan: 'M136 384h56c4.4 0 8-3.6 8-8V200h176c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8H196c-37.6 0-68 30.4-68 68v180c0 4.4 3.6 8 8 8zm512-184h176v176c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8V196c0-37.6-30.4-68-68-68H648c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8zM376 824H200V648c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v180c0 37.6 30.4 68 68 68h180c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm512-184h-56c-4.4 0-8 3.6-8 8v176H648c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h180c37.6 0 68-30.4 68-68V648c0-4.4-3.6-8-8-8zm16-164H120c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h784c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8z'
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
  const AREA_AVATAR_COLORS = ['#1677ff', '#13a8a8', '#52a41a', '#d46b08', '#722ed1', '#c41d7f', '#2f54eb', '#389e0d'];
  const areaAvatarColor = area => {
    const hash = Array.from(String(area)).reduce((total, character) => total + character.charCodeAt(0), 0);
    return AREA_AVATAR_COLORS[hash % AREA_AVATAR_COLORS.length];
  };
  const TODAS = 'Todas las áreas';
  const vacio = v => v === undefined || v === null || String(v).trim() === '';
  const miles = n => Math.round(Number(n) || 0).toLocaleString('en-US');
  const copia = o => JSON.parse(JSON.stringify(o));
  const SQL_POR_TIPO = { fecha: 'datetime', texto: 'nvarchar(4000)', entero: 'int', decimal: 'decimal(38,10)', lista: 'nvarchar(4000)', cliente: 'int', polizaId: 'int', caja: 'int' };
  const DEFECTOS_FECHA = [
    { value: 'hoy', label: 'hoy' }, { value: 'inicioMes', label: 'inicioMes (primer día del mes)' },
    { value: 'finMes', label: 'finMes (último día del mes)' }, { value: 'inicioAnio', label: 'inicioAnio (1 de enero)' }
  ];
  const DEFECTOS_NUMERO = [{ value: 'anioActual', label: 'anioActual' }, { value: 'mesActual', label: 'mesActual' }];
  const FORMATOS = ['#,##0', '#,##0.00', '#,##0.0000', '0', '0.00', 'dd/mm/yyyy', 'dd/mm/yyyy hh:mm', 'dd/mm/yyyy hh:mm:ss', 'h:mm AM/PM'];
  const TIPOS_COLUMNA = { texto: 'Texto', entero: 'Entero', decimal: 'Decimal', fecha: 'Fecha', fechaHora: 'Fecha y hora', logico: 'Sí/No' };
  const ESTADOS = { GENERANDO: 'processing', LISTO: 'success', ERROR: 'error', CANCELADA: 'default', INTERRUMPIDA: 'warning' };

  // exe devuelve «error» solo cuando la solicitud no llegó o no volvió JSON: típicamente el límite de 4 minutos por solicitud.
  const SIN_RESPUESTA = 'El servidor no respondió a tiempo: cada solicitud tiene un límite de 4 minutos. Pruebe con un rango de fechas más corto; si un lote no entra en ese tiempo, reduzca «Registros por lote», use «Lotes por fechas» o «Calcular antes de ordenar», u optimice la consulta.';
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
  function nuevaFila(area, posicion) {
    return { codigo: '', area: area || '', nombre: '', descripcion: '', reporteOrigen: '', consulta: '', ordenarPor: '', desempate: '', parametros: [], columnas: [], presentaciones: [], tamanoLote: '5000', lotePorFechas: '', materializar: 'N', activo: 'S', posicion: String(posicion || 1) };
  }
  function paresDeFechas(parametros) {
    const fechas = (parametros || []).filter(p => p.tipo === 'fecha' && p.nombre);
    const out = [];
    fechas.forEach((a, i) => fechas.forEach((b, j) => {
      if (i === j) return;
      const base = (a.etiqueta || a.nombre) + ' → ' + (b.etiqueta || b.nombre) + ' (@' + a.nombre + ', @' + b.nombre + ')';
      out.push({ value: a.nombre + ',' + b.nombre, label: base + ': incluye el día «hasta»' });
      out.push({ value: a.nombre + ',' + b.nombre + ',excl', label: base + ': el día «hasta» no entra' });
    }));
    return out;
  }
  function variablesDe(consulta) {
    const s = String(consulta || '').replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/N?'(?:[^']|'')*'/g, "''");
    const vistos = {}, out = [];
    const re = /@([A-Za-z][A-Za-z0-9_]*)/g;
    let m = re.exec(s);
    while (m) {
      if (!/^@/.test(m[1]) && !vistos[m[1].toLowerCase()]) { vistos[m[1].toLowerCase()] = true; out.push(m[1]); }
      m = re.exec(s);
    }
    return out;
  }
  function textoCelda(col, v) {
    if (v === null || v === undefined || v === '') return '';
    if (col.tipo === 'entero' || col.tipo === 'decimal') {
      const n = Number(v);
      if (!isFinite(n)) return String(v);
      const m = /0\.(0+)/.exec(String(col.formato || ''));
      const d = m ? m[1].length : col.tipo === 'decimal' ? 2 : 0;
      return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    if (col.tipo === 'fecha' || col.tipo === 'fechaHora') {
      const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(v));
      if (!m) return String(v);
      return m[3] + '/' + m[2] + '/' + m[1] + (col.tipo === 'fechaHora' ? ' ' + (m[4] || '00') + ':' + (m[5] || '00') : '');
    }
    if (col.tipo === 'logico') return v === true || v === 1 || v === '1' ? 'Sí' : 'No';
    return String(v);
  }

  return function ReportesUsuarioConfiguracion() {
    const [datos, setDatos] = useState({ filas: [], areas: [], tiposParametro: {}, tiposSql: {} });
    const [loading, setLoading] = useState(false);
    const [area, setArea] = useState(TODAS);
    const [busqueda, setBusqueda] = useState('');
    const [edicion, setEdicion] = useState(null);
    const [pestana, setPestana] = useState('general');
    const [guardando, setGuardando] = useState(false);
    const [detectando, setDetectando] = useState(false);
    const [prueba, setPrueba] = useState({ valores: {}, cargando: false, resultado: null, error: '' });
    const [pruebaLista, setPruebaLista] = useState({ indice: -1, cargando: false, resultado: null, error: '' });
    const [exportaciones, setExportaciones] = useState({ filas: [], cargando: false });
    const [opcionesPres, setOpcionesPres] = useState({});
    const workspaceRef = React.useRef(null);
    const tableViewportRef = React.useRef(null);
    const [workspaceHeight, setWorkspaceHeight] = useState(480);
    const [tableScrollY, setTableScrollY] = useState(280);

    useEffect(() => { cargar(); }, []);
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

    function cargar() {
      setLoading(true);
      return llamar({ accion: 'listar' }).then(d => { setDatos(d); return d; }).catch(e => { A.message.error(e.message); return null; }).then(d => { setLoading(false); return d; });
    }

    const filasTodas = datos.filas || [];
    const areas = [TODAS].concat((datos.areas || []).slice().sort(byText));
    const texto = busqueda.trim().toLowerCase();
    const filas = filasTodas
      .filter(r => area === TODAS || r.area === area)
      .filter(r => !texto || (r.codigo + ' ' + r.nombre + ' ' + r.descripcion + ' ' + r.reporteOrigen).toLowerCase().indexOf(texto) >= 0)
      .sort((a, b) => byText(a.area, b.area) || (Number(a.posicion) - Number(b.posicion)) || byText(a.nombre, b.nombre));

    /* ---------- edición ---------- */
    function abrir(r) {
      const fila = r ? copia(r) : nuevaFila(area === TODAS ? '' : area, filasTodas.filter(x => x.area === area).length + 1);
      setEdicion({ fila: fila, codigoOriginal: r ? r.codigo : '', marca: r ? r.marca : '', cambios: false });
      setPestana('general');
      setPrueba({ valores: {}, cargando: false, resultado: null, error: '' });
      setPruebaLista({ indice: -1, cargando: false, resultado: null, error: '' });
      setExportaciones({ filas: [], cargando: false });
    }
    function cambiar(campo, valor) {
      setEdicion(e => Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { [campo]: valor }) }));
    }
    function cambiarParametro(i, cambios) {
      setEdicion(e => {
        const ps = e.fila.parametros.slice();
        ps[i] = Object.assign({}, ps[i], cambios);
        return Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { parametros: ps }) });
      });
    }
    function cambiarLista(i, cambios) {
      setEdicion(e => {
        const ps = e.fila.parametros.slice();
        ps[i] = Object.assign({}, ps[i], { lista: Object.assign({}, ps[i].lista || { sql: '', valor: '', etiqueta: '' }, cambios) });
        return Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { parametros: ps }) });
      });
    }
    function moverParametro(i, d) {
      setEdicion(e => {
        const ps = e.fila.parametros.slice();
        const j = i + d;
        if (j < 0 || j >= ps.length) return e;
        const x = ps[i]; ps[i] = ps[j]; ps[j] = x;
        return Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { parametros: ps }) });
      });
    }
    function quitarParametro(i) {
      setEdicion(e => Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { parametros: e.fila.parametros.filter((p, k) => k !== i) }) }));
    }
    function agregarParametro(nombre) {
      setEdicion(e => Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, {
        parametros: e.fila.parametros.concat([{ nombre: nombre || '', etiqueta: nombre || '', tipo: 'texto', sqlTipo: 'nvarchar(4000)', requerido: false, defecto: '' }])
      }) }));
    }
    function parametrosDeLaConsulta() {
      const declarados = {};
      edicion.fila.parametros.forEach(p => { declarados[String(p.nombre).toLowerCase()] = true; });
      const nuevos = variablesDe(edicion.fila.consulta).filter(v => !declarados[v.toLowerCase()]);
      if (!nuevos.length) { A.message.info('Todas las variables @ de la consulta ya están declaradas.'); return; }
      nuevos.forEach(n => agregarParametro(n));
      A.message.success('Agregados: ' + nuevos.map(n => '@' + n).join(', ') + '. Revise su tipo y etiqueta.');
      setPestana('parametros');
    }
    function cambiarColumna(i, cambios) {
      setEdicion(e => {
        const cs = e.fila.columnas.slice();
        cs[i] = Object.assign({}, cs[i], cambios);
        return Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { columnas: cs }) });
      });
    }
    function moverColumna(i, d) {
      setEdicion(e => {
        const cs = e.fila.columnas.slice();
        const j = i + d;
        if (j < 0 || j >= cs.length) return e;
        const x = cs[i]; cs[i] = cs[j]; cs[j] = x;
        return Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { columnas: cs }) });
      });
    }
    function detectarColumnas() {
      setDetectando(true);
      llamar({ accion: 'columnas', fila: edicion.fila })
        .then(r => {
          setEdicion(e => Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { columnas: r.columnas, consulta: r.consulta, ordenarPor: r.ordenarPor }) }));
          A.message.success('La consulta compila: ' + r.columnas.length + ' columnas.');
        })
        .catch(e => A.message.error(e.message))
        .then(() => setDetectando(false));
    }
    /* ---------- presentaciones: columnas según el valor de un filtro ---------- */
    function cambiarPresentaciones(fn) {
      setEdicion(e => Object.assign({}, e, { cambios: true, fila: Object.assign({}, e.fila, { presentaciones: fn((e.fila.presentaciones || []).slice()) }) }));
    }
    function agregarPresentacion() {
      const f = edicion.fila;
      const par = f.parametros.find(p => p.tipo === 'lista' && p.nombre) || f.parametros.find(p => p.nombre);
      const columnas = f.columnas.filter(c => c.visible !== false).map(c => ({ campo: c.campo, titulo: c.titulo }));
      cambiarPresentaciones(ps => ps.concat([{ parametro: par ? par.nombre : '', valores: '', nombre: 'Presentación ' + (ps.length + 1), columnas: columnas }]));
      if (par) cargarOpciones(par);
    }
    function cambiarPresentacion(i, cambios) {
      cambiarPresentaciones(ps => { ps[i] = Object.assign({}, ps[i], cambios); return ps; });
    }
    function quitarPresentacion(i) {
      cambiarPresentaciones(ps => ps.filter((p, k) => k !== i));
    }
    function cambiarColumnasPres(i, fn) {
      cambiarPresentaciones(ps => { ps[i] = Object.assign({}, ps[i], { columnas: fn((ps[i].columnas || []).slice()) }); return ps; });
    }
    function moverColumnaPres(i, k, d) {
      cambiarColumnasPres(i, cs => {
        const j = k + d;
        if (j < 0 || j >= cs.length) return cs;
        const x = cs[k]; cs[k] = cs[j]; cs[j] = x;
        return cs;
      });
    }
    function agregarColumnasPres(i, campos) {
      const porCampo = {};
      edicion.fila.columnas.forEach(c => { porCampo[c.campo] = c; });
      cambiarColumnasPres(i, cs => {
        const usadas = {};
        cs.forEach(c => { usadas[String(c.campo).toLowerCase()] = true; });
        return cs.concat(campos.filter(campo => porCampo[campo] && !usadas[campo.toLowerCase()]).map(campo => ({ campo: campo, titulo: porCampo[campo].titulo })));
      });
    }
    // Valores sugeridos del filtro: los fijos del parámetro o los de su consulta (como en la vista de usuario); sin ellos, se escriben.
    function cargarOpciones(par) {
      if (!par || par.tipo !== 'lista' || par.opciones || !par.lista || vacio(par.lista.sql)) return;
      const clave = par.lista.sql;
      if (opcionesPres[clave]) return;
      setOpcionesPres(o => Object.assign({}, o, { [clave]: { cargando: true, lista: [] } }));
      llamar({ accion: 'probarLista', sql: par.lista.sql })
        .then(r => {
          const cv = r.columnas.indexOf(par.lista.valor) >= 0 ? par.lista.valor : r.columnas[0];
          const ce = r.columnas.indexOf(par.lista.etiqueta) >= 0 ? par.lista.etiqueta : cv;
          const lista = r.filas.filter(x => !vacio(x[cv])).map(x => ({ value: String(x[cv]).trim(), label: String(x[ce] == null ? x[cv] : x[ce]) }));
          setOpcionesPres(o => Object.assign({}, o, { [clave]: { cargando: false, lista: lista } }));
        })
        .catch(() => setOpcionesPres(o => Object.assign({}, o, { [clave]: { cargando: false, lista: [] } })));
    }
    function opcionesDe(par) {
      if (!par) return { cargando: false, lista: [] };
      if (par.opciones) return { cargando: false, lista: par.opciones.filter(o => !vacio(o.valor)).map(o => ({ value: String(o.valor).trim(), label: o.etiqueta || o.valor })) };
      return (par.lista && opcionesPres[par.lista.sql]) || { cargando: false, lista: [] };
    }
    function cargarOpcionesPresentaciones(f) {
      (f.presentaciones || []).forEach(p => cargarOpciones(f.parametros.find(x => x.nombre === p.parametro)));
    }
    function guardar() {
      setGuardando(true);
      llamar({ accion: 'guardar', fila: edicion.fila, codigoOriginal: edicion.codigoOriginal, marca: edicion.marca })
        .then(r => {
          A.message.success('Reporte ' + r.fila.codigo + ' guardado.');
          setEdicion({ fila: copia(r.fila), codigoOriginal: r.fila.codigo, marca: r.fila.marca, cambios: false });
          cargar();
        })
        .catch(e => A.Modal.error({ title: 'No se guardó el reporte', content: e.message, width: 560 }))
        .then(() => setGuardando(false));
    }
    function eliminar(r) {
      llamar({ accion: 'eliminar', codigo: r.codigo, marca: r.marca })
        .then(() => { A.message.success('Reporte ' + r.codigo + ' eliminado.'); cargar(); })
        .catch(e => A.message.error(e.message));
    }
    function cerrarEdicion() {
      if (edicion && edicion.cambios) {
        A.Modal.confirm({ title: 'Hay cambios sin guardar', content: '¿Cerrar y descartarlos?', okText: 'Descartar', cancelText: 'Seguir editando', onOk: () => setEdicion(null) });
      } else setEdicion(null);
    }
    function probar() {
      setPrueba(p => Object.assign({}, p, { cargando: true, error: '', resultado: null }));
      llamar({ accion: 'probar', fila: edicion.fila, valores: prueba.valores })
        .then(r => setPrueba(p => Object.assign({}, p, { cargando: false, resultado: r })))
        .catch(e => setPrueba(p => Object.assign({}, p, { cargando: false, error: e.message })));
    }
    function probarLista(i) {
      const p = edicion.fila.parametros[i];
      setPruebaLista({ indice: i, cargando: true, resultado: null, error: '' });
      llamar({ accion: 'probarLista', sql: p.lista ? p.lista.sql : '' })
        .then(r => setPruebaLista({ indice: i, cargando: false, resultado: r, error: '' }))
        .catch(e => setPruebaLista({ indice: i, cargando: false, resultado: null, error: e.message }));
    }
    function cargarExportaciones() {
      if (!edicion || !edicion.codigoOriginal) return;
      setExportaciones(x => Object.assign({}, x, { cargando: true }));
      llamar({ accion: 'exportaciones', codigo: edicion.codigoOriginal, limite: 100 })
        .then(l => setExportaciones({ filas: l, cargando: false }))
        .catch(e => { A.message.error(e.message); setExportaciones(x => Object.assign({}, x, { cargando: false })); });
    }

    /* ---------- pestañas del formulario ---------- */
    function pestanaGeneral(f) {
      return (
        <A.Form layout="vertical">
          <A.Row gutter={16}>
            <A.Col span={8}>
              <A.Form.Item label="Código" required help="Letras, números y guion bajo. Identifica el reporte.">
                <A.Input value={f.codigo} maxLength={60} onChange={e => cambiar('codigo', e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))} />
              </A.Form.Item>
            </A.Col>
            <A.Col span={8}>
              <A.Form.Item label="Área" required help="Agrupa los reportes en la vista de usuario.">
                <A.AutoComplete value={f.area} options={(datos.areas || []).map(a => ({ value: a }))} onChange={v => cambiar('area', v)} filterOption={(i, o) => String(o.value).toLowerCase().indexOf(String(i).toLowerCase()) >= 0} />
              </A.Form.Item>
            </A.Col>
            <A.Col span={4}>
              <A.Form.Item label="Posición" help="Orden en el área.">
                <A.InputNumber style={{ width: '100%' }} min={0} max={9999} precision={0} value={Number(f.posicion) || 0} onChange={v => cambiar('posicion', String(v == null ? 0 : v))} />
              </A.Form.Item>
            </A.Col>
            <A.Col span={4}>
              <A.Form.Item label="Activo" help="Visible para los usuarios.">
                <A.Switch checked={f.activo === 'S'} onChange={v => cambiar('activo', v ? 'S' : 'N')} />
              </A.Form.Item>
            </A.Col>
          </A.Row>
          <A.Form.Item label="Nombre" required>
            <A.Input value={f.nombre} maxLength={150} onChange={e => cambiar('nombre', e.target.value)} />
          </A.Form.Item>
          <A.Form.Item label="Descripción">
            <A.Input.TextArea value={f.descripcion} maxLength={500} autoSize={{ minRows: 2, maxRows: 4 }} onChange={e => cambiar('descripcion', e.target.value)} />
          </A.Form.Item>
          <A.Row gutter={16}>
            <A.Col span={16}>
              <A.Form.Item label="Reporte de origen" help="Diseño del Visualizador del que proviene (referencia).">
                <A.Input value={f.reporteOrigen} maxLength={200} onChange={e => cambiar('reporteOrigen', e.target.value)} />
              </A.Form.Item>
            </A.Col>
            <A.Col span={8}>
              <A.Form.Item label="Registros por lote" help={'Entre 100 y 20,000. Un archivo tiene hasta ' + miles(datos.filasPorArchivo) + ' registros.'}>
                <A.InputNumber style={{ width: '100%' }} min={100} max={20000} step={500} precision={0} value={Number(f.tamanoLote) || 5000} onChange={v => cambiar('tamanoLote', String(v || 5000))} />
              </A.Form.Item>
            </A.Col>
          </A.Row>
          <A.Row gutter={16}>
            <A.Col span={16}>
              <A.Form.Item label="Lotes por fechas" help="Cada lote es un subrango de días de este par de fechas: el tiempo de cada lote depende de sus registros, no del total. Úselo solo si la consulta filtra días completos entre las dos fechas.">
                <A.Select allowClear placeholder="No: lotes por páginas del resultado" value={f.lotePorFechas || undefined} onChange={v => cambiar('lotePorFechas', v || '')}>
                  {paresDeFechas(f.parametros).map(par => <A.Select.Option key={par.value} value={par.value}>{par.label}</A.Select.Option>)}
                </A.Select>
              </A.Form.Item>
            </A.Col>
            <A.Col span={8}>
              <A.Form.Item label="Calcular antes de ordenar" help="Para consultas lentas aunque devuelvan pocas filas: calcula el resultado con un plan de primeras filas y después lo ordena.">
                <A.Switch checked={f.materializar === 'S'} onChange={v => cambiar('materializar', v ? 'S' : 'N')} />
              </A.Form.Item>
            </A.Col>
          </A.Row>
        </A.Form>
      );
    }
    function pestanaConsulta(f) {
      return (
        <div>
          <A.Alert
            type="info"
            showIcon
            style={{ marginBottom: 12 }}
            message="Un único SELECT de solo lectura, sin DECLARE ni ORDER BY final."
            description={'Use los parámetros como variables (@nombre) y decláralos en la pestaña Parámetros. Si pega una consulta con ORDER BY final, al detectar columnas o guardar ese orden pasa a «Ordenar por». ' +
              'Al guardar se agregan como desempate las demás columnas, para que los lotes no repitan ni salten registros.'}
          />
          <A.Input.TextArea
            value={f.consulta}
            spellCheck={false}
            onChange={e => cambiar('consulta', e.target.value)}
            style={{ fontFamily: 'Consolas, Menlo, monospace', fontSize: 12, minHeight: 360 }}
            autoSize={{ minRows: 16, maxRows: 26 }}
          />
          <A.Form layout="vertical" style={{ marginTop: 12 }}>
            <A.Form.Item label="Ordenar por" help="Columnas o expresiones del ORDER BY de los lotes, separadas por comas (por ejemplo: p.code, p.id).">
              <A.Input value={f.ordenarPor} onChange={e => cambiar('ordenarPor', e.target.value)} style={{ fontFamily: 'Consolas, Menlo, monospace' }} />
            </A.Form.Item>
          </A.Form>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <A.Button type="primary" ghost icon={<ActionIcon name="scan" />} loading={detectando} onClick={detectarColumnas}>Detectar columnas</A.Button>
            <A.Button icon={<Ic name="plus" />} onClick={parametrosDeLaConsulta}>Agregar parámetros de la consulta</A.Button>
            {f.desempate ? <A.Typography.Text type="secondary">Desempate actual: posiciones {f.desempate}</A.Typography.Text> : null}
          </div>
        </div>
      );
    }
    function detalleParametro(p, i) {
      const tipos = datos.tiposSql || {};
      return (
        <div style={{ background: '#f8fafc', padding: 12, border: '1px solid #e3e7ec' }}>
          <A.Row gutter={12}>
            <A.Col span={6}>
              <div className="ruc-label">Tipo SQL</div>
              <A.Select style={{ width: '100%' }} value={p.sqlTipo} onChange={v => cambiarParametro(i, { sqlTipo: v })}>
                {Object.keys(tipos).map(k => <A.Select.Option key={k} value={k}>{k}</A.Select.Option>)}
              </A.Select>
            </A.Col>
            <A.Col span={6}>
              <div className="ruc-label">Vacío se envía como</div>
              <A.Select style={{ width: '100%' }} value={p.vacio === 'texto' ? 'texto' : 'null'} onChange={v => cambiarParametro(i, { vacio: v === 'texto' ? 'texto' : undefined })}>
                <A.Select.Option value="null">NULL</A.Select.Option>
                <A.Select.Option value="texto">Texto vacío ('')</A.Select.Option>
              </A.Select>
            </A.Col>
            {p.tipo === 'texto' && (
              <A.Col span={6}>
                <div className="ruc-label">Formato del texto</div>
                <A.Select style={{ width: '100%' }} value={p.formato || ''} onChange={v => cambiarParametro(i, { formato: v || undefined })}>
                  <A.Select.Option value="">Libre</A.Select.Option>
                  <A.Select.Option value="yyyy-MM-dd">Fecha como texto (yyyy-MM-dd)</A.Select.Option>
                </A.Select>
              </A.Col>
            )}
            {p.tipo === 'cliente' && (
              <A.Col span={6}>
                <div className="ruc-label">Se envía del cliente</div>
                <A.Select style={{ width: '100%' }} value={p.valorCliente || 'id'} onChange={v => cambiarParametro(i, { valorCliente: v, sqlTipo: v === 'id' ? 'int' : 'nvarchar(4000)' })}>
                  <A.Select.Option value="id">El ID</A.Select.Option>
                  <A.Select.Option value="nombre">El nombre (o el texto escrito)</A.Select.Option>
                  <A.Select.Option value="identificacion">La identificación (o el texto escrito)</A.Select.Option>
                </A.Select>
              </A.Col>
            )}
            <A.Col span={p.tipo === 'texto' || p.tipo === 'cliente' ? 6 : 12}>
              <div className="ruc-label">Ayuda para el usuario</div>
              <A.Input value={p.ayuda || ''} maxLength={300} onChange={e => cambiarParametro(i, { ayuda: e.target.value })} />
            </A.Col>
          </A.Row>
          {p.tipo === 'lista' && (
            <div style={{ marginTop: 12 }}>
              <A.Radio.Group value={p.opciones ? 'fijos' : 'consulta'} onChange={e => cambiarParametro(i, e.target.value === 'fijos' ? { opciones: [{ valor: '', etiqueta: 'Todos' }], lista: undefined } : { opciones: undefined, lista: { sql: '', valor: 'valor', etiqueta: 'etiqueta' } })}>
                <A.Radio value="consulta">Valores de una consulta</A.Radio>
                <A.Radio value="fijos">Valores fijos</A.Radio>
              </A.Radio.Group>
              {p.opciones ? (
                <div style={{ marginTop: 8 }}>
                  <div className="ruc-label">Un valor por línea: valor=etiqueta</div>
                  <A.Input.TextArea
                    autoSize={{ minRows: 3, maxRows: 10 }}
                    value={p.opciones.map(o => o.valor + '=' + o.etiqueta).join('\n')}
                    onChange={e => cambiarParametro(i, { opciones: e.target.value.split('\n').map(l => { const k = l.indexOf('='); return k < 0 ? { valor: l.trim(), etiqueta: l.trim() } : { valor: l.substring(0, k).trim(), etiqueta: l.substring(k + 1).trim() }; }) })}
                  />
                </div>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <div className="ruc-label">Consulta de la lista (SELECT; puede traer una columna «orden»)</div>
                  <A.Input.TextArea
                    autoSize={{ minRows: 3, maxRows: 10 }}
                    spellCheck={false}
                    style={{ fontFamily: 'Consolas, Menlo, monospace', fontSize: 12 }}
                    value={p.lista ? p.lista.sql : ''}
                    onChange={e => cambiarLista(i, { sql: e.target.value })}
                  />
                  <A.Row gutter={12} style={{ marginTop: 8 }}>
                    <A.Col span={5}><div className="ruc-label">Columna valor</div><A.Input value={p.lista ? p.lista.valor : ''} onChange={e => cambiarLista(i, { valor: e.target.value })} /></A.Col>
                    <A.Col span={5}><div className="ruc-label">Columna etiqueta</div><A.Input value={p.lista ? p.lista.etiqueta : ''} onChange={e => cambiarLista(i, { etiqueta: e.target.value })} /></A.Col>
                    <A.Col span={5}>
                      <div className="ruc-label">Depende de</div>
                      <A.Select style={{ width: '100%' }} allowClear value={p.lista && p.lista.dependeDe ? p.lista.dependeDe : undefined} onChange={v => cambiarLista(i, { dependeDe: v || undefined, campoFiltro: v ? (p.lista && p.lista.campoFiltro) || '' : undefined })}>
                        {edicion.fila.parametros.filter((q, k) => k !== i && q.nombre).map(q => <A.Select.Option key={q.nombre} value={q.nombre}>{q.etiqueta || q.nombre}</A.Select.Option>)}
                      </A.Select>
                    </A.Col>
                    <A.Col span={5}><div className="ruc-label">Columna que filtra</div><A.Input disabled={!(p.lista && p.lista.dependeDe)} value={p.lista && p.lista.campoFiltro ? p.lista.campoFiltro : ''} onChange={e => cambiarLista(i, { campoFiltro: e.target.value })} /></A.Col>
                    <A.Col span={4}><div className="ruc-label">&#8203;</div><A.Button block icon={<ActionIcon name="play" />} loading={pruebaLista.indice === i && pruebaLista.cargando} onClick={() => probarLista(i)}>Probar lista</A.Button></A.Col>
                  </A.Row>
                  {pruebaLista.indice === i && pruebaLista.error && <A.Alert style={{ marginTop: 8 }} type="error" showIcon message={pruebaLista.error} />}
                  {pruebaLista.indice === i && pruebaLista.resultado && (
                    <A.Table
                      style={{ marginTop: 8 }}
                      size="small"
                      rowKey={(r, k) => String(k)}
                      pagination={{ pageSize: 8, showSizeChanger: false }}
                      title={() => miles(pruebaLista.resultado.total) + ' valores'}
                      dataSource={pruebaLista.resultado.filas.map((r, k) => Object.assign({ __k: k }, r))}
                      columns={pruebaLista.resultado.columnas.map(c => ({ title: c, dataIndex: c, key: c, ellipsis: true, render: v => v == null ? 'NULL' : String(v) }))}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }
    function pestanaParametros(f) {
      const tipos = datos.tiposParametro || {};
      return (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <A.Button icon={<Ic name="plus" />} onClick={() => agregarParametro('')}>Agregar parámetro</A.Button>
            <A.Button icon={<ActionIcon name="scan" />} onClick={parametrosDeLaConsulta}>Agregar los de la consulta</A.Button>
          </div>
          <A.Table
            size="small"
            bordered
            rowKey={(p, i) => 'p' + i}
            dataSource={f.parametros.map((p, i) => Object.assign({ __i: i }, p))}
            pagination={false}
            expandable={{ expandedRowRender: p => detalleParametro(f.parametros[p.__i], p.__i), expandRowByClick: false }}
            locale={{ emptyText: 'El reporte no pide parámetros' }}>
            <A.Table.Column title="Variable (@)" width={150} render={(v, p) => <A.Input value={p.nombre} onChange={e => cambiarParametro(p.__i, { nombre: e.target.value.replace(/[^A-Za-z0-9_]/g, '') })} />} />
            <A.Table.Column title="Etiqueta" width={170} render={(v, p) => <A.Input value={p.etiqueta} onChange={e => cambiarParametro(p.__i, { etiqueta: e.target.value })} />} />
            <A.Table.Column title="Tipo" width={200} render={(v, p) => (
              <A.Select style={{ width: '100%' }} value={p.tipo} onChange={t2 => cambiarParametro(p.__i, Object.assign({ tipo: t2, sqlTipo: SQL_POR_TIPO[t2] || p.sqlTipo },
                t2 === 'lista' && !p.lista && !p.opciones ? { lista: { sql: '', valor: 'valor', etiqueta: 'etiqueta' } } : {},
                t2 === 'cliente' ? { valorCliente: p.valorCliente || 'id' } : {}))}>
                {Object.keys(tipos).map(k => <A.Select.Option key={k} value={k}>{tipos[k]}</A.Select.Option>)}
              </A.Select>
            )} />
            <A.Table.Column title="Obligatorio" width={95} align="center" render={(v, p) => <A.Switch size="small" checked={!!p.requerido} onChange={c => cambiarParametro(p.__i, { requerido: c })} />} />
            <A.Table.Column title="Por defecto" width={190} render={(v, p) => (
              <A.AutoComplete
                style={{ width: '100%' }}
                value={p.defecto || ''}
                options={p.tipo === 'fecha' ? DEFECTOS_FECHA : p.tipo === 'entero' || p.tipo === 'lista' ? DEFECTOS_NUMERO : []}
                onChange={d => cambiarParametro(p.__i, { defecto: d })}
                placeholder={p.tipo === 'fecha' ? 'aaaa-mm-dd o inicioMes…' : ''}
              />
            )} />
            <A.Table.Column title="" width={110} align="center" render={(v, p) => (
              <span style={{ whiteSpace: 'nowrap' }}>
                <A.Button type="link" size="small" icon={<ActionIcon name="up" />} disabled={p.__i === 0} onClick={() => moverParametro(p.__i, -1)} />
                <A.Button type="link" size="small" icon={<ActionIcon name="down" />} disabled={p.__i === f.parametros.length - 1} onClick={() => moverParametro(p.__i, 1)} />
                <A.Popconfirm title="¿Quitar este parámetro?" onConfirm={() => quitarParametro(p.__i)}>
                  <A.Button type="link" size="small" danger icon={<Ic name="delete" />} />
                </A.Popconfirm>
              </span>
            )} />
          </A.Table>
          <A.Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
            Despliegue cada fila (+) para la lista de valores, el autocompletar de cliente, el tipo SQL y la ayuda. Valores por defecto dinámicos: hoy, inicioMes, finMes, inicioAnio (fechas); anioActual, mesActual (números).
          </A.Typography.Paragraph>
        </div>
      );
    }
    function pestanaColumnas(f) {
      return (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <A.Button icon={<ActionIcon name="scan" />} loading={detectando} onClick={detectarColumnas}>Detectar columnas de la consulta</A.Button>
            <A.Typography.Text type="secondary">El orden de la tabla es el de la grilla y el Excel (las flechas lo cambian). Al volver a detectar se conservan título, formato, total, visibilidad y orden; las columnas nuevas van al final.</A.Typography.Text>
          </div>
          <A.Table size="small" bordered rowKey="campo" dataSource={f.columnas} pagination={false} scroll={{ y: 420 }} locale={{ emptyText: 'Detecte las columnas de la consulta' }}>
            <A.Table.Column title="Campo" dataIndex="campo" width={190} render={v => <A.Typography.Text code>{v}</A.Typography.Text>} />
            <A.Table.Column title="Título" width={240} render={(v, c, i) => <A.Input size="small" value={c.titulo} onChange={e => cambiarColumna(i, { titulo: e.target.value })} />} />
            <A.Table.Column title="Tipo" dataIndex="tipo" width={110} render={v => TIPOS_COLUMNA[v] || v} />
            <A.Table.Column title="Formato" width={190} render={(v, c, i) => c.tipo === 'texto' || c.tipo === 'logico' ? '-' : (
              <A.AutoComplete size="small" style={{ width: '100%' }} value={c.formato || ''} options={FORMATOS.map(x => ({ value: x }))} onChange={x => cambiarColumna(i, { formato: x })} />
            )} />
            <A.Table.Column title="Total" width={70} align="center" render={(v, c, i) => c.tipo === 'entero' || c.tipo === 'decimal' ? <A.Checkbox checked={!!c.total} onChange={e => cambiarColumna(i, { total: e.target.checked })} /> : null} />
            <A.Table.Column title="Visible" width={70} align="center" render={(v, c, i) => <A.Checkbox checked={c.visible !== false} onChange={e => cambiarColumna(i, { visible: e.target.checked })} />} />
            <A.Table.Column title="" width={80} align="center" render={(v, c, i) => (
              <span style={{ whiteSpace: 'nowrap' }}>
                <A.Button type="link" size="small" icon={<ActionIcon name="up" />} disabled={i === 0} onClick={() => moverColumna(i, -1)} />
                <A.Button type="link" size="small" icon={<ActionIcon name="down" />} disabled={i === f.columnas.length - 1} onClick={() => moverColumna(i, 1)} />
              </span>
            )} />
          </A.Table>
        </div>
      );
    }
    function tarjetaPresentacion(f, p, i) {
      const par = f.parametros.find(x => x.nombre === p.parametro);
      const op = opcionesDe(par);
      const valores = String(p.valores || '').split(',').map(v => v.trim()).filter(v => v);
      const porCampo = {};
      f.columnas.forEach(c => { porCampo[String(c.campo).toLowerCase()] = c; });
      const cols = (p.columnas || []).map((c, k) => Object.assign({ __k: k, __def: porCampo[String(c.campo).toLowerCase()] }, c));
      const usadas = {};
      cols.forEach(c => { usadas[String(c.campo).toLowerCase()] = true; });
      const libres = f.columnas.filter(c => !usadas[String(c.campo).toLowerCase()]);
      const visiblesLibres = libres.filter(c => c.visible !== false).map(c => c.campo);
      return (
        <A.Card key={i} size="small" style={{ marginBottom: 12 }}
          title={<span>{p.nombre || 'Presentación ' + (i + 1)} <A.Typography.Text type="secondary">· {(par ? par.etiqueta || par.nombre : 'sin filtro')} = {valores.join(', ') || '?'} · {cols.length} columnas</A.Typography.Text></span>}
          extra={<A.Popconfirm title="¿Quitar esta presentación?" onConfirm={() => quitarPresentacion(i)}><A.Button size="small" danger icon={<Ic name="delete" />}>Quitar</A.Button></A.Popconfirm>}>
          <A.Row gutter={12} style={{ marginBottom: 8 }}>
            <A.Col span={7}>
              <div className="ruc-label"><span style={{ color: '#ff4d4f' }}>* </span>Nombre</div>
              <A.Input value={p.nombre} maxLength={100} onChange={e => cambiarPresentacion(i, { nombre: e.target.value })} />
            </A.Col>
            <A.Col span={6}>
              <div className="ruc-label"><span style={{ color: '#ff4d4f' }}>* </span>Filtro</div>
              <A.Select style={{ width: '100%' }} value={p.parametro || undefined} placeholder="Parámetro del reporte"
                onChange={v => { cambiarPresentacion(i, { parametro: v, valores: '' }); cargarOpciones(f.parametros.find(x => x.nombre === v)); }}>
                {f.parametros.filter(x => x.nombre).map(x => <A.Select.Option key={x.nombre} value={x.nombre}>{(x.etiqueta || x.nombre) + ' (@' + x.nombre + ')'}</A.Select.Option>)}
              </A.Select>
            </A.Col>
            <A.Col span={11}>
              <div className="ruc-label"><span style={{ color: '#ff4d4f' }}>* </span>Valores del filtro que usan esta presentación</div>
              <A.Select mode="tags" style={{ width: '100%' }} tokenSeparators={[',']} value={valores} options={op.lista} optionFilterProp="label" loading={op.cargando}
                placeholder={op.lista.length ? 'Elija uno o más valores' : 'Escriba los valores (Enter o coma)'}
                onFocus={() => cargarOpciones(par)}
                onChange={v => cambiarPresentacion(i, { valores: v.map(x => String(x).trim()).filter(x => x && x.indexOf(',') < 0).join(',') })} />
            </A.Col>
          </A.Row>
          <A.Table size="small" bordered rowKey="__k" dataSource={cols} pagination={false} scroll={{ y: 300 }} locale={{ emptyText: 'Agregue al menos una columna' }}>
            <A.Table.Column title="#" width={48} align="right" render={(v, c, k) => k + 1} />
            <A.Table.Column title="Campo" dataIndex="campo" width={220} render={(v, c) => c.__def
              ? <span><A.Typography.Text code>{v}</A.Typography.Text>{c.__def.visible === false ? <A.Tag style={{ marginLeft: 4 }}>oculta</A.Tag> : null}</span>
              : <span><A.Typography.Text code>{v}</A.Typography.Text><A.Tag color="red" style={{ marginLeft: 4 }}>la consulta no la devuelve</A.Tag></span>} />
            <A.Table.Column title="Título" render={(v, c) => <A.Input size="small" value={c.titulo} maxLength={120} placeholder={c.__def ? c.__def.titulo : ''} onChange={e => { const t = e.target.value; cambiarColumnasPres(i, cs => { cs[c.__k] = Object.assign({}, cs[c.__k], { titulo: t }); return cs; }); }} />} />
            <A.Table.Column title="Tipo" width={110} render={(v, c) => c.__def ? TIPOS_COLUMNA[c.__def.tipo] || c.__def.tipo : '-'} />
            <A.Table.Column title="" width={110} align="center" render={(v, c) => (
              <span style={{ whiteSpace: 'nowrap' }}>
                <A.Button type="link" size="small" icon={<ActionIcon name="up" />} disabled={c.__k === 0} onClick={() => moverColumnaPres(i, c.__k, -1)} />
                <A.Button type="link" size="small" icon={<ActionIcon name="down" />} disabled={c.__k === cols.length - 1} onClick={() => moverColumnaPres(i, c.__k, 1)} />
                <A.Button type="link" size="small" danger icon={<Ic name="delete" />} title="Quitar de la presentación" onClick={() => cambiarColumnasPres(i, cs => cs.filter((x, k) => k !== c.__k))} />
              </span>
            )} />
          </A.Table>
          <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
            <A.Select showSearch style={{ width: 380 }} value={undefined} placeholder={'Agregar columna (' + libres.length + ' disponibles)'} disabled={!libres.length} optionFilterProp="label"
              options={libres.map(c => ({ value: c.campo, label: (c.titulo || c.campo) + ' (' + c.campo + ')' + (c.visible === false ? ' · oculta' : '') }))}
              onChange={campo => agregarColumnasPres(i, [campo])} />
            <A.Button icon={<Ic name="plus" />} disabled={!visiblesLibres.length} onClick={() => agregarColumnasPres(i, visiblesLibres)}>Agregar las visibles que faltan ({visiblesLibres.length})</A.Button>
          </div>
        </A.Card>
      );
    }
    function pestanaPresentaciones(f) {
      const ps = f.presentaciones || [];
      return (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
            <A.Button icon={<Ic name="plus" />} disabled={!f.parametros.some(p => p.nombre) || !f.columnas.length} onClick={agregarPresentacion}>Nueva presentación</A.Button>
            <A.Typography.Text type="secondary">Cuando un filtro trae uno de los valores indicados (p. ej. Ramo = 6), la grilla y el Excel muestran las columnas de esa presentación, en su orden y con sus títulos (un título vacío usa el de la pestaña Columnas). Con otros valores se muestran las columnas visibles. Se guarda con el botón Guardar.</A.Typography.Text>
          </div>
          {ps.length ? ps.map((p, i) => tarjetaPresentacion(f, p, i)) : <A.Empty description="Sin presentaciones: el reporte siempre muestra las columnas visibles de la pestaña Columnas." />}
        </div>
      );
    }
    function controlPrueba(p) {
      const v = prueba.valores[p.nombre];
      const poner = x => setPrueba(s => Object.assign({}, s, { valores: Object.assign({}, s.valores, { [p.nombre]: x }) }));
      if (p.tipo === 'fecha') return <A.DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" value={vacio(v) ? undefined : moment(v, 'YYYY-MM-DD')} onChange={d => poner(d ? d.format('YYYY-MM-DD') : '')} />;
      return <A.Input value={v || ''} placeholder={p.defecto ? 'Por defecto: ' + p.defecto : p.tipo === 'lista' || p.tipo === 'cliente' || p.tipo === 'caja' || p.tipo === 'polizaId' ? 'Valor (ID o código)' : ''} onChange={e => poner(e.target.value)} />;
    }
    function pestanaProbar(f) {
      const r = prueba.resultado;
      return (
        <div>
          <A.Typography.Paragraph type="secondary">Prueba la consulta del formulario (sin guardar): conteo y primeras 20 filas. Vacío = valor por defecto.</A.Typography.Paragraph>
          <A.Row gutter={[12, 8]}>
            {f.parametros.map(p => (
              <A.Col span={8} key={p.nombre}>
                <div className="ruc-label">{p.requerido ? <span style={{ color: '#ff4d4f' }}>* </span> : null}{p.etiqueta || p.nombre} <A.Typography.Text type="secondary">@{p.nombre}</A.Typography.Text></div>
                {controlPrueba(p)}
              </A.Col>
            ))}
          </A.Row>
          <A.Button style={{ marginTop: 12 }} type="primary" icon={<ActionIcon name="play" />} loading={prueba.cargando} onClick={probar}>Probar consulta</A.Button>
          {prueba.error && <A.Alert style={{ marginTop: 12 }} type="error" showIcon message="La prueba falló" description={prueba.error} />}
          {r && (
            <div style={{ marginTop: 12 }}>
              <A.Typography.Text strong>{miles(r.total) + ' registros'}</A.Typography.Text>
              <A.Typography.Text type="secondary">{' · conteo ' + (r.msConteo / 1000).toFixed(1) + ' s · página ' + (r.msPagina / 1000).toFixed(1) + ' s'}</A.Typography.Text>
              <A.Table
                style={{ marginTop: 8 }}
                size="small"
                bordered
                pagination={false}
                scroll={{ x: Math.max(900, r.columnas.length * 140), y: 360 }}
                rowKey={(x, k) => String(k)}
                dataSource={r.filas.map((x, k) => ({ __k: k, f: x }))}
                columns={r.columnas.map((c, k) => ({ title: c.titulo, key: 'c' + k, width: 140, ellipsis: true, align: c.tipo === 'entero' || c.tipo === 'decimal' ? 'right' : 'left', render: (v, x) => textoCelda(c, x.f[k]) }))}
              />
            </div>
          )}
        </div>
      );
    }
    function pestanaExportaciones() {
      if (!edicion.codigoOriginal) return <A.Empty description="Guarde el reporte para ver sus exportaciones" />;
      return (
        <div>
          <A.Button icon={<Ic name="reload" />} onClick={cargarExportaciones} loading={exportaciones.cargando}>Actualizar</A.Button>
          <A.Table style={{ marginTop: 8 }} size="small" rowKey="id" dataSource={exportaciones.filas} pagination={{ pageSize: 10, showSizeChanger: false }} scroll={{ x: 1000 }}>
            <A.Table.Column title="N°" dataIndex="id" width={70} />
            <A.Table.Column title="Inicio" dataIndex="inicio" width={130} render={v => v ? moment(v).format('DD/MM/YYYY HH:mm') : ''} />
            <A.Table.Column title="Usuario" dataIndex="usuarioNombre" width={160} ellipsis />
            <A.Table.Column title="Estado" dataIndex="estado" width={120} render={(v, x) => <A.Tooltip title={x.mensaje || ''}><A.Badge status={ESTADOS[v] || 'default'} text={v} /></A.Tooltip>} />
            <A.Table.Column title="Registros" dataIndex="total" width={95} align="right" render={v => v == null ? '' : miles(v)} />
            <A.Table.Column title="Segundos" dataIndex="segundos" width={90} align="right" />
            <A.Table.Column title="Descargas" dataIndex="descargas" width={90} align="right" />
            <A.Table.Column title="Filtros" dataIndex="filtrosTexto" ellipsis render={v => <A.Tooltip title={v} placement="topLeft"><span>{v}</span></A.Tooltip>} />
          </A.Table>
        </div>
      );
    }

    return (
      <div className="business-intelligence-page reportes-usuario-config-page">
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
          .ruc-label {
            color: #595959;
            font-size: 12px;
            margin-bottom: 2px;
          }
          .ruc-modal .ant-form-item {
            margin-bottom: 12px;
          }
        `}</style>
        <DefaultPage
          title="Configuración de reportes de usuario"
          icon="setting"
          extra={
            <div style={{ display: 'flex', gap: 8 }}>
              <A.Button type="primary" icon={<Ic name="plus" />} onClick={() => abrir(null)}>Nuevo reporte</A.Button>
            </div>
          }>
          <div ref={workspaceRef} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, width: '100%', maxWidth: '100%', height: workspaceHeight, minHeight: 360, alignItems: 'stretch', overflow: 'hidden' }}>
            <section style={{ flex: '0 1 280px', minWidth: 240, minHeight: 0 }}>
              <A.List
                bordered
                header={<div style={{ margin: -12, padding: '12px 16px', borderBottom: '1px solid #7f9fc8', background: '#f4f8fc' }}><strong>Área</strong></div>}
                loading={loading && !filasTodas.length}
                dataSource={areas}
                style={{ height: '100%', border: '2px solid #7f9fc8', borderRadius: 4, overflow: 'auto' }}
                renderItem={item => {
                  const selected = item === area;
                  const count = item === TODAS ? filasTodas.length : filasTodas.filter(r => r.area === item).length;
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
                          {item === TODAS ? '*' : item.charAt(0).toUpperCase()}
                        </A.Avatar>
                        <span style={{ color: selected ? '#0050b3' : undefined, fontWeight: selected ? 600 : undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item}</span>
                      </span>
                      <A.Badge count={count} overflowCount={999} showZero style={{ backgroundColor: selected ? '#1890ff' : '#8c8c8c' }} />
                    </A.List.Item>
                  );
                }}
              />
            </section>
            <section style={{ display: 'flex', flex: '1 1 640px', flexDirection: 'column', minWidth: 0, minHeight: 0, maxWidth: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2, padding: '4px 0', background: '#e6f4ff', border: '1px solid #cbd1d8', borderRadius: 0 }}>
                <strong style={{ marginLeft: 4 }}>{area}</strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 8 }}>
                  <A.Input allowClear size="small" style={{ width: 220 }} prefix={<Ic name="search" style={{ color: '#8c8c8c' }} />} placeholder="Buscar reporte" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
                  <A.Button type="link" icon={<Ic name="reload" />} onClick={() => cargar()}>Actualizar</A.Button>
                </div>
              </div>
              <div ref={tableViewportRef} style={{ flex: '1 1 auto', width: '100%', maxWidth: '100%', minHeight: 0, overflow: 'hidden' }}>
                <A.Table
                  className="bi-report-grid"
                  dataSource={filas}
                  loading={loading}
                  rowKey="codigo"
                  tableLayout="fixed"
                  scroll={{ x: 1100, y: tableScrollY }}
                  pagination={{ pageSize: 50, showSizeChanger: false }}
                  style={{ '--bi-grid-body-height': tableScrollY + 'px' }}
                  onRow={r => ({ onDoubleClick: () => abrir(r) })}>
                  {area === TODAS && <A.Table.Column title="Área" dataIndex="area" width={120} />}
                  <A.Table.Column title="Pos." dataIndex="posicion" width={55} align="center" />
                  <A.Table.Column title="Nombre" dataIndex="nombre" width={300} render={(v, r) => <span><strong>{v}</strong><br /><A.Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.codigo}</A.Typography.Text></span>} />
                  <A.Table.Column title="Estado" dataIndex="activo" width={85} align="center" render={v => v === 'S' ? <A.Tag color="green">Activo</A.Tag> : <A.Tag>Inactivo</A.Tag>} />
                  <A.Table.Column title="Parámetros" width={95} align="center" render={(v, r) => r.parametros.length} />
                  <A.Table.Column title="Columnas" width={90} align="center" render={(v, r) => r.columnas.filter(c => c.visible !== false).length + (r.columnas.some(c => c.visible === false) ? ' / ' + r.columnas.length : '')} />
                  <A.Table.Column title="Lote" dataIndex="tamanoLote" width={110} align="right" render={(v, r) => (
                    <A.Tooltip title={(r.lotePorFechas ? 'Lotes por subrangos de fechas (@' + r.lotePorFechas.replace(',', ', @') + ')' : 'Lotes por páginas del resultado') + (r.materializar === 'S' ? '; calcula antes de ordenar' : '')}>
                      <span>{miles(v)}{r.lotePorFechas ? ' · días' : ''}{r.materializar === 'S' ? ' · T' : ''}</span>
                    </A.Tooltip>
                  )} />
                  <A.Table.Column title="Exportaciones" dataIndex="exportaciones" width={110} align="right" render={v => miles(v)} />
                  <A.Table.Column
                    title="Acción"
                    width={150}
                    align="center"
                    render={(v, r) => (
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
                        <A.Button type="link" size="small" icon={<ActionIcon name="edit" />} onClick={() => abrir(r)}>Editar</A.Button>
                        <A.Popconfirm title={'¿Eliminar el reporte ' + r.codigo + '? Sus exportaciones guardadas se conservan.'} onConfirm={() => eliminar(r)}>
                          <A.Button type="link" size="small" danger icon={<Ic name="delete" />} />
                        </A.Popconfirm>
                      </div>
                    )}
                  />
                </A.Table>
              </div>
            </section>
          </div>

          <A.Modal
            className="ruc-modal"
            title={edicion ? (edicion.codigoOriginal ? 'Reporte ' + edicion.codigoOriginal : 'Nuevo reporte') + (edicion.cambios ? ' (sin guardar)' : '') : ''}
            visible={!!edicion}
            onCancel={cerrarEdicion}
            maskClosable={false}
            width={1180}
            style={{ top: 20 }}
            footer={[
              <A.Button key="close" onClick={cerrarEdicion}>Cerrar</A.Button>,
              <A.Button key="save" type="primary" icon={<Ic name="save" />} loading={guardando} onClick={guardar}>Guardar</A.Button>
            ]}>
            {edicion && (
              <A.Tabs activeKey={pestana} onChange={k => { setPestana(k); if (k === 'exportaciones') cargarExportaciones(); if (k === 'presentaciones') cargarOpcionesPresentaciones(edicion.fila); }}>
                <A.Tabs.TabPane tab="General" key="general">{pestanaGeneral(edicion.fila)}</A.Tabs.TabPane>
                <A.Tabs.TabPane tab="Consulta" key="consulta">{pestanaConsulta(edicion.fila)}</A.Tabs.TabPane>
                <A.Tabs.TabPane tab={'Parámetros (' + edicion.fila.parametros.length + ')'} key="parametros">{pestanaParametros(edicion.fila)}</A.Tabs.TabPane>
                <A.Tabs.TabPane tab={'Columnas (' + edicion.fila.columnas.length + ')'} key="columnas">{pestanaColumnas(edicion.fila)}</A.Tabs.TabPane>
                <A.Tabs.TabPane tab={'Presentaciones (' + (edicion.fila.presentaciones || []).length + ')'} key="presentaciones">{pestanaPresentaciones(edicion.fila)}</A.Tabs.TabPane>
                <A.Tabs.TabPane tab="Probar" key="probar">{pestanaProbar(edicion.fila)}</A.Tabs.TabPane>
                <A.Tabs.TabPane tab="Exportaciones" key="exportaciones">{pestanaExportaciones()}</A.Tabs.TabPane>
              </A.Tabs>
            )}
          </A.Modal>
        </DefaultPage>
      </div>
    );
  };
})()
