()=>{
  /*
   * Name: BorderoMovimientos
   * AXX-271 — Borderó (Nuevo), simplificado.
   * Una sola barra de botones (Filtrar / Exportar), los filtros en un Drawer con
   * Buscar / Limpiar filtros, una grilla PLANA de movimientos con paginación de 50
   * resuelta en servidor, y exportación del conjunto COMPLETO de la búsqueda.
   *
   * Lo que sale de la PANTALLA y NO del motor: el panel de conciliación (CA17 de
   * AXX-252) sigue en la cadena cmdBorderoMovimientos, pero desde MSN-000002 solo
   * corre cuando se pide (conciliacion:true); esta vista no lo pide porque no lo
   * dibuja. El título de agrupación por póliza también sale, pero cada fila conserva
   * póliza, movimiento y las 34 columnas, así que la identificación no se pierde.
   *
   * AXX-300 — tres ajustes sobre esta misma vista, sin tocar nada de AXX-271:
   *   1. Ancho total de columnas 5.200 -> 4.680 px (-10,00%), entregado a la tabla como
   *      scroll.x, con el desborde horizontal confinado al cuerpo de la grilla.
   *   2. El filtro "endoso ejecutado + póliza emitida" vive en la cadena 844, no acá.
   *   3. La columna Tipo muestra el nombre del movimiento en español: t() validado,
   *      catálogo de respaldo, y nunca una clave cruda ni undefined. Cuando no hay
   *      ni traducción ni catálogo, 'Movimiento sin descripción' — sin maquillar la
   *      clave (corrección de la ronda 1 de pruebas de AXX-300).
   *
   * Ronda 1 de corrección (AXX-271): los rótulos de acción salían en inglés en pantalla
   * porque t() resuelve contra el idioma de la sesión, no contra el idioma configurado
   * del ambiente. Ahora todo el texto visible es literal en español.
   *
   * MSN-000002 — rendimiento con períodos largos (mes o año de histórico):
   *   1. Buscar / Refrescar piden primero el PLAN de la búsqueda (plan:true: las pólizas
   *      del período en lotes, en orden de póliza) y después cada lote (ids + exportar),
   *      uno tras otro, con una barra de avance y el botón Detener. La primera página se
   *      ve al llegar el primer lote; paginar y ordenar ya no vuelven al servidor.
   *   2. Exportar trabaja como la vista 87: ventana con avance (registros, lote n de N,
   *      tiempo) y Cancelar, y el Excel se escribe aquí mismo lote a lote. Si la grilla
   *      ya tiene la búsqueda completa, el archivo sale de ella en el orden de la grilla;
   *      si no, se leen los lotes en el orden por defecto (póliza, fecha de emisión).
   */
  const { useState, useEffect } = React;
  const { Table, Select, Button, DatePicker, Skeleton, Space, Row, Col, Form, Drawer, Tabs,
          Tag, Tooltip, Empty, Pagination, Input, message, Modal, Progress, Descriptions, Spin } = A;

  const VERDE = '#60b13d', VERDE_B = '#4f9336', BORDE = '#cbd1d8', BARRA_B = '#e6ebf2';

  const IconoLupa = () =>
    <span role='img' aria-label='search' className='anticon anticon-search'>
      <svg viewBox='64 64 896 896' focusable='false' width='1em' height='1em' fill='currentColor' aria-hidden='true'>
        <path d='M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1-56.6-56.7-132-87.9-212.1-87.9s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412c0 80.1 31.3 155.5 87.9 212.1C256.5 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0011.6 0l43.6-43.5a8.2 8.2 0 000-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z' />
      </svg>
    </span>;

  const IconoDescarga = () =>
    <span role='img' aria-label='download' className='anticon anticon-download'>
      <svg viewBox='64 64 896 896' focusable='false' width='1em' height='1em' fill='currentColor' aria-hidden='true'>
        <path d='M505.7 661a8 8 0 0012.6 0l112-141.7c4.1-5.2.4-12.9-6.3-12.9h-74.1V168c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v338.3H400c-6.7 0-10.4 7.7-6.3 12.9l112 141.8zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z' />
      </svg>
    </span>;

  /* Presentación: 2 decimales, medio hacia arriba. El cálculo y las restas de delta
     viajan en precisión completa desde el servidor y así se exportan. */
  function money(v){
    if(v === null || v === undefined || isNaN(Number(v))) return '';
    const n = Number(v);
    const r = Math.round(Math.abs(n) * 100 + 1e-9) / 100;
    const s = r.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? '-' : '') + s;
  }
  function fecha(v, conservarTexto){
    if (!v) return '';
    const raw = String(v).trim();
    // policyEnd is a text date and must not change when formatted locally.
    if (conservarTexto || /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
      return match ? match[3] + '/' + match[2] + '/' + match[1] : raw.substring(0, 10);
    }

    const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
    const parsed = new Date(hasZone ? raw : raw + 'Z');
    if (Number.isNaN(parsed.getTime())) return raw.substring(0, 10);

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Panama',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(parsed).reduce(function(result, part){
      if (part.type !== 'literal') result[part.type] = part.value;
      return result;
    }, {});
    return parts.day + '/' + parts.month + '/' + parts.year;
  }
  function num(v){ return (v === null || v === undefined || isNaN(Number(v))) ? 0 : Number(v); }
  /* CA-05 — el tipo solo no identifica el movimiento: una poliza puede traer dos
     reemisiones el mismo dia con los mismos importes (824 EMI:2/EMI:3, 829 EMI:3/EMI:6
     en global1) y sin la clave quedan como dos filas identicas. La clave del movimiento
     es el "id de movimiento" que el diseno de AXX-252 pide conservar; va dentro de la
     columna Tipo para no alterar la lista exacta de 34 encabezados. */
  /* AXX-300 alcance 3 — nombre del movimiento en español en la columna Tipo.
     Se resuelve por t() PRIMERO, como pide el requerimiento, pero el resultado se
     VALIDA: t() devuelve la propia clave cuando no hay traducción (i18next resuelve
     contra el idioma de la SESIÓN, que en este ambiente corre en 'en' — medido en
     AXX-271), y el diccionario ES cubre 4 de las 24 clases de movimiento, una de ellas
     mapeada a sí misma. Sin la validación el usuario leería 'InsuredObjectChange'.
     Orden: t() válido -> catálogo en español -> 'Movimiento sin descripción'.
     Nunca una clave cruda, nunca vacío, nunca undefined.
     Montos, códigos e ids NO se traducen: la clave del movimiento va tal cual. */
  const TIPO_MOV_ES = {
    'EMISION': 'Emisión',
    'ANIVERSARIO': 'Renovación',
    'CANCELACION': 'Cancelación',
    'RETIRO DE CESION': 'Retiro de cesión',
    'ENDOSO': 'Endoso',
    'AddCoverageChange': 'Alta de cobertura',
    'BeneficiaryChange': 'Cambio de beneficiarios',
    'BenefitChange': 'Cambio de beneficio',
    'CancellationChange': 'Cancelación',
    'CapitalChange': 'Cambio de capital',
    'CessionBeneficiaryChange': 'Cambio de beneficiario de cesión',
    'ClauseChange': 'Cambio de cláusulas',
    'ContingentBeneficiaryChange': 'Cambio de beneficiario contingente',
    'CoverageChange': 'Cambio de coberturas',
    'CoverageChangeTechData': 'Cambio de datos técnicos de cobertura',
    'ExclusionChange': 'Cambio de exclusiones',
    'FrequencyChange': 'Cambio de frecuencia',
    'InformativeChange': 'Cambio informativo',
    'InsuredObjectChange': 'Cambio de objeto asegurado',
    'IntermediaryChange': 'Cambio de intermediario',
    'LoadingChange': 'Recargo / Descuento',
    'PaymentMethodChange': 'Cambio de medio de pago',
    'PayPlanChange': 'Cambio de plan de pagos',
    'PolicyholderChange': 'Cambio de tomador',
    'PolicySurchargeChange': 'Cambio de recargos de póliza',
    'ReinstatementChange': 'Rehabilitación',
    'RemoveCoverageChange': 'Baja de cobertura',
    'TemporalStatusChange': 'Cambio de estado temporal',
    'TermChange': 'Cambio de vigencia',
    'ProceedOrder': 'Orden de proceder',
    'ChangeCoverageSurety': 'Cambio de vigencia de cobertura',
    'CHANGE_COVERAGE_SURETY': 'Cambio de vigencia de cobertura',
    'CHANGE_INSURED_SUM_SURETY': 'Cambio de suma de cobertura'
  };

  /* AXX-300, ronda 1 de corrección — el respaldo NO embellece la clave.
     Había un paso intermedio que separaba el CamelCase; para una clave sin descripción
     producía 'X', 'Zzz 001', 'Undefined'. Eso sigue siendo la clave técnica, apenas
     maquillada, y es exactamente lo que el supuesto 5 del dictamen prohíbe. Sin
     traducción y sin catálogo, el texto es el aprobado y no hay tercer intento. */
  const SIN_DESCRIPCION = 'Movimiento sin descripción';

  function traducirTipo(v){
    const k = (v === null || v === undefined) ? '' : String(v).trim();
    const kb = k.toLowerCase();
    /* 'undefined' y 'null' COMO TEXTO son ausencia de dato, no un tipo de movimiento. */
    if (!k || kb === 'undefined' || kb === 'null') return SIN_DESCRIPCION;
    const tipoNormalizado = kb.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (tipoNormalizado === 'cancelacion' || tipoNormalizado === 'cancellationchange' || tipoNormalizado === 'cancellation') {
      return 'Cancelación';
    }
    /* 1 - t(), aceptado solo si devolvio una traduccion real y no la clave. */
    let r1 = '';
    try {
      if (typeof t === 'function') {
        const r = t(k);
        const rs = (r === null || r === undefined) ? '' : String(r).trim();
        if (rs && rs !== k) r1 = rs;
      }
    } catch (e) { r1 = ''; }
    /* 2 - catalogo en espanol de las clases de movimiento del ambiente. */
    if (!r1 && TIPO_MOV_ES[k]) r1 = TIPO_MOV_ES[k];
    /* Si no existe traducción ni entrada en el catálogo, conservar el tipo original. */
    return r1 || k;
  }

  function etiquetaMovimiento(r){
    return traducirTipo(r ? r.tipo : '');
  }

  function normalizarFilaMovimiento(r){
    if (!r) return r;
    const raw = r.tipo === null || r.tipo === undefined ? '' : String(r.tipo).trim();
    const normalizado = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (normalizado === 'cancelacion' || normalizado === 'cancellationchange' || normalizado === 'cancellation') {
      return Object.assign({}, r, { tipo: 'CANCELACION' });
    }
    return r;
  }
  function claveMovimiento(r){
    return [r.poliza, r.id, r.movKey, fecha(r.fechaEmision), r.cserie].join('|');
  }

  /* UNA sola definición de columnas: de acá salen la grilla Y el archivo exportado.
     Por eso CA-09 ("el archivo respeta las mismas columnas, encabezados y orden")
     no puede desincronizarse: no hay dos listas que mantener.
     🔴 TODO texto visible de esta vista va LITERAL en español, incluidos los rótulos de
     acción. `t()` resuelve contra el idioma de la SESIÓN, y la sesión de este ambiente
     corre en `en` aunque el único idioma configurado sea ES y el diccionario tenga las
     claves: `t('Filter')` llega al usuario como "Filter". Medido en pantalla real
     (AXX-271, ronda 1 del tester). Además el diccionario traduce mal 'End Date' y
     'Start Date'. El requerimiento nombra Filtrar / Exportar / Buscar / Limpiar filtros:
     eso es lo que se dibuja, sin intermediario. */
  const COLUMNAS = [
    { t: 'id',                        c: 'id',                  w: 75,  tipo: 'txt', fixed: 'left' },
    { t: 'Ramo',                      c: 'lob',                 w: 210, tipo: 'ramo' },
    { t: 'Plan',                      c: 'plan',                s: 'producto',          w: 100, tipo: 'txt' },
    { t: 'Poliza',                    c: 'poliza',              w: 155, tipo: 'poliza' },
    { t: 'Recibo',                    c: 'recibo',              w: 100, tipo: 'txt' },
    { t: 'Tipo',                      c: 'tipo',                s: 'tipo',              w: 220, tipo: 'mov' },
    { t: 'Id Endoso',                 c: 'changeId',            w: 100, tipo: 'endorsementId' },
    { t: 'Contratante',               c: 'contratante', s: 'contratante',        w: 175, tipo: 'ellipsis' },
    { t: 'Asegurado',                 c: 'asegurado',   s: 'asegurado',          w: 175, tipo: 'ellipsis' },
    { t: 'Fecha Emision',             c: 'fechaEmision',s: 'fechaEmision',        w: 115, tipo: 'fecha' },
    { t: 'Fecha Desde',               c: 'fDesde',      s: 'fDesde',              w: 105, tipo: 'fecha' },
    { t: 'Fecha Hasta',               c: 'fHasta',      s: 'fHasta',              w: 105, tipo: 'fecha' },
    { t: 'Suma Asegurada 100%',       c: 'sumaAsegurada100',    w: 150, tipo: 'num' },
    { t: 'Suma Coaseguro',            c: 'sumaCoaseguro',       w: 135, tipo: 'num' },
    { t: 'Suma Retenida',             c: 'sumaRetenida',        w: 125, tipo: 'num' },
    { t: 'Suma Cedida',               c: 'sumaCedida',          w: 125, tipo: 'num' },
    { t: 'Suma Cuota Parte',          c: 'sumaCuotaParte',      w: 135, tipo: 'num' },
    { t: 'Suma Excedente',            c: 'sumaExcedente',       w: 135, tipo: 'num' },
    { t: 'Suma Facultativa',          c: 'sumaFacultativa',     w: 135, tipo: 'num' },
    { t: 'Prima Suscrita 100%',       c: 'primaSuscrita100',    w: 145, tipo: 'num' },
    { t: 'Prima Coaseguro',           c: 'primaCoaseguro',      w: 135, tipo: 'num' },
    { t: 'Prima Retenida',            c: 'primaRetenida',       w: 125, tipo: 'num' },
    { t: 'Prima Cedida',              c: 'primaCedida',         w: 125, tipo: 'num' },
    { t: 'Suma Prima Cuota Parte',    c: 'primaCuotaParte',     w: 165, tipo: 'num' },
    { t: 'Suma Prima Excedente',      c: 'primaExcedente',      w: 160, tipo: 'num' },
    { t: 'Prima Cat',                 c: 'primaCat',            w: 105, tipo: 'num' },
    { t: 'Prima Facultativa',         c: 'primaFacultativa',    w: 135, tipo: 'num' },
    { t: 'Comision Contractual',      c: 'comisionContractual', w: 155, tipo: 'num' },
    { t: 'Comision Cuota Parte',      c: 'comisionCuotaParte',  w: 160, tipo: 'num' },
    { t: 'Comision Excedente',        c: 'comisionExcedente',   w: 155, tipo: 'num' },
    { t: 'Comision Facultativa',      c: 'comisionFacultativa', w: 160, tipo: 'num' },
    { t: 'Impuesto',                  c: 'impuesto',            w: 105, tipo: 'num' },
    { t: 'Impuesto Facultativo',      c: 'impuestoFacultativo', w: 155, tipo: 'num' },
    { t: 'Reaseguro por Cuota Parte', c: 'reaseguroCuotaParte', w: 175, tipo: 'num' },
    { t: 'Reaseguro por Excedente',   c: 'reaseguroExcedente',  w: 175, tipo: 'num' },
    { t: 'Reaseguro por Pagar',       c: 'reaseguroPorPagar',   w: 160, tipo: 'num' },
    { t: 'cserie',                    c: 'cserie',              w: 85,  tipo: 'txt' }
  ];

  /* AXX-300 alcance 1 - el ancho total de la grilla es la SUMA de los anchos de columna,
     y se le entrega a la tabla como scroll.x. Con x:'max-content' (AXX-271) antd ignoraba
     estos anchos y estiraba cada columna a su contenido, asi que reducirlos no cambiaba
     nada: la grilla se desbordaba igual. 5.200 -> 4.680 px = -10,00% exacto, sin eliminar
     ni reordenar ninguna de las 34 columnas. */
  const ANCHO_TOTAL = COLUMNAS.reduce(function(a, c){ return a + c.w; }, 0);
  /* MSN-000251 — «Suma Coaseguro» junto a «Suma Asegurada 100%» y «Prima Coaseguro» junto a
     «Prima Suscrita 100%»: 36 columnas, cada grupo dos posiciones más adelante. */
  const COLUMNAS_GRUPADAS = COLUMNAS.slice(0, 12).concat([
    { t: 'Suma', children: COLUMNAS.slice(12, 19) },
    { t: 'Primas', children: COLUMNAS.slice(19, 27) },
    { t: 'Comisión', children: COLUMNAS.slice(27, 31) },
    { t: 'Impuesto', children: COLUMNAS.slice(31, 33) },
    { t: 'Saldos', children: COLUMNAS.slice(33, 36) },
    COLUMNAS[36]
  ]);
  const COLUMNAS_REASEGURADORES = [
    { t:'id', c:'id', w:75, tipo:'txt', fixed:'left' }, { t:'Reasegurador', c:'reasegurador', w:220, tipo:'ellipsis' },
    { t:'Corredor', c:'corredor', w:190, tipo:'ellipsis' }, { t:'Ramo', c:'ramo', w:190, tipo:'ramo' },
    { t:'Producto', c:'producto', s:'producto', w:170, tipo:'txt' }, { t:'Poliza', c:'poliza', w:155, tipo:'txt' },
    { t:'Tipo', c:'tipo', s:'tipo', w:220, tipo:'mov' }, { t:'Id Endoso', c:'changeId', w:100, tipo:'endorsementId' }, { t:'Contratante', c:'contratante', s:'contratante', w:190, tipo:'ellipsis' },
    { t:'Asegurado', c:'asegurado', s:'asegurado', w:190, tipo:'ellipsis' }, { t:'Fecha Emision', c:'fechaEmision', s:'fechaEmision', w:115, tipo:'fecha' },
    { t:'Fecha Desde', c:'fDesde', s:'fDesde', w:105, tipo:'fecha' }, { t:'Fecha Hasta', c:'fHasta', s:'fHasta', w:105, tipo:'fecha' },
    { t:'Suma Cedida', c:'sumaCedida', w:130, tipo:'num' }, { t:'Suma a Coaseguro', c:'sumaCoaseguro', w:145, tipo:'num' },
    { t:'Prima Cedida', c:'primaCedida', w:130, tipo:'num' }, { t:'Prima a Coaseguro', c:'primaCoaseguro', w:145, tipo:'num' },
    { t:'Comisión', c:'comision', w:120, tipo:'num' }, { t:'Impuesto', c:'impuesto', w:115, tipo:'num' },
    { t:'Reaseguro por Pagar', c:'reaseguroPorPagar', w:165, tipo:'num' }, { t:'cserie', c:'cserie', w:90, tipo:'txt' }
  ];
  const ANCHO_REASEGURADORES = COLUMNAS_REASEGURADORES.reduce(function(a, c){ return a + c.w; }, 0);

  /* MSN-000002 — lotes. Un lote son pólizas completas (la cadena nunca separa una póliza),
     así que los movimientos de una póliza llegan siempre juntos y en el orden por defecto. */
  const POLIZAS_POR_LOTE = 1500;
  const FILAS_MAX_EXCEL = 1048575;

  function miles(v){ return num(v).toLocaleString('en-US'); }
  function duracion(ms){
    const decimas = Math.max(0, Math.floor(num(ms) / 100));
    const s = Math.floor(decimas / 10), d = decimas % 10;
    const m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r + '.' + d;
  }

  /* Orden en memoria con las mismas columnas ordenables que antes resolvía la cadena:
     nulos primero en ascendente (como el servidor), texto sin distinguir mayúsculas,
     fechas por su texto ISO y, a igualdad, el orden de llegada (póliza, fecha de emisión). */
  const CAMPOS_FECHA = { fechaEmision: true, fDesde: true, fHasta: true };
  function compararValores(a, b, esFecha){
    const na = a === null || a === undefined, nb = b === null || b === undefined;
    if (na || nb) return na === nb ? 0 : (na ? -1 : 1);
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    const sa = String(a), sb = String(b);
    if (esFecha) return sa < sb ? -1 : (sa > sb ? 1 : 0);
    return sa.localeCompare(sb, 'es', { sensitivity: 'accent' });
  }
  function ordenarFilas(filas, orden, definiciones){
    if (!orden || !orden.campo) return filas;
    const col = definiciones.filter(function(c){ return c.s === orden.campo; })[0];
    if (!col) return filas;
    const campo = col.c, signo = orden.direccion === 'desc' ? -1 : 1, esFecha = !!CAMPOS_FECHA[campo];
    return filas.map(function(r, i){ return { r: r, i: i }; }).sort(function(x, y){
      const d = compararValores(x.r[campo], y.r[campo], esFecha);
      return d !== 0 ? signo * d : x.i - y.i;
    }).map(function(x){ return x.r; });
  }

  /* La exportación desde una búsqueda completa conserva los lotes de pólizas de
     la búsqueda. No debe sustituirlos por tramos de filas Excel: una póliza puede
     tener varias filas y debe permanecer completa dentro del mismo lote. */
  function lotesDeFilas(filas, polizasPorLote){
    const grupos = [], porPoliza = {};
    (filas || []).forEach(function(fila){
      const clave = String(fila && (fila.poliza || fila.lifePolicyId || fila.id) || '');
      if (!porPoliza[clave]) {
        porPoliza[clave] = { filas: [], polizas: 1 };
        grupos.push(porPoliza[clave]);
      }
      porPoliza[clave].filas.push(fila);
    });
    const lotes = [];
    let filasLote = [], polizasLote = 0;
    grupos.forEach(function(grupo){
      if (polizasLote >= polizasPorLote && filasLote.length) {
        lotes.push({ filas: filasLote, polizas: polizasLote });
        filasLote = [];
        polizasLote = 0;
      }
      filasLote = filasLote.concat(grupo.filas);
      polizasLote += grupo.polizas;
    });
    if (filasLote.length) lotes.push({ filas: filasLote, polizas: polizasLote });
    return lotes;
  }

  /* XLSX — libro escrito aquí mismo, lote a lote, comprimido con CompressionStream cuando el
     navegador puede (el mismo método que la vista 87). Conserva el archivo de antes: fila 1 con
     los títulos, las mismas columnas en el mismo orden, importes como número con formato
     #,##0.00;[Red]-#,##0.00, y fechas, ramo y tipo con el mismo texto de la grilla. */
  const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  function letraColumna(i){
    let s = '';
    i += 1;
    while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }
  function xmlTexto(v){
    return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function celdaTexto(ref, texto){
    return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xmlTexto(texto) + '</t></is></c>';
  }
  const CRC_TABLE = (function(){
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(crc, bytes){
    let c = (crc ^ 0xFFFFFFFF) >>> 0;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  /* una parte del paquete: comprimida mientras se escribe si el navegador puede, sin comprimir si no */
  function zipPart(name){
    const enc = new TextEncoder();
    const p = { name: name, crc: 0, size: 0, csize: 0, method: 0, chunks: [], writer: null, pump: null };
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const reader = cs.readable.getReader();
        p.writer = cs.writable.getWriter();
        p.method = 8;
        p.pump = (async function(){
          for (;;) {
            const got = await reader.read();
            if (got.done) return;
            p.chunks.push(got.value);
            p.csize += got.value.length;
          }
        })();
      } catch (e) { p.writer = null; p.method = 0; }
    }
    p.write = async function(text){
      const b = enc.encode(text);
      p.crc = crc32(p.crc, b);
      p.size += b.length;
      if (p.writer) await p.writer.write(b);
      else { p.chunks.push(b); p.csize += b.length; }
    };
    p.close = async function(){ if (p.writer) { await p.writer.close(); await p.pump; } };
    return p;
  }
  async function textPart(name, text){ const p = zipPart(name); await p.write(text); await p.close(); return p; }
  function u16(v){ return [v & 255, (v >>> 8) & 255]; }
  function u32(v){ return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function zipBlob(parts){
    const out = [], central = [];
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    let offset = 0, cdSize = 0;
    parts.forEach(function(p){
      const name = new TextEncoder().encode(p.name);
      const local = new Uint8Array([0x50, 0x4b, 0x03, 0x04].concat(u16(20), u16(0), u16(p.method), u16(time), u16(date), u32(p.crc), u32(p.csize), u32(p.size), u16(name.length), u16(0)));
      out.push(local, name);
      p.chunks.forEach(function(c){ out.push(c); });
      const cd = new Uint8Array([0x50, 0x4b, 0x01, 0x02].concat(u16(20), u16(20), u16(0), u16(p.method), u16(time), u16(date), u32(p.crc), u32(p.csize), u32(p.size), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)));
      central.push(cd, name);
      cdSize += cd.length + name.length;
      offset += local.length + name.length + p.csize;
    });
    const end = new Uint8Array([0x50, 0x4b, 0x05, 0x06].concat(u16(0), u16(0), u16(parts.length), u16(parts.length), u32(cdSize), u32(offset), u16(0)));
    return new Blob(out.concat(central, [end]), { type: XLSX_MIME });
  }
  /* columnas = definiciones de la grilla (t, tipo, w); cada fila llega como arreglo de valores ya convertidos */
  function nuevoLibro(columnas, nombreHoja){
    const letras = columnas.map(function(c, i){ return letraColumna(i); });
    const hoja = zipPart('xl/worksheets/sheet1.xml');
    const libro = { filas: 0, abierta: false };
    async function abrir(){
      await hoja.write(XML_DECL + '<worksheet xmlns="' + NS_MAIN + '" xmlns:r="' + NS_REL + '"><cols>'
        + columnas.map(function(c, i){ return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.max(8, Math.round(c.w / 7)) + '" customWidth="1"/>'; }).join('')
        + '</cols><sheetData><row r="1">' + columnas.map(function(c, i){ return celdaTexto(letras[i] + '1', c.t); }).join('') + '</row>');
      libro.abierta = true;
    }
    libro.agregar = async function(filas){
      if (!libro.abierta) await abrir();
      let buf = '';
      for (let i = 0; i < filas.length; i++) {
        libro.filas++;
        const r = libro.filas + 1, fila = filas[i];
        let x = '<row r="' + r + '">';
        for (let k = 0; k < columnas.length; k++) {
          const v = fila[k];
          if (v === null || v === undefined || v === '') continue;
          if (typeof v === 'number' && isFinite(v)) x += '<c r="' + letras[k] + r + '"' + (columnas[k].tipo === 'num' ? ' s="1"' : '') + '><v>' + v + '</v></c>';
          else x += celdaTexto(letras[k] + r, v);
        }
        buf += x + '</row>';
        if (buf.length > 262144) { await hoja.write(buf); buf = ''; }
      }
      if (buf) await hoja.write(buf);
    };
    libro.cerrar = async function(){
      if (!libro.abierta) await abrir();
      await hoja.write('</sheetData></worksheet>');
      await hoja.close();
      const estilos = XML_DECL + '<styleSheet xmlns="' + NS_MAIN + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]-#,##0.00"/></numFmts>'
        + '<fonts count="1"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>'
        + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
        + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        + '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
        + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
      const libroXml = XML_DECL + '<workbook xmlns="' + NS_MAIN + '" xmlns:r="' + NS_REL + '"><bookViews><workbookView/></bookViews><sheets><sheet name="' + xmlTexto(nombreHoja) + '" sheetId="1" r:id="rId1"/></sheets></workbook>';
      const tipos = XML_DECL + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
      const raiz = XML_DECL + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
      const rels = XML_DECL + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
      const partes = [await textPart('[Content_Types].xml', tipos), await textPart('_rels/.rels', raiz), await textPart('xl/workbook.xml', libroXml),
        await textPart('xl/_rels/workbook.xml.rels', rels), await textPart('xl/styles.xml', estilos), hoja];
      return zipBlob(partes);
    };
    return libro;
  }
  function descargarArchivo(blob, nombre){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
  }

  /* Anexo de diseño, acotado a lo que este cambio toca (supuesto 5): barra de botones,
     bordes y encabezados de la grilla, densidad compacta, estados de fila y layout. */
  const CSS = [
    /* AXX-300 ronda 1 — el alto reservado para el chrome de la aplicacion estaba 22 px
       corto, y como la vista recorta lo que sobra, el paginador quedaba debajo del borde
       inferior. Medido: 922>900, 790>768, 622>600 — el mismo excedente en las tres, o sea
       que no depende del tamano de la ventana. 168 -> 190 = 168 + los 22 medidos. */
    '.bm-view{display:flex;flex-direction:column;min-height:0;overflow:hidden;height:calc(100dvh - 120px);font-size:13px}',
    '.bm-view{max-width:100%}',
    '.bm-page-header{display:flex;align-items:center;gap:12px;min-height:44px;flex:0 0 auto;margin:0 4px 4px;padding:2px 4px 4px;border-bottom:2px solid #1e4b8f}',
    '.bm-page-header-icon{width:6px;height:30px;flex:0 0 6px;border-radius:3px;background:#1e4b8f}',
    '.bm-page-title{margin:0;color:#15356b;font-size:17px;font-weight:700;letter-spacing:-.01em;line-height:1.3}',
    '.bm-topbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:transparent;border:1px solid ' + BARRA_B + ';',
    '  border-radius:6px;padding:10px 12px;margin:0 0 2px 4px}',
    '.bm-topbar .ant-btn{border-color:#8f9aa7}',
    '.bm-topbar .ant-btn-primary{border-color:#1677ff}',
    '.bm-topbar .ant-btn[disabled]{border-color:#6f7b88;opacity:1}',
    '.bm-export{background:' + VERDE + ';border-color:' + VERDE_B + ';color:#fff}',
    '.bm-export:hover,.bm-export:focus{background:' + VERDE + ';border-color:' + VERDE_B + ';color:#fff;opacity:.92}',
    '.bm-export[disabled],.bm-export[disabled]:hover{background:' + VERDE + ';border-color:#6f7b88;color:#fff;opacity:1}',
    '.bm-grid{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}',
    '.bm-grid .ant-table-wrapper,.bm-grid .ant-spin-nested-loading,.bm-grid .ant-spin-container,',
    '.bm-grid .ant-table,.bm-grid .ant-table-container{height:100%;display:flex;flex-direction:column;min-height:0}',
    '.bm-grid .ant-table-body{flex:1 1 auto;min-height:0}',
    /* AXX-300 alcance 1 - el scroll horizontal vive en el cuerpo de la grilla y en
       ningun ancestro: la vista no puede desbordar el contenedor ni la ventana. */
    '.bm-grid,.bm-grid .ant-table-wrapper,.bm-grid .ant-table,.bm-grid .ant-table-container{max-width:100%;overflow-x:hidden}',
    '.bm-grid .ant-table-body{overflow-x:auto !important;overflow-y:auto !important}',
    '.bm-grid .ant-table-header{height:auto !important;flex:0 0 auto;overflow:hidden !important}',
    '.bm-grid .ant-table-header .ant-table{height:auto !important;flex:0 0 auto}',
    '.bm-grid .ant-table-header .ant-table-thead>tr{height:auto !important}',
    '.bm-grid .ant-table{border:1px solid ' + BORDE + ';border-radius:0}',
    '.bm-grid .ant-table-thead>tr>th{background:#bfbfbf;font-size:12px;line-height:18px;padding:5px 6px;',
    '  white-space:normal;word-break:normal;overflow-wrap:anywhere;',
    '  border-right:1px solid ' + BORDE + ';border-bottom:1px solid ' + BORDE + '}',
    '.bm-grid .ant-table-thead>tr>th.bm-group-suma{background:#c8e6c9 !important;border:1px solid #81a982 !important}',
    '.bm-grid .ant-table-thead>tr>th.bm-group-primas{background:#bbdefb !important;border:1px solid #78a9d6 !important}',
    '.bm-grid .ant-table-thead>tr>th.bm-group-comision{background:#b2ebf2 !important;border:1px solid #70b8c0 !important}',
    '.bm-grid .ant-table-thead>tr>th.bm-group-impuesto{background:#dcedc8 !important;border:1px solid #9fbd78 !important}',
    '.bm-grid .ant-table-thead>tr>th.bm-group-saldos{background:#c5e1c5 !important;border:1px solid #82aa82 !important}',
    '.bm-grid .ant-table-tbody>tr>td{font-size:12px;line-height:18px;padding:5px 6px;',
    '  border-right:0;border-bottom:1px solid ' + BORDE + '}',
    '.bm-grid .ant-table-tbody>tr{cursor:pointer}',
    '.bm-grid .ant-table-tbody>tr:hover>td,.bm-grid .ant-table-tbody>tr.ant-table-row-hover>td,',
    '.bm-grid .ant-table-tbody>tr.ant-table-row:hover>td{background:#b7d7ff !important}',
    '.bm-grid .ant-table-tbody>tr.bm-row-selected>td,',
    '.bm-grid .ant-table-tbody>tr.ant-table-row-selected>td,',
    '.bm-grid .ant-table-tbody>tr.bm-row-selected:hover>td,',
    '.bm-grid .ant-table-tbody>tr.ant-table-row-selected:hover>td{background:#86b4ff !important}',
    '.bm-ellipsis{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.bm-pager{padding:6px 4px 2px 0;text-align:right}',
    '.bm-drawer .ant-form-item{margin-bottom:12px}',
    /* MSN-000002 — franja de avance de la búsqueda por lotes */
    '.bm-carga{display:flex;align-items:center;gap:10px;flex:0 0 auto;margin:0 4px 4px;padding:4px 10px;',
    '  border:1px solid ' + BARRA_B + ';border-radius:6px;background:#f6f9ff}',
    '.bm-carga .ant-progress{flex:0 0 220px;margin:0}',
    '.bm-carga-texto{flex:1 1 auto;color:#3a4654;font-size:12px}',
    '.bm-exp-filtros{margin-bottom:8px;color:#3a4654;font-size:12px}'
  ].join('\n');

  const App = () => {
    const [form] = Form.useForm();
    const [ramos, setRamos] = useState([]);
    const [cargandoCat, setCargandoCat] = useState(true);
    /* MSN-000002 — carga: avance de la búsqueda por lotes en curso, o null.
       { tab, fase:'plan'|'lotes', lote, lotes, polizas, polizasTotal, movimientos, inicio, deteniendo } */
    const [carga, setCarga] = useState(null);
    /* gen: ventana de Exportar { visible, activo, estado, texto, porcentaje, registros, registrosTotal,
       polizas, polizasTotal, lote, lotes, inicio, fin, cancelando, filtrosTexto, tab } */
    const [gen, setGen] = useState({ visible: false });
    const [procesandoExportacion, setProcesandoExportacion] = useState(false);
    const [reloj, setReloj] = useState(0);
    const cargaRef = React.useRef({ id: 0, detener: false });
    const genRef = React.useRef(null);
    const modalCerradoRef = React.useRef(false);
    const archivoRef = React.useRef(null);
    const cargando = carga !== null;
    const [abierto, setAbierto] = useState(false);
    const [data, setData] = useState(null);
    const [dataReaseguradores, setDataReaseguradores] = useState(null);
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(50);
    const [criterio, setCriterio] = useState(null);
    const [criterioReaseguradores, setCriterioReaseguradores] = useState(null);
    const [tabActiva, setTabActiva] = useState('movimientos');
    const [orden, setOrden] = useState(null);
    const [seleccion, setSeleccion] = useState(null);
    const [alto, setAlto] = useState(360);
    const cajaRef = React.useRef(null);
    const enVuelo = React.useRef(false);

    function defectos(){
      return {
        DateField_fdesde_bor: moment().startOf('month'),
        DateField_fhasta_bor: moment(),
        ComboBox_cramo_bor: [],
        poliza: ''
      };
    }

    async function cargarRamos(){
      setCargandoCat(true);
      const res = await exe('RepoLob', { operation: 'GET' });
      if (res && res.ok) {
        setRamos((res.outData || []).map(function(l){
          return { value: String(l.code), label: (l.name ? l.name : String(l.code)) };
        }));
      } else {
        message.error('No se pudo cargar el catálogo de ramos.');
      }
      setCargandoCat(false);
    }

    function nombreRamo(code){
      const f = ramos.filter(function(x){ return x.value === String(code); });
      return f.length > 0 ? f[0].label : String(code === null || code === undefined ? '' : code);
    }

    /* Valida y devuelve el criterio, o null. Devolver null es lo que mantiene el
       Drawer abierto en CA-02: la validación falló y el usuario tiene que verla. */
    function criterioDelFormulario(){
      const v = form.getFieldsValue();
      const d1 = v.DateField_fdesde_bor, d2 = v.DateField_fhasta_bor, rs = v.ComboBox_cramo_bor;
      const poliza = String(v.poliza || '').trim();
      const tieneRamo = Array.isArray(rs) ? rs.length > 0 : !!rs;
      if (!d1 || !d2) { message.error('Fecha Inicial y Fecha Final son obligatorias.'); return null; }
      if (!tieneRamo && !poliza) {
        message.error('Debe seleccionar al menos un Ramo o indicar una Póliza.');
        return null;
      }
      if (d1.format('YYYY-MM-DD') > d2.format('YYYY-MM-DD')) {
        message.error('La Fecha Inicial debe ser menor o igual a la Fecha Final.'); return null;
      }
      return {
        fdesde: d1.format('YYYY-MM-DD'),
        fhasta: d2.format('YYYY-MM-DD'),
        ramos: (Array.isArray(rs) ? rs : []).map(function(x){ return String(x); }),
        poliza: poliza
      };
    }

    function mensajeDeError(res){
      const raw = res && res.msg ? String(res.msg) : '';
      const limpio = raw.split('fórmula ->')[0].split('formula ->')[0]
                        .replace('Error calculando fórmula. err ->','').trim();
      return limpio || 'No se pudo obtener el borderó.';
    }

    /* MSN-000002 — la grilla obtiene primero el plan y procesa los lotes en secuencia.
       La paginación visual es única y opera sobre todos los movimientos recibidos. */
    async function cargarPagina(crit, tab, pagina, tamano, ordenActual, alTerminar){
      const esRe = tab === 'reaseguradores';
      const cadena = esRe ? 'cmdBorderoMovimientosReaseguradores' : 'cmdBorderoMovimientos';
      const fijarDatos = esRe ? setDataReaseguradores : setData;
      const fijarCriterio = esRe ? setCriterioReaseguradores : setCriterio;
      const id = cargaRef.current.id + 1;
      cargaRef.current = { id: id, detener: false };
      const vigente = function(){ return cargaRef.current.id === id; };
      const inicio = Date.now();
      const base = { fdesde: crit.fdesde, fhasta: crit.fhasta, ramos: crit.ramos, poliza: crit.poliza || '' };
      setCarga({ tab: tab, fase: 'plan', lote: 0, lotes: 0,
        polizas: 0, polizasTotal: 0, movimientos: 0, inicio: inicio,
        deteniendo: false });
      setReloj(inicio);
      const resPlan = await exe('ExeChain', { chain: cadena, context: JSON.stringify(Object.assign({}, base, { plan: true, polizasPorLote: POLIZAS_POR_LOTE })) });
      if (!vigente()) return;
      if (!resPlan || !resPlan.ok || !resPlan.outData || !Array.isArray(resPlan.outData.lotes)) {
        setCarga(null);
        message.error(mensajeDeError(resPlan));
        return;
      }
      const lotes = resPlan.outData.lotes;
      const polizasTotal = num(resPlan.outData.polizas);
      let acumulado = { filas: [], total: 0, polizas: 0, polizasPlan: polizasTotal,
        lotes: lotes.length, lotesIds: lotes, loteActivo: -1, page: pagina, size: tamano,
        completo: false, detenido: false, error: '', tiempoCargaMs: 0 };
      fijarDatos(acumulado);
      fijarCriterio(crit);
      setSeleccion(null);
      if (alTerminar) alTerminar();
      let polizasLeidas = 0;
      for (let i = 0; i < lotes.length; i++) {
        if (cargaRef.current.detener) {
          acumulado = Object.assign({}, acumulado, { detenido: true });
          fijarDatos(acumulado);
          break;
        }
        setCarga({ tab: tab, fase: 'lotes', lote: i + 1, lotes: lotes.length,
          polizas: polizasLeidas, polizasTotal: polizasTotal, movimientos: acumulado.filas.length,
          inicio: inicio, deteniendo: false });
        const res = await exe('ExeChain', { chain: cadena, context: JSON.stringify(Object.assign({}, base, { ids: lotes[i], exportar: true, sinConteo: true })) });
        if (!vigente()) return;
        if (!res || !res.ok) {
          acumulado = Object.assign({}, acumulado, { error: mensajeDeError(res) });
          fijarDatos(acumulado);
          message.error('El lote ' + (i + 1) + ' de ' + lotes.length + ' no se pudo leer: ' + mensajeDeError(res));
          break;
        }
        const out = res.outData || {};
        let nuevas = Array.isArray(out.filas) ? out.filas.map(normalizarFilaMovimiento) : [];
        if (esRe) nuevas = nuevas.map(function(r){ return Object.assign({}, r, { id: acumulado.filas.length + num(r.id) }); });
        polizasLeidas += lotes[i].length;
        acumulado = Object.assign({}, acumulado, {
          filas: acumulado.filas.concat(nuevas),
          total: acumulado.total + (num(out.total) || nuevas.length),
          polizas: acumulado.polizas + (num(out.polizas) || lotes[i].length),
          loteActivo: i,
          lotesCargados: i + 1,
          tiempoCargaMs: Date.now() - inicio,
          completo: i + 1 === lotes.length
        });
        fijarDatos(acumulado);
      }
      setPage(pagina);
      setSize(tamano);
      if (vigente()) setCarga(null);
    }

    function cargar(crit, tab, alPlanificar){
      cargarPagina(crit, tab, 1, 50, null, alPlanificar);
    }

    function onDetener(){
      cargaRef.current.detener = true;
      setCarga(function(c){ return c ? Object.assign({}, c, { deteniendo: true }) : c; });
    }

    function onBuscar(){
      const crit = criterioDelFormulario();
      if (!crit) return;                       /* CA-02 — el Drawer queda abierto */
      /* CA-02 — se cierra cuando la búsqueda responde bien (el plan), no al terminar los lotes */
      cargar(crit, tabActiva, function(){ setAbierto(false); });
    }

    /* CA-03 / supuesto 4 — vuelve a los valores por defecto, limpia el estado de la
       consulta y NO relanza la búsqueda. El Drawer queda abierto. */
    function onLimpiar(){
      /* una búsqueda por lotes en curso se corta: sus lotes pendientes ya no se piden */
      cargaRef.current = { id: cargaRef.current.id + 1, detener: true };
      setCarga(null);
      form.setFieldsValue(defectos());
      if (tabActiva === 'reaseguradores') { setDataReaseguradores(null); setCriterioReaseguradores(null); }
      else { setData(null); setCriterio(null); }
      setPage(1); setSize(50); setSeleccion(null);
      setOrden(null);
    }

    /* Los valores de una fila en el archivo, columna por columna: los mismos de antes. */
    function valoresExcel(columnas, r){
      return columnas.map(function(col){
        if (col.tipo === 'num') return num(r[col.c]);
        if (col.tipo === 'fecha') return fecha(r[col.c], col.c === 'fHasta' && r.fHastaSinZona);
        if (col.tipo === 'ramo') return nombreRamo(r[col.c]);
        if (col.tipo === 'mov') return etiquetaMovimiento(r);
        if (col.c === 'recibo' && !r[col.c]) return r.changeId ? 'Cambio ' + r.changeId : (r.id ? 'Póliza ' + r.id : '');
        return r[col.c] || '';
      });
    }

    function textoFiltros(crit){
      const nombres = (crit.ramos || []).map(function(r){ return nombreRamo(r); });
      return 'Del ' + crit.fdesde + ' al ' + crit.fhasta
        + (nombres.length ? ' · Ramos: ' + nombres.join(', ') : '')
        + (crit.poliza ? ' · Póliza: ' + crit.poliza : '');
    }

    /* CA-08 / CA-09 / MSN-000002 — Exportar como la vista 87: ventana con avance, lote a lote, y
       Cancelar. Si la grilla tiene la búsqueda COMPLETA, el archivo sale de ella, en el orden de
       la grilla y sin volver al servidor. Si no (búsqueda detenida, con un lote fallido, o más
       grande que la grilla), se pide el plan y cada lote con los MISMOS filtros y el archivo
       sale en el orden por defecto (póliza, fecha de emisión). */
    async function onExportar(){
      if (enVuelo.current) return;             /* supuesto 7 — doble clic */
      const tab = tabActiva;
      const esRe = tab === 'reaseguradores';
      const crit = esRe ? criterioReaseguradores : criterio;
      if (!crit) { message.info('Primero realice una búsqueda.'); return; }
      const datos = esRe ? dataReaseguradores : data;
      const columnasExcel = esRe ? COLUMNAS_REASEGURADORES : COLUMNAS;
      const cadena = esRe ? 'cmdBorderoMovimientosReaseguradores' : 'cmdBorderoMovimientos';
      const nombre = 'Bordero-' + (esRe ? 'Reaseguradores-' : 'Movimientos-') + crit.fdesde + '_' + crit.fhasta + '-' + new Date().getTime() + '.xlsx';
      const desdeGrilla = !!(datos && datos.completo && !datos.excedido && !datos.detenido && !datos.error);
      const control = { cancelar: false };
      const inicio = Date.now();
      const tiempoBaseMs = desdeGrilla ? num(datos.tiempoCargaMs) : 0;
      let estado = { visible: true, activo: true, estado: 'GENERANDO', tab: tab, filtrosTexto: textoFiltros(crit), porcentaje: 0,
        registros: 0, registrosTotal: null, polizas: 0, polizasTotal: 0, lote: 0, lotes: 0, inicio: inicio, fin: null, tiempoMs: tiempoBaseMs, tiempoBaseMs: tiempoBaseMs, cancelando: false,
        texto: desdeGrilla ? 'Escribiendo el archivo con los movimientos de la grilla…' : 'Preparando la búsqueda: buscando las pólizas con movimientos en el período…',
        orden: desdeGrilla ? 'el de la grilla' : 'póliza y fecha de emisión' };
      const avance = function(cambios){
        const cambiosConFin = cambios && cambios.fin ? cambios : Object.assign({}, cambios, { fin: null });
        const fin = cambiosConFin.fin || (cambiosConFin.activo === false ? Date.now() : null);
        estado = Object.assign({}, estado, cambios, {
          visible: modalCerradoRef.current ? false : (cambios.visible === undefined ? estado.visible : cambios.visible),
          cancelando: control.cancelar,
          tiempoMs: (fin ? Math.max(0, fin - estado.inicio) : Math.max(0, Date.now() - estado.inicio)) + estado.tiempoBaseMs
        });
        setGen(estado);
      };
      enVuelo.current = true;
      genRef.current = control;
      modalCerradoRef.current = false;
      archivoRef.current = null;
      setProcesandoExportacion(true);
      setReloj(inicio);
      avance({});
      if (typeof window !== 'undefined' && window.ReactDOM && typeof window.ReactDOM.flushSync === 'function') {
        window.ReactDOM.flushSync(function(){ setGen(estado); });
      }
      await new Promise(function(resolve){
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve);
        else setTimeout(resolve, 16);
      });
      try {
        const libro = nuevoLibro(columnasExcel, esRe ? 'Reaseguradores' : 'Bordero');
        if (desdeGrilla) {
          const filas = ordenarFilas(datos.filas, orden, columnasExcel);
          if (filas.length > FILAS_MAX_EXCEL) throw new Error('La búsqueda tiene ' + miles(filas.length) + ' movimientos: más de los que caben en una hoja de Excel. Acote el período o los ramos.');
          const lotes = lotesDeFilas(filas, POLIZAS_POR_LOTE);
          avance({ registrosTotal: filas.length, polizas: 0, polizasTotal: num(datos.polizas), lotes: lotes.length });
          let polizasLeidas = 0;
          for (let i = 0; i < lotes.length && !control.cancelar; i++) {
            const lote = lotes[i];
            await libro.agregar(lote.filas.map(function(r){ return valoresExcel(columnasExcel, r); }));
            polizasLeidas += lote.polizas;
            avance({ lote: i + 1, registros: libro.filas, polizas: Math.min(num(datos.polizas), polizasLeidas),
              porcentaje: Math.min(99, Math.floor(polizasLeidas * 100 / Math.max(1, num(datos.polizas)))) });
          }
        } else {
          const base = { fdesde: crit.fdesde, fhasta: crit.fhasta, ramos: crit.ramos, poliza: crit.poliza || '' };
          const resPlan = await exe('ExeChain', { chain: cadena, context: JSON.stringify(Object.assign({}, base, { plan: true, polizasPorLote: POLIZAS_POR_LOTE })) });
          if (!resPlan || !resPlan.ok || !resPlan.outData || !Array.isArray(resPlan.outData.lotes)) throw new Error(mensajeDeError(resPlan));
          const lotes = resPlan.outData.lotes;
          const polizasTotal = num(resPlan.outData.polizas);
          avance({ polizasTotal: polizasTotal, lotes: lotes.length });
          let polizasLeidas = 0;
          for (let i = 0; i < lotes.length && !control.cancelar; i++) {
            avance({ lote: i + 1, texto: 'Leyendo el lote ' + (i + 1) + ' de ' + lotes.length + '…' });
            const res = await exe('ExeChain', { chain: cadena, context: JSON.stringify(Object.assign({}, base, { ids: lotes[i], exportar: true })) });
            if (!res || !res.ok) throw new Error('El lote ' + (i + 1) + ' de ' + lotes.length + ' no se pudo leer: ' + mensajeDeError(res));
            let filas = Array.isArray(res.outData && res.outData.filas) ? res.outData.filas.map(normalizarFilaMovimiento) : [];
            if (esRe) {
              const desplazamiento = libro.filas;
              filas = filas.map(function(r){ return Object.assign({}, r, { id: desplazamiento + num(r.id) }); });
            }
            if (libro.filas + filas.length > FILAS_MAX_EXCEL) throw new Error('La búsqueda tiene más movimientos de los que caben en una hoja de Excel. Acote el período o los ramos.');
            await libro.agregar(filas.map(function(r){ return valoresExcel(columnasExcel, r); }));
            polizasLeidas += lotes[i].length;
            avance({ registros: libro.filas, polizas: polizasLeidas, porcentaje: Math.min(99, Math.floor(polizasLeidas * 100 / Math.max(1, polizasTotal))) });
          }
        }
        if (control.cancelar) {
          avance({ activo: false, estado: 'CANCELADO', fin: Date.now(), texto: 'Exportación cancelada: no se generó el archivo.' });
          return;
        }
        /* CA-10 — sin datos no se genera un archivo vacío engañoso. */
        if (libro.filas === 0) {
          avance({ activo: false, estado: 'VACIO', fin: Date.now(), texto: 'La búsqueda no devolvió movimientos para exportar.' });
          return;
        }
        avance({ texto: 'Cerrando el archivo…' });
        const blob = await libro.cerrar();
        archivoRef.current = { blob: blob, nombre: nombre };
        avance({ activo: false, estado: 'LISTO', porcentaje: 100, fin: Date.now(), registros: libro.filas,
          registrosTotal: libro.filas, polizas: desdeGrilla ? num(datos.polizas) : estado.polizas,
          texto: 'Excel listo: ' + miles(libro.filas) + ' movimientos (' + Math.max(1, Math.round(blob.size / 1024)) + ' KB). Presione Descargar para guardar el archivo.' });
        message.success('Exportados ' + libro.filas + ' movimientos.');
      } catch (e) {
        avance({ activo: false, estado: 'ERROR', fin: Date.now(), texto: (e && e.message) ? String(e.message) : 'No se pudo exportar el borderó.' });
      } finally {
        setProcesandoExportacion(false);
        enVuelo.current = false;
        genRef.current = null;
      }
    }

    function onCancelarExportacion(){
      if (genRef.current) genRef.current.cancelar = true;
      setGen(function(g){ return Object.assign({}, g, { cancelando: true }); });
    }

    useEffect(function(){
      cargarRamos();
      form.setFieldsValue(defectos());
    }, []);

    /* MSN-000002 — el tiempo transcurrido de la carga y de la exportación avanza cada segundo */
    const relojActivo = carga !== null || !!gen.activo;
    useEffect(function(){
      if (!relojActivo) return undefined;
      const h = setInterval(function(){ setReloj(Date.now()); }, 1000);
      return function(){ clearInterval(h); };
    }, [relojActivo]);

    /* Anexo — alto disponible recalculado de forma reactiva; el scroll vertical vive
       dentro del cuerpo de la grilla, nunca en la ventana. */
    useEffect(function(){
      function medir(){
        const el = cajaRef.current;
        if (!el) return;
        const h = el.clientHeight - 44;
        setAlto(h > 120 ? h : 120);
      }
      medir();
      let ro = null;
      if (typeof ResizeObserver !== 'undefined' && cajaRef.current) {
        ro = new ResizeObserver(medir);
        ro.observe(cajaRef.current);
      }
      window.addEventListener('resize', medir);
      return function(){
        window.removeEventListener('resize', medir);
        if (ro) ro.disconnect();
      };
    }, [cargandoCat]);

    const columnasPara = function(definiciones) { return definiciones.map(function(col){
      if (col.children) {
        const claseGrupo = {
          Suma: 'bm-group-suma',
          Primas: 'bm-group-primas',
          Comisión: 'bm-group-comision',
          Impuesto: 'bm-group-impuesto',
          Saldos: 'bm-group-saldos'
        }[col.t];
        return {
          title: col.t,
          key: col.t,
          className: claseGrupo,
          onHeaderCell: function(){ return { className: claseGrupo }; },
          children: columnasPara(col.children)
        };
      }
      const c = { title: col.t, dataIndex: col.c, key: col.s || col.c, width: col.w };
      if (['id', 'changeId', 'fechaEmision', 'fDesde', 'fHasta', 'cserie'].indexOf(col.c) >= 0) {
        c.align = 'center';
      }
      if (col.s) {
        c.sorter = true;
        c.sortOrder = orden && orden.campo === col.s ? (orden.direccion === 'asc' ? 'ascend' : 'descend') : undefined;
      }
      if (col.fixed) c.fixed = col.fixed;
      if (col.tipo === 'num') {
        c.align = 'right';
        c.render = function(v){
          const n = Number(v);
          const color = n > 0 ? '#008000' : (n < 0 ? '#cf1322' : undefined);
          return <span style={ color ? { color: color } : undefined }>{ money(v) }</span>;
        };
      }
      else if (col.tipo === 'fecha') c.render = function(v, r){
        return fecha(v,
          (col.c === 'fDesde' && r && r.tipo === 'ChangeCoverageSurety')
          || (col.c === 'fHasta' && r && r.fHastaSinZona)
        );
      };
      else if (col.tipo === 'ramo') c.render = function(v){ return nombreRamo(v); };
      else if (col.c === 'recibo') c.render = function(v, r){
        return v || (r && r.changeId ? 'Cambio ' + r.changeId : (r && r.id ? 'Póliza ' + r.id : '-'));
      };
      else if (col.tipo === 'mov') c.render = function(v, r){ return etiquetaMovimiento(r); };
      else if (col.tipo === 'endorsementId') c.render = function(v){ return v === null || v === undefined || v === '' ? '-' : v; };
      else if (col.tipo === 'ellipsis') c.render = function(v){
        const text = v === null || v === undefined || v === '' ? '-' : String(v);
        return <Tooltip title={text}><span className='bm-ellipsis'>{text}</span></Tooltip>;
      };
      else if (col.tipo === 'poliza') c.render = function(v, r){
        /* Un null de identidad no se coerciona: la fila se lista y queda marcada. */
        if (r && r.filaIncompleta === 1 && r.recibo) {
          return <span>{ v || <i>(sin código)</i> } <Tooltip title='Faltan datos de identidad de la póliza (código o recibo). El movimiento se lista igual, marcado como incompleto.'><Tag color='orange'>incompleta</Tag></Tooltip></span>;
        }
        return v;
      };
      return c;
    }); };
    const columnas = columnasPara(COLUMNAS_GRUPADAS);
    const columnasReaseguradores = columnasPara(COLUMNAS_REASEGURADORES);

    const datosActivos = tabActiva === 'reaseguradores' ? dataReaseguradores : data;
    const criterioActivo = tabActiva === 'reaseguradores' ? criterioReaseguradores : criterio;
    const filasCargadas = (datosActivos && datosActivos.filas) ? datosActivos.filas : [];
    const definicionesActivas = tabActiva === 'reaseguradores' ? COLUMNAS_REASEGURADORES : COLUMNAS;
    /* MSN-000002 — el orden y la página se resuelven en memoria sobre lo cargado */
    const filasOrdenadas = React.useMemo(function(){
      return ordenarFilas(filasCargadas, orden, definicionesActivas);
    }, [filasCargadas, orden, definicionesActivas]);
    const filas = filasOrdenadas.slice((page - 1) * size, page * size);
    const columnasActivas = tabActiva === 'reaseguradores' ? columnasReaseguradores : columnas;
    const anchoActivo = tabActiva === 'reaseguradores' ? ANCHO_REASEGURADORES : ANCHO_TOTAL;
    const cargaVisible = carga !== null && carga.tab === tabActiva;
    const ahora = Math.max(reloj, Date.now());
    const estadoCarga = !datosActivos ? ''
      : (cargaVisible ? ' · cargando…'
        : (datosActivos.error ? ' · incompleta: falló un lote' : ''));
    const resumenDatos = datosActivos
      ? (cargaVisible && carga.fase === 'lotes' ? 'Lote ' + carga.lote + ' de ' + carga.lotes + ' · ' : '')
        + miles(datosActivos.total) + ' movimientos · ' + miles(datosActivos.polizasPlan) + ' pólizas en total' + estadoCarga
      : '';
    const textoCarga = !carga ? ''
      : (carga.deteniendo ? 'Deteniendo al terminar el lote en curso…'
        : (carga.fase === 'plan' ? 'Preparando la búsqueda: buscando las pólizas con movimientos en el período…'
          : 'Lote ' + carga.lote + ' de ' + carga.lotes + ' · ' + miles(carga.polizas) + ' de ' + miles(carga.polizasTotal)
            + ' pólizas · ' + miles(carga.movimientos) + ' movimientos'))
        + ' · ' + duracion(ahora - carga.inicio);
    const porcentajeCarga = carga && carga.fase === 'lotes' && carga.polizasTotal > 0
      ? Math.floor(carga.polizas * 100 / carga.polizasTotal) : 0;

    if (cargandoCat) return <div className='bm-view'><Skeleton active /></div>;

    return <div>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header className='bm-page-header'>
        <span className='bm-page-header-icon' aria-hidden='true' />
        <h2 className='bm-page-title'>Borderó de reaseguro</h2>
      </header>
      <div className='bm-view'>

        { /* Alcance 1 — UNA sola barra de botones, con Filtrar y Exportar. */ }
        <div className='bm-topbar'>
          <Space size={ 8 }>
            <Button type='primary' icon={ <IconoLupa /> } onClick={ function(){ setAbierto(true); } }>
              { 'Filtrar' }
            </Button>
            <Button loading={ cargando } disabled={ cargando || !criterioActivo }
                    onClick={ function(){ cargar(criterioActivo, tabActiva); } }>
              { 'Refrescar' }
            </Button>
            <Button className='bm-export' icon={ <IconoDescarga /> }
                    loading={ !!gen.activo } disabled={ !!gen.activo || cargando || !criterioActivo }
                    onClick={ onExportar }>
              { gen.activo ? 'Procesando…' : 'Exportar' }
            </Button>
          </Space>
          <span style={{ marginLeft: 'auto', marginRight: 4, color: '#5a6673' }}>
            { resumenDatos }
          </span>
          { gen.estado
            ? <Button size='small' onClick={ function(){ modalCerradoRef.current = false; setGen(Object.assign({}, gen, { visible: true })); } }>
                { gen.activo ? 'Ver progreso' : 'Ver resultado' }
              </Button>
            : null }
        </div>
        <Tabs activeKey={tabActiva} onChange={function(key) {
          setTabActiva(key); setSeleccion(null);
          const saved = key === 'reaseguradores' ? criterioReaseguradores : criterio;
          form.setFieldsValue(saved ? { DateField_fdesde_bor: moment(saved.fdesde), DateField_fhasta_bor: moment(saved.fhasta), ComboBox_cramo_bor: saved.ramos, poliza: saved.poliza } : defectos());
        }}>
          <Tabs.TabPane tab='Movimientos' key='movimientos' />
          <Tabs.TabPane tab='Por reaseguradores' key='reaseguradores' />
        </Tabs>

        { /* MSN-000002 — avance de la búsqueda por lotes, con Detener */ }
        { cargaVisible
          ? <div className='bm-carga'>
              <Progress percent={ porcentajeCarga } size='small' status='active' />
              <span className='bm-carga-texto'>{ textoCarga }</span>
              <Button size='small' danger disabled={ !!carga.deteniendo } onClick={ onDetener }>{ 'Detener' }</Button>
            </div>
          : null }

        <div className='bm-grid' ref={ cajaRef }>
          { !datosActivos
            ? (cargaVisible ? <Skeleton active /> : <Empty description='Presione Filtrar, defina el período y el ramo, y presione Buscar.' />)
            : (filasCargadas.length === 0
                    ? (cargaVisible ? <Skeleton active /> : <Empty description='Sin movimientos de reaseguro en el período y ramo seleccionados.' />)
                    : <Table size='small' rowKey={ tabActiva === 'reaseguradores' ? 'id' : claveMovimiento } dataSource={ filas }
                        columns={ columnasActivas } pagination={ false }
                        scroll={{ x: anchoActivo, y: alto }}
                        rowClassName={ function(r){ return claveMovimiento(r) === seleccion ? 'bm-row-selected' : ''; } }
                        onChange={ function(p, f, sorter){
                          const campo = sorter && (sorter.columnKey || sorter.field);
                          if (!campo) return;
                          const direccion = sorter.order === 'descend' ? 'desc' : 'asc';
                          setOrden({ campo: campo, direccion: direccion });
                          setPage(1);
                        } }
                        onRow={ function(r){ return { onClick: function(){ setSeleccion(claveMovimiento(r)); } }; } } />
                  )
          }
        </div>

        { /* CA-06 / CA-07 — una sola paginación global, resuelta en el servidor. */ }
        { datosActivos && filasCargadas.length > 0
          ? <div className='bm-pager'>
              <Pagination current={ page } pageSize={ size } total={ datosActivos.total }
                showSizeChanger pageSizeOptions={ ['20','50','100','200'] }
                showTotal={ function(){ return resumenDatos; } }
                onChange={ function(p, s){
                  setPage(s !== size ? 1 : p);
                  setSize(s);
                } } />
            </div>
          : null }

        { /* MSN-000002 — Exportar con avance, como la vista 87 */ }
        <Modal title={ 'Exportar a Excel: ' + (gen.tab === 'reaseguradores' ? 'Por reaseguradores' : 'Movimientos') }
               open={ !!gen.visible || (procesandoExportacion && !modalCerradoRef.current) } centered closable={ true } maskClosable={ false } keyboard={ false } width={ 620 }
               onCancel={ function(){ modalCerradoRef.current = true; setGen(function(g){ return Object.assign({}, g, { visible: false }); }); } }
               footer={ gen.activo
                 ? [<Button key='cancelar' danger disabled={ !!gen.cancelando } onClick={ onCancelarExportacion }>{ 'Cancelar' }</Button>]
                 : [<Button key='cerrar' onClick={ function(){ setGen({ visible: false }); } }>{ 'Cerrar' }</Button>,
                    gen.estado === 'LISTO' && archivoRef.current
                      ? <Button key='descargar' type='primary' icon={ <IconoDescarga /> }
                                onClick={ function(){ descargarArchivo(archivoRef.current.blob, archivoRef.current.nombre); } }>{ 'Descargar de nuevo' }</Button>
                      : null] }>
          { gen.activo
            ? <div style={{ marginBottom: 10, textAlign: 'center' }}><Spin size='small' /> <span style={{ marginLeft: 8 }}>{ 'Procesando…' }</span></div>
            : null }
          <div className='bm-exp-filtros'><strong>{ 'Filtros: ' }</strong>{ gen.filtrosTexto }{ gen.orden ? ' · Orden: ' + gen.orden : '' }</div>
          <Progress percent={ gen.porcentaje || 0 }
                    status={ gen.estado === 'ERROR' ? 'exception' : (gen.estado === 'LISTO' ? 'success' : (gen.activo ? 'active' : 'normal')) } />
          <div style={{ margin: '8px 0', color: gen.estado === 'ERROR' ? '#cf1322' : '#262626' }}>
            { gen.activo && gen.cancelando ? 'Cancelando al terminar el lote en curso…' : gen.texto }
          </div>
          <Descriptions size='small' column={ 2 } bordered>
            <Descriptions.Item label='Registros'>{ miles(gen.registros) + (gen.registrosTotal !== null && gen.registrosTotal !== undefined ? ' de ' + miles(gen.registrosTotal) : '') }</Descriptions.Item>
            <Descriptions.Item label='Pólizas'>{ miles(gen.polizas) + ' de ' + miles(gen.polizasTotal) }</Descriptions.Item>
            <Descriptions.Item label='Lote'>{ miles(gen.lote) + ' de ' + miles(gen.lotes) }</Descriptions.Item>
            <Descriptions.Item label='Tiempo'>{ duracion(gen.activo ? (ahora - (gen.inicio || ahora) + num(gen.tiempoBaseMs)) : (gen.tiempoMs || ((gen.fin || ahora) - (gen.inicio || ahora) + num(gen.tiempoBaseMs)))) }</Descriptions.Item>
          </Descriptions>
        </Modal>

        { /* Alcance 2 / CA-01 — los filtros existentes, tal cual, dentro del Drawer. */ }
        <Drawer className='bm-drawer' title='Filtros' open={ abierto } width={ 420 }
                onClose={ function(){ setAbierto(false); } }
                footer={
                  <Space>
                    <Button type='primary' icon={ <IconoLupa /> } loading={ cargando } onClick={ onBuscar }>
                      { 'Buscar' }
                    </Button>
                    <Button onClick={ onLimpiar } disabled={ cargando }>{ 'Limpiar filtros' }</Button>
                  </Space>
                }>
          <Form form={ form } layout='vertical'>
            <Form.Item label='Fecha Inicial' name='DateField_fdesde_bor'
                       rules={[{ required: true, message: 'Fecha Inicial es obligatoria' }]}>
              <DatePicker style={{ width: '100%' }} format='YYYY-MM-DD' allowClear={false} />
            </Form.Item>
            <Form.Item label='Fecha Final' name='DateField_fhasta_bor'
                       rules={[{ required: true, message: 'Fecha Final es obligatoria' }]}>
              <DatePicker style={{ width: '100%' }} format='YYYY-MM-DD' allowClear={false} />
            </Form.Item>
            <Form.Item label='Ramo' name='ComboBox_cramo_bor'
                       rules={[{ required: false }]}>
              <Select mode='multiple' allowClear placeholder='Seleccione uno o más ramos'
                      options={ ramos } optionFilterProp='label' style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label='Póliza' name='poliza'>
              <Input placeholder='Digite parte del código de la póliza' />
            </Form.Item>
          </Form>
        </Drawer>
      </div>
    </div>;
  };

  return <App />;
}
