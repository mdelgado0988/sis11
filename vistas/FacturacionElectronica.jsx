/**
 * @name FacturacionElectronica
 * @author AIDEN (MSN-000061)
 * @purpose Cargas de facturación electrónica: crear la carga del mes anterior o de un rango de fechas, ejecutarla, seguir su avance, reenviar los documentos con error y exportar los encabezados y el detalle.
 * @version 1.0.0
 * Diseño de la vista CargaMasivaDeEmision. Las cargas son los lotes del import CargaFacturacionElectronica y las crea cmdCargaFacturacionElectronica.
 */
() => {
  const Card = A.Card;
  const Button = A.Button;
  const Space = A.Space;
  const Row = A.Row;
  const Col = A.Col;
  const Table = A.Table;
  const Alert = A.Alert;
  const Drawer = A.Drawer;
  const Modal = A.Modal;
  const Tag = A.Tag;
  const Progress = A.Progress;
  const DatePicker = A.DatePicker;
  const IMPORT = 'CargaFacturacionElectronica';
  const COMMAND = 'cmdCargaFacturacionElectronica';
  const LABELS = {
    DocNumber: 'Número de documento', BranchCod: 'Sucursal', POSCod: 'Punto de venta', DocType: 'Tipo de documento', SystemRef: 'Referencia del sistema',
    DocDate: 'Fecha del documento', CustomerName: 'Cliente', CustomerRUC: 'RUC', CustomerType: 'Tipo de cliente', CustomerAddress: 'Dirección',
    CustomerLocationCod: 'Código de ubicación', Email: 'Correo', AddInfo1: 'Código de cliente', AddInfo2: 'Concepto', AddInfo3: 'Información adicional 3',
    AddInfo4: 'Información adicional 4', AddInfo5: 'Información adicional 5', AddInfo6: 'Información adicional 6', AddInfo7: 'Información adicional 7',
    AddInfo8: 'Información adicional 8', InvoiceNumber: 'Factura de referencia', InvoiceNumberRefDate: 'Fecha de la factura de referencia', Cufe: 'CUFE',
    DoctoPrint: 'Formato de impresión', CompanyLicCod: 'Código de compañía', Amt: 'Total del documento', Type: 'Código de forma de pago', Desc1: 'Forma de pago'
  };
  const DOC_TYPES = { F: 'Factura', C: 'Nota de crédito' };
  const actionPaths = {
    upload: 'M472 656h80V344l104 104 56-56-200-200-200 200 56 56 104-104v312zM160 760h704v80H160z',
    download: 'M472 128h80v384h128L512 704 344 512h128V128zM160 800h704v80H160z',
    play: 'M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm-80 672V288l240 224-240 224z',
    view: 'M942.2 486.2C847.4 286.5 704.1 186 512 186S176.6 286.5 81.8 486.2a60.7 60.7 0 0 0 0 51.6C176.6 737.5 319.9 838 512 838s335.4-100.5 430.2-300.2a60.7 60.7 0 0 0 0-51.6zM512 726c-119.4 0-227.2-65.6-305.3-177C284.8 437.6 392.6 372 512 372s227.2 65.6 305.3 177C739.2 660.4 631.4 726 512 726zm0-304c-69 0-125 56-125 125s56 125 125 125 125-56 125-125-56-125-125-125z',
    detail: 'M832 128H384c-35.3 0-64 28.7-64 64v640c0 35.3 28.7 64 64 64h448c35.3 0 64-28.7 64-64V192c0-35.3-28.7-64-64-64zM400 256h320v64H400v-64zm0 128h224v64H400v-64zm0 128h128v64H400v-64zm360 248H516l-80-80 45-45 35 35 91-91 45 45-91 91h199v45z',
    close: 'M563.8 512l262.5-312.2c4.4-5.2.7-13.3-6.1-13.3H745.5c-4.6 0-9 2-12 5.6L512 451.8 290.5 192.1c-3-3.6-7.4-5.6-12-5.6H203.8c-6.8 0-10.5 8.1-6.1 13.3L460.2 512 197.7 824.2c-4.4 5.2-.7 13.3 6.1 13.3h74.7c4.6 0 9-2 12-5.6L512 572.2l221.5 259.7c3 3.6 7.4 5.6 12 5.6h74.7c6.8 0 10.5-8.1 6.1-13.3L563.8 512z',
    refresh: 'M832 192v224H608l88-88a256 256 0 1 0 72 248h82A336 336 0 1 1 753 271l79-79z',
    calendar: 'M880 184H712v-64a8 8 0 0 0-8-8h-56a8 8 0 0 0-8 8v64H384v-64a8 8 0 0 0-8-8h-56a8 8 0 0 0-8 8v64H144c-17.7 0-32 14.3-32 32v664c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V216c0-17.7-14.3-32-32-32zm-40 656H184V460h656v380zm0-448H184V256h128v48a8 8 0 0 0 8 8h56a8 8 0 0 0 8-8v-48h256v48a8 8 0 0 0 8 8h56a8 8 0 0 0 8-8v-48h128v136z'
  };
  const ActionIcon = (props) => React.createElement('span', { className: 'anticon bulk-issuance-action-icon', 'aria-hidden': true },
    React.createElement('svg', { viewBox: '64 64 896 896', width: '1em', height: '1em', fill: 'currentColor', focusable: false },
      React.createElement('path', { d: actionPaths[props.name] })));
  const [state, setState] = React.useState({
    rows: [], detail: null, detailOpen: false, error: '', notice: '', loading: false, loaded: false, current: 1, total: null, hasNext: false,
    creating: '', rangeOpen: false, range: null, detailLoading: false, detailError: '', exporting: '', selectedBatchId: null, resultsOpen: false
  });
  const mountedRef = React.useRef(true);
  const configRef = React.useRef(null);
  const requestRef = React.useRef(0);
  const createBusyRef = React.useRef(false);
  const detailRequestRef = React.useRef(0);
  const detailRef = React.useRef(null);
  const exportBusyRef = React.useRef(false);
  const xlsxPromiseRef = React.useRef(null);
  const listedBatchesRef = React.useRef([]);
  const selectedBatchRef = React.useRef(null);
  const pageRef = React.useRef(1);
  const executionRef = React.useRef({});
  const pollBusyRef = React.useRef(false);
  const pollTimerRef = React.useRef(null);
  const update = (values) => { if (mountedRef.current) setState((current) => Object.assign({}, current, values)); };
  const responseRows = (result) => {
    if (!result || result.ok === false) throw new Error(result && result.msg || 'No se pudo consultar la información.');
    const rows = Array.isArray(result.outData) ? result.outData : result.outData && result.outData.data;
    if (!Array.isArray(rows)) throw new Error('La respuesta del sistema no tiene el formato esperado.');
    return rows;
  };
  const loadConfig = () => {
    if (configRef.current) return Promise.resolve(configRef.current);
    return Promise.resolve().then(() => exe('RepoImportConfig', { operation: 'GET', filter: "name = '" + IMPORT + "'" })).then((result) => {
      const configs = responseRows(result);
      if (configs.length !== 1) throw new Error('No se encontró el import ' + IMPORT + '. Revise la configuración en Ajustes.');
      const fields = JSON.parse(configs[0].jMappings).map((mapping) => mapping[2]);
      configRef.current = { id: Number(configs[0].id), fields: fields };
      return configRef.current;
    });
  };
  const loadBatches = (page) => {
    if (!mountedRef.current) return Promise.resolve();
    const current = Number.isSafeInteger(page) && page > 0 ? page : 1;
    if (current !== pageRef.current) { closeDetail(); selectedBatchRef.current = null; }
    pageRef.current = current;
    const token = ++requestRef.current;
    const active = () => mountedRef.current && token === requestRef.current;
    update({ loading: true, current: current, error: '' });
    return loadConfig().then((config) => exe('RepoBatch', { operation: 'GET', filter: 'importConfigId = ' + config.id, page: current - 1, size: 10 })).then((result) => {
      if (!active()) return;
      const rows = responseRows(result);
      const source = result.outData;
      const rawTotal = source && !Array.isArray(source) && source.total != null ? source.total : result.total;
      const total = rawTotal != null && rawTotal !== '' && Number(rawTotal) >= (current - 1) * 10 + rows.length ? Number(rawTotal) : null;
      listedBatchesRef.current = rows;
      const selectedId = selectedBatchRef.current && String(selectedBatchRef.current.id);
      selectedBatchRef.current = rows.find((row) => String(row.id) === selectedId) || null;
      update({ rows: rows, loaded: true, total: total, hasNext: total === null ? rows.length === 10 : current * 10 < total,
        selectedBatchId: selectedBatchRef.current ? String(selectedBatchRef.current.id) : null });
    }).catch((error) => {
      if (!active()) return;
      listedBatchesRef.current = [];
      selectedBatchRef.current = null;
      update({ rows: [], loaded: false, selectedBatchId: null, error: error && error.message || 'No se pudieron consultar las cargas.' });
    }).then(() => { if (active()) update({ loading: false }); });
  };
  const closeDetail = () => {
    detailRequestRef.current++;
    detailRef.current = null;
    update({ detailOpen: false, resultsOpen: false, detail: null, detailLoading: false, detailError: '' });
  };
  const selectBatch = (batch) => {
    if (createBusyRef.current || !mountedRef.current) return;
    const selected = listedBatchesRef.current.find((row) => batch && String(row.id) === String(batch.id));
    if (!selected) return;
    closeDetail();
    selectedBatchRef.current = selected;
    update({ selectedBatchId: String(selected.id) });
  };
  // un registro del lote: los campos del documento, su detalle y, si ya se ejecutó, el resultado
  const fetchDetail = (batch) => loadConfig().then((config) => exe('LoadEntity', { entity: 'Batch', fields: 'jData', filter: 'id = ' + Number(batch.id) + ' and importConfigId = ' + config.id, noTracking: true })
    .then((result) => {
      if (!result || result.ok === false || !result.outData) throw new Error(result && result.msg || 'No se pudo consultar el detalle del lote.');
      const entity = Array.isArray(result.outData) ? result.outData[0] : result.outData;
      const data = entity && entity.jData ? JSON.parse(entity.jData) : null;
      if (!Array.isArray(data)) throw new Error('Los registros del lote no tienen el formato esperado.');
      const width = config.fields.length;
      const headers = config.fields.filter((field) => field !== 'Detalle');
      const rows = data.map((row, index) => {
        const doc = {};
        config.fields.forEach((field, position) => { doc[field] = row[position]; });
        const done = typeof row[width] === 'boolean';
        return { key: String(index), line: index + 1, doc: doc, items: doc.Detalle ? JSON.parse(doc.Detalle) : [],
          resultLabel: done ? (row[width] ? 'Exitoso' : 'Con error') : 'Pendiente',
          resultColor: done ? (row[width] ? 'green' : 'red') : (isProcessing(batch) ? 'blue' : 'red'),
          resultMessage: done && row[width + 1] != null ? String(row[width + 1]) : '' };
      });
      return Object.assign({}, batch, { headers: headers, rows: rows });
    }));
  const showDetail = (batch, refresh) => {
    if (!mountedRef.current || !batch) return Promise.resolve();
    if (!refresh) closeDetail();
    const token = detailRequestRef.current;
    const active = () => mountedRef.current && token === detailRequestRef.current;
    if (!refresh) update({ detailOpen: true, detailLoading: true });
    return fetchDetail(batch).then((detail) => {
      if (!active()) return;
      detailRef.current = detail;
      update({ detail: detail, detailError: '' });
    }).catch((error) => {
      if (active()) update({ detailError: error && error.message || 'No se pudo consultar el detalle del lote.' });
    }).then(() => { if (active()) update({ detailLoading: false }); });
  };
  const createLoad = (kind, context) => {
    if (!mountedRef.current || createBusyRef.current) return Promise.resolve();
    createBusyRef.current = true;
    update({ creating: kind, error: '', notice: '' });
    let submitted = false;
    let repeated = '';
    return Promise.resolve().then(() => { submitted = true; return exe('ExeChain', { chain: COMMAND, context: JSON.stringify(context) }); }).then((result) => {
      if (result && result.ok === false) submitted = false;
      if (!result || result.ok === false) throw new Error(result && result.msg || 'No se pudo confirmar la creación de la carga.');
      submitted = false;
      const data = Array.isArray(result.outData) ? result.outData[0] : result.outData;
      if (data && data.repetida) { repeated = data.msg; return null; }
      if (!data || data.ok !== true) throw new Error(data && data.msg || 'No se pudo crear la carga.');
      update({ rangeOpen: false, notice: data.msg });
      return loadBatches(1);
    }).catch((error) => {
      update({ rangeOpen: false, error: (error && error.message || 'No se pudo crear la carga.') + (submitted ? ' La solicitud pudo haber sido recibida: presione Actualizar antes de volver a intentarlo.' : '') });
    }).then(() => {
      createBusyRef.current = false;
      update({ creating: '' });
      if (!repeated || !mountedRef.current) return;
      Modal.confirm({ title: 'Ya hay una carga de este período', className: 'bulk-issuance-confirm', content: repeated, zIndex: 1200,
        okText: 'Crear de todos modos', cancelText: 'Cancelar', cancelButtonProps: { className: 'bulk-issuance-action' }, okButtonProps: { className: 'bulk-issuance-action bulk-issuance-upload' },
        onOk: () => { createLoad(kind, Object.assign({}, context, { repetir: true })); } });
    });
  };
  const createRange = () => {
    const range = state.range;
    if (!range || !range[0] || !range[1]) return;
    createLoad('range', { desde: range[0].format('YYYY-MM-DD'), hasta: range[1].format('YYYY-MM-DD') });
  };
  const requestResend = (batch) => {
    if (!canResend(batch) || createBusyRef.current) return;
    Modal.confirm({ title: 'Reenviar documentos con error', className: 'bulk-issuance-confirm',
      content: 'Se creará un lote pendiente con los ' + batch.error + ' documentos con error del lote ' + batch.id + ', con su mismo número.',
      okText: 'Crear lote', cancelText: 'Cancelar', cancelButtonProps: { className: 'bulk-issuance-action' }, okButtonProps: { className: 'bulk-issuance-action bulk-issuance-upload' },
      onOk: () => { createLoad('resend', { reenviar: Number(batch.id) }); } });
  };
  const usableXlsx = (library) => library && typeof library.writeFile === 'function' && library.utils
    && typeof library.utils.aoa_to_sheet === 'function' && typeof library.utils.book_new === 'function'
    && typeof library.utils.book_append_sheet === 'function';
  const availableXlsx = () => {
    const libraries = typeof libs !== 'undefined' && libs ? libs : {};
    const globalLibrary = typeof XLSX !== 'undefined' ? XLSX : typeof window !== 'undefined' ? window.XLSX : null;
    return [libraries.XLSX, libraries.xlsx, libraries.xlsxJs, globalLibrary].find(usableXlsx) || null;
  };
  const ensureXlsx = () => {
    const available = availableXlsx();
    if (available) return Promise.resolve(available);
    if (xlsxPromiseRef.current) return xlsxPromiseRef.current;
    xlsxPromiseRef.current = Promise.resolve().then(() => exe('ExeChain', { chain: 'cmdLoadLibrariesGroupedBordereau', context: '{}' })).then((result) => {
      if (!result || result.ok === false) throw new Error(result && result.msg || 'No se pudo cargar la herramienta de Excel.');
      const libraries = result.outData || {};
      const loaded = libraries.XLSX || libraries.xlsx || libraries.xlsxJs;
      let evaluated = null;
      if (typeof loaded === 'string') {
        const value = eval(loaded);
        evaluated = typeof XLSX !== 'undefined' && usableXlsx(XLSX) ? XLSX : value;
      }
      const library = availableXlsx() || (usableXlsx(loaded) ? loaded : null) || evaluated;
      if (!usableXlsx(library)) throw new Error('No está disponible la herramienta de Excel. Solicite al administrador revisar las bibliotecas del sistema.');
      if (typeof window !== 'undefined' && !window.XLSX) window.XLSX = library;
      return library;
    }).then((library) => { xlsxPromiseRef.current = null; return library; }, (error) => { xlsxPromiseRef.current = null; throw error; });
    return xlsxPromiseRef.current;
  };
  const number = (value) => value === '' || value === null || value === undefined || !Number.isFinite(Number(value)) ? '' : Number(value);
  const cell = (field, value) => field === 'Amt' || field === 'DoctoPrint' ? number(value) : value === null || value === undefined ? '' : String(value);
  const headerRows = (detail) => [['Fila', 'Estado', 'Mensaje del proceso'].concat(detail.headers.map((field) => LABELS[field] || field))]
    .concat(detail.rows.map((row) => [row.line, row.resultLabel, row.resultMessage].concat(detail.headers.map((field) => cell(field, row.doc[field])))));
  const itemRows = (detail) => {
    const rows = [['Número de documento', 'Tipo de documento', 'Fecha del documento', 'Concepto', 'Código de cliente', 'Cliente', 'RUC', 'Línea', 'Código', 'Descripción', 'Cantidad', 'Precio', 'Impuesto', 'Total de la línea', 'Estado']];
    detail.rows.forEach((row) => row.items.forEach((item, index) => rows.push([String(row.doc.DocNumber), DOC_TYPES[row.doc.DocType] || row.doc.DocType, row.doc.DocDate, row.doc.AddInfo2, String(row.doc.AddInfo1), row.doc.CustomerName, row.doc.CustomerRUC,
      index + 1, item.Code, item.Desc, number(item.Qty), number(item.Price), number(item.OtiIs), Math.round((Number(item.Price) + Number(item.OtiIs)) * 100) / 100, row.resultLabel])));
    return rows;
  };
  const exportBatch = (batch, kind) => {
    if (!mountedRef.current || !batch || exportBusyRef.current) return Promise.resolve();
    exportBusyRef.current = true;
    update({ exporting: kind, error: '', detailError: '' });
    return Promise.all([fetchDetail(batch), ensureXlsx()]).then((parts) => {
      const library = parts[1];
      const rows = kind === 'headers' ? headerRows(parts[0]) : itemRows(parts[0]);
      const sheet = library.utils.aoa_to_sheet(rows);
      sheet['!cols'] = rows[0].map((title) => ({ wch: Math.max(14, title.length + 2) }));
      const workbook = library.utils.book_new();
      library.utils.book_append_sheet(workbook, sheet, kind === 'headers' ? 'Encabezados' : 'Detalle de facturas');
      return library.writeFile(workbook, (kind === 'headers' ? 'facturas-encabezados-lote-' : 'facturas-detalle-lote-') + Number(batch.id) + '.xlsx', { bookType: 'xlsx', compression: true });
    }).catch((error) => {
      const message = error && error.message || 'No se pudo exportar a Excel.';
      update(detailRef.current ? { detailError: message } : { error: message });
    }).then(() => { exportBusyRef.current = false; update({ exporting: '' }); });
  };
  const validCounters = (batch) => [batch.records, batch.success, batch.error].every((value) => value !== null && value !== ''
    && Number.isSafeInteger(Number(value)) && Number(value) >= 0)
    && Number(batch.success) + Number(batch.error) <= Number(batch.records);
  const executionKey = (batch) => String(batch.importConfigId) + ':' + String(batch.id);
  const readyToExecute = (batch) => batch && Number.isSafeInteger(Number(batch.id)) && Number(batch.id) > 0
    && batch.launched === null && (batch.status === null || ['CREATED', 'READY'].indexOf(String(batch.status).toUpperCase()) >= 0)
    && validCounters(batch) && Number(batch.records) > 0 && Number(batch.success) === 0 && Number(batch.error) === 0;
  const canExecute = (batch) => readyToExecute(batch) && !executionRef.current[executionKey(batch)];
  const canResend = (batch) => !!batch && String(batch.status || '').toUpperCase() === 'FINISHED' && Number(batch.error) > 0;
  const isProcessing = (batch) => ['PENDING', 'QUEUED', 'RUNNING', 'PROCESSING', 'IN_PROGRESS', 'IN PROGRESS', 'EXECUTING'].indexOf(String(batch.status).toUpperCase()) >= 0;
  const completionLabel = (batch) => String(batch.status || '').toUpperCase() === 'FINISHED' ? 'Finalizado'
    : isProcessing(batch) && validCounters(batch) && Number(batch.records) > 0
      ? Math.floor((Number(batch.success) + Number(batch.error)) * 100 / Number(batch.records)) + '%' : '—';
  const progressPresentation = (batch) => {
    if (String(batch.status || '').toUpperCase() === 'FINISHED') return { percent: 100, color: '#52c41a' };
    if (isProcessing(batch) && validCounters(batch) && Number(batch.records) > 0) {
      return { percent: Math.floor((Number(batch.success) + Number(batch.error)) * 100 / Number(batch.records)), color: '#1890ff' };
    }
    if (readyToExecute(batch)) return { percent: 0, color: '#ff4d4f' };
    return { percent: null, color: '#bfbfbf' };
  };
  const renderProgress = (batch) => {
    const progress = progressPresentation(batch);
    if (progress.percent === null) return '—';
    return React.createElement(Progress, { percent: progress.percent, size: 'small', status: 'normal',
      strokeColor: progress.color, format: (percent) => percent + '%' });
  };
  const freshBatch = (selected) => loadConfig().then((config) => exe('RepoBatch', { operation: 'GET', filter: 'id = ' + Number(selected.id) + ' and importConfigId = ' + config.id, page: 0, size: 1 })).then((result) => {
    const rows = responseRows(result);
    if (rows.length !== 1 || Number(rows[0].id) !== Number(selected.id)) throw new Error('No se encontró el lote seleccionado.');
    return rows[0];
  });
  const mergeBatch = (batch) => {
    listedBatchesRef.current = listedBatchesRef.current.map((row) => executionKey(row) === executionKey(batch) ? batch : row);
    if (selectedBatchRef.current && executionKey(selectedBatchRef.current) === executionKey(batch)) selectedBatchRef.current = batch;
    update({ rows: listedBatchesRef.current });
  };
  const requestExecution = (selected) => {
    if (!mountedRef.current || createBusyRef.current || !canExecute(selected)) return;
    const key = executionKey(selected);
    executionRef.current[key] = 'confirming';
    update({ error: '', notice: '' });
    Modal.confirm({ title: 'Ejecutar lote ' + selected.id, className: 'bulk-issuance-confirm',
      content: 'Se enviarán al banco los ' + selected.records + ' documentos de «' + selected.name + '», facturas y notas de crédito. Revise los encabezados y el detalle antes de ejecutar.',
      okText: React.createElement('span', null, React.createElement(ActionIcon, { name: 'play' }), 'Ejecutar'),
      cancelText: React.createElement('span', null, React.createElement(ActionIcon, { name: 'close' }), 'Cancelar'),
      okButtonProps: { className: 'bulk-issuance-action bulk-issuance-execute' },
      cancelButtonProps: { className: 'bulk-issuance-action' },
      onCancel: () => { if (executionRef.current[key] === 'confirming') { delete executionRef.current[key]; update({}); } },
      onOk: () => {
        if (executionRef.current[key] !== 'confirming') return Promise.resolve();
        executionRef.current[key] = 'checking';
        let dispatched = false;
        return freshBatch(selected).then((batch) => {
          mergeBatch(batch);
          if (!readyToExecute(batch)) throw new Error('El lote ya no está disponible para ejecutar.');
          dispatched = true;
          executionRef.current[key] = 'submitted';
          return exe('DoBatch', { batchId: Number(batch.id) });
        }).then((result) => {
          if (!result || result.ok !== true) throw new Error(result && result.msg || 'Respuesta de ejecución no confirmada.');
          update({ notice: 'Lote ' + selected.id + ' enviado a procesamiento.' });
        }).catch((error) => {
          if (dispatched) executionRef.current[key] = 'uncertain';
          else delete executionRef.current[key];
          update({ error: (error && error.message || 'No se pudo ejecutar el lote.')
            + (dispatched ? ' No vuelva a ejecutarlo: confirme el resultado con el administrador antes de reintentar.' : '') });
        }).then(() => pollBatches());
      }
    });
  };
  const pollBatches = () => {
    if (!mountedRef.current || pollBusyRef.current || createBusyRef.current || document.visibilityState === 'hidden') return Promise.resolve();
    const token = requestRef.current;
    const active = () => mountedRef.current && token === requestRef.current;
    const rows = listedBatchesRef.current.filter((row) => isProcessing(row)
      || (['submitted', 'uncertain'].indexOf(executionRef.current[executionKey(row)]) >= 0 && String(row.status).toUpperCase() !== 'FINISHED'));
    if (!rows.length) return Promise.resolve();
    pollBusyRef.current = true;
    return Promise.all(rows.map((row) => exe('SetBatchResults', { batchId: Number(row.id) }).then((result) => {
      if (!result || result.ok === false) throw new Error(result && result.msg || 'No se pudo actualizar el avance.');
      return freshBatch(row);
    }).then((fresh) => {
      if (!active()) return null;
      mergeBatch(fresh);
      if (detailRef.current && executionKey(detailRef.current) === executionKey(fresh)) return showDetail(fresh, true);
      return null;
    }).catch((error) => {
      if (active()) update({ error: error && error.message || 'No se pudo actualizar el avance. Presione Actualizar.' });
    }))).then(() => { pollBusyRef.current = false; });
  };
  const statusPresentation = (batch) => {
    const raw = batch.status == null ? '' : String(batch.status).trim();
    const status = raw.toUpperCase();
    if (status === 'FINISHED') return { label: 'Finalizado', color: 'green' };
    if (status === 'PENDING' || status === 'QUEUED' || (batch.status === null && batch.launched === null)) {
      return { label: 'Pendiente', color: 'red' };
    }
    if (['RUNNING', 'PROCESSING', 'IN_PROGRESS', 'IN PROGRESS', 'EXECUTING'].indexOf(status) >= 0) {
      return { label: 'En proceso', color: 'blue' };
    }
    return { label: raw || '—', color: undefined };
  };
  const countersInconsistent = (batch) => [batch.records, batch.success, batch.error].every((value) => value !== null && value !== '' && Number.isFinite(Number(value)))
    && Number(batch.success) + Number(batch.error) > Number(batch.records);
  React.useEffect(() => {
    mountedRef.current = true;
    loadBatches(1);
    const schedule = () => {
      if (!mountedRef.current) return;
      pollTimerRef.current = window.setTimeout(() => { pollBatches().then(schedule); }, 4000);
    };
    schedule();
    return () => {
      mountedRef.current = false;
      window.clearTimeout(pollTimerRef.current);
      detailRequestRef.current++;
      requestRef.current++;
    };
  }, []);
  const display = (value) => value === null || value === undefined || value === '' ? '—' : String(value);
  const money = (value) => number(value) === '' ? '—' : Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const date = (value) => {
    if (!value) return '—';
    const parsed = new Date(/(Z|[+-]\d{2}:\d{2})$/.test(value) ? value : value + 'Z');
    return Number.isNaN(parsed.getTime()) ? display(value) : parsed.toLocaleString('es-NI');
  };
  const h = React.createElement;
  const busy = !!state.creating;
  const blocked = busy || state.loading;
  const selected = selectedBatchRef.current;
  const now = new Date();
  const monthName = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('es-PA', { month: 'long', year: 'numeric' });
  const wrap = (value) => h('div', { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, display(value));
  const action = (label, icon, props) => h(Button, Object.assign({ className: 'bulk-issuance-action' }, props), h(ActionIcon, { name: icon }), label);
  const columns = [
    { title: 'Lote', dataIndex: 'id', width: 80 },
    { title: 'Nombre del lote', dataIndex: 'name', width: 250, render: display },
    { title: 'Fecha de carga', dataIndex: 'created', width: 175, render: date },
    { title: 'Estado', dataIndex: 'status', width: 110, render: (value, batch) => h(Tag, { color: statusPresentation(batch).color }, statusPresentation(batch).label) },
    { title: 'Documentos', dataIndex: 'records', width: 95, render: display },
    { title: 'Exitosos', dataIndex: 'success', width: 80, render: display },
    { title: 'Con error', dataIndex: 'error', width: 85, render: display },
    { title: 'Avance', key: 'progress', width: 170, render: (value, batch) => h('div', null, renderProgress(batch), countersInconsistent(batch) && h('div', null, 'Contadores inconsistentes')) }
  ];
  const mainFields = ['DocNumber', 'DocType', 'AddInfo2', 'CustomerName', 'CustomerRUC', 'Amt', 'Desc1'];
  const fieldColumn = (field) => ({ title: LABELS[field] || field, key: field, width: field === 'CustomerName' || field === 'CustomerAddress' ? 260 : 180, align: field === 'Amt' ? 'right' : undefined,
    render: (value, row) => field === 'Amt' ? money(row.doc[field]) : field === 'DocType' ? DOC_TYPES[row.doc[field]] || display(row.doc[field]) : wrap(row.doc[field]) });
  const resultColumns = [{ title: 'Fila', dataIndex: 'line', width: 75 }].concat(mainFields.map(fieldColumn)).concat([
    { title: 'Estado', dataIndex: 'resultLabel', width: 120, render: (value, row) => h(Tag, { color: row.resultColor }, row.resultLabel) },
    { title: 'Mensaje del proceso', dataIndex: 'resultMessage', width: 360, render: wrap }
  ]).concat(state.detail ? state.detail.headers.filter((field) => mainFields.indexOf(field) < 0).map(fieldColumn) : []);
  const itemColumns = [
    { title: 'Línea', key: 'line', width: 70, render: (value, item, index) => index + 1 },
    { title: 'Código', dataIndex: 'Code', width: 200, render: display },
    { title: 'Descripción', dataIndex: 'Desc', width: 300, render: display },
    { title: 'Cantidad', dataIndex: 'Qty', width: 90, align: 'right', render: display },
    { title: 'Precio', dataIndex: 'Price', width: 130, align: 'right', render: money },
    { title: 'Impuesto', dataIndex: 'OtiIs', width: 130, align: 'right', render: money }
  ];
  const counters = () => h(Row, { gutter: [12, 12], className: 'bulk-issuance-summary' },
    [['Documentos', 'records'], ['Exitosos', 'success'], ['Con error', 'error']].map((item) =>
      h(Col, { xs: 24, sm: 8, key: item[1] }, h('div', null, item[0], h('strong', null, display(state.detail[item[1]]))))));
  const counterWarning = () => countersInconsistent(state.detail) && h(Alert, { showIcon: true, type: 'warning', message: 'Contadores inconsistentes', description: 'Los contadores se muestran tal como están registrados en el lote.' });
  const exportButton = (batch, kind) => action(kind === 'headers' ? 'Exportar encabezados' : 'Exportar detalle', 'download', { className: 'bulk-issuance-action bulk-issuance-export',
    loading: state.exporting === kind, disabled: !batch || !!state.exporting || blocked, onClick: () => exportBatch(batch, kind) });
  return h('div', { className: 'bulk-issuance-shell' },
    h('style', null, `
        .bulk-issuance-shell, .bulk-issuance-detail { color:#1e293b; font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif; }
        .bulk-issuance-shell { width:100%; min-height:calc(100dvh - 72px); padding:4px; box-sizing:border-box; display:flex; flex-direction:column; background:#f4f6fa; }
        .bulk-issuance-shell *, .bulk-issuance-detail * { box-sizing:border-box; }
        .bulk-issuance-shell > .bulk-issuance-card { flex:1 1 auto; display:flex; flex-direction:column; min-width:0; border:1px solid #aebdcd; border-radius:8px; box-shadow:0 1px 2px rgba(15,23,42,.04); }
        .bulk-issuance-shell .bulk-issuance-card > .ant-card-head { flex:0 0 auto; min-height:50px; padding:2px 8px 4px; background:#f4f6fa; border-bottom:2px solid #1e4b8f; }
        .bulk-issuance-shell .bulk-issuance-card > .ant-card-head .ant-card-head-title { padding:6px 0; }
        .bulk-issuance-shell .bulk-issuance-card > .ant-card-body { flex:1 1 auto; min-width:0; padding:4px; display:flex; flex-direction:column; }
        .bulk-issuance-title { display:flex; align-items:center; gap:12px; color:#15356b; font-size:17px; font-weight:700; letter-spacing:-.01em; line-height:1.3; }
        .bulk-issuance-title-mark { width:6px; height:30px; flex:0 0 6px; border-radius:3px; background:#1e4b8f; }
        .bulk-issuance-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; min-height:32px; margin:4px 0; padding:4px; color:#fff; background:#15356b; border-radius:8px; }
        .bulk-issuance-action.ant-btn { height:32px; padding:0 15px; border-radius:4px; font-size:14px; font-weight:500; box-shadow:none; background:#fff; border-color:#d9d9d9; color:#262626; }
        .bulk-issuance-action.ant-btn:not([disabled]):hover, .bulk-issuance-action.ant-btn:not([disabled]):focus { border-color:#1890ff; color:#1890ff; }
        .bulk-issuance-action.ant-btn-primary { background:#1890ff; border-color:#1890ff; color:#fff; }
        .bulk-issuance-action.ant-btn-primary:not([disabled]):hover, .bulk-issuance-action.ant-btn-primary:not([disabled]):focus { background:#147bd1; border-color:#147bd1; color:#fff; }
        .bulk-issuance-action.bulk-issuance-upload { background:#315f8f; border-color:#264d75; color:#fff; }
        .bulk-issuance-action.bulk-issuance-upload:not([disabled]):hover, .bulk-issuance-action.bulk-issuance-upload:not([disabled]):focus { background:#264d75; border-color:#1f4163; color:#fff; }
        .bulk-issuance-action.bulk-issuance-execute, .bulk-issuance-action.bulk-issuance-export { background:#60b13d; border-color:#4f9336; color:#fff; }
        .bulk-issuance-action.bulk-issuance-execute:not([disabled]):hover, .bulk-issuance-action.bulk-issuance-execute:not([disabled]):focus, .bulk-issuance-action.bulk-issuance-export:not([disabled]):hover, .bulk-issuance-action.bulk-issuance-export:not([disabled]):focus { background:#4f9336; border-color:#3f7d2c; color:#fff; }
        .bulk-issuance-action.ant-btn[disabled], .bulk-issuance-action.ant-btn[disabled]:hover { background:#f1f5f9; border-color:#aebdcd; color:#526174; opacity:1; }
        .bulk-issuance-action-icon { display:inline-flex; align-items:center; justify-content:center; width:1em; height:1em; margin-right:6px; vertical-align:middle; line-height:1; }
        .bulk-issuance-action.ant-btn-loading .bulk-issuance-action-icon { display:none; }
        .bulk-issuance-shell fieldset { flex:0 0 auto; min-width:0; padding:4px 8px; border:1px solid #aebdcd; border-radius:8px; margin:4px 0; }
        .bulk-issuance-shell legend { width:auto; margin:0; padding:0 6px; color:#15356b; font-size:12.5px; font-weight:700; line-height:1.4; }
        .bulk-issuance-shell .ant-form-item { display:flex; align-items:center; margin-bottom:5px; min-height:32px; }
        .bulk-issuance-shell .ant-form-item-label { flex:0 0 125px; width:125px; padding:0 10px 0 0; text-align:left; line-height:26px; }
        .bulk-issuance-shell .ant-form-item-label > label { height:auto; color:#64748b; font-size:12px; font-weight:500; }
        .bulk-issuance-shell .ant-form-item-control-wrapper, .bulk-issuance-shell .ant-form-item-control { flex:1 1 auto; min-width:0; line-height:26px; }
        .bulk-issuance-shell .ant-select { width:100%; font-size:12px; }
        .bulk-issuance-upload-fields { display:flex; flex-wrap:wrap; align-items:flex-start; gap:12px; }
        .bulk-issuance-shell .ant-select-selector, .bulk-issuance-shell .ant-select-selection { color:#1e293b; background:#fff; border-color:#b8c4d1!important; border-radius:6px; }
        .bulk-issuance-shell .ant-alert { margin-bottom:4px; }
        .bulk-issuance-shell .ant-table, .bulk-issuance-detail .ant-table { color:#183153; font-size:12px; }
        .bulk-issuance-shell .ant-table-thead > tr > th, .bulk-issuance-detail .ant-table-thead > tr > th { padding:6px 8px; background:#bfbfbf; color:#262626; border-bottom:1px solid #cbd1d8; font-weight:700; white-space:nowrap; }
        .bulk-issuance-shell .ant-table-tbody > tr > td, .bulk-issuance-detail .ant-table-tbody > tr > td { padding:6px 8px; border-bottom:1px solid #e2e8f0; }
        .bulk-issuance-detail .ant-table-bordered .ant-table-thead > tr > th { border-right:0!important; border-bottom-color:#8fa8c1; }
        .bulk-issuance-detail .ant-table-bordered .ant-table-tbody > tr > td { border-right:0!important; border-bottom-color:#b8c9da; }
        .bulk-issuance-detail .ant-table-bordered { border:2px solid #718daa!important; }
        .bulk-issuance-grid .ant-table-tbody > tr, .bulk-issuance-grid .ant-table-selection-column { cursor:pointer; }
        .bulk-issuance-shell .ant-table-tbody > tr:hover > td, .bulk-issuance-detail .ant-table-tbody > tr:hover > td { background:#f5f9ff; }
        .bulk-issuance-shell .ant-table-tbody > tr.bulk-issuance-selected > td, .bulk-issuance-shell .ant-table-tbody > tr.bulk-issuance-selected:hover > td { background:#b7d5ff; }
        .bulk-issuance-grid { flex:1 1 auto; min-width:0; border:1px solid #aebdcd; border-radius:8px; overflow:hidden; background:#fff; }
        .bulk-issuance-hint { margin:4px 0; color:#64748b; font-size:12px; }
        .bulk-issuance-section { flex:0 0 auto; display:flex; justify-content:space-between; align-items:center; gap:8px; margin:4px 0; padding:4px 8px; border:1px solid #cbd5e1; border-radius:6px; background:#f8fbff; }
        .bulk-issuance-section h3 { margin:0; color:#15356b; font-size:12.5px; font-weight:700; }
        .bulk-issuance-detail { max-width:100vw; }
        .bulk-issuance-detail .ant-drawer-header { background:#f4f6fa; border-bottom:2px solid #1e4b8f; }
        .bulk-issuance-detail .ant-drawer-title { color:#15356b; font-size:17px; font-weight:700; }
        .bulk-issuance-detail .ant-drawer-body { padding:8px; }
        .bulk-issuance-detail .ant-modal-body { padding:16px; max-height:calc(100vh - 140px); overflow-y:scroll; scrollbar-gutter:stable; }
        .bulk-issuance-detail .ant-table-body { overflow-x:scroll!important; overflow-y:scroll!important; scrollbar-gutter:stable both-edges; }
        .bulk-issuance-detail .ant-table-body::-webkit-scrollbar { width:12px; height:12px; }
        .bulk-issuance-detail .ant-table-body::-webkit-scrollbar-track { background:#e7edf4; }
        .bulk-issuance-detail .ant-table-body::-webkit-scrollbar-thumb { background:#7f9ab7; border:2px solid #e7edf4; border-radius:8px; }
        .bulk-issuance-detail .ant-modal-header { background:#f4f6fa; border-bottom:2px solid #1e4b8f; }
        .bulk-issuance-detail .bulk-issuance-summary-panel { padding:8px; border:2px solid #7f9ab7; background:#fbfdff; }
        .bulk-issuance-detail .bulk-issuance-results-actions { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 16px; }
        .bulk-issuance-detail dl { display:grid; grid-template-columns:125px minmax(0,1fr); gap:5px 10px; }
        .bulk-issuance-detail dt { color:#64748b; font-size:12px; font-weight:500; }
        .bulk-issuance-detail dd { margin:0; overflow-wrap:anywhere; }
        .bulk-issuance-summary { margin:8px 0; }
        .bulk-issuance-summary .ant-col > div { border:1px solid #8fa8c1; border-radius:6px; padding:8px; background:#f9fbfd; color:#64748b; font-size:12px; }
        .bulk-issuance-summary strong { display:block; color:#1e293b; font-size:17px; }
        @media (max-width:575px) { .bulk-issuance-title { font-size:16px; } .bulk-issuance-shell .ant-form-item { display:block; } .bulk-issuance-shell .ant-form-item-label { width:auto; padding:0 0 3px; } }
      `),
    h(Card, { className: 'bulk-issuance-card', size: 'small', title: h('div', { className: 'bulk-issuance-title' }, h('span', { className: 'bulk-issuance-title-mark', 'aria-hidden': true }), 'Facturación electrónica') },
      state.error && h('div', { role: 'alert' }, h(Alert, { showIcon: true, type: 'error', message: 'No se pudo completar la operación', description: state.error })),
      state.notice && h('div', { role: 'status' }, h(Alert, { showIcon: true, type: 'success', message: state.notice })),
      h('fieldset', null,
        h('legend', null, 'Nueva carga'),
        h('div', { className: 'bulk-issuance-toolbar' },
          action('Crear carga de ' + monthName, 'detail', { type: 'primary', className: 'bulk-issuance-action bulk-issuance-upload', loading: state.creating === 'month', disabled: blocked, onClick: () => createLoad('month', {}) }),
          action('Crear carga por rango de fechas', 'calendar', { loading: state.creating === 'range', disabled: blocked, onClick: () => update({ rangeOpen: true, range: null, error: '', notice: '' }) })
        ),
        h('p', { className: 'bulk-issuance-hint' }, busy ? 'Reuniendo los movimientos del período. Puede tardar cerca de un minuto.'
          : 'La carga reúne las primas, el reaseguro y los recuperos del período, por cliente. Queda pendiente hasta que la ejecute.')
      ),
      h('div', { className: 'bulk-issuance-section' },
        h('h3', null, 'Cargas de facturación'),
        h(Space, { wrap: true },
          action('Ver detalles', 'view', { type: 'primary', disabled: !selected || blocked, onClick: () => showDetail(selected) }),
          action('Ejecutar', 'play', { type: 'primary', className: 'bulk-issuance-action bulk-issuance-execute', disabled: blocked || !canExecute(selected), onClick: () => requestExecution(selected) }),
          action('Reenviar con error', 'upload', { loading: state.creating === 'resend', disabled: blocked || !canResend(selected), onClick: () => requestResend(selected) }),
          exportButton(selected, 'headers'),
          exportButton(selected, 'items'),
          action('Actualizar', 'refresh', { loading: state.loading, disabled: blocked, onClick: () => loadBatches(state.current) })
        )
      ),
      h('div', { className: 'bulk-issuance-grid' },
        h(Table, { size: 'small', bordered: true, rowKey: (row) => String(row.id), columns: columns, dataSource: state.rows, loading: state.loading,
          rowSelection: { type: 'radio', selectedRowKeys: state.selectedBatchId ? [state.selectedBatchId] : [], onChange: (keys, rows) => selectBatch(rows[0]), getCheckboxProps: () => ({ disabled: blocked }) },
          rowClassName: (row) => String(row.id) === state.selectedBatchId ? 'bulk-issuance-selected' : '',
          onRow: (row) => ({ onClick: () => { if (!blocked) selectBatch(row); } }),
          scroll: { x: 1045 }, pagination: state.total === null ? false : { current: state.current, total: state.total, pageSize: 10, showSizeChanger: false, disabled: busy, showTotal: (total) => total + ' lotes' },
          onChange: (page) => { if (!createBusyRef.current) loadBatches(page.current); },
          locale: { emptyText: state.loading ? 'Consultando cargas…' : state.loaded ? 'No hay cargas para mostrar.' : 'No se pudieron consultar las cargas. Presione Actualizar.' }
        }),
        state.total === null && h(Space, { style: { padding: 8 } },
          h(Button, { size: 'small', disabled: blocked || state.current <= 1, onClick: () => loadBatches(state.current - 1) }, 'Anterior'),
          h('span', null, 'Página ' + state.current),
          h(Button, { size: 'small', disabled: blocked || !state.hasNext, onClick: () => loadBatches(state.current + 1) }, 'Siguiente')
        )
      )
    ),
    h(Modal, { title: 'Crear carga por rango de fechas', open: state.rangeOpen, visible: state.rangeOpen, width: 460, centered: true, className: 'bulk-issuance-detail', maskClosable: !busy, closable: !busy,
      onCancel: () => { if (!busy) update({ rangeOpen: false }); }, destroyOnClose: true,
      footer: h(Space, null, action('Cancelar', 'close', { disabled: busy, onClick: () => update({ rangeOpen: false }) }),
        action('Crear carga', 'detail', { type: 'primary', className: 'bulk-issuance-action bulk-issuance-upload', loading: state.creating === 'range', disabled: busy || !state.range || !state.range[0] || !state.range[1], onClick: createRange })) },
      h('div', { style: { marginBottom: 6 } }, 'Desde y hasta, ambos días incluidos'),
      h(DatePicker.RangePicker, { style: { width: '100%' }, format: 'DD/MM/YYYY', placeholder: ['Desde', 'Hasta'], value: state.range, disabled: busy, onChange: (value) => update({ range: value }) }),
      busy && h('p', { className: 'bulk-issuance-hint' }, 'Reuniendo los movimientos del período. Puede tardar cerca de un minuto.')
    ),
    h(Drawer, { title: 'Ver detalles', open: state.detailOpen, visible: state.detailOpen, width: 420, className: 'bulk-issuance-detail', keyboard: !state.resultsOpen, maskClosable: !state.resultsOpen, onClose: closeDetail },
      state.detailError && h(Alert, { showIcon: true, type: 'error', message: state.detailError, style: { marginBottom: 16 } }),
      state.detailLoading && h('div', { role: 'status' }, 'Consultando detalle…'),
      state.detail && h('div', { className: 'bulk-issuance-summary-panel' },
        h('div', { className: 'bulk-issuance-section' }, h('h3', null, 'Información del lote')),
        h('dl', null,
          h('dt', null, 'Lote'), h('dd', null, display(state.detail.id)),
          h('dt', null, 'Nombre del lote'), h('dd', null, display(state.detail.name)),
          h('dt', null, 'Fecha de carga'), h('dd', null, date(state.detail.created)),
          h('dt', null, 'Facturas'), h('dd', null, state.detail.rows.filter((row) => row.doc.DocType === 'F').length),
          h('dt', null, 'Notas de crédito'), h('dd', null, state.detail.rows.filter((row) => row.doc.DocType === 'C').length),
          h('dt', null, 'Estado'), h('dd', null, h(Tag, { color: statusPresentation(state.detail).color }, statusPresentation(state.detail).label)),
          h('dt', null, 'Avance'), h('dd', null, renderProgress(state.detail))
        ),
        counters(), counterWarning(),
        h(Space, { wrap: true }, action('Ver documentos', 'detail', { type: 'primary', onClick: () => update({ resultsOpen: true }) }), exportButton(state.detail, 'headers'), exportButton(state.detail, 'items'))
      )
    ),
    h(Modal, { title: 'Documentos y resultados · Lote ' + (state.detail ? state.detail.id : ''), open: state.resultsOpen, visible: state.resultsOpen,
      width: 1100, centered: true, footer: null, zIndex: 1100, className: 'bulk-issuance-detail', style: { maxWidth: 'calc(100vw - 32px)' }, onCancel: () => update({ resultsOpen: false }), destroyOnClose: true },
      state.detail && h('div', null,
        state.detailError && h(Alert, { showIcon: true, type: 'error', message: state.detailError }),
        h('div', { className: 'bulk-issuance-summary-panel' },
          h('div', { className: 'bulk-issuance-section' }, h('h3', null, display(state.detail.name))),
          counters(), counterWarning()
        ),
        h('div', { className: 'bulk-issuance-results-actions' }, action('Cerrar', 'close', { onClick: () => update({ resultsOpen: false }) }), exportButton(state.detail, 'headers'), exportButton(state.detail, 'items')),
        h(Table, { size: 'small', bordered: true, rowKey: 'key', columns: resultColumns, dataSource: state.detail.rows,
          expandedRowRender: (row) => h('div', { style: { width: 960, maxWidth: 'calc(100vw - 120px)' } }, h(Table, { size: 'small', rowKey: (item) => row.key + '-' + item.Code, columns: itemColumns, dataSource: row.items, pagination: false })),
          scroll: { x: 5400, y: 360 }, pagination: { pageSize: 10, showSizeChanger: false, showTotal: (total) => total + ' documentos' }, locale: { emptyText: 'No hay documentos para mostrar.' } }),
        h('p', { className: 'bulk-issuance-hint', style: { marginTop: 12 } }, 'Abra una fila para ver las líneas de la factura. “—” indica un dato vacío.')
      )
    )
  );
}
