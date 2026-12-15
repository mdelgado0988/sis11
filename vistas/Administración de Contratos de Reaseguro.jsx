() => {
    //@name: Administración de Contratos de Reaseguro
    // MSN-000109 · Administración de Contratos de Reaseguro: esqueleto visual.
    // MSN-000110 · Disposición de arriba hacia abajo, como el configurador de contratos de SIS9: contratos arriba y
    // vigencias del contrato seleccionado abajo, a todo el ancho; Datos Generales en el formulario de Nuevo / Editar.
    // MSN-000118 · Los contratos son los reales (GetContracts, solo lectura), agrupados por código. Con un contrato
    // seleccionado, «Participants» abre un panel lateral con sus participantes agrupados por línea y los agrega, edita y
    // elimina con los mismos comandos, validaciones y mensajes que la pestaña nativa «Participantes» del contrato
    // (RepoParticipant, DoQuery, ExeFormula, RepoAccount, GetContacts, AddContractChange; el tercer ícono abre los
    // sub-participantes, RepoSubParticipant). Todos los textos en inglés con t(). Nuevo / Editar / Eliminar contrato y
    // las vigencias siguen siendo esqueleto con datos de ejemplo.
    // MSN-000124 · Behaviour: native YAML templates, strict validation, full-row UPDATE with Tags, and confirmed
    // ComputeCovereage simulation of the unsaved editor. Config Store links remain read-only in this panel.
    // MSN-000127 · «Límite por edificio» (solo contratos CP1): modal con la columna Limite de cfgLimiteContratoReaseguro
    // (1457) del contrato; reutiliza ParametersPanel en modo limitOnly (misma lectura, concurrencia, guardado y copia).
    // GLOB-1388 · Arriba una fila por código de contrato; abajo sus vigencias reales (cada contrato con ese código, es
    // decir cada generación, con sus fechas). Editar, Eliminar, Participants, Behaviour y Límite por edificio actúan sobre
    // la vigencia seleccionada. Se quitan la grilla de líneas por serie con datos de ejemplo y sus botones sin lógica.
    // MSN-000310 · «New» pide los datos generales de la pestaña nativa del contrato y lo crea con AddOrUpdateContract
    // (ADD), que le asocia el flujo de la tabla de flujos como la pantalla nativa. «Workflow» en las acciones de la
    // vigencia muestra y mueve su flujo (GotoStep anterior / siguiente) como el control de estado nativo.
    // MSN-000019 (globaluat) · «Configuración de límites» en las acciones de la vigencia: las filas del contrato en
    // cfgLimiteContratoReaseguro, de solo lectura, con Agregar / Editar / Quitar en un formulario modal (ya no hay celdas
    // editables, tampoco en Behaviour › Parameters ni en «Límite por edificio»). Sin filas: «Agregar registro».
    // «Edit contract» pide los mismos datos generales que «New», con los valores del contrato, y graba con
    // AddOrUpdateContract (UPDATE) sobre el contrato completo leído justo antes.
    // Diseño estándar V2 (INSTRUCCIONES_DISENO_VISTAS_V2.md): TX_CSS de la vista de Transacciones + reglas propias rcv-*.

    // ---- Estándar V2 del equipo (copiado tal cual de la vista de Transacciones contables) ----
    var TX_CSS = [
      ".tx-shell { --view-ink:#1e293b; --view-muted:#64748b; --view-line:#e2e8f0; --view-line-strong:#cbd5e1; --view-page:#f4f6fa; --view-brand:#1e4b8f; --view-brand-dark:#15356b; --view-good:#137a4c; --view-bad:#cf1322; }",
      ".tx-shell { width:100%; height:calc(100dvh - 72px); min-height:0; padding:4px; box-sizing:border-box; display:flex; flex-direction:column; background:var(--view-page); color:var(--view-ink); font:13px/1.45 -apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif; }",
      ".tx-shell *, .tx-shell *::before, .tx-shell *::after { box-sizing:border-box; }",
      ".tx-card { flex:1 1 auto; display:flex; flex-direction:column; min-width:0; min-height:0; background:#fff; border:1px solid #aebdcd; border-radius:8px; box-shadow:0 1px 2px rgba(15,23,42,.04); overflow:hidden; }",
      ".tx-head { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:50px; padding:6px 8px; background:var(--view-page); border-bottom:2px solid var(--view-brand); }",
      ".tx-title { display:flex; align-items:center; gap:12px; color:var(--view-brand-dark); font-size:17px; font-weight:700; letter-spacing:-.01em; line-height:1.3; }",
      ".tx-title-mark { width:6px; height:30px; flex:0 0 6px; border-radius:3px; background:var(--view-brand); }",
      ".tx-body { flex:1 1 auto; min-width:0; min-height:0; padding:4px; display:flex; flex-direction:column; }",
      ".tx-tabs { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }",
      ".tx-tabs > .ant-tabs-content-holder { flex:1 1 auto; min-height:0; overflow:hidden; }",
      ".tx-tabs > .ant-tabs-content-holder > .ant-tabs-content { height:100%; }",
      ".tx-tabs > .ant-tabs-content-holder > .ant-tabs-content > .ant-tabs-tabpane-active { height:100%; }",
      ".tx-pane-list { height:100%; min-height:0; display:flex; flex-direction:column; }",
      ".tx-pane-list > .tx-toolbar { flex:0 0 auto; }",
      ".tx-pane-scroll { height:100%; min-height:0; overflow:scroll; }",
      ".tx-tabs > .ant-tabs-nav, .tx-tabs > .ant-tabs-bar { margin:0 0 4px; border-bottom:1px solid var(--view-line-strong); }",
      ".tx-tabs > .ant-tabs-nav .ant-tabs-nav-list { gap:2px; flex-wrap:wrap; }",
      ".tx-tabs .ant-tabs-tab { height:36px; margin:0 !important; padding:0 13px !important; background:transparent; border:0; border-bottom:2px solid transparent; color:var(--view-muted); font-size:12.5px; font-weight:500; display:inline-flex; align-items:center; }",
      ".tx-tabs .ant-tabs-tab:hover { color:var(--view-brand-dark); }",
      ".tx-tabs .ant-tabs-tab-active { border-bottom-color:var(--view-brand); }",
      ".tx-tabs .ant-tabs-tab-active, .tx-tabs .ant-tabs-tab-active .ant-tabs-tab-btn { color:var(--view-brand); font-weight:700; }",
      ".tx-tabs .ant-tabs-ink-bar { display:none; }",
      ".tx-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; min-height:32px; margin:4px 0; padding:4px; background:#eaf1fb; border:1px solid #c7d9f2; border-radius:8px; }",
      ".tx-toolbar .ant-dropdown-button, .tx-toolbar .ant-btn-group { display:inline-flex !important; width:auto !important; flex:0 0 auto; }",
      ".tx-toolbar-light { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:4px 0; }",
      ".tx-action.ant-btn, .tx-action .ant-btn { height:32px; padding:0 15px; border-radius:4px; font-size:14px; font-weight:500; box-shadow:none; background:#fff; border-color:#8c9db3; color:#262626; }",
      ".tx-action.ant-btn:not([disabled]):hover, .tx-action.ant-btn:not([disabled]):focus, .tx-action .ant-btn:not([disabled]):hover { border-color:#1890ff; color:#1890ff; }",
      ".tx-action.ant-btn-primary { background:#1890ff; border-color:#1890ff; color:#fff; }",
      ".tx-action.ant-btn-primary:not([disabled]):hover, .tx-action.ant-btn-primary:not([disabled]):focus { background:#147bd1; border-color:#147bd1; color:#fff; }",
      ".tx-action.tx-report { background:#dd603d; border-color:#bd4d35; color:#fff; }",
      ".tx-action.tx-report:not([disabled]):hover, .tx-action.tx-report:not([disabled]):focus { background:#bd4d35; border-color:#a3402c; color:#fff; }",
      ".tx-action.tx-warning { background:#faad14; border-color:#d48806; color:#fff; }",
      ".tx-action.tx-warning:not([disabled]):hover, .tx-action.tx-warning:not([disabled]):focus { background:#d48806; border-color:#ad6800; color:#fff; }",
      ".tx-action.tx-danger { background:#ff4d4f; border-color:#cf1322; color:#fff; }",
      ".tx-action.tx-danger:not([disabled]):hover, .tx-action.tx-danger:not([disabled]):focus { background:#cf1322; border-color:#a8071a; color:#fff; }",
      ".tx-action.tx-success { background:#60b13d; border-color:#4f9336; color:#fff; }",
      ".tx-action.tx-success:not([disabled]):hover, .tx-action.tx-success:not([disabled]):focus { background:#4f9336; border-color:#3f7a2b; color:#fff; }",
      ".tx-action.ant-btn[disabled], .tx-action.ant-btn[disabled]:hover, .tx-action .ant-btn[disabled] { background:#f1f5f9; border-color:#aebdcd; color:#526174; opacity:1; }",
      ".tx-section { margin:4px 0; padding:4px 8px 8px; border:1px solid #aebdcd; border-radius:8px; background:#fff; }",
      ".tx-section-title { margin:0 0 4px; padding:0; color:var(--view-brand-dark); font-size:12.5px; font-weight:700; letter-spacing:.01em; line-height:1.6; border-bottom:1px solid var(--view-line); }",
      ".tx-link-bar { display:flex; flex-wrap:wrap; gap:16px; align-items:center; margin:4px 0; padding:4px 8px; border:1px solid var(--view-line-strong); border-radius:6px; background:#f8fbff; }",
      ".tx-link-bar a { cursor:pointer; color:var(--view-brand); font-weight:600; }",
      ".tx-lines-head { padding:5px 0; margin-bottom:4px; background:#bfbfbf; color:#262626; font-size:12px; border-radius:4px 4px 0 0; }",
      ".tx-grid { flex:1 1 auto; min-width:0; min-height:0; border:1px solid #aebdcd; border-radius:8px; overflow:scroll; background:#fff; scrollbar-width:auto; -ms-overflow-style:auto; }",
      ".tx-grid .ant-table-thead > tr > th { position:sticky; top:0; z-index:2; }",
      ".tx-grid .ant-table-content, .tx-grid .ant-table-body { overflow-x:scroll !important; overflow-y:scroll !important; scrollbar-width:auto; }",
      ".tx-grid .ant-table-tbody > tr > td { border-bottom:1px solid #c5cfdb; }",
      ".tx-grid .ant-table-pagination.ant-pagination { position:sticky; bottom:0; z-index:2; margin:0; padding:8px; background:#fff; border-top:1px solid var(--view-line); }",
      /* Input standard: search filters (drawer) and transaction detail */
      ".tx-shell .ant-input, .tx-shell .ant-input-number, .tx-shell .ant-picker, .tx-shell .ant-input-affix-wrapper, .tx-shell .ant-select:not(.ant-select-customize-input) .ant-select-selector, .tx-drawer .ant-input, .tx-drawer .ant-input-number, .tx-drawer .ant-picker, .tx-drawer .ant-input-affix-wrapper, .tx-drawer .ant-select:not(.ant-select-customize-input) .ant-select-selector { border-color:#8c9db3; border-radius:4px; }",
      ".tx-shell .ant-input:hover, .tx-shell .ant-input:focus, .tx-shell .ant-input-number:hover, .tx-shell .ant-input-number-focused, .tx-shell .ant-picker:hover, .tx-shell .ant-picker-focused, .tx-shell .ant-select:not(.ant-select-disabled):hover .ant-select-selector, .tx-shell .ant-select-focused .ant-select-selector, .tx-drawer .ant-input:hover, .tx-drawer .ant-input:focus, .tx-drawer .ant-input-number:hover, .tx-drawer .ant-input-number-focused, .tx-drawer .ant-picker:hover, .tx-drawer .ant-picker-focused, .tx-drawer .ant-select:not(.ant-select-disabled):hover .ant-select-selector, .tx-drawer .ant-select-focused .ant-select-selector { border-color:#1890ff; }",
      ".tx-shell .ant-input[disabled], .tx-shell .ant-input-number-disabled, .tx-shell .ant-picker-disabled, .tx-shell .ant-select-disabled .ant-select-selector, .tx-drawer .ant-input[disabled], .tx-drawer .ant-input-number-disabled, .tx-drawer .ant-picker-disabled, .tx-drawer .ant-select-disabled .ant-select-selector { background:#f1f5f9; border-color:#aebdcd; color:#526174; }",
      ".tx-shell .ant-input-number-disabled .ant-input-number-input, .tx-shell .ant-picker-disabled input, .tx-drawer .ant-input-number-disabled .ant-input-number-input, .tx-drawer .ant-picker-disabled input { color:#526174; }",
      /* Checkbox standard: visible border in every checkbox of the view */
      ".tx-shell .ant-checkbox-inner, .tx-drawer .ant-checkbox-inner { border:1px solid #6b7c93; border-radius:3px; }",
      ".tx-shell .ant-checkbox-wrapper:hover .ant-checkbox-inner, .tx-shell .ant-checkbox:hover .ant-checkbox-inner, .tx-drawer .ant-checkbox-wrapper:hover .ant-checkbox-inner { border-color:#1890ff; }",
      ".tx-shell .ant-checkbox-checked .ant-checkbox-inner, .tx-drawer .ant-checkbox-checked .ant-checkbox-inner { background-color:#1890ff; border-color:#1890ff; }",
      ".tx-shell .ant-table { color:#183153; font-size:12px; }",
      ".tx-shell .ant-table-thead > tr > th { padding:6px 8px; background:#bfbfbf; color:#262626; border-bottom:1px solid #cbd1d8; font-weight:700; white-space:nowrap; }",
      ".tx-shell .ant-table-tbody > tr > td { padding:6px 8px; border-bottom:1px solid var(--view-line); }",
      ".tx-shell .ant-table-tbody > tr:hover > td { background:#b7d7ff; }",
      ".tx-shell .ant-table-pagination { margin:8px; }"
    ].join("\n");

    // ---- Reglas propias de esta vista ----
    var RCV_CSS = [
      ".rcv-sec { flex:1 1 0; min-height:0; display:flex; flex-direction:column; }",
      ".rcv-top { flex-grow:11; }",
      ".rcv-top > .tx-toolbar { flex:none; flex-wrap:nowrap; overflow-x:auto; white-space:nowrap; }",
      ".rcv-top > .tx-toolbar > * { flex-shrink:0; }",
      ".rcv-top > .tx-toolbar > .tx-section-title { margin:0 4px; border:0; }",
      ".rcv-bottom { flex-grow:9; }",
      ".rcv-sec-title { display:flex; align-items:center; gap:8px; min-width:0; }",
      ".rcv-sec-sub { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--view-muted); font-weight:500; }",
      ".rcv-push { flex:none; margin-left:auto; }",
      ".tx-toolbar .rcv-q { width:200px; }",
      ".tx-toolbar .rcv-filter { width:150px; }",
      ".rcv-ico svg { display:block; }",
      ".tx-grid.rcv-grid { overflow:scroll; }",
      ".rcv-grid .ant-table-body { overflow-anchor:none; overflow-x:scroll !important; overflow-y:scroll !important; }",
      ".rcv-grid .ant-table-tbody > tr.rcv-grp > td { background:#f8fafc; color:var(--view-brand-dark); border-bottom:1px solid var(--view-line-strong); cursor:pointer; }",
      ".rcv-grid .ant-table-tbody > tr.rcv-grp:hover > td { background:#eef1f5; }",
      ".rcv-grid .ant-table-tbody > tr.rcv-row { cursor:pointer; }",
      ".rcv-grid .ant-table-tbody > tr.rcv-row:hover > td { background:#b7d7ff; }",
      ".rcv-grid .ant-table-tbody > tr.rcv-sel > td, .rcv-grid .ant-table-tbody > tr.rcv-sel:hover > td { background:#86b4ff; }",
      ".rcv-grid .ant-table-tbody > tr.rcv-line:hover > td { background:#fff; }",
      ".rcv-grid .ant-radio-wrapper { margin:0; }",
      ".rcv-code { color:var(--view-brand-dark); font-weight:700; }",
      ".rcv-grp-h { display:inline-flex; align-items:center; gap:8px; font-size:12px; }",
      ".rcv-grp-h b { font-weight:700; }",
      ".rcv-grp-h .ant-tag { margin:0; }",
      ".rcv-grp-dates { color:var(--view-muted); font-weight:500; font-variant-numeric:tabular-nums; }",
      ".rcv-num, .rcv-num input { text-align:right; font-variant-numeric:tabular-nums; }",
      ".rcv-empty { flex:1 1 auto; min-height:0; display:flex; align-items:center; justify-content:center; border:1px solid #aebdcd; border-radius:8px; background:#fff; }",
      ".tx-drawer .ant-modal-header { border-bottom:2px solid #1e4b8f; }",
      ".tx-drawer .ant-modal-title { color:#15356b; font-size:15px; font-weight:700; }",
      ".tx-drawer .tx-section { margin:0; padding:4px 8px 0; border:1px solid #aebdcd; border-radius:8px; background:#fff; }",
      ".tx-drawer .tx-section-title { margin:0 0 8px; color:#15356b; font-size:12.5px; font-weight:700; letter-spacing:.01em; line-height:1.6; border-bottom:1px solid #e2e8f0; }",
      ".tx-drawer .ant-form-item { margin-bottom:10px; }",
      ".tx-drawer .ant-checkbox-inner { border:1px solid #6b7c93; border-radius:3px; }",
      ".tx-drawer { --view-ink:#1e293b; --view-muted:#64748b; --view-line:#e2e8f0; --view-line-strong:#cbd5e1; --view-page:#f4f6fa; --view-brand:#1e4b8f; --view-brand-dark:#15356b; --view-good:#137a4c; --view-bad:#cf1322; }",
      ".tx-drawer .ant-drawer-header { padding:10px 16px; background:#f4f6fa; border-bottom:2px solid #1e4b8f; }",
      ".tx-drawer .ant-drawer-title { color:#15356b; font-size:15px; font-weight:700; }",
      ".tx-drawer .ant-drawer-body { padding:8px; display:flex; flex-direction:column; min-height:0; background:#f4f6fa; }",
      ".rcv-pdrawer.ant-modal { top:32px; max-width:calc(100vw - 48px); padding-bottom:0; }",
      ".rcv-pdrawer.ant-modal .ant-modal-content { height:min(720px, calc(100vh - 96px)); display:flex; flex-direction:column; }",
      ".rcv-pdrawer.ant-modal .ant-modal-body { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; padding:8px; background:#f4f6fa; }",
      ".rcv-pdrawer.ant-modal .ant-modal-footer { flex:0 0 auto; margin-top:0; padding:8px 16px; }",
      ".tx-drawer .ant-table { color:#183153; font-size:12px; }",
      ".tx-drawer .ant-table-thead > tr > th { padding:6px 8px; background:#bfbfbf; color:#262626; border-bottom:1px solid #cbd1d8; font-weight:700; line-height:1.25; }",
      ".tx-drawer .ant-table-tbody > tr > td { padding:6px 8px; border-bottom:1px solid #c5cfdb; }",
      ".tx-drawer .ant-table-tbody > tr.rcv-prow:hover > td { background:#b7d7ff; }",
      ".tx-drawer .ant-input-number { width:100%; }",
      ".rcv-pp { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }",
      ".rcv-pp > .tx-section { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; margin:0; padding:8px; }",
      ".rcv-pdrawer .rcv-pp .tx-grid { overflow:scroll; }",
      ".rcv-alerts { flex:0 0 auto; display:flex; flex-direction:column; gap:4px; margin:0 0 4px; }",
      ".rcv-alerts .ant-alert { padding:6px 12px; }",
      ".rcv-acts { display:inline-flex; align-items:center; gap:2px; }",
      ".rcv-tot { font-weight:700; font-variant-numeric:tabular-nums; }",
      ".rcv-grp-h .rcv-grp-add.ant-btn { height:22px; padding:0 6px; font-size:12px; }",
      ".rcv-picker { display:flex; gap:4px; }",
      ".rcv-picker > .ant-select { flex:1 1 auto; min-width:0; }",
      ".rcv-picker .tx-action.ant-btn-icon-only { flex:0 0 32px; width:32px; padding:0; }",
      ".rcv-sub-bar { display:flex; align-items:center; gap:8px; margin:0 0 8px; }",
      ".rcv-limit input[readonly] { background:#f4f6fa; color:#526174; }",
      ".rcv-wf { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; }",
      ".rcv-wf .ant-tag { margin:0; }",
      ".rcv-wf-pop { display:flex; flex-direction:column; align-items:flex-start; gap:4px; min-width:240px; max-width:360px; }",
      ".rcv-wf-pop .ant-progress { width:100%; }",
      ".rcv-wf-moves { display:flex; gap:6px; margin-top:4px; }",
      ".rcv-wf-pop .ant-alert { width:100%; white-space:normal; }",
      ".rcv-create .ant-radio-group { display:flex; }",
      ".rcv-create .ant-radio-button-wrapper { flex:1 1 0; text-align:center; }",
      ".rcv-create .ant-radio-button-wrapper:not(.ant-radio-button-wrapper-checked):not(.ant-radio-button-wrapper-disabled) { border-color:#8c9db3; }",
      ".rcv-create .ant-radio-button-wrapper:not(.ant-radio-button-wrapper-checked) + .ant-radio-button-wrapper:not(.ant-radio-button-wrapper-checked)::before { background-color:#8c9db3; }",
      ".rcv-create .ant-picker { width:100%; }",
      ".rcv-col { color:#64748b; font-size:11px; font-weight:400; margin-left:6px; }",
      ".rcv-lform .ant-form-item { margin-bottom:10px; }",
      ".rcv-lhint { color:#64748b; font-size:12px; }",
      ".rcv-lempty { display:flex; flex-direction:column; align-items:flex-start; gap:8px; margin:0 0 8px; }"
    ].join("\n");

    // ---- Contratos reales (GetContracts, solo lectura) ----
    const PERIODS = { 1: 'Monthly', 2: 'Bimonthly', 3: 'Quarterly', 4: 'Four-monthly', 6: 'Semiannual', 12: 'Annual' };
    const typeOf = (c) => (c.facultive ? 'Facultative' : c.catastrophic ? 'Catastrophic' : c.proportional ? 'Proportional' : 'Non-proportional');
    const STATE_COLOR = { APPROVED: 'green', APROVED: 'green', ACTIVE: 'green', RENOVADO: 'blue', DRAFT: 'default', REGISTRADO: 'default' };
    const isApproved = (c) => ['APPROVED', 'APROVED', 'ACTIVE'].indexOf(String(c.entityState || '').toUpperCase()) >= 0;
    // Fecha (YYYY-MM-DD) de effectiveDate / endDate, que llegan con hora.
    const isoDay = (v) => (v ? moment(v).format('YYYY-MM-DD') : '');
    const toContract = (c) => ({
      id: c.id,
      code: String(c.code || ''),
      name: c.name || '',
      type: typeOf(c),
      period: c.accountPeriodicty,
      currency: c.currency || '',
      range: null,
      obs: c.description || '',
      from: isoDay(c.effectiveDate),
      to: isoDay(c.endDate),
      state: c.Process ? c.Process.estado || '' : '',
      entityState: c.Process ? c.Process.entityState || '' : '',
      active: !!c.active,
      catastrophic: !!c.catastrophic,
      process: c.Process || null
    });

    // ---- Utilidades de presentación ----
    const TODAY = moment().format('YYYY-MM-DD');
    const dmy = (iso) => (iso ? moment(iso, 'YYYY-MM-DD').format('DD/MM/YYYY') : '');
    // Marcas diacríticas U+0300-U+036F escritas como escape: los caracteres literales llegaron convertidos a «`-?» a la
    // copia «bk» y la vista no compilaba (MSN-000310).
    const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const uniq = (a) => a.filter((v, i) => a.indexOf(v) === i);
    const byText = (a, b) => String(a).localeCompare(String(b));
    const periodLabel = (v) => (PERIODS[v] ? t(PERIODS[v]) : v === null || v === undefined ? '' : String(v));
    const required = () => [{ required: true, message: t('This field is required') }];
    // Group only the integer part. Preserve the sign, decimal point and trailing digits while typing.
    const numberText = (value) => value === undefined || value === null ? '' : String(value).trim();
    const ungroupNumber = (value) => numberText(value).replace(/,/g, '');
    const formatNumber = (value) => {
      const text = numberText(value);
      if (!/^[+-]?\d*(?:\.\d*)?$/.test(text)) return text;
      return text.replace(/^[+-]?\d+/, (whole) => whole.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
    };
    const formatPercentNumber = (value) => {
      const text = numberText(value);
      if (!text) return '';
      const n = Number(ungroupNumber(text));
      return Number.isFinite(n) ? formatNumber(n.toFixed(2)) : formatNumber(text);
    };
    function checkNumberPaste(event) {
      const text = event.clipboardData.getData('text').trim();
      if (text.includes(',') && !/^[+-]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(text)) {
        event.preventDefault();
        A.message.warning(t('Use a decimal point. Example: 1,234.56.'));
      }
    }
    const numberInputProps = {
      className: 'rcv-num',
      formatter: formatNumber,
      parser: ungroupNumber,
      onPaste: checkNumberPaste
    };
    const signedNumber = (value, display) => {
      const n = Number(value);
      if (!numberText(value) || !Number.isFinite(n)) return numberText(value);
      const color = n > 0 ? '#237804' : n < 0 ? '#cf1322' : '#262626';
      return <span className="rcv-num" style={{ color: color, fontWeight: n === 0 ? 400 : undefined }}>{display}</span>;
    };
    const numberCell = (v) => signedNumber(v, formatNumber(v));
    const pct = (v) => signedNumber(v, Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    const lineKey = (v) => (v === undefined || v === null ? '' : String(v));
    const parseJson = (s) => {
      try {
        return JSON.parse(s);
      } catch (e) {
        return null;
      }
    };

    // ---- Vigencias: cada contrato (generación) de un mismo código ----
    // Estado de la vigencia por fechas: Active (desde <= hoy <= hasta), Expired (hasta < hoy), Future (desde > hoy).
    const periodStatus = (c) => (!c.from || !c.to ? '' : c.to < TODAY ? 'Expired' : c.from > TODAY ? 'Future' : 'Active');
    const PERIOD_COLOR = { Active: 'green', Expired: 'default', Future: 'blue' };
    // Más reciente primero: fecha de inicio descendente y, a igual fecha, número de contrato descendente.
    const byStartDesc = (a, b) => String(b.from || '').localeCompare(String(a.from || '')) || b.id - a.id;
    // Vigencia de referencia de un código: la vigente hoy; si no hay, la de inicio más reciente.
    const referenceOf = (items) => {
      const sorted = items.slice().sort(byStartDesc);
      return sorted.filter((c) => periodStatus(c) === 'Active')[0] || sorted[0] || null;
    };

    // ---- Lo mismo que lee la pestaña nativa «Participantes» ----
    // Roles de contacto ($.Reinsurance.contactRoles; brokerContactRoles para el intermediario, si es una lista) y la
    // expresión del nombre del contacto ($.Contacts.fullNameFields), del perfil de configuración que carga la SPA.
    const profile = () => (window.global && window.global.configProfile ? window.global.configProfile : {});
    const listOr = (v) => (Array.isArray(v) ? v : []);
    const rolesOf = (reins) => {
      const contact = listOr(reins ? reins.contactRoles : null);
      const broker = listOr(reins ? reins.brokerContactRoles : null);
      return { contact: contact, broker: broker.length > 0 ? broker : contact };
    };
    const LEGACY_NAME = "(RTRIM(ISNULL([name],''))+' '+RTRIM(ISNULL(surname1,''))+' '+RTRIM(ISNULL(surname2,'')))";
    const NAME_FIELDS = ['name', 'middleName', 'surname1', 'surname2'];
    const nameExpr = () => {
      const cfg = profile().Contacts ? profile().Contacts.fullNameFields : undefined;
      if (!Array.isArray(cfg)) return LEGACY_NAME;
      const fields = cfg.filter((f) => NAME_FIELDS.indexOf(f) >= 0);
      if (!fields.length) return LEGACY_NAME;
      return '(' + fields.map((f) => "RTRIM(ISNULL([" + f + "],''))").join("+' '+") + ')';
    };
    const roleFilter = (roles) => (roles && roles.length ? 'id in (SELECT contactId from ContactRole WHERE role IN (' + roles.map((r) => "'" + r + "'").join(',') + ')) AND ' : '');
    // Líneas del comportamiento del contrato: entradas de Lines / Lines<acción> y capas de Cat.
    const configuredLines = (json) => {
      const cfg = parseJson(json);
      if (!cfg || typeof cfg !== 'object') return [];
      const ids = [];
      Object.keys(cfg)
        .filter((k) => (k.indexOf('Lines') === 0 || k === 'Cat') && Array.isArray(cfg[k]))
        .forEach((k) =>
          cfg[k].forEach((l) => {
            if (l && l.id !== undefined && l.id !== null && l.id !== '' && ids.indexOf(String(l.id)) < 0) ids.push(String(l.id));
          })
        );
      return ids;
    };
    const behaviourValue = (cfg, key, dflt) => (cfg && cfg.Participants && cfg.Participants[key] !== undefined ? cfg.Participants[key] : dflt);

    const ICONS = {
      plus: 'M8 3v10M3 8h10',
      edit: 'M3 13h3l7-7l-3-3l-7 7zM8.5 4.5l3 3',
      close: 'M4 4l8 8M12 4l-8 8',
      reload: 'M13 8a5 5 0 1 1-1.46-3.54M13 2.5v3h-3',
      search: 'M10.3 10.3l3.2 3.2M11.5 7a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0',
      trash: 'M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.7 9h6.6l.7-9',
      down: 'M4 6l4 4l4-4',
      right: 'M6 4l4 4l-4 4',
      left: 'M10 4l-4 4l4 4',
      save: 'M3 2.5h8l2.5 2.5v8.5h-10.5zM5 2.5v3.5h5v-3.5M5 13.5v-4h6v4',
      building: 'M2 14h12M3.5 14V2.5h6V14M9.5 6.5h3V14M5.5 5h2M5.5 7.5h2M5.5 10h2',
      team: 'M8.2 5a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0M2 13.5c0-2.3 1.8-4 4-4s4 1.7 4 4M10.5 3.2a2 2 0 0 1 0 3.9M11.8 9.7c1.3.5 2.2 1.9 2.2 3.8',
      doc: 'M4 1.5h5.5l3 3v10h-8.5zM9.5 1.5v3h3M6 8h4.5M6 10.5h4.5',
      flow: 'M2.5 3.5h4v3h-4zM9.5 9.5h4v3h-4zM4.5 6.5v4.5h5'
    };
    const Ico = (p) => (
      <span className="anticon rcv-ico">
        <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={ICONS[p.n]} />
        </svg>
      </span>
    );

    // Alto real del contenedor de la grilla: la tabla usa su propio scroll vertical con encabezado fijo (se descuenta
    // el alto medido del encabezado, que en el panel de participantes ocupa más de una línea).
    const GRID_HEAD_H = 36;
    const useBoxHeight = () => {
      const [el, setEl] = useState(null);
      const [h, setH] = useState(0);
      useEffect(() => {
        if (!el) return undefined;
        const fit = () => {
          const head = el.querySelector('.ant-table-header');
          setH(el.clientHeight - (head ? head.offsetHeight : GRID_HEAD_H));
        };
        fit();
        const ro = window.ResizeObserver ? new window.ResizeObserver(fit) : null;
        if (ro) ro.observe(el);
        window.addEventListener('resize', fit);
        return () => {
          if (ro) ro.disconnect();
          window.removeEventListener('resize', fit);
        };
      }, [el]);
      return [setEl, Math.max(80, h)];
    };

    const StateTag = (p) =>
      p.state ? (
        <A.Tag color={STATE_COLOR[String(p.entityState || '').toUpperCase()] || 'gold'} title={p.entityState} style={{ marginRight: 0 }}>
          {p.state}
        </A.Tag>
      ) : null;

    const PeriodTag = (p) => {
      const s = periodStatus(p.contract);
      return s ? (
        <A.Tag color={PERIOD_COLOR[s]} style={{ marginRight: 0 }}>
          {t(s)}
        </A.Tag>
      ) : null;
    };

    const SELECT_PERIOD = () => t('Select a validity period from the list');

    const EditButton = (p) => {
      const btn = (
        <A.Button type="primary" className="tx-action" icon={<Ico n="edit" />} disabled={!p.contract} onClick={p.onClick}>
          {t('Edit contract')}
        </A.Button>
      );
      return p.contract ? btn : <A.Tooltip title={SELECT_PERIOD()}>{btn}</A.Tooltip>;
    };

    const DeleteButton = (p) => {
      const c = p.contract;
      const reason = !c ? SELECT_PERIOD() : isApproved(c) ? t('An approved contract cannot be deleted') : '';
      const btn = (
        <A.Button className="tx-action tx-danger" icon={<Ico n="trash" />} disabled={!!reason}>
          {t('Delete')}
        </A.Button>
      );
      if (reason) return <A.Tooltip title={reason}>{btn}</A.Tooltip>;
      return (
        <A.Popconfirm
          title={t('Delete contract {{id}} "{{name}}"?', { id: c.id, name: c.name })}
          okText={t('Delete')}
          cancelText={t('Cancel')}
          okButtonProps={{ danger: true }}
          onConfirm={() => A.message.info(t('Skeleton view: the contract was not deleted. Deleting contracts has no logic yet.'))}
        >
          {btn}
        </A.Popconfirm>
      );
    };

    const ParticipantsButton = (p) => {
      const btn = (
        <A.Button className="tx-action" icon={<Ico n="team" />} disabled={!p.contract} onClick={p.onClick}>
          {t('Participants')}
        </A.Button>
      );
      return p.contract ? btn : <A.Tooltip title={SELECT_PERIOD()}>{btn}</A.Tooltip>;
    };

    // ---- MSN-000310 · «New»: los datos de la pestaña «Main» de la pantalla nativa del contrato ----
    // Mismos campos, obligatorios, listas y valores iniciales. Graba como la nativa: AddOrUpdateContract con
    // {operation:'ADD'}; el servidor inicia el flujo que asigna la tabla de flujos (Main.workflowTableId), lo deja
    // asociado al contrato (processId) y lo graba inactivo hasta que el flujo lo apruebe.
    const OPERATIONAL_METHODS = [
      { value: 1, label: 'Risk attaching (underwritting year)' },
      { value: 2, label: 'Loss occuring during (accident year)' },
      { value: 3, label: 'Clean-cut (accounting year)' }
    ];
    const ACCOUNT_PERIODICITIES = [{ value: 3, label: 'Quarterly' }, { value: 12, label: 'Yearly' }, { value: 1, label: 'Monthly' }];
    const DISTRIBUTION_MODES = [{ value: 0, label: 'Standard' }, { value: 1, label: 'Accrued end of month' }, { value: 2, label: 'Hybrid' }];
    const LIQUIDATION_METHODS = [{ value: 0, label: 'Traditional' }, { value: 1, label: 'Cash basis' }];
    const translated = (list) => list.map((o) => ({ value: o.value, label: t(o.label) }));
    const requiredText = () => [{ required: true, whitespace: true, message: t('This field is required') }];
    // Fechas como día calendario, igual que las vigencias existentes: desde las 00:00:00, hasta las 23:59:59.
    const dayStart = (m) => (m ? m.format('YYYY-MM-DD') + 'T00:00:00' : undefined);
    const dayEnd = (m) => (m ? m.format('YYYY-MM-DD') + 'T23:59:59' : undefined);
    // Protección de retención: contratos activos (catastróficos para la CAT), «código-nombre-fin» como en la nativa; en
    // la edición, sin el propio contrato (excludeId de la nativa) y con el ya guardado aunque hoy no califique.
    const protectionOptions = (contracts, cat, excludeId, current) =>
      contracts
        .filter((c) => c.id !== excludeId && (c.id === current || (c.active && (!cat || c.catastrophic))))
        .sort((a, b) => byText(a.code, b.code) || b.id - a.id)
        .map((c) => ({ value: c.id, label: c.code + '-' + c.name + (c.to ? '-' + dmy(c.to) : '') }));

    // ---- MSN-000019 · «Edit contract»: el mismo formulario que «New», con los valores del contrato ----
    // AddOrUpdateContract reemplaza la fila entera (y sus Tags): se lee el contrato completo al abrir y otra vez justo
    // antes de grabar, se ponen encima los campos del formulario y se manda con {operation:'UPDATE'} (con 'ADD', como
    // hace la pantalla nativa al editar, la tabla de flujos abre un proceso huérfano). Si otro cambió alguno de estos
    // campos mientras el formulario estaba abierto, no graba. Enteros y decimales no anulables: vacío = 0, como la nativa.
    const CONTRACT_FORM_KEYS = ['name', 'contactId', 'code', 'Tags', 'description', 'inward', 'proportional', 'facultive', 'operationalMethod',
      'accountPeriodicty', 'distributionMode', 'perInsuredDistribution', 'subParticipantLiquidation', 'liquidationMethod',
      'retentionProtectionContractId', 'retentionProtectionCatContractId', 'operatingAccountId', 'cashCall', 'active', 'catastrophic',
      'catMinClaimsPerEvent', 'autoReinstatement', 'minDepositPremium', 'currency', 'effectiveDate', 'endDate', 'nextAccountDate', 'configStoreId'];
    const CONTRACT_DATES = ['effectiveDate', 'endDate', 'nextAccountDate'];
    const CONTRACT_NOT_NULL = ['operationalMethod', 'accountPeriodicty', 'distributionMode', 'liquidationMethod', 'cashCall', 'catMinClaimsPerEvent', 'minDepositPremium'];
    const CONTRACT_NULLABLE = ['description', 'currency', 'operatingAccountId', 'retentionProtectionContractId', 'retentionProtectionCatContractId', 'configStoreId'];
    // Relaciones que GetContracts puede traer: no viajan en el UPDATE (Tags va aparte, como en la nativa).
    const CONTRACT_RELATIONS = ['Process', 'Contact', 'Form', 'ConfigStore', 'OperatingAccount', 'Cessions', 'Accounts', 'Participants', 'Liquidations', 'Changes', 'Installments'];
    const errorText = (e) => (e && (e.message || e.msg) ? e.message || e.msg : String(e));
    async function readContract(id) {
      const r = await exe('GetContracts', { filter: 'id=' + Number(id), include: ['Tags'] });
      if (!r || !r.ok) throw new Error(r && r.msg ? r.msg : t('No answer from the server.'));
      const row = Array.isArray(r.outData) ? r.outData.filter((item) => item.id === Number(id))[0] : null;
      if (!row) throw new Error(t('The contract could not be read.'));
      if (!Array.isArray(row.Tags)) throw new Error(t('The complete contract tags could not be read. Saving is disabled to preserve them.'));
      return row;
    }
    // YAML de comportamiento vigente del contrato: el del Config Store vinculado o el propio.
    async function contractYaml(row) {
      if (!row.configStoreId) return row.config || '';
      const r = await exe('RepoConfigStore', { operation: 'GET', filter: 'id=' + Number(row.configStoreId) });
      if (!r || !r.ok) throw new Error(r && r.msg ? r.msg : t('No answer from the server.'));
      const store = Array.isArray(r.outData) ? r.outData[0] : null;
      if (!store || typeof store.config !== 'string') throw new Error(t('The linked Config Store YAML could not be read.'));
      return store.config;
    }
    const tagsOf = (row) => listOr(row.Tags).map((x) => x.tag);
    const contractFormValues = (row) => {
      const v = {};
      CONTRACT_FORM_KEYS.forEach((k) => {
        v[k] = row[k] === null ? undefined : row[k];
      });
      v.Tags = tagsOf(row);
      // 0 = sin elegir (el servidor guarda 0 cuando «New» los deja vacíos); al grabar vacío vuelve a ser 0.
      ['operationalMethod', 'accountPeriodicty'].forEach((k) => {
        if (v[k] === 0) v[k] = undefined;
      });
      CONTRACT_DATES.forEach((k) => {
        v[k] = row[k] ? moment(row[k]) : undefined;
      });
      return v;
    };
    // Huella de los campos del formulario: si cambió entre la apertura y el guardado, otro editó el contrato.
    const contractPrint = (row) => JSON.stringify(CONTRACT_FORM_KEYS.map((k) => (k === 'Tags' ? tagsOf(row).slice().sort() : row[k] === undefined ? null : row[k])));
    // Fecha: si el día no cambió se conserva el valor guardado (con su hora); si cambió, día calendario como en «New».
    const formDate = (m, saved, toText) => (!m ? null : saved && moment(saved).format('YYYY-MM-DD') === m.format('YYYY-MM-DD') ? saved : toText(m));
    const isEmpty = (v) => v === undefined || v === null || v === '';
    // Campos del formulario como los graba la nativa. saved = contrato leído (edición): conserva lo que no se muestra.
    const contractData = (v, id, saved) => ({
      name: v.name.trim(),
      contactId: v.contactId,
      code: v.code.trim(),
      Tags: (v.Tags || []).map((tag) => ({ tag: tag, contractId: id })),
      description: v.description,
      inward: v.inward,
      proportional: v.proportional,
      facultive: v.facultive,
      operationalMethod: v.operationalMethod,
      accountPeriodicty: v.accountPeriodicty,
      distributionMode: v.distributionMode,
      perInsuredDistribution: !!v.perInsuredDistribution,
      subParticipantLiquidation: !!v.subParticipantLiquidation,
      liquidationMethod: v.liquidationMethod,
      retentionProtectionContractId: v.retentionProtectionContractId,
      retentionProtectionCatContractId: v.retentionProtectionCatContractId,
      operatingAccountId: v.operatingAccountId,
      cashCall: v.cashCall,
      active: !!v.active,
      catastrophic: !!v.catastrophic,
      catMinClaimsPerEvent: v.catastrophic ? v.catMinClaimsPerEvent : saved ? saved.catMinClaimsPerEvent : undefined,
      autoReinstatement: v.catastrophic ? !!v.autoReinstatement : saved ? saved.autoReinstatement : undefined,
      minDepositPremium: v.catastrophic ? v.minDepositPremium : saved ? saved.minDepositPremium : undefined,
      currency: v.currency,
      effectiveDate: saved ? formDate(v.effectiveDate, saved.effectiveDate, dayStart) : dayStart(v.effectiveDate),
      endDate: saved ? formDate(v.endDate, saved.endDate, dayEnd) : dayEnd(v.endDate),
      nextAccountDate: saved ? formDate(v.nextAccountDate, saved.nextAccountDate, dayStart) : dayStart(v.nextAccountDate),
      configStoreId: v.configStoreId
    });

    // Cuenta operativa: la búsqueda por número de cuenta del selector de cuentas nativo (RepoAccount, 10 resultados).
    const OperatingAccountSelect = (p) => {
      const box = useState(() => ({ q: '' }))[0];
      const [opts, setOpts] = useState([]);
      const [fetching, setFetching] = useState(false);
      // MSN-000019 · En la edición la cuenta guardada se muestra con su número, no con su id.
      const [cur, setCur] = useState(null);
      useEffect(() => {
        if (!p.value || (cur && cur.value === p.value) || opts.some((o) => o.value === p.value)) return;
        exe('RepoAccount', { operation: 'GET', filter: 'id=' + Number(p.value), size: 1 }).then((r) => {
          const a = r && r.ok && Array.isArray(r.outData) ? r.outData[0] : null;
          setCur({ value: p.value, label: a ? a.accNo + (a.currency ? ' · ' + a.currency : '') : String(p.value) });
        });
      }, [p.value]);
      const search = (v) => {
        box.q = v;
        if (!v) {
          setFetching(false);
          return;
        }
        setFetching(true);
        exe('RepoAccount', { operation: 'GET', filter: "accNo LIKE N'%" + String(v).replace(/'/g, "''") + "%'", size: 10 }).then((r) => {
          if (box.q !== v) return;
          setFetching(false);
          const list = r && r.ok && Array.isArray(r.outData) ? r.outData : [];
          setOpts(list.map((a) => ({ value: a.id, label: a.accNo + (a.currency ? ' · ' + a.currency : '') })));
        });
      };
      return (
        <A.Select
          showSearch
          allowClear
          showArrow={false}
          filterOption={false}
          value={p.value === null ? undefined : p.value}
          options={(cur && !opts.some((o) => o.value === cur.value) ? [cur] : []).concat(opts)}
          notFoundContent={fetching ? <A.Spin size="small" /> : null}
          onSearch={search}
          onChange={(v) => p.onChange && p.onChange(v)}
        />
      );
    };

    // Creation and editing share the form regardless of workflow state.
    const ContractFormModal = (p) => {
      const editId = p.contractId || null;
      const [form] = A.Form.useForm();
      const box = useState(() => ({ alive: true, loaded: null }))[0];
      const [tab, setTab] = useState('general');
      const [vals, setVals] = useState({});
      const [currencies, setCurrencies] = useState([]);
      const [stores, setStores] = useState([]);
      const [busy, setBusy] = useState(false);
      const [loading, setLoading] = useState(!!editId);
      const [loaded, setLoaded] = useState(!editId);
      const [stale, setStale] = useState(false);
      const [error, setError] = useState('');
      useEffect(() => {
        box.alive = true;
        exe('RepoCurrency', { operation: 'GET' }).then((r) => {
          const list = r && r.ok && Array.isArray(r.outData) ? r.outData.filter((c) => c.enabled) : [];
          if (box.alive) setCurrencies(list.map((c) => ({ value: c.code, label: c.name || c.code })));
        });
        exe('RepoConfigStore', { operation: 'GET' }).then((r) => {
          const list = r && r.ok && Array.isArray(r.outData) ? r.outData : [];
          if (box.alive) setStores(list.map((s) => ({ value: s.id, label: s.name })));
        });
        if (editId) load();
        return () => {
          box.alive = false;
        };
      }, []);
      function load() {
        setLoading(true);
        setError('');
        setStale(false);
        readContract(editId)
          .then((row) => {
            if (!box.alive) return;
            const v = contractFormValues(row);
            box.loaded = row;
            form.resetFields();
            form.setFieldsValue(v);
            setVals(v);
            setLoaded(true);
            setLoading(false);
          })
          .catch((e) => {
            if (!box.alive) return;
            setError(errorText(e));
            setLoading(false);
          });
      }
      const locked = busy || loading || !loaded;
      const codes = uniq(p.contracts.map((c) => c.code).filter((c) => c !== '')).sort(byText).map((c) => ({ value: c }));
      const close = () => {
        if (busy) return;
        if (!form.isFieldsTouched()) {
          p.onClose();
          return;
        }
        A.Modal.confirm({ title: t('¿Descartar los cambios sin guardar?'), okText: t('Discard'), cancelText: t('Cancel'), onOk: p.onClose });
      };
      // Campo restringido por FieldRule: el servidor no graba nada y devuelve los campos; como la nativa, se revierten en
      // el formulario y se ofrece el pedido de cambio (AddContractChange).
      function askChange(r, sent) {
        const was = r.outData && !Array.isArray(r.outData) ? r.outData : box.loaded;
        const before = {};
        const after = {};
        listOr(r.unauthorized).forEach((f) => {
          before[f] = was[f];
          after[f] = sent[f];
        });
        const back = contractFormValues(Object.assign({}, box.loaded, before));
        const revert = {};
        listOr(r.unauthorized).forEach((f) => {
          if (CONTRACT_FORM_KEYS.indexOf(f) >= 0) revert[f] = back[f];
        });
        form.setFieldsValue(revert);
        setVals(Object.assign({}, vals, revert));
        setError(r.msg);
        A.Modal.confirm({
          title: t('Restricted change'),
          content: r.msg,
          okText: t('Yes'),
          cancelText: t('No'),
          onOk: () =>
            exe('AddContractChange', { contractId: editId, jBefore: JSON.stringify(before), JAfter: JSON.stringify(after), operation: r.changeOperation }).then((r2) => {
              if (r2 && r2.ok) A.message.success(r2.msg);
              else A.message.error(r2 && r2.msg ? r2.msg : t('The change request could not be created.'));
            })
        });
      }
      async function update(v) {
        setBusy(true);
        try {
          const fresh = await readContract(editId);
          if (!box.alive) return;
          if (contractPrint(fresh) !== contractPrint(box.loaded)) {
            setStale(true);
            throw new Error(t('El contrato cambió desde que se abrió este formulario. No se guardó nada; use «Recargar» para traer sus valores actuales (se descartan los cambios del formulario).'));
          }
          const data = Object.assign({}, fresh, contractData(v, editId, fresh));
          CONTRACT_RELATIONS.forEach((k) => {
            delete data[k];
          });
          CONTRACT_NOT_NULL.forEach((k) => {
            if (isEmpty(data[k])) data[k] = 0;
          });
          CONTRACT_NULLABLE.forEach((k) => {
            if (isEmpty(data[k])) data[k] = null;
          });
          const r = await exe('AddOrUpdateContract', data, { operation: 'UPDATE' });
          if (!box.alive) return;
          if (r && r.ok) {
            A.message.success(r.msg);
            p.onSaved(editId, data.code);
          } else if (r && r.changeRequest) askChange(r, data);
          else setError(r && r.msg ? r.msg : t('No answer from the server.'));
        } catch (e) {
          if (box.alive) setError(errorText(e));
        } finally {
          if (box.alive) setBusy(false);
        }
      }
      const save = () => {
        if (locked) return;
        setError('');
        form
          .validateFields()
          .then((v) => {
            if (editId) {
              update(v);
              return;
            }
            const data = Object.assign({ id: 0 }, contractData(v, 0, null));
            Object.keys(data).forEach((k) => {
              if (isEmpty(data[k])) delete data[k];
            });
            data.config = '';
            setBusy(true);
            exe('AddOrUpdateContract', data, { operation: 'ADD' }).then((r) => {
              setBusy(false);
              if (r && r.ok) {
                const row = Array.isArray(r.outData) ? r.outData[0] : r.outData;
                A.message.success(r.msg);
                p.onSaved(row && row.id ? row.id : null, row && row.code ? String(row.code) : data.code);
              } else setError(r && r.msg ? r.msg : t('No answer from the server.'));
            });
          })
          .catch((e) => {
            if (e && e.errorFields && e.errorFields.length) setTab('general');
            else setError(errorText(e));
          });
      };
      const radio = (yes, no) => (
        <A.Radio.Group buttonStyle="solid">
          <A.Radio.Button value={true}>{t(yes)}</A.Radio.Button>
          <A.Radio.Button value={false}>{t(no)}</A.Radio.Button>
        </A.Radio.Group>
      );
      const title = editId ? t('Edit contract {{id}}', { id: editId }) : t('New contract');
      const footer = [
        <A.Button key="cancel" className="tx-action" disabled={busy} onClick={close}>{t('Cancel')}</A.Button>,
        <A.Button key="save" type="primary" className="tx-action" icon={<Ico n="save" />} loading={busy} disabled={loading || !loaded || stale} onClick={save}>{t('Save')}</A.Button>
      ];
      const general = (
        <React.Fragment>
          <A.Row gutter={16}>
            <A.Col xs={24} lg={8}>
              <A.Form.Item label={t('Contract Name')} name="name" rules={requiredText()}>
                <A.Input />
              </A.Form.Item>
              <A.Form.Item label={vals.inward ? t('Cedant') : t('Lead Reinsurer')} name="contactId" rules={required()}>
                <ContactPicker roles={[]} allowNew disabled={locked} />
              </A.Form.Item>
              <A.Form.Item label={t('Code')} name="code" rules={requiredText()}>
                <A.AutoComplete options={codes} filterOption={(input, o) => norm(o.value).indexOf(norm(input)) >= 0} />
              </A.Form.Item>
              <A.Form.Item label={t('Tags')} name="Tags">
                <A.Select mode="tags" allowClear tokenSeparators={[',']} placeholder={t('Optional categorization tags')} />
              </A.Form.Item>
              <A.Form.Item label={t('Description')} name="description">
                <A.Input.TextArea rows={4} placeholder={t('Free text contact description')} />
              </A.Form.Item>
            </A.Col>
            <A.Col xs={24} lg={8}>
              <A.Form.Item label={t('Direction')} name="inward" rules={required()}>
                {radio('Inward', 'Outward')}
              </A.Form.Item>
              <A.Form.Item label={t('Type')} name="proportional" rules={required()}>
                {radio('Proportional', 'Non-Proportional')}
              </A.Form.Item>
              <A.Form.Item label={t('Faculty')} name="facultive" rules={required()}>
                {radio('Facultive', 'Automatic')}
              </A.Form.Item>
              <A.Form.Item label={t('Distribution Mode')} name="distributionMode" rules={required()}>
                <A.Select options={translated(DISTRIBUTION_MODES)} />
              </A.Form.Item>
              <A.Row gutter={8}>
                <A.Col span={12}>
                  <A.Form.Item label={t('Active')} name="active" valuePropName="checked">
                    <A.Switch />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Catastrophic')} name="catastrophic" valuePropName="checked">
                    <A.Switch />
                  </A.Form.Item>
                </A.Col>
              </A.Row>
            </A.Col>
            <A.Col xs={24} lg={8}>
              <A.Form.Item label={t('System ID')}>
                <A.Input disabled value={editId ? String(editId) : undefined} placeholder={t('Assigned when saved')} />
              </A.Form.Item>
              <A.Form.Item label={t('Currency')} name="currency">
                <A.Select allowClear showSearch optionFilterProp="label" placeholder={t('Currency')} options={currencies} />
              </A.Form.Item>
              <A.Form.Item label={t('Effective')} name="effectiveDate">
                <A.DatePicker format="DD/MM/YYYY" />
              </A.Form.Item>
              <A.Form.Item label={t('End')} name="endDate">
                <A.DatePicker format="DD/MM/YYYY" />
              </A.Form.Item>
              <A.Form.Item label={t('Account Periodicity')} name="accountPeriodicty" rules={required()}>
                <A.Select allowClear options={translated(ACCOUNT_PERIODICITIES)} />
              </A.Form.Item>
              <A.Form.Item label={t('Next Account Date')} name="nextAccountDate">
                <A.DatePicker format="DD/MM/YYYY" />
              </A.Form.Item>
            </A.Col>
          </A.Row>
          {vals.catastrophic ? (
            <A.Row gutter={16}>
              <A.Col xs={24} lg={8}>
                <A.Form.Item label={t('Min Claims Per Event')} name="catMinClaimsPerEvent" rules={required()}>
                  <A.InputNumber {...numberInputProps} min={0} />
                </A.Form.Item>
              </A.Col>
              <A.Col xs={24} lg={8}>
                <A.Form.Item label={t('Reinstatement')} name="autoReinstatement" valuePropName="checked">
                  <A.Switch />
                </A.Form.Item>
              </A.Col>
              <A.Col xs={24} lg={8}>
                <A.Form.Item label={t('Min Deposit Premium')} name="minDepositPremium" rules={required()}>
                  <A.InputNumber {...numberInputProps} min={0} />
                </A.Form.Item>
              </A.Col>
            </A.Row>
          ) : null}
        </React.Fragment>
      );
      const advanced = (
        <A.Row gutter={16}>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Operational Method')} name="operationalMethod">
              <A.Select allowClear options={translated(OPERATIONAL_METHODS)} />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Liquidation Method')} name="liquidationMethod">
              <A.Select options={translated(LIQUIDATION_METHODS)} />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Configuration')} name="configStoreId">
              <A.Select allowClear showSearch optionFilterProp="label" options={stores} />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Retention Protection (XOL)')} name="retentionProtectionContractId">
              <A.Select allowClear showSearch optionFilterProp="label" placeholder={t('Please select contract')} options={protectionOptions(p.contracts, false, editId, vals.retentionProtectionContractId)} />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Retention Protection (CAT)')} name="retentionProtectionCatContractId">
              <A.Select allowClear showSearch optionFilterProp="label" placeholder={t('Please select contract')} options={protectionOptions(p.contracts, true, editId, vals.retentionProtectionCatContractId)} />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Operating Account')} name="operatingAccountId">
              <OperatingAccountSelect />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Cash Call')} name="cashCall">
              <A.InputNumber {...numberInputProps} min={0} />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={12} lg={8}>
            <A.Form.Item label={t('Per Insured Distribution')} name="perInsuredDistribution" valuePropName="checked">
              <A.Switch />
            </A.Form.Item>
          </A.Col>
          <A.Col xs={24} md={24} lg={8}>
            <A.Form.Item label={t('Liquidate by Sub-Participants')} name="subParticipantLiquidation" valuePropName="checked">
              <A.Switch />
            </A.Form.Item>
          </A.Col>
        </A.Row>
      );
      return (
        <A.Modal
          open
          className="tx-drawer rcv-new rcv-create"
          title={title}
          width={Math.min(1100, window.innerWidth - 32)}
          maskClosable={false}
          closable={!busy}
          keyboard={!busy}
          onCancel={close}
          footer={footer}
        >
          {!editId ? (
            <A.Alert type="info" showIcon message={t('Al guardar, el sistema crea el contrato y le asocia su flujo de trabajo; el contrato queda inactivo hasta que el flujo lo apruebe.')} style={{ marginBottom: 8 }} />
          ) : (
            <A.Alert type="info" showIcon message={t('Al guardar se reemplazan los datos generales del contrato por los de este formulario; su Behaviour, sus participantes y su flujo se conservan.')} style={{ marginBottom: 8 }} />
          )}
          {error ? (
            <A.Alert
              type="error"
              showIcon
              message={editId ? t('The contract was not saved.') : t('The contract was not created.')}
              description={error}
              action={editId && (stale || !loaded) ? <A.Button size="small" disabled={busy || loading} onClick={load}>{t('Recargar')}</A.Button> : undefined}
              style={{ marginBottom: 8 }}
            />
          ) : null}
          <A.Spin spinning={loading}>
            <A.Form form={form} layout="vertical" disabled={locked}
              initialValues={editId ? undefined : { Tags: [], distributionMode: 0, liquidationMethod: 0 }}
              onValuesChange={(changed, all) => setVals(all)}>
              {/* Keep both panels registered so saving an unopened tab preserves its values. */}
              <A.Tabs activeKey={tab} onChange={setTab} destroyInactiveTabPane={false}
                items={[
                  { key: 'general', label: t('General'), forceRender: true, children: general },
                  { key: 'advanced', label: t('Advanced'), forceRender: true, children: advanced }
                ]} />
            </A.Form>
          </A.Spin>
        </A.Modal>
      );
    };

    // ---- MSN-000310 · Flujo de la vigencia seleccionada: el control de estado de la pantalla nativa del contrato ----
    // Sin proceso: «No Workflow». Con proceso: «Workflow» (avance, abrir el flujo, formulario requerido, bloqueo y
    // Anterior / Siguiente con GotoStep), la etiqueta del paso con su detalle y «Next». Un paso con formulario o con
    // acciones de usuario no avanza desde aquí: se completa en la pantalla del flujo (#/activity/<id>).
    const WorkflowStatus = (p) => {
      const pr = p.process;
      const [open, setOpen] = useState(false);
      const [moving, setMoving] = useState(false);
      const [refusal, setRefusal] = useState(null);
      const [reason, setReason] = useState(null);
      if (!pr) return <A.Tag>{t('No Workflow')}</A.Tag>;
      let userActions = [];
      try {
        userActions = pr.userActions ? JSON.parse(pr.userActions) : [];
      } catch (e) {
        userActions = [];
      }
      if (!Array.isArray(userActions)) userActions = [];
      const needsForm = !!pr.formId && !userActions.length;
      const userStep = needsForm || userActions.length > 0;
      const ended = !!pr.finalizado;
      const openWorkflow = () => {
        window.location.hash = '#/activity/' + pr.id;
      };
      const move = (estado) => {
        if (moving) return;
        setMoving(true);
        setRefusal(null);
        exe('GotoStep', { procesoId: pr.id, estado: estado }).then((r) => {
          setMoving(false);
          if (r && r.ok) A.message.success(r.msg);
          else setRefusal(r && r.msg ? r.msg : t('No answer from the server.'));
          p.onMoved();
        });
      };
      const loadReason = (visible) => {
        if (!visible || !pr.entityStateReason || reason !== null) return;
        exe('RepoEntityStateReason', { operation: 'GET', filter: "code='" + String(pr.entityStateReason).replace(/'/g, "''") + "'" }).then((r) => {
          const hit = r && r.ok && Array.isArray(r.outData) ? r.outData[0] : null;
          setReason(hit && hit.entityStateReason ? hit.entityStateReason : pr.entityStateReason);
        });
      };
      const content = (
        <div className="rcv-wf-pop">
          {pr.progress ? <A.Progress percent={pr.progress} size="small" /> : null}
          <A.Button type="link" size="small" onClick={openWorkflow}>{t('Open Workflow')}</A.Button>
          {needsForm ? <A.Button type="link" size="small" onClick={openWorkflow}>{t('Required form')}</A.Button> : null}
          {pr.blockedBy ? <A.Typography.Text type="warning">{t('Blocked by process') + ' ' + pr.blockedBy}</A.Typography.Text> : null}
          <div className="rcv-wf-moves">
            <A.Button size="small" className="tx-action" icon={<Ico n="left" />} loading={moving} onClick={() => move('_previous')}>{t('Previous')}</A.Button>
            <A.Button size="small" type="primary" className="tx-action" loading={moving} disabled={userStep || ended} onClick={() => move('_next')}>
              {t('Next')} <Ico n="right" />
            </A.Button>
          </div>
          {refusal ? <A.Alert type="error" showIcon closable message={refusal} onClose={() => setRefusal(null)} /> : null}
        </div>
      );
      const detail = (
        <A.Descriptions size="small" bordered column={1}>
          <A.Descriptions.Item label={t('Workflow State')}>{pr.estado}</A.Descriptions.Item>
          <A.Descriptions.Item label={t('Entity State')}>{pr.entityState}</A.Descriptions.Item>
          <A.Descriptions.Item label={t('Entity State Reason')}>{pr.entityStateReason ? reason || <A.Spin size="small" /> : ''}</A.Descriptions.Item>
        </A.Descriptions>
      );
      return (
        <span className="rcv-wf">
          <A.Popover title={t('Workflow Status')} content={content} open={open || !!refusal} onOpenChange={(v) => setOpen(v)}>
            <A.Button className="tx-action" icon={<Ico n="flow" />}>
              {t('Workflow')} <Ico n="down" />
            </A.Button>
          </A.Popover>
          <A.Popover content={detail} onOpenChange={loadReason}>
            <A.Tag color={ended ? '#87d068' : 'blue'}>{pr.estado}</A.Tag>
          </A.Popover>
          {!userStep ? (
            <A.Button className="tx-action" loading={moving} disabled={ended} onClick={() => move('_next')}>
              {t('Next')} <Ico n="right" />
            </A.Button>
          ) : null}
          {needsForm ? (
            <A.Tooltip title={t('Form required by workflow state')}>
              <A.Button className="tx-action" disabled={ended} onClick={openWorkflow}>
                {t('Next')} <Ico n="right" />
              </A.Button>
            </A.Tooltip>
          ) : null}
          {userActions.length ? (
            <A.Tooltip title={t('Next step must be triggered by a user action')}>
              <span>{userActions.map((a) => <A.Tag key={'ua-' + a}>{a}</A.Tag>)}</span>
            </A.Tooltip>
          ) : null}
        </span>
      );
    };

    const codeLabel = (code) => (code === '' ? t('(No code)') : code);

    // Sección superior: una fila por código de contrato. Nombre, tipo, moneda, periodo y estado salen de la vigencia
    // de referencia del código (la vigente hoy o, si no hay, la más reciente).
    const CodeGrid = (p) => {
      const [boxRef, bodyH] = useBoxHeight();
      const ref = (fn) => (v, r) => (r.ref ? fn(r.ref) : null);
      const cols = [
        { title: t('Code'), dataIndex: 'code', width: 130, render: (v) => <span className="rcv-code">{codeLabel(v)}</span> },
        { title: t('Name'), key: 'name', ellipsis: true, render: ref((c) => c.name) },
        { title: t('Type'), key: 'type', width: 140, render: ref((c) => t(c.type)) },
        { title: t('Currency'), key: 'currency', width: 90, align: 'center', render: ref((c) => c.currency) },
        { title: t('Period'), key: 'period', width: 110, align: 'center', render: ref((c) => periodLabel(c.period)) },
        { title: t('Validity periods'), dataIndex: 'count', width: 130, align: 'center', render: numberCell },
        { title: t('Workflow state'), key: 'state', width: 160, render: ref((c) => <StateTag state={c.state} entityState={c.entityState} />) }
      ];
      return (
        <div className="tx-grid rcv-grid" ref={boxRef}>
          <A.Table
            size="small"
            rowKey="key"
            columns={cols}
            dataSource={p.rows}
            loading={p.loading}
            pagination={false}
            tableLayout="fixed"
            scroll={{ x: 900, y: bodyH }}
            rowClassName={(r) => (r.code === p.selCode ? 'rcv-row rcv-sel' : 'rcv-row')}
            onRow={(r) => ({ onClick: () => p.onSelect(r.code) })}
            locale={{ emptyText: p.loading ? ' ' : t('There are no contracts matching the filters.') }}
          />
        </div>
      );
    };

    // Sección inferior: vigencias (contratos) del código seleccionado. La vigencia seleccionada es el contrato sobre el
    // que actúan Editar, Eliminar, Participants, Behaviour y Límite por edificio.
    const ValidityPeriods = (p) => {
      const [boxRef, bodyH] = useBoxHeight();
      const cols = [
        { title: '', key: 'pick', width: 44, align: 'center', render: (v, r) => <A.Radio checked={r.id === p.selId} aria-label={t('Contract No.') + ' ' + r.id} /> },
        { title: t('Contract No.'), dataIndex: 'id', width: 104 },
        { title: t('From'), dataIndex: 'from', width: 100, render: dmy },
        { title: t('To'), dataIndex: 'to', width: 100, render: dmy },
        { title: t('Name'), dataIndex: 'name', width: 240, ellipsis: true },
        { title: t('Period'), dataIndex: 'period', width: 96, align: 'center', render: periodLabel },
        { title: t('Currency'), dataIndex: 'currency', width: 80, align: 'center' },
        { title: t('Applies range'), dataIndex: 'range', width: 104, align: 'center', render: (v) => (v === null || v === undefined ? null : <A.Checkbox checked={!!v} disabled />) },
        { title: t('Observations'), dataIndex: 'obs', ellipsis: true },
        { title: t('Workflow state'), dataIndex: 'state', width: 150, render: (v, r) => <StateTag state={v} entityState={r.entityState} /> },
        { title: t('Validity'), key: 'validity', width: 110, render: (v, r) => <PeriodTag contract={r} /> }
      ];
      return (
        <div className="tx-section rcv-sec rcv-bottom" role="region" aria-label={t('Contract validity periods')}>
          <div className="tx-toolbar">{p.actions}</div>
          <div className="tx-grid rcv-grid" ref={boxRef}>
            <A.Table
              size="small"
              rowKey="id"
              columns={cols}
              dataSource={p.rows}
              pagination={false}
              tableLayout="fixed"
              scroll={{ x: 1240, y: bodyH }}
              rowClassName={(r) => (r.id === p.selId ? 'rcv-row rcv-sel' : 'rcv-row')}
              onRow={(r) => ({ onClick: () => p.onSelect(r.id) })}
              locale={{ emptyText: t('The contract has no validity periods.') }}
            />
          </div>
        </div>
      );
    };

    // ---- Participantes (misma función que la pestaña nativa «Participantes» del contrato) ----

    // Búsqueda de contactos: GetContacts con el filtro de roles, por nombre o, si se escribe un número, por cnp.
    const ContactPicker = (p) => {
      const box = useState(() => ({ q: '' }))[0];
      const [opts, setOpts] = useState([]);
      const [fetching, setFetching] = useState(false);
      const [cur, setCur] = useState(p.initial && p.value && p.initial.id === p.value ? { value: p.value, label: p.initial.FullName } : null);
      useEffect(() => {
        if (!p.value || (cur && cur.value === p.value)) return;
        const hit = opts.filter((o) => o.value === p.value)[0];
        if (hit) {
          setCur({ value: hit.value, label: hit.label });
          return;
        }
        exe('GetContacts', { filter: 'ID=' + p.value }).then((r) => {
          const found = r && r.ok && Array.isArray(r.outData) ? r.outData[0] : null;
          setCur({ value: p.value, label: found ? found.FullName : String(p.value) });
        });
      }, [p.value]);
      const search = (v) => {
        box.q = v;
        if (!v) {
          setFetching(false);
          return;
        }
        const s = String(v).replace(/'/g, "''");
        const query = isNaN(v) ? nameExpr() + " like N'%" + s + "%'" : "cnp LIKE N'%" + s + "%'";
        setFetching(true);
        exe('GetContacts', { filter: roleFilter(p.roles) + '(' + query + ')', size: 10 }).then((r) => {
          if (box.q !== v) return;
          setFetching(false);
          const list = r && Array.isArray(r.outData) ? r.outData : [];
          setOpts(list.map((c) => ({ value: Number(c.id), label: isNaN(v) ? c.FullName : c.FullName + ' (' + c.cnp + ')', contact: c })));
        });
      };
      const pick = (v) => {
        const hit = opts.filter((o) => o.value === v)[0];
        if (hit && p.onSelectContact) p.onSelectContact(hit.contact);
      };
      const openNew = () => {
        const w = window.open('#/Contact/0', '_blank', 'noopener,noreferrer');
        if (w) w.opener = null;
      };
      const options = (cur && !opts.some((o) => o.value === cur.value) ? [cur] : []).concat(opts).map((o) => ({ value: o.value, label: o.label }));
      return (
        <div className="rcv-picker">
          <A.Select
            showSearch
            allowClear
            showArrow={false}
            filterOption={false}
            value={p.value === null ? undefined : p.value}
            options={options}
            disabled={p.disabled}
            placeholder={t('Type to search contact...')}
            notFoundContent={fetching ? <A.Spin size="small" /> : <A.Empty image={A.Empty.PRESENTED_IMAGE_SIMPLE} description={t('No records')} />}
            onSearch={search}
            onChange={(v) => p.onChange && p.onChange(v)}
            onSelect={pick}
          />
          {p.allowNew ? (
            <A.Tooltip title={t('New Contact')}>
              <A.Button className="tx-action" icon={<Ico n="plus" />} disabled={p.disabled} onClick={openNew} />
            </A.Tooltip>
          ) : null}
        </div>
      );
    };

    // Cuentas corrientes del contrato (RepoAccount), del participante elegido si hay uno.
    const AccountSelect = (p) => {
      const [list, setList] = useState([]);
      useEffect(() => {
        let filter = 'contractId=' + p.contractId;
        if (p.contactId) filter += ' AND holderId=' + p.contactId;
        exe('RepoAccount', { operation: 'GET', filter: filter }).then((r) => {
          if (r && r.ok) setList(Array.isArray(r.outData) ? r.outData : []);
          else A.message.error(r && r.msg ? r.msg : t('The accounts could not be read.'));
        });
      }, [p.contractId, p.contactId]);
      const options = list.map((a) => ({ value: a.id, label: a.accNo }));
      if (p.current && p.value === p.current.id && !list.some((a) => a.id === p.current.id)) options.unshift({ value: p.current.id, label: p.current.accNo });
      return (
        <A.Select
          allowClear
          value={p.value === null ? undefined : p.value}
          options={options}
          placeholder={t('Select an account')}
          notFoundContent={<A.Empty image={A.Empty.PRESENTED_IMAGE_SIMPLE} description={t('No records')} />}
          onChange={(v) => p.onChange && p.onChange(v)}
          style={{ width: '100%' }}
        />
      );
    };

    // Alta y edición de un participante (RepoParticipant ADD / UPDATE), con las fórmulas y los permisos de edición del
    // comportamiento del contrato (Participants.*) y el pedido de cambio cuando un campo está restringido.
    const ParticipantModal = (p) => {
      const c = p.contract;
      const row = p.row;
      const cfg = p.behaviour;
      const [form] = A.Form.useForm();
      const [saving, setSaving] = useState(false);
      const [busy, setBusy] = useState(0);
      const [contactId, setContactId] = useState(row ? row.contactId : undefined);
      const commission = behaviourValue(cfg, 'commission', undefined);
      const tax = behaviourValue(cfg, 'tax', undefined);
      const broker = behaviourValue(cfg, 'broker', undefined);
      const fee = behaviourValue(cfg, 'fee', undefined);
      const commissionEditable = behaviourValue(cfg, 'commissionEditable', true);
      const taxEditable = behaviourValue(cfg, 'taxEditable', true);
      const feeEditable = behaviourValue(cfg, 'feeEditable', true);
      const brokerEditable = behaviourValue(cfg, 'brokerEditable', true);
      const runFormula = (formula, field, contact) => {
        setBusy((n) => n + 1);
        exe('ExeFormula', { formula: formula, context: JSON.stringify({ con: contact }) }).then((r) => {
          setBusy((n) => n - 1);
          if (r && r.ok) {
            if (r.outData && r.outData.length >= 1) {
              const v = {};
              v[field] = r.outData[0];
              form.setFieldsValue(v);
            }
          } else A.message.error(r && r.msg ? r.msg : t('The formula could not be evaluated.'));
        });
      };
      const onSelectContact = (contact) => {
        if (commission) runFormula(commission, 'commissionRate', contact);
        if (tax) runFormula(tax, 'taxRate', contact);
        if (broker) runFormula(broker, 'brokerId', contact);
        if (fee) runFormula(fee, 'feeRate', contact);
      };
      const askChange = (r, entity) => {
        const was = r.outData && r.outData[0] ? r.outData[0] : {};
        const sent = r.data && r.data.entity ? r.data.entity : entity;
        const before = { id: row.id };
        const after = { id: row.id };
        const revert = {};
        listOr(r.unauthorized).forEach((f) => {
          before[f] = was[f];
          after[f] = sent[f];
          revert[f] = was[f];
        });
        form.setFieldsValue(revert);
        A.Modal.confirm({
          title: t('Restricted change'),
          content: r.msg,
          okText: t('Yes'),
          cancelText: t('No'),
          onOk: () =>
            exe('AddContractChange', { contractId: was.contractId || c.id, jBefore: JSON.stringify(before), JAfter: JSON.stringify(after), operation: r.changeOperation }).then((r2) => {
              if (r2 && r2.ok) {
                A.message.success(r2.msg);
                p.onChanged();
              } else A.message.error(r2 && r2.msg ? r2.msg : t('The change request could not be created.'));
            })
        });
      };
      const save = () =>
        form
          .validateFields()
          .then((v) => {
            const entity = {
              contractId: c.id,
              contactId: v.contactId,
              lineId: v.lineId,
              split: v.split,
              commissionRate: v.commissionRate,
              taxRate: v.taxRate,
              feeRate: v.feeRate,
              accountId: v.accountId,
              brokerId: v.brokerId,
              notes: v.notes
            };
            if (row) entity.id = row.id;
            setSaving(true);
            exe('RepoParticipant', { operation: row ? 'UPDATE' : 'ADD', entity: entity }).then((r) => {
              setSaving(false);
              if (r && r.ok) p.onSaved(r.msg);
              else if (row && r && r.changeRequest) askChange(r, entity);
              else A.message.error(r && r.msg ? r.msg : t('The participant could not be saved.'));
            });
          })
          .catch(() => null);
      const values = row
        ? { contactId: row.contactId, lineId: row.lineId, split: row.split, commissionRate: row.commissionRate, taxRate: row.taxRate, feeRate: row.feeRate, accountId: row.accountId, brokerId: row.brokerId, notes: row.notes }
        : { lineId: p.lineId };
      const footer = [
        <A.Button key="cancel" className="tx-action" onClick={p.onClose}>{t('Cancel')}</A.Button>,
        <A.Button key="save" type="primary" className="tx-action" loading={saving || busy > 0} onClick={save}>{t('Save')}</A.Button>
      ];
      return (
        <A.Modal open className="tx-drawer rcv-new rcv-pform" title={t('Participant')} onCancel={p.onClose} footer={footer} width={680} maskClosable={false}>
          <A.Form
            form={form}
            layout="vertical"
            initialValues={values}
            onValuesChange={(changed) => {
              if (Object.prototype.hasOwnProperty.call(changed, 'contactId')) setContactId(changed.contactId);
            }}
          >
            <div className="tx-section">
              <div className="tx-section-title">{t('Contract No.') + ' ' + c.id + ' · ' + c.code + ' · ' + c.name}</div>
              <A.Row gutter={16}>
                <A.Col span={24}>
                  <A.Form.Item label={t('Participant')} name="contactId" rules={required()}>
                    <ContactPicker roles={p.roles.contact} allowNew initial={row ? row.Contact : null} onSelectContact={onSelectContact} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Line ID')} name="lineId" rules={required()}>
                    <A.AutoComplete
                      options={p.lines.map((l) => ({ value: l }))}
                      filterOption={(input, o) => String(o.value).toUpperCase().indexOf(String(input || '').toUpperCase()) >= 0}
                    />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Split %')} name="split" rules={required()}>
                    <A.InputNumber {...numberInputProps} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Commission %')} name="commissionRate" rules={required()}>
                    <A.InputNumber {...numberInputProps} disabled={!commissionEditable} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Withholding tax %')} name="taxRate" rules={required()}>
                    <A.InputNumber {...numberInputProps} disabled={!taxEditable} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Fee %')} name="feeRate">
                    <A.InputNumber {...numberInputProps} disabled={!feeEditable} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={12}>
                  <A.Form.Item label={t('Account')} name="accountId">
                    <AccountSelect contractId={c.id} contactId={contactId} current={row ? row.Account : null} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={24}>
                  <A.Form.Item label={t('Intermediary')} name="brokerId">
                    <ContactPicker roles={p.roles.broker} disabled={!brokerEditable} initial={row ? row.Broker : null} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={24}>
                  <A.Form.Item label={t('Notes')} name="notes">
                    <A.Input.TextArea autoSize={{ minRows: 2 }} placeholder={t('Additional notes or observations')} />
                  </A.Form.Item>
                </A.Col>
              </A.Row>
            </div>
          </A.Form>
        </A.Modal>
      );
    };

    // Tercer ícono: sub-participantes del participante (RepoSubParticipant), con su formulario en el mismo cuadro.
    const SubParticipantForm = (p) => {
      const sel = p.selected;
      const [form] = A.Form.useForm();
      const [contactId, setContactId] = useState(sel.contactId);
      const save = () =>
        form
          .validateFields()
          .then((v) => p.onSave(v))
          .catch(() => null);
      return (
        <div>
          <div className="rcv-sub-bar">
            <A.Button className="tx-action" icon={<Ico n="left" />} onClick={p.onBack}>{t('Back')}</A.Button>
            <A.Button type="primary" className="tx-action" icon={<Ico n="save" />} loading={p.loading} onClick={save}>{t('Save')}</A.Button>
            {sel.id > 0 ? (
              <A.Popconfirm title={t('Are you sure you want to delete this record?')} okText={t('Delete')} cancelText={t('Cancel')} okButtonProps={{ danger: true }} onConfirm={p.onDelete}>
                <A.Button className="tx-action tx-danger" icon={<Ico n="trash" />}>{t('Delete')}</A.Button>
              </A.Popconfirm>
            ) : null}
          </div>
          <A.Form
            form={form}
            layout="vertical"
            initialValues={{ contactId: sel.contactId, split: sel.split, commissionRate: sel.commissionRate, taxRate: sel.taxRate, accountId: sel.accountId, notes: sel.notes }}
            onValuesChange={(changed) => {
              if (Object.prototype.hasOwnProperty.call(changed, 'contactId')) setContactId(changed.contactId);
            }}
          >
            <div className="tx-section">
              <div className="tx-section-title">{sel.id > 0 ? t('Edit Record') : t('Add Record')}</div>
              <A.Row gutter={16}>
                <A.Col span={24}>
                  <A.Form.Item label={t('Participant')} name="contactId" rules={required()}>
                    <ContactPicker roles={p.roles} initial={sel.Contact} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={8}>
                  <A.Form.Item label={t('Split %')} name="split" rules={required()}>
                    <A.InputNumber {...numberInputProps} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={8}>
                  <A.Form.Item label={t('Commission %')} name="commissionRate" rules={required()}>
                    <A.InputNumber {...numberInputProps} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={8}>
                  <A.Form.Item label={t('Withholding tax %')} name="taxRate" rules={required()}>
                    <A.InputNumber {...numberInputProps} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={24}>
                  <A.Form.Item label={t('Account')} name="accountId">
                    <AccountSelect contractId={p.contractId} contactId={contactId} current={sel.Account} />
                  </A.Form.Item>
                </A.Col>
                <A.Col span={24}>
                  <A.Form.Item label={t('Notes')} name="notes">
                    <A.Input.TextArea autoSize={{ minRows: 2 }} placeholder={t('Additional notes or observations')} />
                  </A.Form.Item>
                </A.Col>
              </A.Row>
            </div>
          </A.Form>
        </div>
      );
    };

    const SubParticipantsModal = (p) => {
      const part = p.participant;
      const [list, setList] = useState([]);
      const [loading, setLoading] = useState(false);
      const [sel, setSel] = useState(null);
      const load = () => {
        setLoading(true);
        exe('RepoSubParticipant', { operation: 'GET', filter: 'participantId=' + part.id, include: ['Contact'] }).then((r) => {
          setLoading(false);
          if (r && r.ok) setList(Array.isArray(r.outData) ? r.outData : []);
          else A.message.error(r && r.msg ? r.msg : t('The sub-participants could not be read.'));
        });
      };
      useEffect(() => {
        load();
      }, [part.id]);
      const done = (r, fallback) => {
        setLoading(false);
        if (r && r.ok) {
          A.message.success(r.msg);
          setSel(null);
          load();
        } else A.message.error(r && r.msg ? r.msg : fallback);
      };
      const save = (v) => {
        const entity = Object.assign({}, v);
        if (sel && sel.id) {
          entity.id = sel.id;
          entity.participantId = sel.participantId;
        } else entity.participantId = part.id;
        setLoading(true);
        exe('RepoSubParticipant', { operation: sel && sel.id ? 'UPDATE' : 'ADD', entity: entity }).then((r) => done(r, t('The sub-participant could not be saved.')));
      };
      const del = () => {
        const entity = { id: sel.id, participantId: sel.participantId, contactId: sel.contactId, split: sel.split, commissionRate: sel.commissionRate, taxRate: sel.taxRate, accountId: sel.accountId, notes: sel.notes };
        setLoading(true);
        exe('RepoSubParticipant', { operation: 'DELETE', entity: entity }).then((r) => done(r, t('The sub-participant could not be deleted.')));
      };
      const cols = [
        { title: t('Participant'), key: 'contact', width: 280, render: (v, r) => (r.Contact ? r.Contact.FullName : r.contactId) },
        { title: t('Split %'), dataIndex: 'split', width: 110, align: 'right', render: pct },
        { title: t('Commission %'), dataIndex: 'commissionRate', width: 120, align: 'right', render: pct },
        { title: t('Tax %'), dataIndex: 'taxRate', width: 110, align: 'right', render: pct },
        {
          title: t('Actions'),
          key: 'act',
          width: 80,
          align: 'center',
          render: (v, r) => (
            <A.Tooltip title={t('Edit')}>
              <A.Button size="small" type="text" icon={<Ico n="edit" />} onClick={() => setSel(r)} />
            </A.Tooltip>
          )
        }
      ];
      const title = t('Sub-Participants') + ' · ' + (part.Contact ? part.Contact.FullName : part.contactId) + ' · ' + t('Line ID') + ' ' + lineKey(part.lineId);
      return (
        <A.Modal open className="tx-drawer rcv-subs" title={title} onCancel={p.onClose} width={800} maskClosable={false} footer={[<A.Button key="close" className="tx-action" onClick={p.onClose}>{t('Close')}</A.Button>]}>
          {sel ? (
            <SubParticipantForm selected={sel} roles={p.roles} contractId={p.contractId} loading={loading} onBack={() => setSel(null)} onSave={save} onDelete={del} />
          ) : (
            <div>
              <div className="rcv-sub-bar">
                <A.Button type="primary" className="tx-action" icon={<Ico n="plus" />} onClick={() => setSel({ id: 0 })}>{t('New')}</A.Button>
              </div>
              <A.Table size="small" rowKey="id" columns={cols} dataSource={list} loading={loading} pagination={false} tableLayout="fixed" locale={{ emptyText: t('No records') }} />
            </div>
          )}
        </A.Modal>
      );
    };

    const LineHeader = (p) => {
      const r = p.row;
      return (
        <span className="rcv-grp-h">
          <Ico n={p.collapsed ? 'right' : 'down'} />
          <b>{t('Line ID') + ': ' + (r.lineId === '' ? t('None') : r.lineId)}</b>
          <A.Tag>{t('Participants') + ': '}{numberCell(r.count)}</A.Tag>
          {r.count ? <span className="rcv-tot">{t('Total') + ': '}{pct(r.total)} %</span> : null}
          <A.Button
            size="small"
            type="link"
            className="rcv-grp-add"
            icon={<Ico n="plus" />}
            onClick={(e) => {
              e.stopPropagation();
              p.onAdd();
            }}
          >
            {t('Add')}
          </A.Button>
        </span>
      );
    };

    const ParticipantActions = (p) => (
      <span className="rcv-acts">
        <A.Tooltip title={t('Edit')}>
          <A.Button size="small" type="text" icon={<Ico n="edit" />} onClick={p.onEdit} />
        </A.Tooltip>
        <A.Popconfirm title={t('Are you sure you want to delete this participant?')} okText={t('Delete')} cancelText={t('Cancel')} okButtonProps={{ danger: true }} onConfirm={p.onDelete}>
          <A.Button size="small" type="text" danger icon={<Ico n="trash" />} aria-label={t('Delete')} />
        </A.Popconfirm>
        <A.Tooltip title={t('Sub-Participants')}>
          <A.Button size="small" type="text" icon={<Ico n="team" />} onClick={p.onTeam} />
        </A.Tooltip>
      </span>
    );

    // Panel lateral «Participants»: participantes del contrato agrupados por línea (RepoParticipant GET), con el aviso
    // nativo cuando una línea no suma 100 %.
    const ParticipantsPanel = (p) => {
      const c = p.contract;
      const [rows, setRows] = useState([]);
      const [loading, setLoading] = useState(false);
      const [beh, setBeh] = useState({ lines: [], cfg: null });
      const [roles, setRoles] = useState(rolesOf(profile().Reinsurance));
      const [collapsed, setCollapsed] = useState({});
      const [edit, setEdit] = useState(null);
      const [subOf, setSubOf] = useState(null);
      const [boxRef, bodyH] = useBoxHeight();
      const load = () => {
        setLoading(true);
        exe('RepoParticipant', { operation: 'GET', filter: 'contractId=' + c.id, include: ['Contact', 'Broker', 'Account'] }).then((r) => {
          setLoading(false);
          if (r && r.ok) setRows(Array.isArray(r.outData) ? r.outData : []);
          else A.message.error(r && r.msg ? r.msg : t('The participants could not be read.'));
        });
      };
      const loadBehaviour = () => {
        exe('DoQuery', { sql: 'SELECT c.configJson, c.configStoreId, s.configJson AS storeConfigJson FROM Contract c LEFT JOIN ConfigStore s ON s.id=c.configStoreId WHERE c.id=' + c.id }).then((r) => {
          if (r && r.ok) {
            if (r.outData && r.total >= 1) {
              const b = r.outData[0];
              setBeh({ lines: configuredLines(b.configStoreId ? b.storeConfigJson : b.configJson), cfg: parseJson(b.configJson) });
            }
          } else A.message.error(r && r.msg ? r.msg : t('The contract behaviour could not be read.'));
        });
      };
      useEffect(() => {
        load();
        loadBehaviour();
        if (!profile().Reinsurance)
          exe('GetConfig', { path: '$.Reinsurance' }).then((r) => {
            if (r && r.ok && r.outData && typeof r.outData === 'object') setRoles(rolesOf(r.outData));
          });
      }, [c.id]);
      const toggle = (l) => {
        const next = Object.assign({}, collapsed);
        next[l] = !next[l];
        setCollapsed(next);
      };
      const del = (r) => {
        setLoading(true);
        exe('RepoParticipant', { operation: 'DELETE', entity: { id: r.id } }).then((res) => {
          setLoading(false);
          if (res && res.ok) {
            A.message.success(res.msg);
            load();
          } else A.message.error(res && res.msg ? res.msg : t('The participant could not be deleted.'));
        });
      };
      // aviso nativo: cada línea con participantes debe sumar 100 %
      const sums = {};
      const seen = [];
      rows.forEach((r) => {
        const k = lineKey(r.lineId);
        if (seen.indexOf(k) < 0) {
          seen.push(k);
          sums[k] = 0;
        }
        sums[k] += Number(r.split || 0);
      });
      const warn = seen.filter((k) => Math.abs(sums[k] - 100) > 0.000001);
      // grupos: las líneas del comportamiento del contrato y, después, las que solo aparecen en los participantes
      const order = beh.lines.slice();
      seen
        .slice()
        .sort(byText)
        .forEach((k) => {
          if (order.indexOf(k) < 0) order.push(k);
        });
      const data = [];
      order.forEach((l) => {
        const items = rows.filter((r) => lineKey(r.lineId) === l).sort((a, b) => a.id - b.id);
        data.push({ key: 'L' + l, group: true, lineId: l, count: items.length, total: sums[l] || 0 });
        if (!collapsed[l]) items.forEach((r) => data.push(Object.assign({ key: 'P' + r.id }, r)));
      });
      const N = 10;
      const span = (r) => (r.group ? { colSpan: 0 } : {});
      const cell = (fn) => (v, r) => (r.group ? null : fn(v, r));
      const cols = [
        {
          title: t('Participant'),
          key: 'contact',
          width: 220,
          onCell: (r) => (r.group ? { colSpan: N } : {}),
          render: (v, r) =>
            r.group ? (
              <LineHeader row={r} collapsed={!!collapsed[r.lineId]} onAdd={() => setEdit({ row: null, lineId: r.lineId || undefined })} />
            ) : r.Contact ? (
              r.Contact.FullName
            ) : (
              ''
            )
        },
        { title: t('Contact Id'), dataIndex: 'contactId', width: 90, align: 'right', onCell: span },
        { title: t('Line ID'), dataIndex: 'lineId', width: 110, onCell: span },
        { title: t('Split %'), dataIndex: 'split', width: 110, align: 'right', onCell: span, render: cell(pct) },
        { title: t('Commission %'), dataIndex: 'commissionRate', width: 110, align: 'right', onCell: span, render: cell(pct) },
        { title: t('Withholding tax %'), dataIndex: 'taxRate', width: 120, align: 'right', onCell: span, render: cell(pct) },
        { title: t('Fee %'), dataIndex: 'feeRate', width: 80, align: 'right', onCell: span, render: cell(pct) },
        { title: t('Account'), key: 'account', width: 110, onCell: span, render: cell((v, r) => (r.Account ? r.Account.accNo : r.accountId || '')) },
        { title: t('Intermediary'), key: 'broker', width: 180, onCell: span, render: cell((v, r) => (r.Broker ? r.Broker.FullName : r.brokerId || '')) },
        {
          title: t('Actions'),
          key: 'act',
          width: 110,
          align: 'center',
          onCell: span,
          render: cell((v, r) => <ParticipantActions onEdit={() => setEdit({ row: r })} onDelete={() => del(r)} onTeam={() => setSubOf(r)} />)
        }
      ];
      cols.unshift(cols.pop());
      const title = (
        <span className="rcv-sec-title">
          <span>{t('Participants')}</span>
          <span className="rcv-sec-sub">{t('Contract No.') + ' ' + c.id + ' · ' + c.code + ' · ' + c.name}</span>
        </span>
      );
      return (
        <A.Modal
          open
          className="tx-drawer rcv-pdrawer"
          title={title}
          width={Math.min(1100, window.innerWidth - 48)}
          maskClosable={false}
          onCancel={p.onClose}
          footer={[<A.Button key="close" className="tx-action" onClick={p.onClose}>{t('Close')}</A.Button>]}
        >
          <div className="rcv-pp">
            <div className="tx-section">
              <div className="tx-section-title rcv-sec-title">
                <span>{t('Contract Participants')}</span>
                <span className="rcv-sec-sub">{t('Participants') + ': '}{numberCell(rows.length)}{' · ' + t('Lines') + ': '}{numberCell(order.length)}</span>
              </div>
              <div className="tx-toolbar">
                <A.Button type="primary" className="tx-action" icon={<Ico n="plus" />} onClick={() => setEdit({ row: null })}>
                  {t('Add')}
                </A.Button>
                <A.Button
                  className="tx-action"
                  icon={<Ico n="reload" />}
                  onClick={() => {
                    load();
                    loadBehaviour();
                  }}
                >
                  {t('Refresh')}
                </A.Button>
              </div>
              {warn.length ? (
                <div className="rcv-alerts">
                  {warn.map((l) => (
                    <A.Alert key={'W' + l} type="warning" showIcon message={t('Warning')} description={t('Participation must sum 100% for each line. Please check participants for line') + ' ' + l} />
                  ))}
                </div>
              ) : null}
              <div className="tx-grid rcv-grid" ref={boxRef}>
                <A.Table
                  size="small"
                  columns={cols}
                  dataSource={data}
                  loading={loading}
                  pagination={false}
                  tableLayout="fixed"
                  scroll={{ x: 1240, y: bodyH }}
                  rowClassName={(r) => (r.group ? 'rcv-grp' : 'rcv-prow')}
                  onRow={(r) => (r.group ? { onClick: () => toggle(r.lineId) } : {})}
                  locale={{ emptyText: loading ? ' ' : t('No records') }}
                />
              </div>
            </div>
          </div>
          {edit ? (
            <ParticipantModal
              contract={c}
              row={edit.row}
              lineId={edit.lineId}
              lines={beh.lines}
              behaviour={beh.cfg}
              roles={roles}
              onClose={() => setEdit(null)}
              onSaved={(msg) => {
                A.message.success(msg || t('Record updated'));
                setEdit(null);
                load();
              }}
              onChanged={() => {
                setEdit(null);
                load();
              }}
            />
          ) : null}
          {subOf ? <SubParticipantsModal participant={subOf} contractId={c.id} roles={roles.contact} onClose={() => setSubOf(null)} /> : null}
        </A.Modal>
      );
    };

    // js-yaml is injected by LiveView. Its strict default rejects duplicate mapping keys.
    function readBehaviourYaml(text, label) {
      try {
        const value = yaml.safeLoad(text);
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(t('Expected a YAML mapping.'));
        return value;
      } catch (e) {
        const line = e.mark && typeof e.mark.line === 'number' ? e.mark.line + 1 : 1;
        throw new Error(label + ' · ' + t('Line') + ' ' + line + ': ' + (e.reason || e.message || String(e)));
      }
    }
    function validateBehaviour(text) {
      const cfg = readBehaviourYaml(text, t('Configuration'));
      if (cfg.Calculations !== undefined) {
        if (!Array.isArray(cfg.Calculations)) throw new Error(t('Calculations must be a list.'));
        cfg.Calculations.forEach((calculation, index) => {
          const label = t('Calculations') + '[' + index + ']';
          if (!calculation || typeof calculation !== 'object' || typeof calculation.name !== 'string' || !calculation.name.trim())
            throw new Error(label + ': ' + t('Each calculation requires a name.'));
          if (typeof calculation.formula !== 'string' || !calculation.formula.trim())
            throw new Error(label + ': ' + t('Each calculation requires a formula.'));
          if (calculation.scope !== undefined && ['Policy', 'Claim', 'Both'].indexOf(calculation.scope) < 0)
            throw new Error(label + ': ' + t('Scope must be Policy, Claim or Both.'));
        });
      }
      return cfg;
    }
    function behaviourHashWarning(text) {
      // Inspect raw YAML, including comments discarded by parsing and formulas outside Calculations.
      return text.indexOf(' #') >= 0;
    }
    const BehaviourYamlEditor = (p) => {
      const [scrollTop, setScrollTop] = useState(0);
      const [cursorLine, setCursorLine] = useState(1);
      const lines = String(p.value || '').split('\n');
      const updateCursor = (target) => setCursorLine(target.value.slice(0, target.selectionStart).split('\n').length);
      const indent = (event) => {
        if (event.key !== 'Tab' || p.readOnly) return;
        event.preventDefault();
        const target = event.target;
        const start = target.selectionStart;
        const end = target.selectionEnd;
        const value = target.value;
        const beginning = value.lastIndexOf('\n', start - 1) + 1;
        const selected = value.slice(beginning, end);
        const updated = selected.split('\n').map((line) => event.shiftKey ? line.replace(/^ {1,2}/, '') : '  ' + line).join('\n');
        p.onChange(value.slice(0, beginning) + updated + value.slice(end));
        const delta = updated.length - selected.length;
        window.setTimeout(() => {
          target.selectionStart = Math.max(beginning, start + (event.shiftKey ? -Math.min(2, (selected.match(/^ */) || [''])[0].length) : 2));
          target.selectionEnd = Math.max(target.selectionStart, end + delta);
          updateCursor(target);
        }, 0);
      };
      return (
        <div>
          <div style={{ display: 'flex', height: p.height || 360, minHeight: 120, resize: 'vertical', border: '1px solid #8c9db3', borderRadius: 4, background: '#fff', overflow: 'hidden' }}>
            <div aria-hidden="true" style={{ width: 52, flex: '0 0 52px', overflow: 'hidden', background: '#f1f5f9', color: '#64748b', textAlign: 'right' }}>
              <pre style={{ margin: 0, padding: '8px 8px 8px 0', transform: 'translateY(-' + scrollTop + 'px)', font: '13px/20px Consolas, monospace' }}>{lines.map((line, index) => index + 1).join('\n')}</pre>
            </div>
            <A.Input.TextArea aria-label={p.label} value={p.value} readOnly={p.readOnly} spellCheck={false} wrap="off"
              style={{ minWidth: 0, height: '100%', resize: 'none', border: 0, borderRadius: 0, padding: 8, font: '13px/20px Consolas, monospace', whiteSpace: 'pre', tabSize: 2 }}
              onChange={(event) => { p.onChange(event.target.value); updateCursor(event.target); }}
              onScroll={(event) => setScrollTop(event.target.scrollTop)} onClick={(event) => updateCursor(event.target)}
              onKeyUp={(event) => updateCursor(event.target)} onKeyDown={indent} />
          </div>
          <div style={{ color: '#64748b', padding: '4px 0', fontSize: 12 }}>{t('YAML') + ' · ' + t('Line') + ' ' + cursorLine + ' · ' + t('Tab / Shift+Tab: indent / unindent')}</div>
        </div>
      );
    };

    // Exact base templates offered by the native Behaviour tab.
    const BEHAVIOUR_TEMPLATES = {
      quotashare: "#Quota Share 20-80 limit=10 000 0000 \nLines:\n  - ced: Math.min(_cov.limit*0.2,2500000)\n    re: Math.min(_cov.limit*0.8,10000000)\n    commission: 0.15*_re\n    id: Layer 0 QS",
      surplus: "#Surplus 20 lines, retention 1 000 000\nLines:\n  - ced: Math.min(_cov.limit,1000000)\n    re: Math.min(_rsi,20000000)\n    commission: 0.15*_re\n    id: Layer 0 QS",
      mixed: "#Retention=1 0000 000, Quota Share 10-90 limit=9 000 0000 , 1st surplus 10 lines, 2nd surplus 10 lines, fac-man 5 000 000\nLines:\n  - ced: Math.min(_cov.limit*0.1,1000000)\n    re: Math.min(_cov.limit*0.9,9000000)\n    commission: 0.15*_re\n    id: Layer 0 QS\n  - ced: 0\n    re: Math.min(_rsi,10000000)\n    commission: 0.15*_re\n    id: Layer 1 1st surplus\n  - ced: 0\n    re: Math.min(_rsi,10000000)\n    commission: 0.15*_re\n    id: Layer 2 2nd surplus\n  - ced: 0\n    re: Math.min(_rsi,5000000)\n    commission: 0.15*_re\n    id: Layer 3 Facultative-Mandatory"
    };
    // ---- MSN-000019 · Filas del contrato en cfgLimiteContratoReaseguro: lista de solo lectura + formulario modal ----
    // Los valores viajan como texto, como en la tabla; los números se graban canónicos (punto decimal, sin miles).
    const LIMIT_FIELDS = ['CodigoContrato', 'IdContrato', 'productCode', 'Moneda', 'RangoSumaInicial', 'RangoSumaFinal', 'Limite', 'TasaRiesgo', 'PorcentajeRet', 'PorcentajeCP', 'PorcentajeFAC', 'PorcentajeComision', 'PorcentajeImpuesto'];
    const LIMIT_PERCENTAGES = ['PorcentajeRet', 'PorcentajeCP', 'PorcentajeFAC', 'PorcentajeComision', 'PorcentajeImpuesto'];
    const LIMIT_RANGES = ['RangoSumaInicial', 'RangoSumaFinal'];
    const LIMIT_LABELS = {
      productCode: 'Producto',
      Moneda: 'Moneda',
      RangoSumaInicial: 'Suma asegurada desde',
      RangoSumaFinal: 'Suma asegurada hasta',
      Limite: 'Límite',
      TasaRiesgo: 'Tasa de riesgo (por mil)',
      PorcentajeRet: '% Retención',
      PorcentajeCP: '% Cuota parte',
      PorcentajeFAC: '% Facultativo',
      PorcentajeComision: '% Comisión',
      PorcentajeImpuesto: '% Impuesto'
    };
    const limitText = (value) => String(value === undefined || value === null ? '' : value);
    // Limit rows store decimal strings. Never round them through a JS number when editing.
    function limitInputValue(event) {
      const input = event.target;
      const text = input.value;
      const raw = ungroupNumber(text);
      const display = formatNumber(raw);
      if (display !== text && input.selectionStart !== null) {
        const digits = ungroupNumber(text.slice(0, input.selectionStart)).length;
        let caret = 0;
        let seen = 0;
        while (caret < display.length && seen < digits) {
          if (display[caret] !== ',') seen++;
          caret++;
        }
        requestAnimationFrame(() => {
          if (document.activeElement === input && input.value === display) input.setSelectionRange(caret, caret);
        });
      }
      return raw;
    }
    function limitNumeric(value) {
      const text = limitText(value).trim();
      return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Number.isFinite(Number(text)) ? Number(text) : NaN;
    }
    function limitCanonical(value) {
      let text = limitText(value).trim();
      if (!text) return '';
      const negative = text[0] === '-';
      text = text.replace(/^[+-]/, '');
      const parts = text.split('.');
      const whole = (parts[0] || '0').replace(/^0+(?=\d)/, '');
      const fraction = (parts[1] || '').replace(/0+$/, '');
      return (negative && (whole !== '0' || fraction) ? '-' : '') + whole + (fraction ? '.' + fraction : '');
    }
    // «*» y vacío son lo mismo para el lector (cmdConfiguracionContratoReaseguro): cualquier producto / moneda.
    const limitKey = (row) => JSON.stringify([row.productCode, row.Moneda].map((value) => {
      const text = limitText(value).trim().toUpperCase();
      return text === '*' ? '' : text;
    }));
    const limitTitle = (field) => (
      <span>
        {t(LIMIT_LABELS[field] || field)}
        {' (' + field + ')'}
      </span>
    );
    // Problemas de la fila target frente a sí misma y a las demás filas del contrato (las que ya existían y no la
    // involucran no bloquean). mode: simple (sin rangos, sin repetir producto + moneda), bands (rangos por producto +
    // moneda, contiguos y sin solapes) o limit (solo Limite).
    function limitIssues(rows, target, mode) {
      const issues = [];
      if (mode === 'limit') return issues;
      const row = rows[target];
      const shares = limitNumeric(row.PorcentajeRet) + limitNumeric(row.PorcentajeCP) + limitNumeric(row.PorcentajeFAC);
      if (Number.isFinite(shares) && Math.abs(shares - 100) > 0.000001)
        issues.push(t('% Retención + % Cuota parte + % Facultativo debe ser 100 (hoy suma {{sum}}).', { sum: Number(shares.toFixed(6)) }));
      if (mode === 'simple')
        rows.forEach((other, index) => {
          if (index !== target && limitKey(other) === limitKey(row))
            issues.push(t('Producto y Moneda repetidos con la fila {{row}}; «*» y vacío se consideran iguales.', { row: index + 1 }));
        });
      if (mode === 'bands') {
        const own = { from: limitNumeric(row.RangoSumaInicial), to: limitNumeric(row.RangoSumaFinal) };
        if (Number.isFinite(own.from) && Number.isFinite(own.to) && own.from > own.to) issues.push(t('«Suma asegurada desde» debe ser menor o igual que «hasta».'));
        const bands = rows
          .map((item, index) => ({ index: index, key: limitKey(item), from: limitNumeric(item.RangoSumaInicial), to: limitNumeric(item.RangoSumaFinal) }))
          .filter((band) => band.key === limitKey(row) && Number.isFinite(band.from) && Number.isFinite(band.to) && band.from <= band.to)
          .sort((a, b) => a.from - b.from || a.to - b.to);
        let previous = null;
        bands.forEach((band) => {
          if (previous && (band.index === target || previous.index === target)) {
            const other = band.index === target ? previous.index : band.index;
            const difference = band.from - previous.to;
            if (difference <= 0) issues.push(t('El rango se solapa con el de la fila {{row}}.', { row: other + 1 }));
            else if (difference > 0.010001) issues.push(t('Hay un hueco con el rango de la fila {{row}}: el rango siguiente debe empezar a lo sumo 0.01 después del final del anterior.', { row: other + 1 }));
          }
          if (!previous || band.to > previous.to) previous = band;
        });
      }
      return issues;
    }

    // Formulario de una fila: Agregar (p.index < 0) o Editar. En modo limit solo se edita Limite.
    const LimitRowModal = (p) => {
      const [form] = A.Form.useForm();
      const [issues, setIssues] = useState([]);
      const mode = p.mode;
      const limitOnly = mode === 'limit';
      const adding = p.index < 0;
      const allOption = { value: '*', label: t('Todos') + ' (*)' };
      const productList = Array.isArray(p.products) ? p.products : [];
      const currencyList = Array.isArray(p.currencies) ? p.currencies : [];
      const currentProduct = p.row.productCode && p.row.productCode !== '*' && !productList.some((item) => item.value === p.row.productCode)
        ? [{ value: p.row.productCode, label: p.row.productCode }]
        : [];
      const currentCurrency = p.row.Moneda && p.row.Moneda !== '*' && !currencyList.some((item) => item.value === p.row.Moneda)
        ? [{ value: p.row.Moneda, label: p.row.Moneda }]
        : [];
      const productOptions = [allOption].concat(currentProduct, productList);
      const currencyOptions = [allOption].concat(currentCurrency, currencyList);
      const catalogOptions = (field) => field === 'productCode' ? productOptions : currencyOptions;
      const numberRules = (required, check, text) => [
        { required: required, whitespace: true, message: t('This field is required') },
        {
          validator: (rule, value) => {
            if (!limitText(value).trim()) return Promise.resolve();
            const number = limitNumeric(value);
            return Number.isFinite(number) && check(number) ? Promise.resolve() : Promise.reject(new Error(text + ' ' + t('Use a decimal point. Example: 1,234.56.')));
          }
        }
      ];
      const percentRules = numberRules(true, (n) => n >= 0 && n <= 100, t('Debe ser un número entre 0 y 100 (35 = 35 %).'));
      const close = () => {
        if (p.busy) return;
        if (!form.isFieldsTouched()) {
          p.onClose();
          return;
        }
        A.Modal.confirm({ title: t('¿Descartar los cambios sin guardar?'), okText: t('Discard'), cancelText: t('Cancel'), onOk: p.onClose });
      };
      const ok = () => {
        if (p.busy) return;
        form
          .validateFields()
          .then((v) => {
            const next = Object.assign({}, p.row);
            Object.keys(v).forEach((field) => {
              if (!limitOnly || field === 'Limite') next[field] = limitText(v[field]).trim();
            });
            const rows = p.rows.slice();
            const target = adding ? rows.length : p.index;
            rows[target] = next;
            const found = limitIssues(rows, target, mode);
            setIssues(found);
            if (!found.length) p.onSave(next);
          })
          .catch(() => null);
      };
      const text = (field, extra) => (
        <A.Form.Item label={limitTitle(field)} name={field} extra={extra}>
          {field === 'productCode' || field === 'Moneda' ? (
            <A.Select
              showSearch
              optionFilterProp="label"
              allowClear={false}
              options={catalogOptions(field)}
              disabled={limitOnly}
              data-limit-field={field}
            />
          ) : <A.Input disabled={limitOnly} data-limit-field={field} />}
        </A.Form.Item>
      );
      const number = (field, rules, extra) => (
        <A.Form.Item label={limitTitle(field)} name={field} rules={rules} extra={extra}
          getValueProps={(value) => ({ value: LIMIT_PERCENTAGES.indexOf(field) >= 0 ? formatPercentNumber(value) : formatNumber(value) })}
          getValueFromEvent={limitInputValue}>
          <A.Input
            className="rcv-num"
            onPaste={checkNumberPaste}
            onBlur={(event) => {
              if (LIMIT_PERCENTAGES.indexOf(field) >= 0) form.setFieldsValue({ [field]: ungroupNumber(event.target.value) });
            }}
            disabled={limitOnly && field !== 'Limite'}
            data-limit-field={field}
          />
        </A.Form.Item>
      );
      const title = (adding ? t('Agregar registro') : t('Editar fila {{row}}', { row: p.index + 1 })) + ' · ' + p.contract.code + ' · ' + p.contract.id;
      return (
        <A.Modal
          open
          className="tx-drawer rcv-new rcv-lform"
          title={title}
          width={Math.min(760, window.innerWidth - 32)}
          maskClosable={false}
          closable={!p.busy}
          keyboard={!p.busy}
          onCancel={close}
          footer={[
            <A.Button key="cancel" className="tx-action" disabled={p.busy} onClick={close}>{t('Cancel')}</A.Button>,
            <A.Button key="save" type="primary" className="tx-action" icon={<Ico n="save" />} loading={p.busy} disabled={p.blocked} onClick={ok}>{t('Save')}</A.Button>
          ]}
        >
          {issues.length || p.errors.length ? (
            <A.Alert type="error" showIcon message={t('Revise los datos')} description={<ul>{issues.concat(p.errors).map((issue, index) => <li key={index}>{issue}</li>)}</ul>} style={{ marginBottom: 8 }} />
          ) : null}
          <A.Form
            form={form}
            layout="vertical"
            disabled={p.busy}
            initialValues={Object.assign({}, p.row, { productCode: p.row.productCode || '*', Moneda: p.row.Moneda || '*' })}
            onValuesChange={() => setIssues([])}
          >
            <div className="tx-section">
              <div className="tx-section-title">{t('Aplica a')}</div>
              <A.Row gutter={16}>
                <A.Col span={12}>{text('productCode', limitOnly ? undefined : t('«*» o vacío: cualquier producto.'))}</A.Col>
                <A.Col span={12}>{text('Moneda', limitOnly ? undefined : t('«*» o vacío: cualquier moneda.'))}</A.Col>
                {mode === 'bands' ? (
                  <React.Fragment>
                    <A.Col span={12}>{number('RangoSumaInicial', numberRules(true, () => true, t('Debe ser un número.')))}</A.Col>
                    <A.Col span={12}>{number('RangoSumaFinal', numberRules(true, () => true, t('Debe ser un número.')))}</A.Col>
                  </React.Fragment>
                ) : null}
              </A.Row>
            </div>
            <div className="tx-section">
              <div className="tx-section-title">{t('Valores')}</div>
              <A.Row gutter={16}>
                <A.Col span={12}>
                  {number(
                    'Limite',
                    limitOnly ? numberRules(true, (n) => n > 0, t('Debe ser un número mayor que cero.')) : numberRules(false, (n) => n > 0, t('Debe estar vacío o ser un número mayor que cero.')),
                    limitOnly ? t('Límite de suma asegurada por edificio.') : mode === 'bands' ? t('Capacidad de la banda.') : undefined
                  )}
                </A.Col>
                {limitOnly ? null : (
                  <React.Fragment>
                    <A.Col span={12}>{number('TasaRiesgo', numberRules(false, (n) => n >= 0, t('Debe estar vacío o ser un número mayor o igual a cero.')))}</A.Col>
                    <A.Col span={8}>{number('PorcentajeRet', percentRules)}</A.Col>
                    <A.Col span={8}>{number('PorcentajeCP', percentRules)}</A.Col>
                    <A.Col span={8}>{number('PorcentajeFAC', percentRules)}</A.Col>
                    <A.Col span={8}>{number('PorcentajeComision', percentRules)}</A.Col>
                    <A.Col span={8}>{number('PorcentajeImpuesto', percentRules)}</A.Col>
                  </React.Fragment>
                )}
              </A.Row>
              {limitOnly ? null : <div className="rcv-lhint">{t('Porcentajes en escala 0–100 (35 = 35 %). % Retención + % Cuota parte + % Facultativo = 100.')}</div>}
            </div>
          </A.Form>
        </A.Modal>
      );
    };

    // Panel de las filas del contrato (Behaviour › Parameters, «Configuración de límites» y, con limitOnly, «Límite por
    // edificio»). Cada Agregar / Editar / Quitar / Copiar graba al confirmar: relee la tabla, exige que las filas de este
    // contrato sigan como se cargaron, reemplaza solo esas filas en su lugar y verifica con una lectura posterior.
    const ParametersPanel = (p) => {
      const c = p.contract;
      const lifecycle = useState(() => ({ alive: true, busy: false, modal: null }))[0];
      const [busy, setBusy] = useState('');
      const [snapshot, setSnapshot] = useState(null);
      const [sourceId, setSourceId] = useState(undefined);
      const [errors, setErrors] = useState([]);
      const [notice, setNotice] = useState('');
      const [needsRefresh, setNeedsRefresh] = useState(false);
      const [editing, setEditing] = useState(null);
      const [products, setProducts] = useState([]);
      const [currencies, setCurrencies] = useState([]);
      // MSN-000127 · limitOnly (modal «Límite por edificio»): solo Limite, sin depender del modo de la Configuration.
      const limitOnly = !!p.limitOnly;
      let reads = 'none';
      // MSN-000019 · configError: la Configuration no se pudo leer (el modo sale entonces de las filas guardadas).
      let modeError = limitOnly ? '' : p.configError || '';
      if (!limitOnly && !modeError && limitText(p.savedYaml).trim())
        try {
          const cfg = readBehaviourYaml(p.savedYaml, t('Configuration'));
          if (cfg.Calculations !== undefined && !Array.isArray(cfg.Calculations)) throw new Error(t('Calculations debe ser una lista.'));
          const formulas = (cfg.Calculations || []).map((item) => (item && typeof item.formula === 'string' ? item.formula : '')).join('\n');
          // Preserve quoted command arguments while removing line and block comments.
          const executable = formulas.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g, (match, quoted) => quoted || '');
          const calls = (name) => new RegExp('(?:(?:\\b(?:chain|cmd)|["\\\'](?:chain|cmd)["\\\'])\\s*:\\s*["\\\']' + name + '["\\\']|\\b' + name + '\\s*\\()').test(executable);
          if (calls('cmdConfiguracionReaseguroPorSuma')) reads = 'bands';
          else if (calls('cmdConfiguracionContratoReaseguro')) reads = 'simple';
        } catch (e) {
          modeError = e.message || String(e);
        }
      const rows = snapshot ? snapshot.selected.map((row) => {
        const item = {};
        LIMIT_FIELDS.forEach((field) => {
          item[field] = limitText(row[snapshot.header.indexOf(field)]);
        });
        return item;
      }) : [];
      // Sin una Configuration que lea la tabla, el modo sale de las filas guardadas: con rangos, bandas.
      const mode = limitOnly ? 'limit' : reads !== 'none' ? reads : rows.some((row) => LIMIT_RANGES.some((field) => row[field].trim())) ? 'bands' : 'simple';
      const locked = !!p.disabled || !!busy || !snapshot || needsRefresh;
      function report(working) {
        p.onBusy(working);
      }
      async function command(name, data) {
        const result = await exe(name, data);
        if (!result || !result.ok) throw new Error(result && result.msg ? result.msg : t('No answer from the server.'));
        return result;
      }
      function belongs(row, header) {
        return String(row[header.indexOf('IdContrato')]).trim() === String(c.id);
      }
      async function readTable() {
        const result = await command('GetTables', { filter: "name='cfgLimiteContratoReaseguro'", size: 2 });
        if (!Array.isArray(result.outData) || result.outData.length !== 1) throw new Error(t('No se pudo identificar una única tabla de parámetros.'));
        const table = result.outData[0];
        const data = typeof table.data === 'string' ? JSON.parse(table.data) : null;
        if (!Array.isArray(data) || !data.length || !data.every((row) => Array.isArray(row))) throw new Error(t('La tabla de parámetros no tiene un formato válido.'));
        const header = data[0];
        if (LIMIT_FIELDS.some((field) => header.indexOf(field) < 0 || header.indexOf(field) !== header.lastIndexOf(field)))
          throw new Error(t('Faltan columnas requeridas o hay columnas duplicadas en la tabla de parámetros.'));
        return { id: table.id, name: table.name, data: data, header: header, selected: data.slice(1).filter((row) => belongs(row, header)) };
      }
      function accept(table) {
        if (!lifecycle.alive) return;
        setSnapshot(table);
        setSourceId(undefined);
        setNeedsRefresh(false);
        setErrors([]);
      }
      async function run(label, action) {
        if (!lifecycle.alive || lifecycle.busy || p.disabled) return;
        lifecycle.busy = true;
        report(true);
        setBusy(label);
        setErrors([]);
        setNotice('');
        try {
          await action();
        } catch (e) {
          if (lifecycle.alive) setErrors([e && (e.message || e.msg) ? e.message || e.msg : String(e)]);
        } finally {
          lifecycle.busy = false;
          if (lifecycle.alive) {
            setBusy('');
            report(false);
          }
        }
      }
      useEffect(() => {
        lifecycle.alive = true;
        Promise.all([
          exe('GetProducts', {}).then((r) => {
            const list = r && r.ok && Array.isArray(r.outData) ? r.outData : [];
            if (lifecycle.alive) setProducts(list.filter((item) => item && item.code).map((item) => ({ value: String(item.code), label: String(item.code) + ' · ' + String(item.name || item.code) })));
          }),
          exe('RepoCurrency', { operation: 'GET', filter: 'enabled=1' }).then((r) => {
            const list = r && r.ok && Array.isArray(r.outData) ? r.outData : [];
            if (lifecycle.alive) setCurrencies(list.filter((item) => item && item.code).map((item) => ({ value: String(item.code), label: String(item.code) + ' · ' + String(item.name || item.code) })));
          })
        ]).catch(() => null);
        run(t('Loading'), async function () {
          accept(await readTable());
        });
        return () => {
          lifecycle.alive = false;
          if (lifecycle.modal) lifecycle.modal.destroy();
        };
      }, [c.id]);
      function confirm(options) {
        if (!lifecycle.alive || lifecycle.busy || p.disabled) return;
        lifecycle.modal = A.Modal.confirm(options);
      }
      function refresh() {
        if (lifecycle.busy || p.disabled) return;
        setEditing(null);
        run(t('Loading'), async function () {
          accept(await readTable());
        });
      }
      // Fila de la tabla (en el orden de su cabecera) a partir de la del formulario; base = la fila guardada, si existe.
      function tableRow(base, item) {
        const header = snapshot.header;
        const next = base ? base.slice() : header.map(() => '');
        const editable = limitOnly ? ['Limite'] : ['productCode', 'Moneda'].concat(mode === 'bands' ? LIMIT_RANGES : [], ['Limite', 'TasaRiesgo'], LIMIT_PERCENTAGES);
        if (!limitOnly) {
          next[header.indexOf('IdContrato')] = String(c.id);
          next[header.indexOf('CodigoContrato')] = String(c.code);
        }
        editable.forEach((field) => {
          next[header.indexOf(field)] = field === 'productCode' || field === 'Moneda' ? limitText(item[field]).trim() : limitCanonical(item[field]);
        });
        return next;
      }
      function write(label, replacement, done) {
        return run(label, async function () {
          const fresh = await readTable();
          if (!lifecycle.alive) return;
          if (fresh.id !== snapshot.id || fresh.name !== snapshot.name || JSON.stringify(fresh.header) !== JSON.stringify(snapshot.header) || JSON.stringify(fresh.selected) !== JSON.stringify(snapshot.selected)) {
            setNeedsRefresh(true);
            throw new Error(t('La tabla o las filas de este contrato cambiaron desde la carga. No se guardó nada; use Actualizar para cargar los valores vigentes.'));
          }
          // Merge into the just-read table; never restore an earlier full-table snapshot.
          const merged = [fresh.header];
          let position = 0;
          let remaining = fresh.selected.length;
          fresh.data.slice(1).forEach((row) => {
            if (!belongs(row, fresh.header)) {
              merged.push(row);
              return;
            }
            if (position < replacement.length) merged.push(replacement[position++]);
            remaining -= 1;
            if (!remaining) while (position < replacement.length) merged.push(replacement[position++]);
          });
          if (!fresh.selected.length) replacement.forEach((row) => merged.push(row));
          // A failed write/readback can be ambiguous: require a fresh read before another save.
          setNeedsRefresh(true);
          await command('AddOrUpdateTable', { id: fresh.id, name: fresh.name, data: JSON.stringify(merged) });
          if (!lifecycle.alive) return;
          p.onSaved();
          const readback = await readTable();
          if (!lifecycle.alive) return;
          if (JSON.stringify(readback.header) !== JSON.stringify(fresh.header) || JSON.stringify(readback.selected) !== JSON.stringify(replacement))
            throw new Error(t('El guardado fue enviado, pero la lectura posterior no coincide. Use Actualizar y revise los valores vigentes.'));
          accept(readback);
          setEditing(null);
          setNotice(done);
        });
      }
      function saveRow(item) {
        if (locked || !editing) return;
        const replacement = snapshot.selected.slice();
        if (editing.index < 0) replacement.push(tableRow(null, item));
        else replacement[editing.index] = tableRow(snapshot.selected[editing.index], item);
        write(t('Saving'), replacement, editing.index < 0 ? t('Registro agregado a la tabla.') : limitOnly ? t('Límite guardado y actualizado.') : t('Registro actualizado en la tabla.'));
      }
      function remove(index) {
        if (locked) return;
        write(t('Saving'), snapshot.selected.filter((row, at) => at !== index), t('Registro quitado de la tabla.'));
      }
      function blank() {
        const item = {};
        LIMIT_FIELDS.forEach((field) => {
          item[field] = '';
        });
        item.productCode = '*';
        item.Moneda = c.currency || '*';
        return item;
      }
      const copySources = snapshot && !snapshot.selected.length ? snapshot.data.slice(1).reduce((ids, row) => {
        const id = String(row[snapshot.header.indexOf('IdContrato')]).trim();
        if (String(row[snapshot.header.indexOf('CodigoContrato')]) === String(c.code) && id && id !== String(c.id) && ids.indexOf(id) < 0) ids.push(id);
        return ids;
      }, []) : [];
      function copy() {
        if (locked || !sourceId || snapshot.selected.length) return;
        confirm({
          title: t('¿Copiar los parámetros de otra generación?'),
          content: t('Se agregan a la tabla, para este contrato, las filas de la generación seleccionada del mismo código.') + ' ' + t('Afecta los cálculos de las próximas cesiones de este contrato.'),
          okText: t('Copy'),
          cancelText: t('Cancel'),
          onOk: () => {
            const copied = snapshot.data.slice(1).filter((row) => String(row[snapshot.header.indexOf('CodigoContrato')]) === String(c.code) && String(row[snapshot.header.indexOf('IdContrato')]).trim() === sourceId).map((row) => {
              const next = row.slice();
              next[snapshot.header.indexOf('IdContrato')] = String(c.id);
              next[snapshot.header.indexOf('CodigoContrato')] = String(c.code);
              return next;
            });
            write(t('Saving'), copied, t('Filas copiadas y guardadas.'));
          }
        });
      }
      const visible = limitOnly ? ['productCode', 'Moneda', 'Limite'] : ['productCode', 'Moneda'].concat(mode === 'bands' ? LIMIT_RANGES : [], ['Limite', 'TasaRiesgo'], LIMIT_PERCENTAGES);
      const columns = [{ title: t('Fila'), key: 'number', width: 55, render: (value, row, index) => formatNumber(index + 1) }]
        .concat(
          visible.map((field) => ({
            title: limitTitle(field),
            key: field,
            className: field === 'productCode' || field === 'Moneda' ? undefined : 'rcv-num',
            render: (value, row) => {
              const isText = field === 'productCode' || field === 'Moneda';
              if (!row[field].trim()) return <span className="rcv-col">{isText ? t('(cualquiera)') : '—'}</span>;
              return isText ? row[field] : signedNumber(row[field], LIMIT_PERCENTAGES.indexOf(field) >= 0 ? formatPercentNumber(row[field]) : formatNumber(row[field]));
            }
          }))
        )
        .concat([
          {
            title: t('Actions'),
            key: 'actions',
            width: limitOnly ? 70 : 100,
            render: (value, row, index) => (
              <span className="rcv-acts">
                <A.Tooltip title={t('Edit')}>
                  <A.Button size="small" type="text" icon={<Ico n="edit" />} aria-label={t('Edit')} data-param-edit={index + 1} disabled={locked} onClick={() => setEditing({ index: index })} />
                </A.Tooltip>
                {limitOnly ? null : (
                  <A.Popconfirm
                    title={rows.length === 1 ? t('¿Quitar la única fila? El contrato quedará sin configuración en la tabla y sus cesiones no podrán calcularse con ella.') : t('¿Quitar la fila {{row}} de la tabla?', { row: index + 1 })}
                    okText={t('Remove')}
                    cancelText={t('Cancel')}
                    okButtonProps={{ danger: true }}
                    disabled={locked}
                    onConfirm={() => remove(index)}
                  >
                    <A.Button size="small" type="text" danger icon={<Ico n="trash" />} aria-label={t('Remove')} data-param-remove={index + 1} disabled={locked} />
                  </A.Popconfirm>
                )}
              </span>
            )
          }
        ]);
      columns.unshift(columns.pop());
      const addButton = limitOnly ? null : (
        <A.Button className="tx-action" icon={<Ico n="plus" />} disabled={locked} data-param-add="1" onClick={() => setEditing({ index: -1 })}>{t('Agregar registro')}</A.Button>
      );
      return (
        <div className="tx-section">
          <div className="tx-section-title">{limitOnly ? t('Filas del contrato en cfgLimiteContratoReaseguro') : t('Parameters') + ' · cfgLimiteContratoReaseguro'}</div>
          {limitOnly ? (
            <A.Alert type="info" showIcon style={{ marginBottom: 8 }} message={t('Solo se puede editar el límite de suma asegurada por edificio. Es obligatorio y debe ser mayor que cero. Ejemplo: 1,234.56.')} />
          ) : (
            <A.Alert type="info" showIcon style={{ marginBottom: 8 }} message={t('Filas de este contrato en la tabla. Agregar, Editar y Quitar abren un formulario y graban la tabla al confirmar; los porcentajes van en escala 0–100 (35 = 35 %).')} />
          )}
          {limitOnly ? null : modeError ? (
            <A.Alert type="warning" showIcon message={t('No se pudo leer la Configuration guardada; los rangos se piden según las filas existentes.')} description={modeError} />
          ) : reads === 'none' ? (
            <A.Alert type="warning" showIcon message={t('La Configuration guardada de este contrato no lee esta tabla: las filas se guardan, pero no afectan sus cesiones mientras no la use.')} />
          ) : (
            <A.Alert type="info" message={mode === 'bands' ? t('Modo bandas: rangos por producto y moneda, con capacidad por banda.') : t('Modo simple: una fila por producto y moneda, sin rangos.')} />
          )}
          {snapshot && !rows.length ? (
            <div className="rcv-lempty">
              <A.Alert
                type="warning"
                showIcon
                message={limitOnly ? t('Este contrato no tiene límite configurado') : t('Este contrato no tiene filas en la tabla.')}
                description={copySources.length ? t('Puede copiar las filas de otra generación del mismo código.') + (limitOnly ? '' : ' ' + t('O agregar un registro nuevo.')) : limitOnly ? t('No hay otra generación del mismo código con filas para copiar.') : t('Agregue un registro nuevo para este contrato.')}
              />
            </div>
          ) : null}
          {errors.length && !editing ? <A.Alert type="error" showIcon message={t('No se pudo completar la operación')} description={<ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>} /> : null}
          {needsRefresh ? <A.Alert type="warning" showIcon message={t('Es necesario actualizar la tabla antes de volver a guardar.')} /> : null}
          {notice ? <A.Alert type="success" showIcon message={notice} /> : null}
          <div className="tx-toolbar">
            {snapshot ? addButton : null}
            {copySources.length ? (
              <React.Fragment>
                <A.Select aria-label={t('Generación del mismo contrato')} placeholder={t('Generación del mismo contrato')} value={sourceId} style={{ width: 280 }} disabled={locked} onChange={setSourceId} options={copySources.map((id) => ({ value: id, label: c.code + ' · ' + id }))} />
                <A.Button className="tx-action" disabled={locked || !sourceId} onClick={copy}>{t('Copiar parámetros')}</A.Button>
              </React.Fragment>
            ) : null}
            <A.Button className="tx-action" icon={<Ico n="reload" />} disabled={!!busy || p.disabled} onClick={refresh}>{t('Actualizar')}</A.Button>
          </div>
          {snapshot && rows.length ? <A.Table size="small" rowKey={(row, index) => String(index)} dataSource={rows} columns={columns} pagination={false} scroll={{ x: 'max-content' }} /> : null}
          {busy && !editing ? <A.Spin spinning tip={busy}><div style={{ minHeight: 35 }} /></A.Spin> : null}
          {editing ? (
            <LimitRowModal
              contract={c}
              mode={mode}
              index={editing.index}
              row={editing.index < 0 ? blank() : rows[editing.index]}
              rows={rows}
              products={products}
              currencies={currencies}
              busy={!!busy}
              blocked={needsRefresh || !!p.disabled}
              errors={errors}
              onSave={saveRow}
              onClose={() => {
                setEditing(null);
                setErrors([]);
              }}
            />
          ) : null}
        </div>
      );
    };
    const BehaviourPanel = (p) => {
      const c = p.contract;
      const lifecycle = useState(() => ({ alive: true, busy: false }))[0];
      const [busy, setBusy] = useState('');
      const [loaded, setLoaded] = useState(false);
      const [linked, setLinked] = useState(null);
      const [text, setText] = useState('');
      const [savedText, setSavedText] = useState('');
      const [tab, setTab] = useState('configuration');
      const [error, setError] = useState('');
      const [validation, setValidation] = useState('');
      const [sources, setSources] = useState([]);
      const [sourcesError, setSourcesError] = useState('');
      const [sourceId, setSourceId] = useState(undefined);
      const [template, setTemplate] = useState(undefined);
      const [mode, setMode] = useState('basic');
      const [insuredSum, setInsuredSum] = useState(undefined);
      const [premium, setPremium] = useState(undefined);
      const [contextText, setContextText] = useState('cov:\n  limit: 0\n  premium: 0\npol:\n  id: 1');
      const [contextStarted, setContextStarted] = useState(false);
      const [results, setResults] = useState(null);
      const [resultNote, setResultNote] = useState('');
      const [paramsBusy, setParamsBusy] = useState(false);
      const [onParametersBusy] = useState(() => (working) => {
        lifecycle.paramsBusy = working;
        setParamsBusy(working);
      });
      function parametersSaved() {
        setResults(null);
        setResultNote('');
      }
      const dirty = text !== savedText;
      const locked = !!busy || paramsBusy || !loaded;
      function messageOf(e) {
        return e && (e.message || e.msg) ? e.message || e.msg : String(e);
      }
      async function command(name, data, options) {
        const result = await exe(name, data, options);
        if (!result || !result.ok) throw new Error(result && result.msg ? result.msg : t('No answer from the server.'));
        return result;
      }
      async function run(label, action) {
        if (lifecycle.busy || lifecycle.paramsBusy || !lifecycle.alive) return;
        lifecycle.busy = true;
        setBusy(label);
        setError('');
        try {
          await action();
        } catch (e) {
          if (lifecycle.alive) {
            setError(messageOf(e));
            A.message.error(messageOf(e));
          }
        } finally {
          lifecycle.busy = false;
          if (lifecycle.alive) setBusy('');
        }
      }
      async function loadSources() {
        try {
          const result = await command('GetContracts', { filter: 'active=1' });
          if (!Array.isArray(result.outData)) throw new Error(t('The active contracts could not be read.'));
          if (lifecycle.alive) {
            setSources(result.outData.filter((row) => row.id !== c.id && row.active));
            setSourcesError('');
          }
        } catch (e) {
          if (lifecycle.alive) setSourcesError(messageOf(e));
        }
      }
      useEffect(() => {
        lifecycle.alive = true;
        run(t('Loading'), async function () {
          const row = await readContract(c.id);
          const current = await contractYaml(row);
          if (!lifecycle.alive) return;
          setLinked(row.configStoreId || null);
          setText(current);
          setSavedText(current);
          setLoaded(true);
        });
        loadSources();
        return () => { lifecycle.alive = false; };
      }, [c.id]);
      function editText(value) {
        setText(value);
        setError('');
        setValidation('');
        setResults(null);
        setResultNote('');
      }
      function replaceEditor(action) {
        A.Modal.confirm({
          title: t('Replace the current configuration?'),
          content: t('The editor contents, including unsaved changes, will be replaced. The contract is not saved until you click Save.'),
          okText: t('Replace'), cancelText: t('Cancel'),
          onOk: action
        });
      }
      function loadTemplate() {
        if (!template || locked || linked) return;
        replaceEditor(() => editText(BEHAVIOUR_TEMPLATES[template]));
      }
      function loadFromContract() {
        if (!sourceId || locked || linked) return;
        replaceEditor(() => run(t('Loading'), async function () {
          const row = await readContract(sourceId);
          if (!row.active) throw new Error(t('The source contract is no longer active.'));
          const current = await contractYaml(row);
          if (lifecycle.alive) editText(current);
        }));
      }
      function validate() {
        setError('');
        try {
          validateBehaviour(text);
          setValidation(t('YAML and calculations are valid.'));
          A.message.success(t('YAML and calculations are valid.'));
        } catch (e) {
          setValidation('');
          setError(messageOf(e));
          A.message.error(messageOf(e));
        }
      }
      function save() {
        if (locked || linked) return;
        run(t('Saving'), async function () {
          const cfg = validateBehaviour(text);
          // AddOrUpdateContract replaces the entity (and its Tags), not a patch. Read immediately before UPDATE.
          const fresh = await readContract(c.id);
          if (fresh.configStoreId) {
            setLinked(fresh.configStoreId);
            throw new Error(t('This contract is now linked to a Config Store. Nothing was saved. Close and reopen Behaviour to load its current configuration.'));
          }
          const data = Object.assign({}, fresh, { config: text, configJson: JSON.stringify(cfg) });
          const result = await command('AddOrUpdateContract', data, { operation: 'UPDATE' });
          if (!lifecycle.alive) return;
          setSavedText(text);
          setValidation(t('Configuration saved.'));
          A.message.success(result.msg || t('Configuration saved.'));
          p.onSaved();
        });
      }
      function switchMode(value) {
        setError('');
        if (value === 'advanced' && !contextStarted) {
          // Same initial context as DistributionSimulator.changeMode; preserve subsequent unsaved context.
          setContextText('cov:\n  limit: ' + (insuredSum || 0) + '\n  premium: ' + (premium || 0) + '\npol:\n  id: 1');
          setContextStarted(true);
        }
        setMode(value);
        setResults(null);
        setResultNote('');
      }
      function simulationData() {
        const cfg = validateBehaviour(text);
        if (!Array.isArray(cfg.Lines) || !cfg.Lines.length)
          throw new Error(cfg.Cat ? t('This is a Cat-only configuration. The native coverage simulator requires Lines and does not simulate catastrophe layers.') : t('The native coverage simulator requires a non-empty Lines list.'));
        const data = { configJson: JSON.stringify(cfg), contractId: c.id };
        if (mode === 'advanced') {
          const context = readBehaviourYaml(contextText, t('Simulation context'));
          if (!context.cov || typeof context.cov !== 'object' || Array.isArray(context.cov))
            throw new Error(t('Simulation context must contain a cov mapping with numeric limit and premium.'));
          data.insuredSum = context.cov.limit;
          data.premium = context.cov.premium;
          data.context = JSON.stringify(context);
        } else {
          data.insuredSum = insuredSum;
          data.premium = premium;
        }
        if (typeof data.insuredSum !== 'number' || !Number.isFinite(data.insuredSum) || typeof data.premium !== 'number' || !Number.isFinite(data.premium))
          throw new Error(t('Sum insured and premium must be numbers. In advanced context, supply numeric cov.limit and cov.premium.'));
        return data;
      }
      function simulate() {
        if (locked) return;
        setError('');
        setResults(null);
        setResultNote('');
        let data;
        try {
          data = simulationData();
        } catch (e) {
          setError(messageOf(e));
          A.message.error(messageOf(e));
          return;
        }
        A.Modal.confirm({
          title: t('Run simulation?'),
          content: t('The native simulator does not persist the simulation result, but chains invoked by formulas execute and may change data. It will use the current unsaved editor configuration. Continue?'),
          okText: t('Simulate'), cancelText: t('Cancel'),
          onOk: () => run(t('Simulating'), async function () {
            let result;
            try {
              result = await command('ComputeCovereage', data);
            } catch (e) {
              throw new Error(t('The simulation could not be completed. Check the formulas, required context and parameter tables. The simulation result was not saved, but chains invoked by formulas may already have run.'));
            }
            if (!Array.isArray(result.outData)) throw new Error(t('The simulator returned an unexpected result instead of per-line output.'));
            if (!lifecycle.alive) return;
            setResults(result.outData);
            setResultNote(result.msg || '');
            if (!result.outData.length) setError(t('The simulator returned no distribution lines. Check the configuration and context.'));
            else if (result.outData.some((row) => row.err)) setError(t('The simulation returned line errors. Review the per-line messages below.'));
          })
        });
      }
      function close() {
        if (lifecycle.busy || lifecycle.paramsBusy) return;
        if (!dirty) { p.onClose(); return; }
        A.Modal.confirm({
          title: t('¿Descartar los cambios sin guardar?'),
          content: t('Hay cambios sin guardar en Configuration.'),
          okText: t('Discard'), cancelText: t('Cancel'), onOk: () => { if (!lifecycle.busy && !lifecycle.paramsBusy) p.onClose(); }
        });
      }
      function simulationMoney(value, row) {
        const code = String(row.currency || 'USD').substring(0, 3);
        const currency = /^[a-z]{3}$/i.test(code) ? code : 'USD';
        return signedNumber(value, Number(value).toLocaleString('en-US', {
          style: 'currency', currency: currency, minimumFractionDigits: 2, maximumFractionDigits: 2
        }));
      }
      const simulationPercent = (value) => signedNumber(value, formatNumber(Math.round(Number(value) * 10000) / 100) + '%');
      const columns = [
        { title: t('Line'), dataIndex: 'lineId', width: 150, fixed: 'left' },
        { title: t('Cedant'), children: [
          { title: t('Sum Insured'), dataIndex: 'sumInsuredCedant', width: 140, render: simulationMoney },
          { title: '%', dataIndex: 'proportionCed', width: 90, render: simulationPercent },
          { title: t('Premium'), dataIndex: 'premiumCedant', width: 130, render: simulationMoney },
          { title: t('Commission'), dataIndex: 'comissionCedant', width: 130, render: simulationMoney },
          { title: t('Commission Extra'), dataIndex: 'comissionCedantExtra', width: 140, render: simulationMoney }
        ] },
        { title: t('Reinsurer'), children: [
          { title: t('Sum Insured'), dataIndex: 'sumInsuredRe', width: 140, render: simulationMoney },
          { title: '%', dataIndex: 'proportionRe', width: 90, render: simulationPercent },
          { title: t('Premium'), dataIndex: 'premiumRe', width: 130, render: simulationMoney }
        ] },
        { title: t('Msg'), key: 'message', width: 260, render: (value, row) => <span style={{ color: row.err ? '#cf1322' : undefined }}>{[row.err, row.msg].filter((v) => v !== undefined && v !== null && v !== false && v !== '').map((v) => typeof v === 'string' ? v : JSON.stringify(v)).join(' · ')}</span> }
      ];
      const configuration = (
        <div className="tx-section">
          <div className="tx-section-title">{t('Configuration') + (dirty ? ' · ' + t('Unsaved changes') : '')}</div>
          <div className="tx-toolbar">
            <A.Select aria-label={t('Base template')} placeholder={t('Base template')} style={{ width: 210 }} value={template} disabled={locked || !!linked} onChange={setTemplate}
              options={[{ value: 'quotashare', label: t('Quota share') }, { value: 'surplus', label: t('Surplus') }, { value: 'mixed', label: t('Combined') }]} />
            <A.Button className="tx-action" disabled={locked || !!linked || !template} onClick={loadTemplate}>{t('Load template')}</A.Button>
            <A.Select aria-label={t('Active contract')} placeholder={t('Active contract')} style={{ width: 300 }} showSearch optionFilterProp="label" value={sourceId} disabled={locked || !!linked} onChange={setSourceId}
              options={sources.map((row) => ({ value: row.id, label: row.id + ' · ' + row.code + ' · ' + row.name }))} />
            <A.Button className="tx-action" disabled={locked || !!linked || !sourceId} onClick={loadFromContract}>{t('Load from contract')}</A.Button>
          </div>
          {sourcesError ? <A.Alert type="warning" showIcon message={t('The active contracts could not be read.')} description={sourcesError} action={<A.Button size="small" onClick={loadSources}>{t('Retry')}</A.Button>} /> : null}
          <BehaviourYamlEditor label={t('Behaviour YAML')} value={text} onChange={editText} readOnly={locked || !!linked} height={420} />
          <div className="tx-toolbar">
            <A.Button className="tx-action" disabled={locked} onClick={validate}>{t('Validate')}</A.Button>
            <A.Button type="primary" className="tx-action" disabled={locked || !!linked || !dirty} loading={busy === t('Saving')} onClick={save}>{t('Save')}</A.Button>
          </div>
        </div>
      );
      const simulation = (
        <div className="tx-section">
          <div className="tx-section-title">{t('Simulation')}</div>
          <A.Alert type="info" showIcon message={t('Simulation uses the current editor configuration, including unsaved changes.')} style={{ marginBottom: 8 }} />
          <div className="tx-toolbar">
            <A.Radio.Group value={mode} disabled={locked} onChange={(event) => switchMode(event.target.value)}>
              <A.Radio.Button value="basic">{t('Basic')}</A.Radio.Button><A.Radio.Button value="advanced">{t('Advanced')}</A.Radio.Button>
            </A.Radio.Group>
          </div>
          {mode === 'basic' ? (
            <A.Form layout="vertical"><A.Row gutter={16}>
              <A.Col span={12}><A.Form.Item label={t('Sum insured')} required><A.InputNumber {...numberInputProps} aria-label={t('Sum insured')} value={insuredSum} disabled={locked} onChange={(value) => { setInsuredSum(value); setError(''); setResults(null); setResultNote(''); }} /></A.Form.Item></A.Col>
              <A.Col span={12}><A.Form.Item label={t('Premium')} required><A.InputNumber {...numberInputProps} aria-label={t('Premium')} value={premium} disabled={locked} onChange={(value) => { setPremium(value); setError(''); setResults(null); setResultNote(''); }} /></A.Form.Item></A.Col>
            </A.Row></A.Form>
          ) : <BehaviourYamlEditor label={t('Simulation context YAML')} value={contextText} onChange={(value) => { setContextText(value); setError(''); setResults(null); setResultNote(''); }} readOnly={locked} height={220} />}
          <div className="tx-toolbar"><A.Button type="primary" className="tx-action" disabled={locked} loading={busy === t('Simulating')} onClick={simulate}>{t('Simulate')}</A.Button></div>
          {resultNote ? <A.Alert type="info" message={resultNote} style={{ marginBottom: 8 }} /> : null}
          {results !== null ? <A.Table size="small" rowKey={(row, index) => String(row.lineId || '') + '-' + index} columns={columns} dataSource={results} pagination={false} scroll={{ x: 1570 }} /> : null}
        </div>
      );
      return (
        <A.Drawer open placement="right" width={Math.min(1310, window.innerWidth - 40)} className="tx-drawer rcv-bdrawer"
          title={<span className="rcv-sec-title"><span>{t('Behaviour')}</span><span className="rcv-sec-sub">{t('Contract No.') + ' ' + c.id + ' · ' + c.code + ' · ' + c.name}</span></span>}
          onClose={close} maskClosable={!busy && !paramsBusy} closable={!busy && !paramsBusy} keyboard={!busy && !paramsBusy}>
          <div style={{ overflow: 'auto', minHeight: 0 }}>
            <div className="rcv-alerts">
              {linked ? <A.Alert type="warning" showIcon message={t('This contract uses a linked Config Store. Edit and save it in Config Store, not here.')} description={t('Config Store') + ': ' + linked} /> : null}
              {behaviourHashWarning(text) ? <A.Alert type="warning" showIcon message={t('The YAML contains a space followed by #. If this is part of a formula, YAML may discard it as a comment. Quote the formula or use a block scalar and review it before saving or simulating.')} /> : null}
              {error ? <A.Alert type="error" showIcon message={error} /> : null}
              {validation ? <A.Alert type="success" showIcon message={validation} /> : null}
              {!loaded && !busy && error ? <A.Alert type="info" message={t('Close and reopen Behaviour to retry loading.')} /> : null}
            </div>
            <A.Spin spinning={!!busy} tip={busy || undefined}>
              <A.Tabs activeKey={tab} onChange={setTab} destroyInactiveTabPane={false}
                items={[{ key: 'simulation', label: t('Simulation'), children: simulation }, { key: 'configuration', label: t('Configuration'), children: configuration },
                  { key: 'parameters', label: t('Parameters'), disabled: !loaded || !!busy, children: loaded ? <div>
                    {dirty ? <A.Alert type="warning" showIcon message={t('Configuration tiene cambios sin guardar. Parameters usa únicamente la Configuration guardada, no el borrador del editor.')} /> : null}
                    <ParametersPanel key={c.id} contract={c} savedYaml={savedText} disabled={!!busy || !loaded} onBusy={onParametersBusy} onSaved={parametersSaved} />
                  </div> : null }]} />
            </A.Spin>
          </div>
        </A.Drawer>
      );
    };

    // MSN-000127 · «Límite por edificio» (limitOnly, solo contratos CP1) y MSN-000019 · «Configuración de límites» (toda
    // vigencia): modal tx-drawer sobre ParametersPanel. La configuración completa lee antes la Configuration vigente del
    // contrato, de la que sale el modo (simple o bandas).
    const LimitModal = (p) => {
      const c = p.contract;
      const limitOnly = !!p.limitOnly;
      const lifecycle = useState(() => ({ alive: true, busy: false }))[0];
      const [busy, setBusy] = useState(false);
      const [yaml, setYaml] = useState(limitOnly ? '' : null);
      const [yamlError, setYamlError] = useState('');
      const [onBusy] = useState(() => (working) => {
        lifecycle.busy = working;
        setBusy(working);
      });
      useEffect(() => {
        lifecycle.alive = true;
        if (!limitOnly)
          readContract(c.id)
            .then(contractYaml)
            .then((text) => {
              if (lifecycle.alive) setYaml(text);
            })
            .catch((e) => {
              if (!lifecycle.alive) return;
              setYamlError(errorText(e));
              setYaml('');
            });
        return () => {
          lifecycle.alive = false;
        };
      }, [c.id]);
      function close() {
        if (!lifecycle.busy) p.onClose();
      }
      return (
        <A.Modal open className="tx-drawer rcv-limit" width={limitOnly ? 720 : Math.min(1200, window.innerWidth - 32)} maskClosable={false} closable={!busy} keyboard={!busy} onCancel={close}
          title={<span className="rcv-sec-title"><span>{limitOnly ? t('Límite por edificio') : t('Configuración de límites')}</span><span className="rcv-sec-sub">{t('Contract No.') + ' ' + c.id + ' · ' + c.code + ' · ' + c.name}</span></span>}
          footer={[<A.Button key="close" className="tx-action" disabled={busy} onClick={close}>{t('Close')}</A.Button>]}>
          <div className="tx-toolbar">
            <span>CodigoContrato</span><A.Input readOnly aria-label="CodigoContrato" data-limit-field="CodigoContrato" value={String(c.code)} style={{ width: 120 }} />
            <span>IdContrato</span><A.Input readOnly aria-label="IdContrato" data-limit-field="IdContrato" value={String(c.id)} style={{ width: 120 }} />
          </div>
          {yaml === null ? (
            <A.Spin spinning tip={t('Loading')}><div style={{ minHeight: 60 }} /></A.Spin>
          ) : (
            <ParametersPanel key={c.id} contract={c} limitOnly={limitOnly} savedYaml={yaml} configError={yamlError} onBusy={onBusy} onSaved={() => undefined} />
          )}
        </A.Modal>
      );
    };

    const App = () => {
      const [contracts, setContracts] = useState([]);
      const [loading, setLoading] = useState(true);
      const [err, setErr] = useState(null);
      const [text, setText] = useState('');
      const [type, setType] = useState(undefined);
      const [flow, setFlow] = useState(undefined);
      const [applied, setApplied] = useState({ text: '', type: undefined, flow: undefined });
      // Código seleccionado arriba (null = ninguno) y vigencia (id de contrato) seleccionada abajo.
      const [selCode, setSelCode] = useState(null);
      const [selId, setSelId] = useState(null);
      const [modal, setModal] = useState(null);
      const [panel, setPanel] = useState(false);
      const [behaviourContract, setBehaviourContract] = useState(null);
      // Modal de filas de cfgLimiteContratoReaseguro: { contract, limitOnly }.
      const [limit, setLimit] = useState(null);

      const load = (notify) => {
        setLoading(true);
        return exe('GetContracts', { include: ['Process'] }).then((r) => {
          setLoading(false);
          if (r && r.ok && Array.isArray(r.outData)) {
            setErr(null);
            setContracts(r.outData.map(toContract));
            if (notify) A.message.success(t('Contracts reloaded.'));
          } else setErr(r && r.msg ? r.msg : t('No answer from the server.'));
        });
      };
      useEffect(() => {
        load(false);
      }, []);

      // Vigencias de cada código: todos sus contratos, del más reciente al más antiguo.
      const periodsOf = (code) => contracts.filter((c) => c.code === code).sort(byStartDesc);
      // Un código aparece arriba si alguna de sus vigencias cumple los filtros.
      const q = norm(applied.text).trim();
      const list = contracts.filter(
        (c) =>
          (!q || norm(c.code).indexOf(q) >= 0 || norm(c.name).indexOf(q) >= 0 || norm(c.obs).indexOf(q) >= 0) &&
          (!applied.type || c.type === applied.type) &&
          (!applied.flow || c.state === applied.flow)
      );
      const codeRows = uniq(list.map((c) => c.code))
        .sort(byText)
        .map((code) => {
          const items = periodsOf(code);
          return { key: 'G' + code, code: code, ref: referenceOf(items), count: items.length };
        });
      const periods = selCode === null ? [] : periodsOf(selCode);
      const selected = periods.filter((c) => c.id === selId)[0] || null;
      const opts = {
        type: uniq(contracts.map((c) => c.type)).sort(byText).map((v) => ({ value: v, label: t(v) })),
        flow: uniq(contracts.map((c) => c.state).filter((v) => !!v)).sort(byText).map((v) => ({ value: v, label: v }))
      };
      const search = () => setApplied({ text: text, type: type, flow: flow });
      const refresh = () => load(true);
      // Al elegir un código se preselecciona su vigencia de referencia.
      const selectCode = (code) => {
        const ref = referenceOf(periodsOf(code));
        setSelCode(code);
        setSelId(ref ? ref.id : null);
      };
      // MSN-000310 / MSN-000019 · Tras crear o editar el contrato: releer y dejar seleccionados su código y su vigencia.
      const saved = (id, code) => {
        setModal(null);
        load(false).then(() => {
          setSelCode(code);
          setSelId(id);
        });
      };
      const editing = modal && modal.id !== null ? contracts.filter((c) => c.id === modal.id)[0] || null : null;

      const actions = (
        <React.Fragment>
          <EditButton contract={selected} onClick={() => setModal({ id: selected ? selected.id : null })} />
          <DeleteButton contract={selected} />
          <ParticipantsButton contract={selected} onClick={() => setPanel(true)} />
          <A.Tooltip title={!selected ? SELECT_PERIOD() : ''}>
            <A.Button className="tx-action" icon={<Ico n="edit" />} disabled={!selected} onClick={() => setBehaviourContract(selected)}>{t('Behaviour')}</A.Button>
          </A.Tooltip>
          <A.Tooltip title={!selected ? SELECT_PERIOD() : ''}>
            <A.Button className="tx-action" icon={<Ico n="doc" />} disabled={!selected} onClick={() => setLimit({ contract: selected, limitOnly: false })}>{t('Configuración de límites')}</A.Button>
          </A.Tooltip>
          <span className="rcv-push" />
          {selected ? <WorkflowStatus key={selected.id} process={selected.process} onMoved={() => load(false)} /> : null}
        </React.Fragment>
      );

      return (
        <div className="tx-shell">
          <style>{TX_CSS + "\n" + RCV_CSS}</style>
          <div className="tx-card">
            <div className="tx-head">
              <div className="tx-title"><span className="tx-title-mark" aria-hidden="true" />{t('Reinsurance Contracts Administration')}</div>
            </div>
            <div className="tx-body">
              <div className="tx-section rcv-sec rcv-top">
                <div className="tx-toolbar">
                  <span className="tx-section-title">{t('Contracts')}</span>
                  <A.Button type="primary" className="tx-action" icon={<Ico n="plus" />} onClick={() => setModal({ id: null })}>
                    {t('New')}
                  </A.Button>
                  <A.Button className="tx-action" icon={<Ico n="reload" />} onClick={refresh}>
                    {t('Refresh')}
                  </A.Button>
                  <span className="rcv-sec-sub">{t('Total') + ': '}{numberCell(codeRows.length)}</span>
                  <span className="rcv-push" />
                  <A.Input className="rcv-q" allowClear placeholder={t('Code or name')} value={text} onChange={(e) => setText(e.target.value)} onPressEnter={search} />
                  <A.Select className="rcv-filter" allowClear placeholder={t('Contract type')} options={opts.type} value={type} onChange={(v) => setType(v)} />
                  <A.Select className="rcv-filter" allowClear placeholder={t('Workflow state')} options={opts.flow} value={flow} onChange={(v) => setFlow(v)} />
                  <A.Button type="primary" className="tx-action" icon={<Ico n="search" />} onClick={search}>
                    {t('Search')}
                  </A.Button>
                </div>
                {err ? <A.Alert type="error" showIcon message={t('The contracts could not be read.')} description={err} style={{ margin: '0 0 4px' }} /> : null}
                <CodeGrid rows={codeRows} loading={loading} selCode={selCode} onSelect={selectCode} />
              </div>
              {periods.length ? (
                <ValidityPeriods rows={periods} selId={selId} onSelect={(id) => setSelId(id)} actions={actions} />
              ) : (
                <div className="tx-section rcv-sec rcv-bottom">
                  <div className="rcv-empty">
                    <A.Empty description={t('Select a contract from the list to see its validity periods.')} />
                  </div>
                </div>
              )}
            </div>
          </div>
          {modal && modal.id === null ? <ContractFormModal contracts={contracts} onClose={() => setModal(null)} onSaved={saved} /> : null}
          {editing ? <ContractFormModal key={editing.id} contractId={editing.id} contracts={contracts} onClose={() => setModal(null)} onSaved={saved} /> : null}
          {panel && selected ? <ParticipantsPanel key={selected.id} contract={selected} onClose={() => setPanel(false)} /> : null}
          {behaviourContract ? <BehaviourPanel key={behaviourContract.id} contract={behaviourContract} onClose={() => setBehaviourContract(null)} onSaved={refresh} /> : null}
          {limit ? <LimitModal key={limit.contract.id + (limit.limitOnly ? '-L' : '-C')} contract={limit.contract} limitOnly={limit.limitOnly} onClose={() => setLimit(null)} /> : null}
        </div>
      );
    };

    return <App />;
  }
