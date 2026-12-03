/*
 * @name BusquedaDeReclamos
 * @author: Cesar Aguilar
 * @description Vista para consultar, filtrar, ordenar y exportar reclamos.
 * @purpose Facilitar la búsqueda de reclamos y el acceso a su resumen y entidades relacionadas.
 * @version 1.1.0
 * @created 2026-09-28
 * @changes 1.1.0 (2026-12-03, MSN-000312, a pedido de Michael Delgado): columna «Saldo Reserva» con su composición
 *   (cadena cmdClaimReserveBalance, mismo cálculo que «Datos de Valoración» de la vista 48), filtro «Reclamo Abierto»,
 *   botón «Finalizar Reclamos» (import «Finalización Masiva de Reclamos», cadena cmdImportClaimMassiveFinalization) e
 *   historial de finalizaciones con el detalle de cada reclamo.
 */
() => {
  const Form = A.Form;
  const Drawer = A.Drawer;
  const Table = A.Table;
  const Input = A.Input;
  const Select = A.Select;
  const DatePicker = A.DatePicker;
  const Tabs = A.Tabs;
  const Button = A.Button;
  const Space = A.Space;
  const Row = A.Row;
  const Col = A.Col;
  const Alert = A.Alert;
  const Tooltip = A.Tooltip;
  const message = A.message;
  const Modal = A.Modal;
  const Popover = A.Popover;
  const Descriptions = A.Descriptions;
  const Tag = A.Tag;
  const RangePicker = DatePicker.RangePicker;

  const SearchOutlinedIcon = () => (
    <span role="img" aria-label={t('Search')} className="anticon anticon-search">
      <svg viewBox="0 0 1024 1024" focusable="false" aria-hidden="true">
        <path d="M909.6 854.5 649.9 594.8a278.5 278.5 0 0 0 64.5-177.2c0-152.3-123.5-275.8-275.8-275.8S162.8 265.3 162.8 417.6s123.5 275.8 275.8 275.8c67.5 0 129.3-24.2 177.2-64.5l259.7 259.7a8 8 0 0 0 11.3 0l22.8-22.8a8 8 0 0 0 0-11.3zM438.6 637.4c-121.4 0-219.8-98.4-219.8-219.8s98.4-219.8 219.8-219.8 219.8 98.4 219.8 219.8-98.4 219.8-219.8 219.8z" />
      </svg>
    </span>
  );

  const ReloadOutlinedIcon = () => (
    <span role="img" aria-label={t('Reload')} className="anticon anticon-reload">
      <svg viewBox="0 0 1024 1024" focusable="false" aria-hidden="true">
        <path d="M909.1 209.3 862.6 364a8 8 0 0 1-10.7 5.1l-147.4-60.8a8 8 0 0 1-1.6-13.8l50.5-32.3A318.8 318.8 0 0 0 512 148c-176.7 0-320 143.3-320 320s143.3 320 320 320c149.4 0 274.8-102.4 310-240.9a8 8 0 0 1 7.8-6.1h49.8a8 8 0 0 1 7.8 9.8C849.5 717.9 696 844 512 844c-207.7 0-376-168.3-376-376S304.3 92 512 92c116.6 0 220.8 53.1 289.8 136.4l35.9-23a8 8 0 0 1 11.2 3.9z" />
      </svg>
    </span>
  );

  const PAGE_SIZE = 25;
  const EXPORT_PAGE_SIZE = 50;
  const EMPTY_VALUE = '';
  const MAX_FILTER_LENGTH = 200;
  const BALANCE_CHAIN = 'cmdClaimReserveBalance';
  const BALANCE_CHUNK = 500;
  const FINALIZE_CHAIN = 'cmdImportClaimMassiveFinalization';
  const FINALIZE_IMPORT_NAME = 'Finalización Masiva de Reclamos';
  const FINALIZE_IMPORT_CATEGORY = 'FinalizacionReclamos';
  const FINAL_STAGE_CODES = ['7', 'F'];
  const FINALIZE_MAX_CLAIMS = 500;
  const FINALIZE_POLL_MS = 3000;
  const FINALIZE_POLL_LIMIT = 100;
  const HISTORY_PAGE_SIZE = 10;
  const [form] = Form.useForm();
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState('');
  const [filterDrawerOpen, setFilterDrawerOpen] = React.useState(false);
  const [filters, setFilters] = React.useState({});
  const [ordering, setOrdering] = React.useState({ orderBy: 'id', orderDir: 'DESC' });
  const [pagination, setPagination] = React.useState({
    current: 1,
    pageSize: PAGE_SIZE,
    total: 0
  });
  const [catalogsLoading, setCatalogsLoading] = React.useState(false);
  const [productsLoading, setProductsLoading] = React.useState(false);
  const [contactSearchLoading, setContactSearchLoading] = React.useState({ claimant: false, insured: false });
  const [policySearchLoading, setPolicySearchLoading] = React.useState(false);
  const [claimantOptions, setClaimantOptions] = React.useState([]);
  const [insuredOptions, setInsuredOptions] = React.useState([]);
  const [policyOptions, setPolicyOptions] = React.useState([]);
  const [lobOptions, setLobOptions] = React.useState([]);
  const [productCatalog, setProductCatalog] = React.useState([]);
  const [stageOptions, setStageOptions] = React.useState([]);
  const [balances, setBalances] = React.useState({});
  const [balancesLoading, setBalancesLoading] = React.useState(false);
  const [balancesError, setBalancesError] = React.useState('');
  const [selectedClaims, setSelectedClaims] = React.useState({});
  const [finalizeAccess, setFinalizeAccess] = React.useState({ loaded: false, allowed: false, msg: '' });
  const [finalizing, setFinalizing] = React.useState(false);
  const [finalizeProgress, setFinalizeProgress] = React.useState(null);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [history, setHistory] = React.useState({ rows: [], total: 0, current: 1, pageSize: HISTORY_PAGE_SIZE, loading: false, error: '' });
  const [detail, setDetail] = React.useState({ open: false, loading: false, error: '', batch: null, rows: [], fresh: false });
  const [detailFilter, setDetailFilter] = React.useState('ALL');

  const listRequestRef = React.useRef(0);
  const mountedRef = React.useRef(true);
  const shellRef = React.useRef(null);
  const catalogRequestRef = React.useRef(0);
  const contactRequestRef = React.useRef({ claimant: 0, insured: 0 });
  const policyRequestRef = React.useRef(0);
  const productRequestRef = React.useRef(0);
  const searchTimersRef = React.useRef({ claimant: null, insured: null, policy: null });
  const xlsxLibraryPromiseRef = React.useRef(null);
  const balanceRequestRef = React.useRef(0);
  const finalizeBusyRef = React.useRef(false);
  const historyRequestRef = React.useRef(0);
  const detailRequestRef = React.useRef(0);
  const pollTimerRef = React.useRef(null);
  const listStateRef = React.useRef({ current: 1, pageSize: PAGE_SIZE, filters: {} });
  const historyStateRef = React.useRef({ open: false, current: 1, pageSize: HISTORY_PAGE_SIZE });

  const firstValue = (value) => Array.isArray(value) ? value[0] : value;

  const cleanString = (value) => String(firstValue(value) || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_FILTER_LENGTH);

  const escapeFilterString = (value) => cleanString(value).replace(/'/g, "''");

  const positiveInteger = (value, label) => {
    const normalized = cleanString(value);
    if (!normalized) return null;
    const number = Number(normalized);
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(number) || number <= 0) {
      throw new Error(label + ' ' + t('must be a valid positive integer.'));
    }
    return number;
  };

  const formatFilterDate = (value) => {
    if (!value) return '';
    if (typeof value.format === 'function') return value.format('YYYY-MM-DD');
    const date = new Date(value);
    if (isNaN(date.getTime())) throw new Error(t('An invalid date was received.'));
    const pad = (part) => String(part).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  };

  /*
   * Igual que la lista nativa de reclamos: el día elegido se interpreta en la zona horaria
   * del usuario y se convierte a un rango UTC, que es como se guardan las fechas.
   */
  const userTimeZone = () => {
    try {
      return window.GLOBAL && window.GLOBAL.currentUser && window.GLOBAL.currentUser.timezone
        ? window.GLOBAL.currentUser.timezone
        : undefined;
    } catch (timeZoneError) {
      return undefined;
    }
  };

  const dayBoundsUtc = (day) => {
    if (typeof moment === 'undefined') return { from: day, to: day + ' 23:59:59' };
    const timeZone = userTimeZone();
    const local = timeZone && typeof momentTimezone !== 'undefined' && momentTimezone.tz
      ? momentTimezone.tz(day, 'YYYY-MM-DD', timeZone)
      : moment(day, 'YYYY-MM-DD');
    return {
      from: local.clone().startOf('day').utc().format('YYYY-MM-DD HH:mm:ss'),
      to: local.clone().endOf('day').utc().format('YYYY-MM-DD HH:mm:ss')
    };
  };

  const validateRange = (range, label) => {
    if (!range || !range.length) return null;
    const from = formatFilterDate(range[0]);
    const to = formatFilterDate(range[1]);
    if (!from || !to) throw new Error(t('Complete the date range for ') + label + '.');
    if (from > to) throw new Error(t('The start date for ') + label + t(' cannot be after the end date.'));
    return { from: dayBoundsUtc(from).from, to: dayBoundsUtc(to).to };
  };

  const escapeLikeString = (value) => escapeFilterString(value).replace(/[[%_]/g, '[$&]');

  const affectedObjectFilters = (values) => ({
    identification: cleanString(values && values.affectedIdentification),
    licensePlate: cleanString(values && values.affectedLicensePlate),
    vin: cleanString(values && values.affectedVin),
    notificationDate: formatFilterDate(values && values.affectedNotificationDate),
    sisNumber: cleanString(values && values.affectedSisNumber),
    cobisNumber: cleanString(values && values.affectedCobisNumber)
  });

  /*
   * Construye la condición WHERE que consume cmdClaimCustomSearch.
   * Los nombres corresponden a campos de Claim y sus relaciones directas.
   */
  const buildClaimCustomSearchFilter = (formValues) => {
    const values = formValues || {};
    const conditions = [];
    const id = positiveInteger(values.id, 'ID');
    const occurrence = validateRange(values.occurrence, t('Occurrence'));
    const notification = validateRange(values.notification, t('Notification'));
    const createdDay = formatFilterDate(values.date);
    const created = createdDay ? dayBoundsUtc(createdDay) : null;
    affectedObjectFilters(values);

    const addText = (field, value) => {
      const normalized = escapeFilterString(value);
      if (normalized) conditions.push(field + " = '" + normalized + "'");
    };

    /* Campos de póliza: el filtro se resuelve desde Claim mediante subconsulta. */
    const addPolicyText = (field, value) => {
      const normalized = escapeFilterString(value);
      if (normalized) conditions.push("lifePolicyId in (select id from lifePolicy where " + field + " = N'" + normalized + "')");
    };

    if (id !== null) conditions.push('id = ' + id);
    addText('code', values.code);
    addText('stageCode', values.stageCode);
    /* Reclamo Abierto: Sí = etapa distinta de Finalizado (7 FINALIZADO y F Finalizado) o sin etapa; No = sólo Finalizado. */
    const openClaim = cleanString(values.openClaim);
    if (openClaim === 'S') conditions.push("(stageCode is null or stageCode not in ('7', 'F'))");
    else if (openClaim === 'N') conditions.push("stageCode in ('7', 'F')");
    if (created) {
      conditions.push("created >= '" + created.from + "'");
      conditions.push("created <= '" + created.to + "'");
    }
    const claimerId = positiveInteger(values.claimantId, t('Claimant'));
    const contactId = positiveInteger(values.insuredId, t('Insured'));
    const lifePolicyId = positiveInteger(values.lifePolicyId, t('Policy'));
    if (claimerId !== null) conditions.push('claimerId = ' + claimerId);
    if (contactId !== null) conditions.push('contactId = ' + contactId);
    if (lifePolicyId !== null) conditions.push('lifePolicyId = ' + lifePolicyId);
    addPolicyText('lob', values.lob);
    addPolicyText('productCode', values.product);
    const migrationCode = escapeLikeString(values.migrationCode);
    if (migrationCode) conditions.push("externalId like N'%" + migrationCode + "%'");
    addText('externalId', values.externalId);

    if (occurrence) {
      conditions.push("occurrence >= '" + occurrence.from + "'");
      conditions.push("occurrence <= '" + occurrence.to + "'");
    }
    if (notification) {
      conditions.push("notification >= '" + notification.from + "'");
      conditions.push("notification <= '" + notification.to + "'");
    }

    return conditions.join(' and ');
  };

  const normalizeClaimResponse = (result) => {
    const source = result && result.outData !== undefined ? result.outData : result;
    let data = [];

    if (Array.isArray(source)) data = source;
    else if (source && Array.isArray(source.data)) data = source.data;
    else if (source && Array.isArray(source.items)) data = source.items;
    else if (source && Array.isArray(source.rows)) data = source.rows;
    else if (source && Array.isArray(source.list)) data = source.list;
    else if (source && Array.isArray(source.results)) data = source.results;

    const totalCandidates = [
      source && !Array.isArray(source) ? source.total : undefined,
      source && !Array.isArray(source) ? source.totalCount : undefined,
      source && !Array.isArray(source) ? source.count : undefined,
      source && !Array.isArray(source) ? source.recordsTotal : undefined,
      source && source.pagination ? source.pagination.total : undefined,
      source && source.meta ? source.meta.total : undefined,
      result && result.total,
      result && result.totalCount,
      result && result.count,
      result && result.recordsTotal,
      result && result.outDataCount
    ];
    const totalValue = totalCandidates.find((value) => value !== null
      && value !== undefined && value !== '' && isFinite(Number(value)));

    return {
      data: data,
      total: totalValue === undefined ? data.length : Math.max(0, Number(totalValue))
    };
  };

  const claimCustomSearchRequest = (page, size, activeFilters, activeOrdering) => {
    const requestOrdering = activeOrdering || ordering;
    return exe('ExeChain', {
      chain: 'cmdClaimCustomSearch',
      context: JSON.stringify({
        filter: buildClaimCustomSearchFilter(activeFilters),
        affectedObjectFilters: affectedObjectFilters(activeFilters),
        orderBy: requestOrdering.orderBy,
        orderDir: requestOrdering.orderDir,
        page: Math.max(0, Number(page || 0)),
        size: Number(size || PAGE_SIZE)
      })
    }).then((result) => result && result.ok ? result.outData : result);
  };

  const responseRows = (result) => {
    if (!result) return [];
    if (Array.isArray(result)) return result;
    if (Array.isArray(result.outData)) return result.outData;
    if (result.outData && Array.isArray(result.outData.data)) return result.outData.data;
    if (Array.isArray(result.data)) return result.data;
    return [];
  };

  const contactLabel = (contact) => {
    const fullName = cleanString(contact && (contact.FullName || contact.fullName || [
      contact.name,
      contact.middlename,
      contact.surname1,
      contact.surname2
    ].filter(Boolean).join(' ')));
    const identifier = cleanString(contact && (contact.cnp || contact.nif || contact.passport || contact.nationalId));
    const id = Number(contact && (contact.id || contact.Id));
    return (fullName || t('Contact')) + (identifier ? ' | ' + identifier : '') + (id > 0 ? ' | #' + id : '');
  };

  const mapContactOptions = (result) => responseRows(result).map((contact) => {
    const id = Number(contact && (contact.id || contact.Id));
    return { value: id, label: contactLabel(contact) };
  }).filter((option) => Number.isSafeInteger(option.value) && option.value > 0);

  const searchContacts = (kind, searchValue) => {
    const search = cleanString(searchValue);
    const timer = searchTimersRef.current[kind];
    if (timer) window.clearTimeout(timer);
    contactRequestRef.current[kind] += 1;
    const requestId = contactRequestRef.current[kind];
    if (search.length < 2 && !/^\d+$/.test(search)) {
      if (kind === 'claimant') setClaimantOptions([]);
      else setInsuredOptions([]);
      setContactSearchLoading((current) => ({ ...current, [kind]: false }));
      return;
    }

    searchTimersRef.current[kind] = window.setTimeout(() => {
      const escaped = escapeFilterString(search);
      const numericId = /^\d+$/.test(search) && Number.isSafeInteger(Number(search)) ? Number(search) : 0;
      const nameFilter = "TRIM(CONCAT_WS(' ', [name], [middlename], [surname1], [surname2])) LIKE N'%" + escaped + "%'";
      const identityFilter = "[cnp] LIKE N'%" + escaped + "%' OR [nif] LIKE N'%" + escaped
        + "%' OR [passport] LIKE N'%" + escaped + "%'";
      const filter = '([inactive] = 0) AND (' + nameFilter + ' OR ' + identityFilter
        + (numericId > 0 ? ' OR [id] = ' + numericId : '') + ')';
      setContactSearchLoading((current) => ({ ...current, [kind]: true }));
      exe('GetContacts', { operation: 'GET', filter: filter, page: 0, size: 15 })
        .then((result) => {
          if (!mountedRef.current || requestId !== contactRequestRef.current[kind]) return;
          if (!result || result.ok === false) throw new Error(result && result.msg ? result.msg : t('Contacts could not be searched.'));
          const options = mapContactOptions(result);
          if (kind === 'claimant') setClaimantOptions(options);
          else setInsuredOptions(options);
        })
        .catch((searchError) => {
          if (!mountedRef.current || requestId !== contactRequestRef.current[kind]) return;
          if (kind === 'claimant') setClaimantOptions([]);
          else setInsuredOptions([]);
          message.error(searchError && searchError.message ? searchError.message : t('Contacts could not be searched.'));
        })
        .then(() => {
          if (mountedRef.current && requestId === contactRequestRef.current[kind]) {
            setContactSearchLoading((current) => ({ ...current, [kind]: false }));
          }
        });
    }, 400);
  };

  const searchPolicies = (searchValue) => {
    const search = cleanString(searchValue);
    if (searchTimersRef.current.policy) window.clearTimeout(searchTimersRef.current.policy);
    policyRequestRef.current += 1;
    const requestId = policyRequestRef.current;
    if (search.length < 2 && !/^\d+$/.test(search)) {
      setPolicyOptions([]);
      setPolicySearchLoading(false);
      return;
    }
    searchTimersRef.current.policy = window.setTimeout(() => {
      const escaped = escapeFilterString(search);
      const numericId = /^\d+$/.test(search) && Number.isSafeInteger(Number(search)) ? Number(search) : 0;
      const filter = "([code] LIKE N'%" + escaped + "%')" + (numericId > 0 ? ' OR [id] = ' + numericId : '');
      setPolicySearchLoading(true);
      exe('RepoLifePolicy', { operation: 'GET', filter: '(' + filter + ')', page: 0, size: 15 })
        .then((result) => {
          if (!mountedRef.current || requestId !== policyRequestRef.current) return;
          if (!result || result.ok === false) throw new Error(result && result.msg ? result.msg : t('Policies could not be searched.'));
          setPolicyOptions(responseRows(result).map((policy) => {
            const id = Number(policy && (policy.id || policy.Id));
            return { value: id, label: cleanString(policy && (policy.code || policy.Code)) || ('#' + id) };
          }).filter((option) => Number.isSafeInteger(option.value) && option.value > 0));
        })
        .catch((searchError) => {
          if (!mountedRef.current || requestId !== policyRequestRef.current) return;
          setPolicyOptions([]);
          message.error(searchError && searchError.message ? searchError.message : t('Policies could not be searched.'));
        })
        .then(() => {
          if (mountedRef.current && requestId === policyRequestRef.current) setPolicySearchLoading(false);
        });
    }, 400);
  };

  const loadProducts = (lobCode) => {
    const requestId = productRequestRef.current + 1;
    productRequestRef.current = requestId;
    const normalizedLob = cleanString(lobCode);
    setProductCatalog([]);
    form.setFieldsValue({ product: undefined });
    if (!normalizedLob) {
      setProductsLoading(false);
      return Promise.resolve();
    }
    setProductsLoading(true);
    return exe('LoadEntities', {
      entity: 'Product',
      fields: 'code,name',
      filter: "lobCode = '" + escapeFilterString(normalizedLob) + "'",
      noTracking: true
    }).then((result) => {
      if (!mountedRef.current || requestId !== productRequestRef.current) return;
      if (!result || result.ok === false) throw new Error(result && result.msg ? result.msg : t('Products could not be loaded.'));
      setProductCatalog(responseRows(result).map((product) => ({
        value: cleanString(product && product.code),
        label: cleanString(product && (product.name || product.code))
      })).filter((option) => option.value));
    }).catch((catalogError) => {
      if (mountedRef.current && requestId === productRequestRef.current) {
        message.error(catalogError && catalogError.message ? catalogError.message : t('Products could not be loaded.'));
      }
    }).then(() => {
      if (mountedRef.current && requestId === productRequestRef.current) setProductsLoading(false);
    });
  };

  const loadFilterCatalogs = () => {
    const requestId = catalogRequestRef.current + 1;
    catalogRequestRef.current = requestId;
    setCatalogsLoading(true);
    return Promise.all([
      exe('LoadEntities', { entity: 'Lob', fields: 'code,name', noTracking: true }),
      exe('RepoClaimStage', { operation: 'GET' })
    ]).then((results) => {
      if (!mountedRef.current || requestId !== catalogRequestRef.current) return;
      results.forEach((result) => {
        if (!result || result.ok === false) throw new Error(result && result.msg ? result.msg : t('Catalogs could not be loaded.'));
      });
      setLobOptions(responseRows(results[0]).map((lob) => ({
        value: cleanString(lob && lob.code),
        label: cleanString(lob && (lob.name || lob.code))
      })).filter((option) => option.value));
      setStageOptions(responseRows(results[1]).map((stage) => ({
        value: cleanString(stage && (stage.code || stage.stageCode)),
        label: cleanString(stage && (stage.name || stage.description || stage.code))
      })).filter((option) => option.value));
    }).catch((catalogError) => {
      if (mountedRef.current && requestId === catalogRequestRef.current) {
        message.error(catalogError && catalogError.message ? catalogError.message : t('Catalogs could not be loaded.'));
      }
    }).then(() => {
      if (mountedRef.current && requestId === catalogRequestRef.current) setCatalogsLoading(false);
    });
  };

  const getValue = (record, paths) => {
    for (let index = 0; index < paths.length; index += 1) {
      const path = paths[index].split('.');
      let value = record;
      for (let part = 0; part < path.length && value !== null && value !== undefined; part += 1) {
        value = value[path[part]];
      }
      if (value !== null && value !== undefined && String(value).trim() !== '') return value;
    }
    return null;
  };

  const displayValue = (value) => value === null || value === undefined
    || String(value).trim() === '' ? EMPTY_VALUE : String(value);

  const personName = (record, relationName, fallbacks) => {
    const relation = record && record[relationName];
    if (relation && typeof relation === 'object') {
      const fullName = [relation.name, relation.surname1, relation.surname2]
        .map(cleanString)
        .filter(Boolean)
        .join(' ');
      if (fullName) return fullName;
    }
    return getValue(record, fallbacks || []);
  };

  const claimPaths = {
    notified: ['notification', 'notificationDate', 'notified', 'notifiedAt', 'created'],
    occurrence: ['occurrence', 'occurrenceDate', 'occurredAt'],
    policy: ['Policy.code', 'Policy.policyCode', 'Policy.number', 'Policy.policyNumber', 'policyCode', 'policy'],
    type: ['claimType', 'ClaimType.code', 'type.code', 'typeCode', 'type'],
    insuredAmount: ['Policy.insuredSum', 'insuredAmount', 'sumInsured', 'amountInsured', 'Policy.insuredAmount', 'Policy.sumInsured', 'Policy.amountInsured'],
    branch: ['Policy.lob', 'Policy.lobCode', 'Policy.branchCode', 'Policy.Branch.code', 'Policy.branch.code', 'branch.code', 'Branch.code', 'lob', 'branchCode', 'branch'],
    product: ['Policy.Product.name', 'Policy.productName', 'Policy.productCode', 'Policy.Product.code', 'Policy.product.code', 'product.code', 'Product.code', 'productCode', 'product'],
    stage: ['Stage.name', 'Stage.description', 'Stage.code', 'stageCode', 'stage.name', 'stageName', 'stage']
  };

  const validRelatedId = (value) => {
    if ((typeof value !== 'string' && typeof value !== 'number') || !/^\d+$/.test(String(value))) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  };

  const renderText = (value) => {
    const text = displayValue(value);
    return (
      <Tooltip title={text === EMPTY_VALUE ? '' : text}>
        <span className="busqueda-reclamos-cell">
          {text}
        </span>
      </Tooltip>
    );
  };

  const renderNavigationLink = (value, idValue, route) => {
    const text = displayValue(value);
    const id = validRelatedId(idValue);
    if (text === EMPTY_VALUE || id === null) return renderText(text);
    return (
      <Tooltip title={text}>
        <a className="busqueda-reclamos-cell busqueda-reclamos-link" href={route === 'claim-summary' ? '/#/view/48?claimId=' + id : '/#/' + route + '/' + id}>
          {text}
        </a>
      </Tooltip>
    );
  };

  const renderStatus = (value) => {
    const text = displayValue(value);
    if (text === EMPTY_VALUE) return renderText(text);
    return (
      <Tooltip title={text}>
        <span className="busqueda-reclamos-status">{text}</span>
      </Tooltip>
    );
  };

  const lineOfBusinessName = (value) => {
    const code = cleanString(value);
    if (!code) return null;
    const lineOfBusiness = lobOptions.find((option) => option.value === code);
    return lineOfBusiness ? lineOfBusiness.label : code;
  };

  const formatDateTime = (value) => {
    if (!value) return EMPTY_VALUE;
    const normalized = typeof value === 'string'
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
      ? value + 'Z'
      : value;
    const date = new Date(normalized);
    if (isNaN(date.getTime())) return displayValue(value);
    const parts = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'America/Managua'
    }).formatToParts(date).reduce((result, part) => {
      if (part.type !== 'literal') result[part.type] = part.value;
      return result;
    }, {});
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return months[Number(parts.month) - 1] + ' ' + parts.day + '° ' + parts.year
      + ', ' + parts.hour + ':' + parts.minute + ':' + parts.second
      + ' ' + String(parts.dayPeriod || '').toLowerCase();
  };

  const formatDate = (value) => {
    if (!value) return EMPTY_VALUE;
    const normalized = typeof value === 'string'
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
      ? value + 'Z'
      : value;
    const date = new Date(normalized);
    if (isNaN(date.getTime())) return displayValue(value);
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'America/Managua'
    }).format(date);
  };

  const formatMoney = (value) => {
    if (value === null || value === undefined || value === '') return EMPTY_VALUE;
    const amount = Number(value);
    if (!isFinite(amount)) return displayValue(value);
    return amount.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const renderMoney = (value) => {
    const formatted = formatMoney(value);
    if (formatted === EMPTY_VALUE) return formatted;
    const amount = Number(value);
    const tone = !isFinite(amount) || amount === 0
      ? 'zero'
      : (amount > 0 ? 'positive' : 'negative');
    return (
      <Tooltip title={formatted}>
        <span className={'busqueda-reclamos-cell busqueda-reclamos-amount busqueda-reclamos-amount-' + tone}>{formatted}</span>
      </Tooltip>
    );
  };

  /* MSN-000312: saldo de reserva por reclamo (cadena cmdClaimReserveBalance, cálculo de «Datos de Valoración» de la vista 48). */
  const claimIdOf = (record) => validRelatedId(getValue(record, ['id', 'Id']));

  const stageCodeOf = (record) => cleanString(getValue(record, ['stageCode', 'Stage.code'])).toUpperCase();

  const isFinalStage = (code) => FINAL_STAGE_CODES.indexOf(String(code || '').trim().toUpperCase()) >= 0;

  const chainOutput = (result, fallback) => {
    const output = result && result.ok !== false ? result.outData : null;
    if (!output || output.ok !== true) {
      throw new Error((output && output.msg) || (result && result.msg) || fallback);
    }
    return output;
  };

  const balanceRequest = (ids) => {
    const chunks = [];
    for (let index = 0; index < ids.length; index += BALANCE_CHUNK) chunks.push(ids.slice(index, index + BALANCE_CHUNK));
    return Promise.all(chunks.map((chunk) => exe('ExeChain', {
      chain: BALANCE_CHAIN,
      context: JSON.stringify({ claimIds: chunk })
    }).then((result) => {
      const output = chainOutput(result, 'No se pudo calcular el saldo de reserva.');
      if (!Array.isArray(output.data)) throw new Error('La respuesta del saldo de reserva no es válida.');
      return output.data;
    }))).then((parts) => {
      const map = {};
      parts.forEach((data) => data.forEach((row) => {
        const id = row ? validRelatedId(row.claimId) : null;
        if (id !== null) map[id] = row;
      }));
      return map;
    });
  };

  const loadBalances = (records) => {
    const requestId = balanceRequestRef.current + 1;
    balanceRequestRef.current = requestId;
    const ids = (records || []).map(claimIdOf).filter((id) => id !== null);
    setBalancesError('');
    if (!ids.length) {
      setBalances({});
      setBalancesLoading(false);
      return Promise.resolve();
    }
    setBalancesLoading(true);
    return balanceRequest(ids).then((map) => {
      if (mountedRef.current && requestId === balanceRequestRef.current) setBalances(map);
    }).catch((balanceError) => {
      if (!mountedRef.current || requestId !== balanceRequestRef.current) return;
      setBalances({});
      setBalancesError(balanceError && balanceError.message ? balanceError.message : 'No se pudo calcular el saldo de reserva.');
    }).then(() => {
      if (mountedRef.current && requestId === balanceRequestRef.current) setBalancesLoading(false);
    });
  };

  const formatCurrencyAmount = (value, currency) => {
    const amount = Number(value);
    if (value === null || value === undefined || value === '' || !isFinite(amount)) return EMPTY_VALUE;
    const code = /^[A-Z]{3}$/.test(String(currency || '')) ? String(currency) : 'USD';
    const rounded = Math.abs(amount) < 0.005 ? 0 : amount;
    try {
      return rounded.toLocaleString('en-US', { style: 'currency', currency: code, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } catch (formatError) {
      return code + ' ' + rounded.toFixed(2);
    }
  };

  const renderBalance = (record) => {
    const id = claimIdOf(record);
    const balance = id === null ? null : balances[id];
    if (!balance) {
      return (
        <Tooltip title={balancesError || ''}>
          <span className="busqueda-reclamos-cell busqueda-reclamos-balance-empty">
            {balancesLoading ? '...' : (balancesError ? 'No disponible' : EMPTY_VALUE)}
          </span>
        </Tooltip>
      );
    }
    const money = (value) => formatCurrencyAmount(value, balance.moneda);
    const amount = Number(balance.saldo);
    const tone = !isFinite(amount) || Math.abs(amount) < 0.005 ? 'zero' : (amount > 0 ? 'positive' : 'negative');
    const deductible = Number(balance.deducible) || 0;
    const content = (
      <div className="busqueda-reclamos-balance-detail">
        <div className="busqueda-reclamos-balance-section">Reservas</div>
        <Descriptions bordered size="small" column={1}>
          <Descriptions.Item label="Reserva para pagos (IN)">{money(balance.reservaPagos)}</Descriptions.Item>
          <Descriptions.Item label="Reserva para gastos (EX)">{money(balance.reservaGastos)}</Descriptions.Item>
          <Descriptions.Item label="Total reservado"><strong>{money(balance.reservaTotal)}</strong></Descriptions.Item>
        </Descriptions>
        <div className="busqueda-reclamos-balance-section">Pagos y gastos</div>
        <Descriptions bordered size="small" column={1}>
          <Descriptions.Item label="Pagado + deducible">{money(balance.pagoBruto)}</Descriptions.Item>
          <Descriptions.Item label="Menos deducible">{money(deductible ? -deductible : 0)}</Descriptions.Item>
          <Descriptions.Item label="Pagos (pago real)"><strong>{money(balance.pagos)}</strong></Descriptions.Item>
          <Descriptions.Item label="Gastos"><strong>{money(balance.gastos)}</strong></Descriptions.Item>
          <Descriptions.Item label="Recuperaciones">{money(balance.recuperaciones)}</Descriptions.Item>
        </Descriptions>
        <div className="busqueda-reclamos-balance-section">Saldo</div>
        <Descriptions bordered size="small" column={1}>
          <Descriptions.Item label="Saldo de pagos (IN)">{money(balance.saldoPagos)}</Descriptions.Item>
          <Descriptions.Item label="Saldo de gastos (EX)">{money(balance.saldoGastos)}</Descriptions.Item>
          <Descriptions.Item label="Saldo de reserva"><strong>{money(balance.saldo)}</strong></Descriptions.Item>
        </Descriptions>
        <div className="busqueda-reclamos-balance-note">
          Saldo = Total reservado - Pagos - Gastos. Las recuperaciones se muestran y no se restan, como en el resumen del reclamo.
        </div>
      </div>
    );
    return (
      <Popover
        title={'Composición del saldo ' + displayValue(balance.code || getValue(record, ['code', 'Code']) || id)}
        trigger="click"
        placement="left"
        content={content}
      >
        <button
          type="button"
          className={'busqueda-reclamos-balance-link busqueda-reclamos-amount-' + tone}
          title="Ver la composición del saldo"
        >
          {money(balance.saldo)}
        </button>
      </Popover>
    );
  };

  const serverSortProps = (orderBy) => ({
    sorter: true,
    serverOrderBy: orderBy,
    sortOrder: ordering.orderBy === orderBy
      ? (ordering.orderDir === 'ASC' ? 'ascend' : 'descend')
      : null
  });

  const exportCell = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number' && isFinite(value)) return value;
    let text = String(value).replace(/[\r\n]+/g, ' ').trim();
    if (/^[=+\-@\t]/.test(text)) text = "'" + text;
    return text;
  };

  const exportColumns = [
    { title: t('ID'), width: 10, value: (record) => getValue(record, ['id', 'Id']) },
    { title: t('Code'), width: 18, value: (record) => getValue(record, ['code', 'Code']) },
    { title: t('Notified'), width: 24, value: (record) => formatDateTime(getValue(record, claimPaths.notified)) },
    { title: t('Occurrence'), width: 14, value: (record) => formatDate(getValue(record, claimPaths.occurrence)) },
    { title: t('Claimant'), width: 28, value: (record) => personName(record, 'Claimer', ['claimantName', 'claimant']) },
    { title: t('Insured'), width: 28, value: (record) => personName(record, 'Contact', ['insuredName', 'insured']) },
    { title: t('Policy'), width: 18, value: (record) => getValue(record, claimPaths.policy) },
    { title: t('Type'), width: 16, value: (record) => getValue(record, claimPaths.type) },
    { title: t('Sum insured'), width: 18, value: (record) => {
      const value = getValue(record, claimPaths.insuredAmount);
      return value !== null && value !== '' && isFinite(Number(value)) ? Number(value) : value;
    } },
    { title: t('Line of business'), width: 16, value: (record) => lineOfBusinessName(getValue(record, claimPaths.branch)) },
    { title: t('Product'), width: 20, value: (record) => getValue(record, claimPaths.product) },
    { title: t('Stage'), width: 20, value: (record) => getValue(record, claimPaths.stage) },
    { title: 'Saldo Reserva', width: 18, value: (record, balanceMap) => {
      const id = claimIdOf(record);
      const balance = id !== null && balanceMap ? balanceMap[id] : null;
      return balance && isFinite(Number(balance.saldo)) ? Number(balance.saldo) : null;
    } }
  ];

  const isUsableXlsxExportLibrary = (xlsxLibrary) => Boolean(xlsxLibrary
    && typeof xlsxLibrary.writeFile === 'function'
    && xlsxLibrary.utils
    && typeof xlsxLibrary.utils.aoa_to_sheet === 'function'
    && typeof xlsxLibrary.utils.book_new === 'function'
    && typeof xlsxLibrary.utils.book_append_sheet === 'function');

  const availableXlsxLibrary = () => {
    const runtimeLibraries = typeof libs !== 'undefined' && libs ? libs : {};
    const globalLibrary = typeof XLSX !== 'undefined'
      ? XLSX
      : (typeof window !== 'undefined' ? window.XLSX : null);
    return [runtimeLibraries.XLSX, runtimeLibraries.xlsx, runtimeLibraries.xlsxJs, globalLibrary]
      .find(isUsableXlsxExportLibrary) || null;
  };

  const ensureXlsxLibrary = () => {
    const availableLibrary = availableXlsxLibrary();
    if (availableLibrary) return Promise.resolve(availableLibrary);
    if (xlsxLibraryPromiseRef.current) return xlsxLibraryPromiseRef.current;

    xlsxLibraryPromiseRef.current = exe('ExeChain', {
      chain: 'cmdLoadLibrariesGroupedBordereau',
      context: '{}'
    }).then((response) => {
      if (!response || response.ok === false) {
        throw new Error(response && response.msg ? response.msg : t('The SIS11 Excel component could not be loaded.'));
      }
      const loadedLibraries = response.outData || {};
      const loadedXlsx = loadedLibraries.XLSX || loadedLibraries.xlsx || loadedLibraries.xlsxJs;
      let evaluatedXlsx = null;
      if (typeof loadedXlsx === 'string') {
        const evaluatedResult = eval(loadedXlsx);
        const evaluatedGlobal = typeof XLSX !== 'undefined' ? XLSX : null;
        evaluatedXlsx = isUsableXlsxExportLibrary(evaluatedGlobal) ? evaluatedGlobal : evaluatedResult;
      } else if (loadedXlsx && typeof window !== 'undefined') {
        window.XLSX = loadedXlsx;
      }
      const hydratedLibrary = availableXlsxLibrary()
        || (loadedXlsx && typeof loadedXlsx !== 'string' ? loadedXlsx : null)
        || evaluatedXlsx;
      if (!isUsableXlsxExportLibrary(hydratedLibrary)) {
        throw new Error('El componente de Excel de SIS11 no quedó disponible.');
      }
      if (typeof window !== 'undefined' && !window.XLSX) window.XLSX = hydratedLibrary;
      return hydratedLibrary;
    }).then((xlsxLibrary) => {
      xlsxLibraryPromiseRef.current = null;
      return xlsxLibrary;
    }).catch((xlsxError) => {
      xlsxLibraryPromiseRef.current = null;
      throw xlsxError;
    });
    return xlsxLibraryPromiseRef.current;
  };

  const assertCompleteExportRows = (exportRows, total) => {
    if (exportRows.length !== total) {
      throw new Error(t('The export query was incomplete. No file was generated.'));
    }
    const seenIds = {};
    exportRows.forEach((record) => {
      const id = validRelatedId(getValue(record, ['id', 'Id']));
      if (id === null) return;
      if (seenIds[id]) throw new Error(t('The export query returned duplicate records. No file was generated.'));
      seenIds[id] = true;
    });
  };

  const downloadFilteredClaims = () => {
    if (loading || exporting) return;
    const appliedFilters = filters;
    const appliedOrdering = ordering;
    setExporting(true);

    claimCustomSearchRequest(0, EXPORT_PAGE_SIZE, appliedFilters, appliedOrdering)
      .then((firstResult) => {
        if (!firstResult || firstResult.ok === false) {
          throw new Error(firstResult && firstResult.msg ? firstResult.msg : t('Claims could not be queried for export.'));
        }
        const firstPage = normalizeClaimResponse(firstResult);
        if (firstPage.total === 0 || firstPage.data.length === 0) {
          message.warning(t('There is no information available to export.'));
          return null;
        }
        const pageCount = Math.ceil(firstPage.total / EXPORT_PAGE_SIZE);
        const remainingRequests = [];
        for (let page = 1; page < pageCount; page += 1) {
          remainingRequests.push(claimCustomSearchRequest(page, EXPORT_PAGE_SIZE, appliedFilters, appliedOrdering));
        }
        return Promise.all(remainingRequests).then((remainingResults) => {
          const allRows = firstPage.data.slice();
          remainingResults.forEach((result) => {
            if (!result || result.ok === false) {
              throw new Error(result && result.msg ? result.msg : t('Not all claims could be queried for export.'));
            }
            allRows.push.apply(allRows, normalizeClaimResponse(result).data);
          });
          assertCompleteExportRows(allRows, firstPage.total);
          const exportIds = allRows.map(claimIdOf).filter((id) => id !== null);
          return Promise.all([ensureXlsxLibrary(), balanceRequest(exportIds)])
            .then((loaded) => ({ rows: allRows, xlsxLibrary: loaded[0], balances: loaded[1] }));
        });
      })
      .then((exportData) => {
        if (!exportData) return;
        const headers = exportColumns.map((column) => column.title);
        const exportRows = exportData.rows.map((record) => exportColumns.map((column) => exportCell(column.value(record, exportData.balances))));
        const worksheet = exportData.xlsxLibrary.utils.aoa_to_sheet([headers].concat(exportRows));
        exportRows.forEach((row, index) => {
          const amountCell = worksheet['I' + (index + 2)];
          if (amountCell && typeof row[8] === 'number') amountCell.z = '#,##0.00';
          const balanceCell = worksheet['M' + (index + 2)];
          if (balanceCell && typeof row[12] === 'number') balanceCell.z = '#,##0.00';
        });
        worksheet['!cols'] = exportColumns.map((column) => ({ wch: column.width }));
        worksheet['!autofilter'] = { ref: worksheet['!ref'] || 'A1:M1' };
        const workbook = exportData.xlsxLibrary.utils.book_new();
        exportData.xlsxLibrary.utils.book_append_sheet(workbook, worksheet, t('Claims'));
        exportData.xlsxLibrary.writeFile(workbook, 'reclamos-' + formatFilterDate(new Date()) + '.xlsx', {
          bookType: 'xlsx',
          compression: true
        });
        message.success(t('Claims were exported successfully.'));
      })
      .catch((exportError) => {
        message.error(exportError && exportError.message ? exportError.message : t('Claims could not be exported.'));
      })
      .then(() => {
        if (mountedRef.current) setExporting(false);
      });
  };

  const columns = [
    {
      title: t('ID'),
      key: 'id',
      width: '4%',
      align: 'center',
      ...serverSortProps('id'),
      render: (_, record) => renderText(getValue(record, ['id', 'Id']))
    },
    {
      title: t('Code'),
      key: 'code',
      width: '8%',
      ...serverSortProps('code'),
      render: (_, record) => renderNavigationLink(
        getValue(record, ['code', 'Code']),
        getValue(record, ['id', 'Id']),
        'claim-summary'
      )
    },
    {
      title: t('Notified'),
      key: 'notified',
      width: '7%',
      align: 'center',
      ...serverSortProps('notification'),
      render: (_, record) => renderText(formatDate(getValue(record, claimPaths.notified)))
    },
    {
      title: t('Occurrence'),
      key: 'occurrence',
      width: '7%',
      align: 'center',
      render: (_, record) => renderText(formatDate(getValue(record, claimPaths.occurrence)))
    },
    {
      title: t('Claimant'),
      key: 'claimant',
      width: '10%',
      ...serverSortProps('Claimer.name'),
      render: (_, record) => renderNavigationLink(
        personName(record, 'Claimer', ['claimantName', 'claimant']),
        getValue(record, ['Claimer.id', 'claimerId']),
        'contact'
      )
    },
    {
      title: t('Insured'),
      key: 'insured',
      width: '10%',
      ...serverSortProps('Contact.name'),
      render: (_, record) => renderNavigationLink(
        personName(record, 'Contact', ['insuredName', 'insured']),
        getValue(record, ['Contact.id', 'contactId']),
        'contact'
      )
    },
    {
      title: t('Policy'),
      key: 'policy',
      width: '8%',
      ...serverSortProps('Policy.code'),
      render: (_, record) => renderNavigationLink(
        getValue(record, claimPaths.policy),
        getValue(record, ['Policy.id', 'lifePolicyId']),
        'lifePolicy'
      )
    },
    {
      title: t('Type'),
      key: 'type',
      width: '4%',
      align: 'center',
      ...serverSortProps('claimType'),
      render: (_, record) => renderText(getValue(record, claimPaths.type))
    },
    {
      title: t('Sum insured'),
      key: 'insuredAmount',
      width: '9%',
      align: 'right',
      ...serverSortProps('Policy.insuredSum'),
      render: (_, record) => renderMoney(getValue(record, claimPaths.insuredAmount))
    },
    {
      title: t('Line of business'),
      key: 'branch',
      width: '5%',
      ...serverSortProps('Policy.lob'),
      render: (_, record) => renderText(lineOfBusinessName(getValue(record, claimPaths.branch)))
    },
    {
      title: t('Product'),
      key: 'product',
      width: '7%',
      ...serverSortProps('Policy.Product.name'),
      render: (_, record) => renderText(getValue(record, claimPaths.product))
    },
    {
      title: t('Stage'),
      key: 'stage',
      width: '7%',
      align: 'center',
      ...serverSortProps('Stage.name'),
      render: (_, record) => renderStatus(getValue(record, claimPaths.stage))
    },
    {
      title: 'Saldo Reserva',
      key: 'reserveBalance',
      width: '8%',
      align: 'right',
      render: (_, record) => renderBalance(record)
    },
    {
      title: t('Summary'),
      key: 'summary',
      width: '6%',
      align: 'center',
      render: (_, record) => renderNavigationLink(
        t('View'),
        getValue(record, ['id', 'Id']),
        'claim-summary'
      )
    }
  ];

  const loadClaims = (current, pageSize, activeFilters, activeOrdering) => {
    const requestId = listRequestRef.current + 1;
    listRequestRef.current = requestId;
    setLoading(true);
    setError('');

    try {
      buildClaimCustomSearchFilter(activeFilters);
    } catch (validationError) {
      if (requestId === listRequestRef.current) {
        const validationMessage = validationError && validationError.message
          ? validationError.message : t('Review the search criteria.');
        setError(validationMessage);
        setLoading(false);
        message.warning(validationMessage);
      }
      return Promise.resolve();
    }

    const requestOrdering = activeOrdering || ordering;

    return claimCustomSearchRequest(
      Math.max(0, Number(current || 1) - 1),
      Number(pageSize || PAGE_SIZE),
      activeFilters,
      requestOrdering
    )
      .then((result) => {
        if (!mountedRef.current || requestId !== listRequestRef.current) return;
        if (!result || result.ok === false) {
          throw new Error(result && result.msg ? result.msg : t('Claims could not be queried.'));
        }

        const normalized = normalizeClaimResponse(result);
        setRows(normalized.data);
        setPagination({
          current: Number(current || 1),
          pageSize: Number(pageSize || PAGE_SIZE),
          total: normalized.total
        });
        listStateRef.current = { current: Number(current || 1), pageSize: Number(pageSize || PAGE_SIZE), filters: activeFilters || {} };
        setSelectedClaims((previous) => {
          const keys = Object.keys(previous);
          if (!keys.length) return previous;
          const next = {};
          keys.forEach((key) => { next[key] = previous[key]; });
          normalized.data.forEach((record) => {
            const id = claimIdOf(record);
            if (id !== null && next[String(id)]) {
              next[String(id)] = Object.assign({}, next[String(id)], { stageCode: stageCodeOf(record) });
            }
          });
          return next;
        });
        loadBalances(normalized.data);
      })
      .catch((requestError) => {
        if (!mountedRef.current || requestId !== listRequestRef.current) return;
        const requestMessage = requestError && requestError.message
          ? requestError.message : t('Claims could not be queried.');
        setRows([]);
        balanceRequestRef.current += 1;
        setBalances({});
        setBalancesLoading(false);
        setPagination({ current: Number(current || 1), pageSize: Number(pageSize || PAGE_SIZE), total: 0 });
        setError(requestMessage);
        message.error(requestMessage);
      })
      .then(() => {
        if (mountedRef.current && requestId === listRequestRef.current) setLoading(false);
      });
  };

  const handleSearch = () => {
    if (exporting) return;
    const values = form.getFieldsValue();
    try {
      buildClaimCustomSearchFilter(values);
    } catch (validationError) {
      const validationMessage = validationError && validationError.message
        ? validationError.message : t('Review the search criteria.');
      setError(validationMessage);
      message.warning(validationMessage);
      return;
    }
    setFilters(values);
    setSelectedClaims({});
    setFilterDrawerOpen(false);
    loadClaims(1, pagination.pageSize || PAGE_SIZE, values);
  };

  const handleReset = () => {
    if (exporting) return;
    form.resetFields();
    setFilters({});
    setSelectedClaims({});
    setError('');
    loadClaims(1, PAGE_SIZE, {});
  };

  const handleFilterKeyDown = (event) => {
    if (!event || event.key !== 'Enter' || event.isComposing) return;
    const target = event.target;
    if (target && (target.tagName === 'TEXTAREA'
      || (target.classList && target.classList.contains('ant-select-selection-search-input')))) return;
    event.preventDefault();
    handleSearch();
  };

  const handleTableChange = (nextPagination, tableFilters, sorter, extra) => {
    if (exporting) return;
    if (extra && extra.action === 'sort') {
      const nextOrdering = sorter && sorter.order
        ? {
          orderBy: sorter.column && sorter.column.serverOrderBy
            ? sorter.column.serverOrderBy
            : 'id',
          orderDir: sorter.order === 'descend' ? 'DESC' : 'ASC'
        }
        : { orderBy: 'id', orderDir: 'DESC' };
      setOrdering(nextOrdering);
      loadClaims(1, nextPagination.pageSize || PAGE_SIZE, filters, nextOrdering);
      return;
    }
    loadClaims(nextPagination.current || 1, nextPagination.pageSize || PAGE_SIZE, filters);
  };

  /* MSN-000312: finalización masiva por importación (import «Finalización Masiva de Reclamos», cadena cmdImportClaimMassiveFinalization). */
  const loadFinalizeAccess = () => exe('ExeChain', {
    chain: FINALIZE_CHAIN,
    context: JSON.stringify({ accion: 'autorizacion' })
  }).then((result) => {
    const output = chainOutput(result, 'No se pudo verificar la autorización para finalizar reclamos.');
    if (!mountedRef.current) return;
    const groups = Array.isArray(output.gruposHabilitados) ? output.gruposHabilitados : [];
    setFinalizeAccess({
      loaded: true,
      allowed: output.autorizado === true,
      msg: output.autorizado === true ? '' : 'Su usuario no está autorizado para finalizar reclamos'
        + (groups.length ? ' (grupos habilitados: ' + groups.join(', ') + ').' : '.')
    });
  }).catch((accessError) => {
    if (!mountedRef.current) return;
    setFinalizeAccess({
      loaded: true,
      allowed: false,
      msg: accessError && accessError.message ? accessError.message : 'No se pudo verificar la autorización para finalizar reclamos.'
    });
  });

  const finalizeImportConfigId = () => exe('RepoImportConfig', {
    operation: 'GET',
    filter: "category = '" + FINALIZE_IMPORT_CATEGORY + "'"
  }).then((result) => {
    if (!result || result.ok === false) {
      throw new Error(result && result.msg ? result.msg : 'No se pudo leer el import de finalización de reclamos.');
    }
    const config = responseRows(result).find((row) => row && cleanString(row.name) === FINALIZE_IMPORT_NAME);
    const id = config ? validRelatedId(config.id) : null;
    if (id === null) throw new Error('No existe el import «' + FINALIZE_IMPORT_NAME + '».');
    return id;
  });

  const batchStatusLabel = (batch) => {
    const status = cleanString(batch && batch.status).toUpperCase();
    if (status === 'FINISHED') return 'Terminado';
    if (status === 'ERROR' || status === 'FAILED') return 'Con error';
    if (!batch || !batch.launched) return 'Sin lanzar';
    return 'En proceso';
  };

  const readBatch = (batchId, configId) => exe('RepoBatch', {
    operation: 'GET',
    filter: 'id = ' + batchId + ' and importConfigId = ' + configId,
    page: 0,
    size: 1
  }).then((result) => {
    const found = responseRows(result);
    if (!result || result.ok === false || found.length !== 1 || Number(found[0].id) !== batchId) {
      throw new Error(result && result.msg && result.ok === false ? result.msg : 'No se encontró el proceso ' + batchId + '.');
    }
    return found[0];
  });

  const readBatchDetail = (batch) => exe('LoadEntity', {
    entity: 'Batch',
    fields: 'jData',
    filter: 'id = ' + Number(batch.id) + ' and importConfigId = ' + Number(batch.importConfigId),
    noTracking: true
  }).then((result) => {
    if (!result || result.ok === false || !result.outData) {
      throw new Error(result && result.msg ? result.msg : 'No se pudo leer el detalle del proceso.');
    }
    const entity = Array.isArray(result.outData) ? result.outData[0] : result.outData;
    let data = null;
    try {
      data = entity && typeof entity.jData === 'string' ? JSON.parse(entity.jData) : (entity ? entity.jData : null);
    } catch (parseError) {
      data = null;
    }
    if (!Array.isArray(data)) throw new Error('El detalle del proceso no tiene el formato esperado.');
    return data.map((row, index) => {
      const cells = Array.isArray(row) ? row : [];
      const processed = cells.length >= 4 && typeof cells[2] === 'boolean';
      const ok = processed && cells[2] === true;
      const text = processed ? cleanString(cells[3] === null || cells[3] === undefined ? '' : String(cells[3])) : '';
      return {
        key: String(index),
        line: index + 1,
        claimId: validRelatedId(cells[0]),
        code: cleanString(cells[1]) || cleanString(cells[0]),
        status: processed ? (ok ? 'FINALIZADO' : 'NO_FINALIZADO') : 'PENDIENTE',
        message: processed
          ? (ok ? 'Reclamo finalizado correctamente.' : (text.replace(/^Reclamo [^:]*:\s*/, '') || 'No se pudo finalizar el reclamo.'))
          : 'Pendiente de procesar.'
      };
    });
  });

  const stopFinalizePolling = () => {
    if (pollTimerRef.current) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const waitForBatch = (batchId, configId) => new Promise((resolve, reject) => {
    let attempts = 0;
    const tick = () => {
      pollTimerRef.current = null;
      if (!mountedRef.current) {
        reject(new Error('La vista se cerró antes de terminar el proceso ' + batchId + '.'));
        return;
      }
      attempts += 1;
      exe('SetBatchResults', { batchId: batchId })
        .then(() => readBatch(batchId, configId))
        .then((batch) => {
          if (!mountedRef.current) {
            reject(new Error('La vista se cerró antes de terminar el proceso ' + batchId + '.'));
            return;
          }
          const records = Number(batch.records) || 0;
          const success = Number(batch.success) || 0;
          const failed = Number(batch.error) || 0;
          setFinalizeProgress({ batchId: batchId, records: records, success: success, error: failed });
          if (cleanString(batch.status).toUpperCase() === 'FINISHED' && success + failed >= records) {
            resolve(batch);
            return;
          }
          if (attempts >= FINALIZE_POLL_LIMIT) {
            reject(new Error('El proceso ' + batchId + ' sigue en ejecución.'));
            return;
          }
          pollTimerRef.current = window.setTimeout(tick, FINALIZE_POLL_MS);
        })
        .catch(reject);
    };
    pollTimerRef.current = window.setTimeout(tick, 1500);
  });

  const batchName = (count) => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Managua'
    }).format(new Date());
    return 'Finalización de ' + count + ' reclamo(s) ' + parts.replace(',', '');
  };

  const loadHistory = (current, requestedPageSize) => {
    const requestId = historyRequestRef.current + 1;
    historyRequestRef.current = requestId;
    const page = Math.max(1, Number(current || 1));
    const pageSize = Math.max(1, Number(requestedPageSize || historyStateRef.current.pageSize || HISTORY_PAGE_SIZE));
    historyStateRef.current = { open: true, current: page, pageSize: pageSize };
    setHistory((previous) => Object.assign({}, previous, { loading: true, error: '', current: page, pageSize: pageSize }));
    return finalizeImportConfigId().then((configId) => exe('RepoBatch', {
      operation: 'GET',
      filter: 'importConfigId = ' + configId,
      page: page - 1,
      size: pageSize
    }).then((result) => {
      if (!result || result.ok === false) {
        throw new Error(result && result.msg ? result.msg : 'No se pudo consultar el historial de finalizaciones.');
      }
      const found = responseRows(result).filter((row) => row && Number(row.importConfigId) === configId);
      const totalCandidates = [result.total, result.totalCount, result.count, result.recordsTotal, result.outDataCount];
      const totalValue = totalCandidates.find((value) => value !== null && value !== undefined
        && value !== '' && isFinite(Number(value)));
      const total = Number(totalValue);
      if (!mountedRef.current || requestId !== historyRequestRef.current) return;
      setHistory({ rows: found, total: isFinite(total) ? total : found.length, current: page, pageSize: pageSize, loading: false, error: '' });
    })).catch((historyError) => {
      if (!mountedRef.current || requestId !== historyRequestRef.current) return;
      setHistory((previous) => Object.assign({}, previous, {
        rows: [],
        loading: false,
        error: historyError && historyError.message ? historyError.message : 'No se pudo consultar el historial de finalizaciones.'
      }));
    });
  };

  const openHistory = () => {
    setHistoryOpen(true);
    loadHistory(1);
  };

  const closeHistory = () => {
    historyRequestRef.current += 1;
    historyStateRef.current = { open: false, current: 1, pageSize: HISTORY_PAGE_SIZE };
    setHistoryOpen(false);
  };

  const openBatchDetail = (batch) => {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    setDetailFilter('ALL');
    setDetail({ open: true, loading: true, error: '', batch: batch, rows: [], fresh: false });
    const batchId = Number(batch.id);
    const configId = Number(batch.importConfigId);
    exe('SetBatchResults', { batchId: batchId })
      .then(() => readBatch(batchId, configId))
      .then((current) => readBatchDetail(current).then((detailRows) => ({ batch: current, rows: detailRows })))
      .then((loaded) => {
        if (!mountedRef.current || requestId !== detailRequestRef.current) return;
        setDetail({ open: true, loading: false, error: '', batch: loaded.batch, rows: loaded.rows, fresh: false });
      })
      .catch((detailError) => {
        if (!mountedRef.current || requestId !== detailRequestRef.current) return;
        setDetail({
          open: true,
          loading: false,
          error: detailError && detailError.message ? detailError.message : 'No se pudo leer el detalle del proceso.',
          batch: batch,
          rows: [],
          fresh: false
        });
      });
  };

  const closeBatchDetail = () => {
    detailRequestRef.current += 1;
    setDetail({ open: false, loading: false, error: '', batch: null, rows: [], fresh: false });
  };

  const runFinalization = (claims) => {
    if (finalizeBusyRef.current) return Promise.resolve();
    finalizeBusyRef.current = true;
    setFinalizing(true);
    setFinalizeProgress({ batchId: null, records: claims.length, success: 0, error: 0 });
    const batchRows = claims.map((claim) => [String(claim.id), claim.code || String(claim.id)]);
    let configId = null;
    let batchId = null;
    return finalizeImportConfigId().then((id) => {
      configId = id;
      return exe('RepoBatch', {
        operation: 'ADD',
        entity: {
          importConfigId: configId,
          name: batchName(batchRows.length),
          processingType: 0,
          records: batchRows.length,
          jData: JSON.stringify(batchRows)
        }
      });
    }).then((result) => {
      const created = result && result.ok === true
        ? (Array.isArray(result.outData) ? result.outData[0] : result.outData)
        : null;
      const id = created ? validRelatedId(created.id) : null;
      if (id === null) throw new Error(result && result.msg ? result.msg : 'No se pudo crear el proceso de finalización.');
      batchId = id;
      setFinalizeProgress({ batchId: batchId, records: batchRows.length, success: 0, error: 0 });
      return exe('DoBatch', { batchId: batchId });
    }).then((result) => {
      if (!result || result.ok !== true) {
        throw new Error(result && result.msg ? result.msg : 'No se pudo lanzar el proceso de finalización.');
      }
      return waitForBatch(batchId, configId);
    }).then((batch) => readBatchDetail(batch).then((detailRows) => ({ batch: batch, rows: detailRows })))
      .then((outcome) => {
        if (!mountedRef.current) return;
        setSelectedClaims({});
        setDetail({ open: true, loading: false, error: '', batch: outcome.batch, rows: outcome.rows, fresh: true });
        const listState = listStateRef.current;
        loadClaims(listState.current, listState.pageSize, listState.filters);
        if (historyStateRef.current.open) loadHistory(historyStateRef.current.current);
      })
      .catch((finalizeError) => {
        if (!mountedRef.current) return;
        const text = finalizeError && finalizeError.message ? finalizeError.message : 'No se pudo completar la finalización.';
        Modal.error({
          title: 'Finalizar Reclamos',
          content: batchId
            ? text + ' El proceso ' + batchId + ' quedó registrado: consulte su resultado en el historial de finalizaciones.'
            : text
        });
        if (batchId) {
          const listState = listStateRef.current;
          loadClaims(listState.current, listState.pageSize, listState.filters);
        }
      })
      .then(() => {
        finalizeBusyRef.current = false;
        if (mountedRef.current) {
          setFinalizing(false);
          setFinalizeProgress(null);
        }
      });
  };

  const selectedList = Object.keys(selectedClaims).map((key) => selectedClaims[key]).filter(Boolean);
  const selectionHasFinal = selectedList.some((claim) => isFinalStage(claim.stageCode));

  const finalizeBlockReason = () => {
    if (!finalizeAccess.loaded) return 'Verificando la autorización para finalizar reclamos...';
    if (!finalizeAccess.allowed) return finalizeAccess.msg;
    if (finalizing) return 'Hay una finalización en curso.';
    if (!selectedList.length) return 'Seleccione uno o varios reclamos no finalizados.';
    if (selectionHasFinal) return 'La selección incluye reclamos ya finalizados: quítelos para continuar.';
    if (selectedList.length > FINALIZE_MAX_CLAIMS) return 'Se pueden finalizar hasta ' + FINALIZE_MAX_CLAIMS + ' reclamos por proceso.';
    return '';
  };

  const finalizeDisabledReason = finalizeBlockReason();

  const confirmFinalization = () => {
    const claims = selectedList.filter((claim) => claim && claim.id);
    const reason = finalizeBlockReason();
    if (reason || loading || exporting || !claims.length) {
      if (reason) message.warning(reason);
      return;
    }
    Modal.confirm({
      title: 'Finalizar Reclamos',
      okText: 'Finalizar',
      cancelText: 'Cancelar',
      content: (
        <div className="busqueda-reclamos-finalize-confirm">
          <p>Se finalizarán {claims.length} reclamo(s) mediante el import «{FINALIZE_IMPORT_NAME}».</p>
          <p>Cada reclamo se valida antes de pasar a Finalizado: que no esté finalizado, que no tenga pagos o gastos aplicados pendientes de solicitud de cheque, ni órdenes de compra pendientes, ni saldo de reserva pendiente, y que su etapa permita el cierre.</p>
          <p>Los reclamos que no cumplan quedan sin cambios y el motivo se muestra en el resultado.</p>
        </div>
      ),
      onOk: () => {
        runFinalization(claims);
      }
    });
  };

  const rowSelection = {
    selectedRowKeys: Object.keys(selectedClaims),
    preserveSelectedRowKeys: true,
    getCheckboxProps: (record) => ({ disabled: finalizing || claimIdOf(record) === null }),
    onChange: (keys, selectedRecords) => {
      setSelectedClaims((previous) => {
        const byKey = {};
        (selectedRecords || []).forEach((record) => {
          const id = record ? claimIdOf(record) : null;
          if (id !== null) byKey[String(id)] = record;
        });
        const next = {};
        (keys || []).forEach((key) => {
          const record = byKey[String(key)];
          if (record) {
            next[String(key)] = {
              id: claimIdOf(record),
              code: cleanString(getValue(record, ['code', 'Code'])),
              stageCode: stageCodeOf(record)
            };
          } else if (previous[String(key)]) {
            next[String(key)] = previous[String(key)];
          }
        });
        return next;
      });
    }
  };

  const detailColumns = [
    { title: 'Fila', dataIndex: 'line', key: 'line', width: 60, align: 'center' },
    {
      title: 'Reclamo',
      key: 'code',
      width: 170,
      render: (_, row) => renderNavigationLink(row.code, row.claimId, 'claim-summary')
    },
    {
      title: 'Resultado',
      key: 'status',
      width: 130,
      align: 'center',
      render: (_, row) => row.status === 'FINALIZADO'
        ? <Tag color="green">Finalizado</Tag>
        : (row.status === 'NO_FINALIZADO' ? <Tag color="red">No finalizado</Tag> : <Tag>Pendiente</Tag>)
    },
    {
      title: 'Motivo / mensaje',
      dataIndex: 'message',
      key: 'message',
      render: (value) => <span className="busqueda-reclamos-detail-message">{value}</span>
    }
  ];

  const filteredDetailRows = detail.rows.filter((row) => detailFilter === 'ALL' || row.status === detailFilter);

  const historyColumns = [
    { title: 'Fecha', key: 'created', width: 190, render: (_, batch) => formatDateTime(batch.created) },
    { title: 'Usuario', key: 'user', render: (_, batch) => displayValue(batch.user) },
    { title: 'Cantidad de Registros', key: 'records', width: 110, align: 'right', render: (_, batch) => displayValue(batch.records) },
    { title: 'Finalizados', key: 'success', width: 100, align: 'right', render: (_, batch) => displayValue(batch.success) },
    { title: 'No Finalizados', key: 'error', width: 110, align: 'right', render: (_, batch) => displayValue(batch.error) },
    { title: 'Estado', key: 'status', width: 100, align: 'center', render: (_, batch) => batchStatusLabel(batch) },
    {
      title: 'Detalle',
      key: 'detail',
      width: 100,
      align: 'center',
      render: (_, batch) => (
        <Button size="small" onClick={() => openBatchDetail(batch)}>Ver detalle</Button>
      )
    }
  ];

  React.useEffect(() => {
    mountedRef.current = true;
    const style = document.createElement('style');
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    let resizeFrame = null;

    const fitShellToViewport = () => {
      const shell = shellRef.current;
      if (!shell) return;
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
      const shellTop = Math.max(0, shell.getBoundingClientRect().top);
      const availableHeight = Math.max(0, Math.floor(viewportHeight - shellTop - 8));
      shell.style.height = availableHeight + 'px';
      shell.style.maxHeight = availableHeight + 'px';
    };

    const scheduleViewportFit = () => {
      if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(fitShellToViewport);
    };

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    style.setAttribute('data-busqueda-reclamos-style', 'true');
    style.innerHTML = `
      .busqueda-reclamos-shell {
        width: 100%;
        height: 100%;
        max-height: 100%;
        min-height: 0;
        padding: 10px 16px 8px;
        overflow: hidden;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        color: #262626;
        font-size: 13px;
      }

      .busqueda-reclamos-page-header,
      .busqueda-reclamos-error {
        flex: 0 0 auto;
      }

      .busqueda-reclamos-page-header {
        min-height: 108px;
        padding: 14px 24px 17px;
        border: 1px solid #e3e6ea;
        border-radius: 3px;
        background: #fff;
        box-shadow: 0 1px 2px rgba(0, 0, 0, .03);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }

      .busqueda-reclamos-breadcrumb {
        display: flex;
        align-items: center;
        gap: 9px;
        color: #999;
        font-size: 14px;
        line-height: 20px;
      }

      .busqueda-reclamos-breadcrumb-separator {
        color: #b7b7b7;
      }

      .busqueda-reclamos-breadcrumb strong {
        color: #555;
        font-weight: 500;
      }

      .busqueda-reclamos-heading-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 0;
      }

      .busqueda-reclamos-heading {
        display: flex;
        align-items: center;
        min-width: 0;
        gap: 12px;
      }

      .busqueda-reclamos-folder {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: #d9d9d9;
        position: relative;
        flex: 0 0 38px;
      }

      .busqueda-reclamos-folder::before {
        content: '';
        position: absolute;
        left: 9px;
        top: 12px;
        width: 20px;
        height: 14px;
        border: 2px solid #fff;
        border-radius: 2px;
        box-sizing: border-box;
      }

      .busqueda-reclamos-folder::after {
        content: '';
        position: absolute;
        left: 11px;
        top: 9px;
        width: 9px;
        height: 6px;
        border: 2px solid #fff;
        border-bottom: 0;
        border-radius: 2px 2px 0 0;
        box-sizing: border-box;
      }

      .busqueda-reclamos-title {
        margin: 0;
        color: #4a4a4a;
        font-size: 18px;
        font-weight: 600;
        line-height: 1.3;
      }

      .busqueda-reclamos-toolbar {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        padding: 4px 0;
        border: 1px solid #e6ebf2;
        border-radius: 0;
        background: transparent;
      }

      .busqueda-reclamos-toolbar > .ant-space {
        margin-left: 4px;
        margin-right: 4px;
      }

      .busqueda-reclamos-toolbar .ant-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      /* Checkbox standard: visible borders consistent with the other views. */
      .busqueda-reclamos-grid .ant-checkbox-inner {
        border: 1px solid #6b7c93 !important;
        border-radius: 3px;
      }

      .busqueda-reclamos-grid .ant-checkbox:hover .ant-checkbox-inner,
      .busqueda-reclamos-grid .ant-checkbox-wrapper:hover .ant-checkbox-inner {
        border-color: #1677ff !important;
      }

      .busqueda-reclamos-grid .ant-checkbox-checked .ant-checkbox-inner,
      .busqueda-reclamos-grid .ant-checkbox-indeterminate .ant-checkbox-inner {
        background: #1677ff !important;
        border-color: #1677ff !important;
      }

      .busqueda-reclamos-download.ant-btn {
        border-color: #4f9336 !important;
        background: #60b13d !important;
        color: #fff !important;
        text-shadow: none;
      }

      .busqueda-reclamos-toolbar .ant-btn[disabled],
      .busqueda-reclamos-toolbar .ant-btn-disabled {
        border-color: #6f7b88 !important;
        opacity: 1 !important;
      }

      .busqueda-reclamos-download-icon {
        display: inline-block;
        width: 12px;
        height: 14px;
        margin-right: 7px;
        position: relative;
        vertical-align: -2px;
      }

      .busqueda-reclamos-download-icon::before {
        content: '';
        position: absolute;
        left: 5px;
        top: 1px;
        width: 2px;
        height: 7px;
        background: currentColor;
      }

      .busqueda-reclamos-download-icon::after {
        content: '';
        position: absolute;
        left: 2px;
        bottom: 1px;
        width: 8px;
        height: 5px;
        border: solid currentColor;
        border-width: 0 1px 1px;
        box-sizing: border-box;
      }

      .busqueda-reclamos-download-chevron {
        display: inline-block;
        width: 6px;
        height: 6px;
        margin-left: 7px;
        border: solid currentColor;
        border-width: 0 1px 1px 0;
        transform: translateY(-2px) rotate(45deg);
      }

      .busqueda-reclamos-shell .anticon > svg {
        display: inline-block;
        width: 1em;
        height: 1em;
        fill: currentColor;
      }

      .busqueda-reclamos-error {
        margin-top: 8px;
      }

      .busqueda-reclamos-grid {
        flex: 1 1 auto;
        min-height: 0;
        margin: 2px 0 8px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: #fff;
        border: 1px solid #cbd1d8;
        box-sizing: border-box;
      }

      .busqueda-reclamos-grid .ant-table-wrapper,
      .busqueda-reclamos-grid .ant-spin-nested-loading,
      .busqueda-reclamos-grid .ant-spin-container,
      .busqueda-reclamos-grid .ant-table,
      .busqueda-reclamos-grid .ant-table-container {
        flex: 1 1 auto;
        height: 100%;
        min-height: 0;
      }

      .busqueda-reclamos-grid .ant-table-wrapper,
      .busqueda-reclamos-grid .ant-spin-container,
      .busqueda-reclamos-grid .ant-table,
      .busqueda-reclamos-grid .ant-table-container {
        display: flex;
        flex-direction: column;
      }

      .busqueda-reclamos-grid .ant-table-body {
        flex: 1 1 auto;
        min-height: 0;
        max-height: none !important;
        position: relative;
        z-index: 1;
        overflow-x: hidden !important;
        overflow-y: auto !important;
        scrollbar-gutter: stable;
      }

      .busqueda-reclamos-grid .ant-table-header {
        flex: 0 0 auto;
        position: relative;
        z-index: 3;
        overflow: hidden !important;
        background: #bfbfbf !important;
      }

      .busqueda-reclamos-grid .ant-table-thead > tr > th {
        height: auto;
        padding: 5px 8px !important;
        border-right: 1px solid #cbd1d8 !important;
        border-bottom: 1px solid #cbd1d8 !important;
        background: #bfbfbf !important;
        color: #404040;
        font-size: 12px;
        font-weight: 600;
        line-height: 18px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .busqueda-reclamos-grid .ant-table-thead > tr > th:last-child {
        border-right: 0 !important;
      }

      .busqueda-reclamos-grid .ant-table-tbody > tr > td {
        padding: 5px 8px !important;
        border-right: 0 !important;
        border-bottom: 1px solid #cbd1d8 !important;
        color: #333;
        font-size: 12px;
        line-height: 18px;
        vertical-align: middle;
      }

      .busqueda-reclamos-grid .ant-table-tbody > tr:hover > td {
        background: #b7d7ff !important;
      }

      .busqueda-reclamos-grid .ant-table-tbody > tr.ant-table-row-selected > td,
      .busqueda-reclamos-grid .ant-table-tbody > tr.ant-table-row-selected:hover > td {
        background: #86b4ff !important;
      }

      .busqueda-reclamos-grid .ant-table-cell-fix-right {
        background: #fff;
      }

      .busqueda-reclamos-grid .ant-table-pagination {
        flex: 0 0 auto;
        margin: 8px 0 0 !important;
      }

      .busqueda-reclamos-history-grid {
        border: 1px solid #cbd1d8;
        border-radius: 6px;
        overflow: hidden;
      }

      .busqueda-reclamos-history-grid .ant-table {
        color: #333;
        font-size: 12px;
      }

      .busqueda-reclamos-history-grid .ant-table-thead > tr > th {
        padding: 6px 8px !important;
        background: #bfbfbf !important;
        color: #262626;
        border-bottom: 1px solid #aeb7c2 !important;
        border-right: 1px solid #d0d6dd !important;
        font-weight: 700;
        white-space: nowrap;
      }

      .busqueda-reclamos-history-grid .ant-table-thead > tr > th:last-child {
        border-right: 0 !important;
      }

      .busqueda-reclamos-history-grid .ant-table-tbody > tr > td {
        padding: 6px 8px !important;
        border-right: 1px solid #e0e4e8 !important;
        border-bottom: 1px solid #cbd1d8 !important;
        line-height: 18px;
        vertical-align: middle;
      }

      .busqueda-reclamos-history-grid .ant-table-tbody > tr > td:last-child {
        border-right: 0 !important;
      }

      .busqueda-reclamos-history-grid .ant-table-tbody > tr:hover > td {
        background: #b7d7ff !important;
      }

      .busqueda-reclamos-history-grid .ant-table-pagination {
        margin: 8px 8px !important;
      }

      .busqueda-reclamos-detail-toolbar {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-bottom: 8px;
      }

      .busqueda-reclamos-detail-toolbar .ant-select {
        min-width: 180px;
      }

      .busqueda-reclamos-cell {
        display: block;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .busqueda-reclamos-link {
        color: #1890ff;
      }

      .busqueda-reclamos-status {
        display: inline-block;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 1px 7px;
        border: 1px solid #d9d9d9;
        border-radius: 3px;
        background: #fff;
        color: #555;
        font-size: 12px;
        line-height: 20px;
        white-space: nowrap;
      }

      .busqueda-reclamos-amount {
        white-space: nowrap;
      }

      .busqueda-reclamos-amount-positive {
        color: #237804;
      }

      .busqueda-reclamos-amount-negative {
        color: #cf1322;
      }

      .busqueda-reclamos-amount-zero {
        color: #262626;
        font-weight: 400;
      }

      .busqueda-reclamos-balance-link {
        width: 100%;
        padding: 0;
        border: 0;
        background: transparent;
        font: inherit;
        text-align: right;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-decoration: underline dotted;
        text-underline-offset: 3px;
        cursor: pointer;
      }

      .busqueda-reclamos-balance-link:hover,
      .busqueda-reclamos-balance-link:focus-visible {
        text-decoration: underline;
        outline: none;
      }

      .busqueda-reclamos-balance-empty {
        color: #8c8c8c;
      }

      .busqueda-reclamos-balance-detail {
        width: 340px;
      }

      .busqueda-reclamos-balance-detail .ant-descriptions-item-label {
        width: 190px;
      }

      .busqueda-reclamos-balance-detail .ant-descriptions-item-content {
        text-align: right;
        white-space: nowrap;
      }

      .busqueda-reclamos-balance-section {
        margin: 8px 0 4px;
        color: #1f3b57;
        font-weight: 600;
      }

      .busqueda-reclamos-balance-section:first-child {
        margin-top: 0;
      }

      .busqueda-reclamos-balance-note {
        margin-top: 8px;
        color: #6f7b88;
        font-size: 12px;
      }

      .busqueda-reclamos-finalize.ant-btn:not([disabled]):not(.ant-btn-disabled) {
        border-color: #a8071a !important;
        background: #cf1322 !important;
        color: #fff !important;
        text-shadow: none;
      }

      .busqueda-reclamos-finalize-progress {
        margin-bottom: 8px;
      }

      .busqueda-reclamos-detail-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 18px;
        margin-bottom: 10px;
      }

      .busqueda-reclamos-detail-message {
        white-space: normal;
        word-break: break-word;
      }

      .busqueda-reclamos-filter-form .ant-form-item {
        margin-bottom: 10px !important;
      }

      .busqueda-reclamos-filter-form .ant-input,
      .busqueda-reclamos-filter-form .ant-input-affix-wrapper,
      .busqueda-reclamos-filter-form .ant-select-selector,
      .busqueda-reclamos-filter-form .ant-picker {
        border-color: #b8c4d1 !important;
      }

      .busqueda-reclamos-filter-form .ant-input:hover,
      .busqueda-reclamos-filter-form .ant-input-affix-wrapper:hover,
      .busqueda-reclamos-filter-form .ant-select:hover .ant-select-selector,
      .busqueda-reclamos-filter-form .ant-picker:hover {
        border-color: #8da9c2 !important;
      }

      .busqueda-reclamos-filter-form .ant-input:focus,
      .busqueda-reclamos-filter-form .ant-input-affix-wrapper-focused,
      .busqueda-reclamos-filter-form .ant-select-focused .ant-select-selector,
      .busqueda-reclamos-filter-form .ant-picker-focused {
        border-color: #1677ff !important;
        box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.2) !important;
      }

      .busqueda-reclamos-filter-form .ant-input-affix-wrapper .ant-input {
        border: 0 !important;
        box-shadow: none !important;
      }

      .busqueda-reclamos-filter-actions {
        display: flex;
        justify-content: flex-end;
        padding-top: 4px;
      }

      .busqueda-reclamos-reset.ant-btn {
        border-color: #8f9aa7 !important;
      }

      @media (max-width: 768px) {
        .busqueda-reclamos-shell { padding: 0; }
        .busqueda-reclamos-page-header { border-radius: 0; padding: 10px 12px; }
      }
    `;

    document.head.appendChild(style);
    window.addEventListener('resize', scheduleViewportFit);
    scheduleViewportFit();
    loadFilterCatalogs();
    loadFinalizeAccess();
    loadClaims(1, PAGE_SIZE, {}, { orderBy: 'id', orderDir: 'DESC' });

    return () => {
      mountedRef.current = false;
      listRequestRef.current += 1;
      catalogRequestRef.current += 1;
      contactRequestRef.current.claimant += 1;
      contactRequestRef.current.insured += 1;
      policyRequestRef.current += 1;
      balanceRequestRef.current += 1;
      historyRequestRef.current += 1;
      detailRequestRef.current += 1;
      stopFinalizePolling();
      productRequestRef.current += 1;
      Object.keys(searchTimersRef.current).forEach((key) => {
        if (searchTimersRef.current[key]) window.clearTimeout(searchTimersRef.current[key]);
      });
      window.removeEventListener('resize', scheduleViewportFit);
      if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame);
      if (style.parentNode) style.parentNode.removeChild(style);
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  return (
    <div ref={shellRef} className="busqueda-reclamos-shell">
      <div className="busqueda-reclamos-page-header">
        <div className="busqueda-reclamos-breadcrumb">
          <span>{t('Home')}</span>
          <span className="busqueda-reclamos-breadcrumb-separator">/</span>
          <strong>{t('Claims list')}</strong>
        </div>
        <div className="busqueda-reclamos-heading-row">
          <div className="busqueda-reclamos-heading">
            <span className="busqueda-reclamos-folder" aria-hidden="true" />
            <h2 className="busqueda-reclamos-title">{t('Claims list')}</h2>
          </div>
          <div className="busqueda-reclamos-toolbar">
          <Space>
              <Tooltip title={finalizeDisabledReason}>
                <span>
                  <Button
                    className="busqueda-reclamos-finalize"
                    loading={finalizing}
                    disabled={Boolean(finalizeDisabledReason) || loading || exporting}
                    onClick={confirmFinalization}
                  >
                    <span>{'Finalizar Reclamos' + (selectedList.length ? ' (' + selectedList.length + ')' : '')}</span>
                  </Button>
                </span>
              </Tooltip>
              <Button disabled={exporting} onClick={openHistory}>
                <span>Historial de finalizaciones</span>
              </Button>
              <Button
                className="busqueda-reclamos-download"
                loading={exporting}
                disabled={loading || exporting}
                onClick={downloadFilteredClaims}
              >
                <span className="busqueda-reclamos-download-icon" aria-hidden="true" />
                <span>{t('Export to Excel')}</span>
              </Button>
              <Button
                type="primary"
                icon={<SearchOutlinedIcon />}
                disabled={loading || exporting}
                onClick={() => setFilterDrawerOpen(true)}
              >
                <span>{t('Filter')}</span>
              </Button>
          </Space>
          </div>
        </div>
      </div>

      {error ? <Alert className="busqueda-reclamos-error" type="error" showIcon message={error} /> : null}

      {finalizeProgress ? (
        <Alert
          className="busqueda-reclamos-finalize-progress"
          type="info"
          showIcon
          message={finalizeProgress.batchId
            ? 'Finalizando reclamos (proceso ' + finalizeProgress.batchId + '): '
              + (finalizeProgress.success + finalizeProgress.error) + ' de ' + finalizeProgress.records + ' procesados, '
              + finalizeProgress.success + ' finalizados y ' + finalizeProgress.error + ' no finalizados.'
            : 'Preparando la finalización de ' + finalizeProgress.records + ' reclamo(s)...'}
        />
      ) : null}

      <div className="busqueda-reclamos-grid">
          <Table
            size="small"
            rowKey={(record, index) => String(getValue(record, ['id', 'Id', 'code', 'Code']) || ('claim-' + index))}
            rowSelection={rowSelection}
            loading={loading}
            columns={columns}
            dataSource={rows}
            tableLayout="fixed"
            scroll={{ y: '100%' }}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              disabled: exporting,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '25', '50'],
              showTotal: (total) => t('Total') + ' ' + total + ' ' + t('items')
            }}
            onChange={handleTableChange}
            locale={{ emptyText: loading ? t('Loading...') : (error ? t('Claims could not be loaded') : t('No claims found')) }}
          />
      </div>

      <Drawer
          title={t('Claim search filters')}
          placement="right"
          width={510}
          open={filterDrawerOpen}
          onClose={() => setFilterDrawerOpen(false)}
          destroyOnClose={false}
        >
          <Form form={form} className="busqueda-reclamos-filter-form" layout="vertical" onKeyDown={handleFilterKeyDown}>
            <Tabs defaultActiveKey="general" className="busqueda-reclamos-filter-tabs">
              <Tabs.TabPane tab={t('General filters')} key="general">
                <Row gutter={8}>
              <Col span={12}>
                <Form.Item label={t('ID')} name="id">
                  <Input inputMode="numeric" maxLength={16} placeholder={t('Claim ID')} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Code')} name="code">
                  <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('Claim code')} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Stage')} name="stageCode">
                  <Select
                    allowClear
                    showSearch
                    loading={catalogsLoading}
                    options={stageOptions}
                    optionFilterProp="label"
                    placeholder={t('Select stage')}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Siniestro Abierto" name="openClaim">
                  <Select
                    allowClear
                    placeholder="Todos"
                    options={[{ value: 'S', label: 'Sí' }, { value: 'N', label: 'No' }]}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Date')} name="date">
                  <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item label={t('Claimant')} name="claimantId">
                  <Select
                    allowClear
                    showSearch
                    filterOption={false}
                    loading={contactSearchLoading.claimant}
                    options={claimantOptions}
                    onSearch={(value) => searchContacts('claimant', value)}
                    placeholder={t('Enter name, ID number, or ID')}
                    notFoundContent={contactSearchLoading.claimant ? t('Searching...') : t('Enter at least 2 characters')}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item label={t('Insured')} name="insuredId">
                  <Select
                    allowClear
                    showSearch
                    filterOption={false}
                    loading={contactSearchLoading.insured}
                    options={insuredOptions}
                    onSearch={(value) => searchContacts('insured', value)}
                    placeholder={t('Enter name, ID number, or ID')}
                    notFoundContent={contactSearchLoading.insured ? t('Searching...') : t('Enter at least 2 characters')}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item label={t('Policy')} name="lifePolicyId">
                  <Select
                    allowClear
                    showSearch
                    filterOption={false}
                    loading={policySearchLoading}
                    options={policyOptions}
                    onSearch={searchPolicies}
                    placeholder={t('Enter policy code or ID')}
                    notFoundContent={policySearchLoading ? t('Searching...') : t('Enter at least 2 characters')}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Line of business')} name="lob">
                  <Select
                    allowClear
                    showSearch
                    loading={catalogsLoading}
                    options={lobOptions}
                    optionFilterProp="label"
                    onChange={loadProducts}
                    placeholder={t('Select line of business')}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Product')} name="product">
                  <Select
                    allowClear
                    showSearch
                    disabled={!form.getFieldValue('lob')}
                    loading={productsLoading}
                    options={productCatalog}
                    optionFilterProp="label"
                    placeholder={t('Select product')}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item label={t('Occurrence')} name="occurrence">
                  <RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item label={t('Notification')} name="notification">
                  <RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
                </Row>
              </Tabs.TabPane>
              <Tabs.TabPane tab="Otros" key="other">
                <Row gutter={8}>
                  <Col span={12}>
                    <Form.Item label={t('Migration code')} name="migrationCode">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('Migration code')} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item label={t('External ID')} name="externalId">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('External ID')} />
                    </Form.Item>
                  </Col>
                </Row>
              </Tabs.TabPane>
              <Tabs.TabPane tab={t('Affected object')} key="affectedObject">
                <Row gutter={8}>
                  <Col span={24}>
                    <Form.Item label={t('Identification')} name="affectedIdentification">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('Identification')} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item label={t('License plate')} name="affectedLicensePlate">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('License plate')} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item label="VIN" name="affectedVin">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder="VIN" />
                    </Form.Item>
                  </Col>
                  <Col span={24}>
                    <Form.Item label={t('Notification date')} name="affectedNotificationDate">
                      <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item label={t('SIS number')} name="affectedSisNumber">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('SIS number')} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item label={t('COBIS number')} name="affectedCobisNumber">
                      <Input maxLength={MAX_FILTER_LENGTH} placeholder={t('COBIS number')} />
                    </Form.Item>
                  </Col>
                </Row>
              </Tabs.TabPane>
            </Tabs>

            <div className="busqueda-reclamos-filter-actions">
              <Space>
                <Button
                  className="busqueda-reclamos-reset"
                  icon={<ReloadOutlinedIcon />}
                  disabled={loading || exporting}
                  onClick={handleReset}
                >
                  {t('Reset')}
                </Button>
                <Button
                  type="primary"
                  icon={<SearchOutlinedIcon />}
                  loading={loading}
                  disabled={exporting}
                  onClick={handleSearch}
                >
                  {t('Search')}
                </Button>
              </Space>
            </div>
          </Form>
      </Drawer>

      <Modal
        title="Historial de finalizaciones masivas"
        open={historyOpen}
        width={980}
        onCancel={closeHistory}
        footer={[
          <Button key="reload" disabled={history.loading} onClick={() => loadHistory(history.current, history.pageSize)}>Actualizar</Button>,
          <Button key="close" type="primary" onClick={closeHistory}>Cerrar</Button>
        ]}
      >
        {history.error ? <Alert type="error" showIcon message={history.error} style={{ marginBottom: 8 }} /> : null}
        <div className="busqueda-reclamos-history-grid">
        <Table
          size="small"
          rowKey={(batch) => String(batch.id)}
          loading={history.loading}
          columns={historyColumns}
          dataSource={history.rows}
          pagination={{
            current: history.current,
            pageSize: history.pageSize,
            total: history.total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => 'Total ' + total + ' procesos'
          }}
          onChange={(nextPagination) => loadHistory(nextPagination.current || 1, nextPagination.pageSize || history.pageSize)}
          locale={{ emptyText: history.loading ? 'Cargando...' : 'No hay finalizaciones registradas.' }}
        />
        </div>
      </Modal>

      <Modal
        title={detail.batch
          ? (detail.fresh ? 'Resultado de la finalización' : 'Detalle del proceso') + ' ' + displayValue(detail.batch.id)
          : 'Detalle del proceso'}
        open={detail.open}
        width={900}
        zIndex={1020}
        onCancel={closeBatchDetail}
        footer={[<Button key="close" type="primary" onClick={closeBatchDetail}>Cerrar</Button>]}
      >
        {detail.batch ? (
          <div className="busqueda-reclamos-detail-summary">
            <span><strong>Fecha:</strong> {formatDateTime(detail.batch.created)}</span>
            <span><strong>Usuario:</strong> {displayValue(detail.batch.user)}</span>
            <span><strong>Registros:</strong> {displayValue(detail.batch.records)}</span>
            <span><strong>Finalizados:</strong> {displayValue(detail.batch.success)}</span>
            <span><strong>No finalizados:</strong> {displayValue(detail.batch.error)}</span>
          </div>
        ) : null}
        {detail.error ? <Alert type="error" showIcon message={detail.error} style={{ marginBottom: 8 }} /> : null}
        <div className="busqueda-reclamos-detail-toolbar">
          <span>Mostrar:</span>
          <Select size="small" value={detailFilter} onChange={setDetailFilter}>
            <Select.Option value="ALL">Todos</Select.Option>
            <Select.Option value="FINALIZADO">Finalizados</Select.Option>
            <Select.Option value="NO_FINALIZADO">No finalizados</Select.Option>
          </Select>
        </div>
        <Table
          size="small"
          rowKey="key"
          loading={detail.loading}
          columns={detailColumns}
          dataSource={filteredDetailRows}
          pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true,
            showTotal: (total) => 'Total ' + total + ' registros' }}
          locale={{ emptyText: detail.loading ? 'Cargando...' : 'Sin registros.' }}
        />
      </Modal>
    </div>
  );
}
