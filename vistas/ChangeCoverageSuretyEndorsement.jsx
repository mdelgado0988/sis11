/**
 * @name  ChangeCoverageSuretyEndorsement
 * @issue AXX-299 / GLOB-1201
 * @purpose Endoso de extension o reduccion de vigencia para Fianzas: calcula el impacto en
 *          prima y facturacion, simula el reaseguro del movimiento y ejecuta el endoso
 *          conservando exactamente los valores mostrados.
 * Se abre con ?policyId=<id>. Todo el calculo vive en cadenas de configuracion:
 *   cmdCalcChangeCoverageSurety   pestania 1 (prorrata, dependientes, impuestos y total)
 *   cmdSimReaChangeCoverageSuretyAxx299 pestania 2 (reaseguro del movimiento, en memoria)
 *   ChangeCoverage / GotoStep / ExeChangeCoverage  ejecucion del endoso y workflow
 *   cmdApplyReaChangeCoverage                           Cession y CessionPart por changeId
 * GLOBUAT-392: las coberturas dependientes conservan sus dias configurados;
 * multiplos de 365/366 se calculan como anos calendario en cmdCalcChangeCoverageSurety.
 * MSN-000184: las cuotas del endoso salen de cmdEndorsementPayPlanByPolicy (periodicidad y
 * calendario de la poliza); el impuesto del movimiento se reparte entre las cuotas nuevas.
 * MSN-000333: jAdditional.coverageTerms lleva las fechas anteriores y nuevas de cada cobertura que el endoso
 * mueve (y selectedCoverage); el documento del endoso, que el workflow genera dentro de ChangeCoverage ADD, las imprime.
 * MSN-000005: ramo 96 / producto CAR muestra solo las coberturas principales A-G (20-25); las demas
 * se siguen calculando, enviando y ejecutando igual (solo se ocultan en pantalla).
 * MSN-000023: la vista envia su nombre y la nueva fecha fin a cmdEndorsementPayPlanByPolicy; con una regla de
 * cfgEndosoCuotasIndependientes el endoso lleva cuotas propias desde su fecha efectiva (el plan de la poliza no
 * cambia) y jAdditional.installmentMode = INDEPENDENT lo marca para Caja, el reporte de morosidad y las cadenas.
 * MSN-000027: pestana «Vista previa de cuotas» como en ChangeInsuredSumEndorsement: las cuotas propias del endoso son un
 * pago unico por defecto; el usuario elige cantidad y frecuencia (1, 2, 3, 6 o 12 meses) dentro de la vigencia del endoso
 * (fecha efectiva a nueva fecha fin; la cadena da el maximo por frecuencia y rechaza lo que no cabe), el endoso se
 * ejecuta con el plan que muestra la grilla y la grilla tiene una fila de total.
 */
() => {
  const Tabs = A.Tabs;
  const Card = A.Card;
  const Table = A.Table;
  const Button = A.Button;
  const Select = A.Select;
  const DatePicker = A.DatePicker;
  const InputNumber = A.InputNumber;
  const Input = A.Input;
  const Modal = A.Modal;
  const Alert = A.Alert;
  const Spin = A.Spin;
  const Tag = A.Tag;
  const Empty = A.Empty;

  const EditableFormattedNumber = function (props) {
    const decimals = props.decimals === undefined ? 2 : props.decimals;
    const [draft, setDraft] = useState(props.value === null || props.value === undefined ? '' : String(props.value));
    const [focused, setFocused] = useState(false);
    const [valueOnFocus] = useState({ current: '' });

    useEffect(function () {
      if (!focused) setDraft(props.value === null || props.value === undefined ? '' : String(props.value));
    }, [props.value, focused]);

    const displayValue = focused || draft === '' ? draft : Number(draft).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    return <A.Input size="small" inputMode="decimal" disabled={props.disabled} readOnly={props.readOnly} value={displayValue} style={{ textAlign: 'right' }}
      onFocus={function () { valueOnFocus.current = draft; setFocused(true); }}
      onChange={function (event) { setDraft(event.target.value.replace(/[^0-9.,-]/g, '').replace(',', '.')); }}
      onBlur={function () {
        setFocused(false);
        const value = draft === '' || draft === '-' || draft === '.' ? 0 : Number(draft);
        const original = valueOnFocus.current === '' ? 0 : Number(valueOnFocus.current);
        if (Number.isFinite(value) && value !== original) props.onCommit(value);
        setDraft(Number.isFinite(value) ? value.toFixed(decimals) : (0).toFixed(decimals));
      }} />;
  };

  const [policyId, setPolicyId] = useState(0);
  const [policy, setPolicy] = useState(null);
  const [eligible, setEligible] = useState([]);
  const [covCode, setCovCode] = useState(null);
  const [newEnd, setNewEnd] = useState(null);
  const [surcharge, setSurcharge] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [calc, setCalc] = useState(null);
  // MSN-000027: cuotas del endoso. payPlanPreview = filas de la grilla; installmentSetup = plan aplicado (el que se ve y
  // se ejecuta; null = pago unico de la cadena), installmentDraft = lo que se esta editando, payPlanInfo = respuesta
  // INDEPENDENT de la cadena (cantidad, frecuencia, vigencia, maximo por frecuencia), payPlanBase = datos para recalcular.
  const [payPlanPreview, setPayPlanPreview] = useState([]);
  const [installmentSetup, setInstallmentSetup] = useState({ count: null, frequency: null });
  const [installmentDraft, setInstallmentDraft] = useState({ count: null, frequency: null });
  const [payPlanInfo, setPayPlanInfo] = useState(null);
  const [payPlanBase, setPayPlanBase] = useState(null);
  const [installmentError, setInstallmentError] = useState(null);
  const [installmentLoading, setInstallmentLoading] = useState(false);
  const [sim, setSim] = useState(null);
  const [tab, setTab] = useState('calc');
  const [loading, setLoading] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [modal, setModal] = useState(false);
  const [note, setNote] = useState('');
  const [noteTouched, setNoteTouched] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [key, setKey] = useState(null);
  const [altoGrilla, setAltoGrilla] = useState(180);
  // 🔴 Cerrojo contra doble clic: `running` es estado y no cambia entre dos clics del MISMO
  // lote de React, asi que tres clics seguidos disparaban tres ejecuciones. El objeto que
  // devuelve useState conserva su identidad entre renders y se muta de forma sincrona.
  const [lock] = useState({ busy: false });
  // Las cotizaciones y simulaciones son asincronas. Esta version evita que una
  // respuesta anterior reemplace el resultado calculado con los ajustes actuales.
  const [requestVersion] = useState({ calculation: 0, simulation: 0 });
  const [buscarPoliza, setBuscarPoliza] = useState('');
  const [splits, setSplits] = useState([]);
  const [baseCessions, setBaseCessions] = useState([]);
  const [coverageReinsuranceConfig, setCoverageReinsuranceConfig] = useState({});
  const [reinsuranceBrokers, setReinsuranceBrokers] = useState([]);
  const [reinsuranceContacts, setReinsuranceContacts] = useState([]);
  const [coinsuranceCessions, setCoinsuranceCessions] = useState([]);
  const [coinsuranceContacts, setCoinsuranceContacts] = useState([]);
  const [contactDirectory, setContactDirectory] = useState({});
  const [reaDetailTab, setReaDetailTab] = useState('distribution');
  const [selectedReinsuranceKey, setSelectedReinsuranceKey] = useState(null);
  const [reinsurersReady, setReinsurersReady] = useState(false);
  const [selectedReinsuranceLineKey, setSelectedReinsuranceLineKey] = useState(null);
  const [reinsuranceConfirmed, setReinsuranceConfirmed] = useState(false);

  const money = function (v) { return Number(Number(v || 0).toFixed(2)); };
  const placementPercentage = function (v) { return Number(Number(v || 0).toFixed(10)); };
  const placementProportion = function (v) { return Number((placementPercentage(v) / 100).toFixed(12)); };
  const txt = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
  const up = function (v) { return txt(v).toUpperCase(); };
  const day10 = function (v) { return txt(v).slice(0, 10); };
  // MSN-000005: en ramo 96 / producto CAR la pantalla muestra solo las coberturas principales
  // A (20), B (21), C (22), D (23), E/F (24) y G (25). Las demas (equipo, maquinaria, clausulas
  // y endosos) no se dibujan, pero siguen en el calculo, en el endoso y en la ejecucion.
  const carMainCoverageCodes = ['20', '21', '22', '23', '24', '25'];
  const isCoverageShown = function (code) {
    if (!(policy && txt(policy.lob) === '96' && up(policy.productCode) === 'CAR')) return true;
    return carMainCoverageCodes.indexOf(txt(code)) >= 0;
  };
  // MSN-000006: en el CAR la grilla del calculo lista las coberturas en el orden A, B, C, D, E/F, G, y el resumen de
  // facturacion oculta Ajustes y Gasto cuando no tienen movimiento (anterior, calculado y nuevo en cero).
  const isCarPolicy = function () {
    return !!(policy && txt(policy.lob) === '96' && up(policy.productCode) === 'CAR');
  };
  const carCoverageRank = function (code) {
    const index = carMainCoverageCodes.indexOf(txt(code));
    return index >= 0 ? index : carMainCoverageCodes.length;
  };
  const fmt = function (v) {
    const n = Number(v || 0);
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  function coinsuranceNumber(value) {
    const number = Number(value || 0);
    return Number.isFinite(number) ? number : 0;
  }

  function coinsurancePercentage() {
    return Math.max(0, Math.min(100, (coinsuranceCessions || []).reduce(function (sum, row) {
      return sum + coinsuranceNumber(row.percentage);
    }, 0)));
  }

  function coinsurancePercentageForContract(contract) {
    const direct = coinsurancePercentage();
    if (direct > 0) return direct;
    const rows = (baseCessions || []).filter(function (row) {
      return !contract || String(row.contractId) === String(contract.contractId);
    });
    const grossPremium = rows.reduce(function (sum, row) { return sum + Math.abs(coinsuranceNumber(row.premium)); }, 0);
    const coPremium = rows.reduce(function (sum, row) {
      return sum + Math.abs(coinsuranceNumber(row.coPremium || row.coCovPremium));
    }, 0);
    if (grossPremium > 0 && coPremium > 0) {
      return Math.max(0, Math.min(100, coPremium / grossPremium * 100));
    }
    if (policy && Number(policy.coinsurance) === 1) {
      const coRetention = coinsuranceNumber(policy.coRetention);
      return Math.max(0, Math.min(100, 100 - coRetention));
    }
    return 0;
  }

  function reinsuranceBaseFactorForContract(contract) {
    return (100 - coinsurancePercentageForContract(contract)) / 100;
  }

  function reinsuranceBaseFactor() {
    return (100 - coinsurancePercentage()) / 100;
  }

  function finalCoinsuranceBase() {
    return (Array.isArray(calc && calc.finalCoverages) ? calc.finalCoverages : [])
      .reduce(function (total, coverage) {
        total.sum += reinsuranceCoverageSum(coverage.code, coinsuranceNumber(coverage.limit || coverage.sumInsured));
        total.premium += coinsuranceNumber(coverage.premium || coverage.newPremium);
        return total;
      }, { sum: 0, premium: 0 });
  }

  function coinsuranceRate(field) {
    const base = (coinsuranceCessions || []).reduce(function (total, cession) {
      total.premium += coinsuranceNumber(cession.premiumCeded || cession.premium);
      total.value += coinsuranceNumber(cession[field]);
      return total;
    }, { premium: 0, value: 0 });
    return base.premium ? base.value / base.premium : 0;
  }

  function contractCoinsuranceTotals(contract) {
    const percentage = coinsurancePercentageForContract(contract);
    const grossSum = Number(contract.distributionSum || 0);
    const grossPremium = Number(contract.movement || 0);
    return {
      percentage: percentage,
      sum: money(grossSum * percentage / 100),
      premium: money(grossPremium * percentage / 100),
      commission: money(grossPremium * percentage / 100 * coinsuranceRate('commission')),
      tax: money(grossPremium * percentage / 100 * coinsuranceRate('tax'))
    };
  }

  function finalCoverageDistributionPremium(group, row) {
    return money(finalCoveragePremium(group, row) * reinsuranceBaseFactor());
  }

  function persistedCoverageDistributionSum(group, row) {
    const line = normalizedReinsuranceLine(group && group.lineId);
    const rows = getBaseCoverageRows(group, row).filter(function (cession) {
      return normalizedReinsuranceLine(cession.lineId) === line;
    });
    if (!rows.length) return null;
    const persisted = money(rows.reduce(function (sum, cession) {
      return sum + numberFrom(cession, ['sumInsuredCedant']) + numberFrom(cession, ['sumInsuredRe']);
    }, 0));
    if (persisted !== 0) return persisted;

    // Algunas pólizas históricas tienen la suma del FAC en cero aunque la
    // cesión conserva su porcentaje de colocación. En un endoso de vigencia
    // no debemos aceptar ese cero como una distribución válida: la suma no
    // cambia, solo cambia la prima. Reconstruimos únicamente ese caso desde
    // la suma bruta de la cobertura y el porcentaje de la misma línea.
    const toPercentage = function (value) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return 0;
      return Math.abs(numeric) <= 1 ? numeric * 100 : numeric;
    };
    const cedPlacement = rows.map(function (cession) {
      return toPercentage(cession.proportionCed);
    }).find(function (value) { return value > 0; }) || 0;
    const rePlacement = rows.map(function (cession) {
      return toPercentage(cession.proportionRe);
    }).find(function (value) { return value > 0; }) || 0;
    const placement = cedPlacement + rePlacement;
    if (placement > 0) {
      return money(finalCoverageGrossSum(group, row) * placement / 100);
    }
    return persisted;
  }

  function finalCoverageDistributionSum(group, row) {
    // ChangeCoverageSuretyEndorsement modifica vigencia y prima, no suma.
    // La suma distribuida debe conservarse por cobertura y linea, incluso
    // cuando la cobertura no participa en la capacidad contractual
    // (`isCoverage=false`). Esa marca no debe borrar la suma propia de la
    // cobertura ni la suma que se muestra para sus reaseguradores.
    const persisted = persistedCoverageDistributionSum(group, row);
    if (persisted !== null) return persisted;
    return money(finalCoverageSum(group, row) * reinsuranceBaseFactor());
  }
  const FolderIcon = function () {
    return <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M3 5.5A1.5 1.5 0 0 1 4.5 4h5l2 2h8A1.5 1.5 0 0 1 21 7.5v11A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5v-13Zm2 2v10.5h14V8.5h-8.33l-2-2H5Z" />
    </svg>;
  };
  const ReturnIcon = function () {
    return <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M10.7 5.3 4 12l6.7 6.7 1.4-1.4L7.8 13H20v-2H7.8l4.3-4.3-1.4-1.4Z" />
    </svg>;
  };
  const signo = function (v) {
    const n = Number(v || 0);
    return n > 0 ? 'axx-monto-pos' : (n < 0 ? 'axx-monto-neg' : 'axx-monto-cero');
  };
  const conSigno = function (v) {
    const n = Number(v || 0);
    return (n > 0 ? '+' : '') + fmt(n);
  };

  const numberFrom = function (row, names) {
    for (let i = 0; i < names.length; i++) {
      const value = row && row[names[i]];
      if (value !== undefined && value !== null && value !== '') return Number(value) || 0;
    }
    return 0;
  };

  const rowSumMovement = function (row) {
    return numberFrom(row, ['sumInsuredMovement', 'sumMovement', 'sumInsured', 'sa']);
  };

  // Keep the same insured-sum rule as frmDistribucionReaseguro: only rows
  // explicitly marked as "isCoverage = Si" are included in reinsurance sums.
  function configuredCoverageCode(coverage) {
    if (coverage && typeof coverage === 'object') {
      const direct = coverage.coverageCode || coverage.code || coverage.coverageId;
      const directCode = String(direct === undefined || direct === null ? '' : direct);
      if (directCode && (coverageReinsuranceConfig[directCode]
        || ((policy && policy.Coverages) || []).some(function (item) { return String(item.code) === directCode; }))) {
        return directCode;
      }
      const coverName = up(coverage.cover || coverage.name || coverage.description);
      const policyCoverage = ((policy && policy.Coverages) || []).find(function (item) {
        return up(item.name || item.description || item.commercialName) === coverName;
      });
      return policyCoverage ? String(policyCoverage.code) : directCode;
    }
    return String(coverage || '');
  }

  // RepoCession puede devolver la cobertura como `code`, mientras que los
  // snapshots y las filas de simulacion usan `coverageCode`. Ambos son el
  // mismo identificador y deben compararse igual para conservar la suma de
  // cada cobertura y linea (incluido FAC).
  function cessionCoverageCode(cession) {
    return String(cession && (
      cession.coverageCode !== undefined && cession.coverageCode !== null
        ? cession.coverageCode
        : (cession.code !== undefined && cession.code !== null
          ? cession.code
          : cession.coverageId)
    ) || '').trim();
  }

  function reinsuranceCoverageSum(coverage, amount) {
    const config = coverageReinsuranceConfig[configuredCoverageCode(coverage)];
    return config && config.isCoverage ? Number(amount || 0) : 0;
  }

  function getBaseCoverageRows(group, row) {
    // Todas las lineas complementarias deben partir del mismo estado final de
    // la cobertura. Buscar por linea producia bases distintas entre CP y FAC.
    return (baseCessions || []).filter(function (cession) {
      return String(cession.contractId) === String(group.contractId)
        && cessionCoverageCode(cession) === String(row.coverageCode || row.code || '').trim();
    });
  }

  function participantCoverageCode(group, participant) {
    const direct = participant && (participant.coverageCode || participant.coverageId || participant.coverage);
    if (direct !== undefined && direct !== null && direct !== '') return String(direct);
    const cession = (baseCessions || []).find(function (item) {
      return String(item.id) === String(participant && participant.cessionId);
    });
    return cession ? cessionCoverageCode(cession) : '';
  }

  function finalCoveragePremium(group, row) {
    // CP, FAC y demas lineas de Cession repiten la prima bruta de la misma
    // cobertura. La cotizacion final es la unica base que no duplica prima.
    if (row && row.finalPremium !== undefined && row.finalPremium !== null) {
      return money(row.finalPremium);
    }
    const base = getBaseCoverageRows(group, row);
    const persisted = base.length ? numberFrom(base[0], ['premium']) : 0;
    return money(persisted + numberFrom(row, ['premiumMovement']));
  }

  function finalCoverageSum(group, row) {
    if (row && row.finalSum !== undefined && row.finalSum !== null) {
      return money(reinsuranceCoverageSum(row, row.finalSum));
    }
    const coverageCode = configuredCoverageCode(row);
    const finalCoverage = (Array.isArray(calc && calc.finalCoverages) ? calc.finalCoverages : []).find(function (coverage) {
      return configuredCoverageCode(coverage) === coverageCode;
    }) || ((policy && policy.Coverages) || []).find(function (coverage) {
      return configuredCoverageCode(coverage) === coverageCode;
    });
    if (finalCoverage) {
      const amount = finalCoverage.limit !== undefined && finalCoverage.limit !== null
        ? finalCoverage.limit
        : finalCoverage.sumInsured;
      return money(reinsuranceCoverageSum(finalCoverage, amount));
    }
    const base = getBaseCoverageRows(group, row);
    // Las lineas CP, FAC, etc. comparten la misma suma de cobertura. Como
    // respaldo se toma una sola cesion, nunca la suma de todas las lineas.
    const persisted = base.length ? numberFrom(base[0], ['sumInsured']) : 0;
    return money(reinsuranceCoverageSum(row, persisted || rowSumMovement(row)));
  }

  function finalCoverageGrossSum(group, row) {
    // `finalCoverageSum` es la suma que participa en el reparto contractual
    // y correctamente devuelve cero para coberturas dependientes. Cession,
    // en cambio, conserva en `sumInsured` la suma bruta de cada cobertura,
    // aunque esa cobertura no participe en la capacidad del contrato.
    const coverageCode = configuredCoverageCode(row);
    const finalCoverage = (Array.isArray(calc && calc.finalCoverages) ? calc.finalCoverages : []).find(function (coverage) {
      return configuredCoverageCode(coverage) === coverageCode;
    }) || ((policy && policy.Coverages) || []).find(function (coverage) {
      return configuredCoverageCode(coverage) === coverageCode;
    });
    if (finalCoverage) {
      const amount = finalCoverage.limit !== undefined && finalCoverage.limit !== null
        ? finalCoverage.limit
        : finalCoverage.sumInsured;
      if (amount !== undefined && amount !== null) return money(amount);
    }
    if (row && row.finalSum !== undefined && row.finalSum !== null) {
      return money(row.finalSum);
    }
    const base = getBaseCoverageRows(group, row);
    const persisted = base.length ? numberFrom(base[0], ['sumInsured']) : 0;
    return money(persisted || rowSumMovement(row));
  }

  function recalculateReinsuranceTotals(group) {
    const rows = group.rows || [];
    const totals = Object.assign({}, group.totals || {});
    // `movement` y `sumMovement` representan la variacion devuelta por el
    // comando. No deben reconstruirse desde los montos de cobertura al guardar,
    // porque esos montos pueden representar el total de la cobertura.
    if (totals.movement === undefined) {
      totals.movement = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['premiumMovement']); }, 0));
    }
    totals.cedant = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['premiumCedant']); }, 0));
    totals.re = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['premiumRe']); }, 0));
    totals.commission = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['commission', 'comissionCedant']); }, 0));
    totals.tax = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['tax']); }, 0));
    if (totals.sumMovement === undefined) {
      // Este endoso modifica vigencia, no suma asegurada.
      totals.sumMovement = 0;
    }
    totals.sumCedant = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['sumInsuredCedant']); }, 0));
    totals.sumRe = money(rows.reduce(function (sum, row) { return sum + numberFrom(row, ['sumInsuredRe']); }, 0));
    totals.participantPremium = money(getLineParticipants(group).reduce(function (sum, row) { return sum + numberFrom(row, ['premium']); }, 0));
    group.totals = totals;
    return group;
  }

  function ensureSimGroup(next, groupKey) {
    const existing = (next.contracts || []).find(function (item) {
      return String(item.contractId) + '-' + String(item.lineId) === groupKey;
    });
    if (existing) return existing;
    const separator = groupKey.indexOf('-');
    const contractId = separator >= 0 ? groupKey.slice(0, separator) : groupKey;
    const lineId = separator >= 0 ? groupKey.slice(separator + 1) : '';
    const group = {
      contractId: contractId,
      lineId: lineId,
      rows: (calc && calc.rows || []).map(function (row) {
        return {
          coverageCode: row.code,
          cover: row.name || row.cover || row.code,
          premiumMovement: numberFrom(row, ['variation', 'premiumMovement']),
          proratedMovement: numberFrom(row, ['prorated']),
          sumInsuredMovement: numberFrom(row, ['sumInsuredMovement', 'sumInsured', 'sa']),
          premiumCedant: 0,
          premiumRe: 0,
          sumInsuredCedant: 0,
          sumInsuredRe: 0,
          commission: 0,
          tax: 0,
          proportionCed: 0,
          proportionRe: 0
        };
      }),
      participants: [],
      contractParticipants: [],
      totals: { distributionPercentageCed: 0, distributionPercentageRe: 0 }
    };
    recalculateReinsuranceTotals(group);
    next.contracts = next.contracts || [];
    next.contracts.push(group);
    return group;
  }

  function distributeContractValue(groupKey, field, value) {
    if (!sim) return;
    const target = Number(value || 0);
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      let group = (next.contracts || []).find(function (item) {
        return String(item.contractId) + '-' + String(item.lineId) === groupKey;
      });
      if (!group) group = ensureSimGroup(next, groupKey);
      const rows = group.rows || [];
      const sourceField = field === 'premiumCedant' || field === 'premiumRe'
        ? 'premiumMovement'
        : (field === 'sumInsuredCedant' || field === 'sumInsuredRe' ? 'sumInsuredMovement' : field);
      const weights = rows.map(function (row) {
        return field === 'sumInsuredCedant' || field === 'sumInsuredRe'
          ? Math.abs(rowSumMovement(row))
          : Math.abs(numberFrom(row, [sourceField]));
      });
      const weightTotal = weights.reduce(function (sum, item) { return sum + item; }, 0);
      let assigned = 0;
      rows.forEach(function (row, index) {
        const amount = index === rows.length - 1
          ? money(target - assigned)
          : money(weightTotal ? target * weights[index] / weightTotal : 0);
        row[field] = amount;
        assigned = money(assigned + amount);
      });
      recalculateReinsuranceTotals(group);
      return next;
    });
  }

  function setManualContractAmount(groupKey, field, value) {
    if (!sim) return;
    setReinsurersReady(false);
    setReaDetailTab('distribution');
    const amount = money(value);
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      let group = (next.contracts || []).find(function (item) {
        return String(item.contractId) + '-' + String(item.lineId) === groupKey;
      });
      if (!group) group = ensureSimGroup(next, groupKey);
      group.totals = Object.assign({}, group.totals || {}, { ['manual' + field]: amount });
      return next;
    });
  }

  function getGroupCurrentAmount(group, field) {
    const names = Array.isArray(field) ? field : [field];
    const current = (group.rows || []).reduce(function (sum, row) { return sum + numberFrom(row, names); }, 0);
    const persisted = (baseCessions || []).filter(function (row) {
      return String(row.contractId) === String(group.contractId) && String(row.lineId) === String(group.lineId);
    }).reduce(function (sum, row) { return sum + numberFrom(row, names); }, 0);
    return money(current + persisted);
  }

  function getContractTotal(group, field, fallback) {
    const summary = (contractRows || []).find(function (row) {
      return String(row.contractId) === String(group.contractId);
    });
    if (!summary) return fallback;
    return Number(summary[field] || 0);
  }

  function validateDistributionBeforeSave() {
    const errors = [];
    if (!calc || !sim || !Array.isArray(sim.contracts)) {
      return [t('La distribución de reaseguro todavía no está cargada.')];
    }
    (contractRows || []).forEach(function (contract) {
      const rows = getDistributionRows(contract);
      const totalPercentage = rows.reduce(function (sum, row) {
        return sum + (row.isCoinsurance ? 0 : Number(row.percentage || 0));
      }, 0);
      const totalSum = rows.reduce(function (sum, row) { return sum + Number(row.sum || 0); }, 0);
      const totalPremium = rows.reduce(function (sum, row) { return sum + Number(row.premium || 0); }, 0);
      const retentionPremium = rows.reduce(function (sum, row) {
        return sum + (row.isRetention ? Number(row.premium || 0) : 0);
      }, 0);
      const cededPremium = rows.reduce(function (sum, row) {
        return sum + (row.canViewReinsurers || row.isCoinsurance ? Number(row.premium || 0) : 0);
      }, 0);
      if (!percentageCloseTo100(totalPercentage)) {
        errors.push(t('Contrato') + ' ' + contract.contractId + ': ' + t('la distribución debe sumar 100%.'));
      }
      if (!closeEnough(totalSum, contract.distributionSum)) {
        errors.push(t('Contrato') + ' ' + contract.contractId + ': ' + t('la suma distribuida no coincide con la suma del contrato.') + ' ' + fmt(totalSum) + ' / ' + fmt(contract.distributionSum));
      }
      if (!closeEnough(totalPremium, contract.movement)) {
        errors.push(t('Contrato') + ' ' + contract.contractId + ': ' + t('la prima distribuida no coincide con la prima del contrato.') + ' ' + fmt(totalPremium) + ' / ' + fmt(contract.movement));
      }
      if (!closeEnough(retentionPremium + cededPremium, contract.movement)) {
        errors.push(t('Contrato') + ' ' + contract.contractId + ': ' + t('la prima retenida más la prima cedida no coincide con la prima total.'));
      }
    });
    const expectedPremium = money(Number(calc.billing && calc.billing.premium ? calc.billing.premium.after : 0)
      - Number(calc.billing && calc.billing.premium ? calc.billing.premium.before : 0));
    if (!closeEnough(numberFrom(sim, ['movement']), expectedPremium)) {
      errors.push(t('El movimiento distribuido no coincide con el movimiento del endoso.') + ' ' + fmt(numberFrom(sim, ['movement'])) + ' / ' + fmt(expectedPremium));
    }
    return errors;
  }

  function logReinsurancePersistedState(contracts, stage, coinsuranceOverride) {
    if (typeof console === 'undefined' || !console.log) return;
    const rows = [];
    const participants = [];
    const sourceAmount = function (primary, fallback) {
      return primary === null || primary === undefined || primary === '' ? fallback : primary;
    };
    const sourceCoinsurance = coinsuranceOverride || coinsuranceCessions || [];
    const finalBase = finalCoinsuranceBase();
    const finalCoinsuranceRate = function (field) {
      const totals = sourceCoinsurance.reduce(function (result, cession) {
        result.premium += coinsuranceNumber(sourceAmount(cession.premiumCeded, cession.premium));
        result.value += coinsuranceNumber(cession[field]);
        return result;
      }, { premium: 0, value: 0 });
      return totals.premium ? totals.value / totals.premium : 0;
    };
    const commissionRate = finalCoinsuranceRate('commission');
    const taxRate = finalCoinsuranceRate('tax');
    const coinsurance = sourceCoinsurance.map(function (cession) {
      const percentage = placementPercentage(cession.percentage);
      const premiumCeded = money(finalBase.premium * percentage / 100);
      const sumInsuredCeded = money(finalBase.sum * percentage / 100);
      return {
        id: Number(cession.id || 0),
        contactId: Number(cession.contactId || 0),
        percentage: percentage,
        // La base es la prima/suma final del endoso, no la fotografia anterior.
        sumInsured: money(finalBase.sum),
        premium: money(finalBase.premium),
        sumInsuredCeded: sumInsuredCeded,
        premiumCeded: premiumCeded,
        commission: money(premiumCeded * commissionRate),
        tax: money(premiumCeded * taxRate)
      };
    });
    const contractSummaries = [];
    (contracts || []).forEach(function (group) {
      const contractRows = [];
      (group.rows || []).forEach(function (row) {
        const detail = {
          contractId: group.contractId,
          lineId: group.lineId,
          coverageCode: row.coverageCode,
          capacity: row.contractCapacityAllocation === true,
          premiumMovement: money(row.premiumMovement),
          sumMovement: money(row.sumInsuredMovement),
          finalGrossPremium: row.remove === true ? 0 : money(finalCoveragePremium(group, row)),
          finalGrossSum: row.remove === true ? 0 : money(finalCoverageGrossSum(group, row)),
          remove: row.remove === true,
          premiumCedant: money(row.premiumCedant),
          premiumRe: money(row.premiumRe),
          sumCedant: money(row.sumInsuredCedant),
          sumRe: money(row.sumInsuredRe),
          commission: money(row.commission),
          tax: money(row.tax),
          pctCedant: row.proportionCed,
          pctRe: row.proportionRe
        };
        rows.push(detail);
        contractRows.push(detail);
      });
      const contractParticipants = [];
      (group.participants || []).forEach(function (participant) {
        const detail = {
          contractId: group.contractId,
          lineId: group.lineId,
          coverageCode: participantCoverageCode(group, participant),
          contactId: participant.contactId,
          split: participant.split,
          premium: money(participant.premium),
          sumInsured: money(participant.sumInsured),
          commission: money(participant.commission),
          tax: money(participant.tax)
        };
        participants.push(detail);
        contractParticipants.push(detail);
      });
      contractSummaries.push({
        contractId: group.contractId,
        lineId: group.lineId,
        totals: group.totals || {},
        distribution: contractRows,
        participants: contractParticipants
      });
    });
    // Payload unico y copiable para validar el estado que la vista calcula
    // antes de persistirlo, incluyendo coaseguro, coberturas y aceptantes.
    const diagnosticPayload = {
      stage: stage,
      policyId: policyId,
      coinsurancePercentage: coinsurance.reduce(function (sum, row) {
        return sum + coinsuranceNumber(row.percentage);
      }, 0),
      coinsuranceBase: {
        sumInsured: money(finalBase.sum),
        premium: money(finalBase.premium),
        commissionRate: commissionRate,
        taxRate: taxRate
      },
      coinsurance: coinsurance,
      contracts: contractSummaries,
      distribution: rows,
      participants: participants,
      rowCount: rows.length,
      participantCount: participants.length
    };
    console.log('[ChangeCoverageSuretyEndorsement] reinsurance-persisted-state', diagnosticPayload);
    if (console.table) console.table(rows);
    if (coinsurance.length && console.table) console.table(coinsurance);
    if (participants.length && console.table) console.table(participants);
  }

  function guardarDistribucionMemoria() {
    if (!sim) return;
    setReinsuranceConfirmed(false);
    const distributionErrors = validateDistributionBeforeSave();
    if (distributionErrors.length) {
      const validationMessage = distributionErrors.join(' ');
      setError(validationMessage);
      A.message.error(validationMessage);
      return;
    }
    setError(null);
    setReinsurersReady(false);
    setReaDetailTab('distribution');
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      const allocate = function (group, rows, field, target, weight) {
        const weights = rows.map(function (row) { return Math.abs(weight(group, row)); });
        const totalWeight = weights.reduce(function (sum, value) { return sum + value; }, 0);
        let assigned = 0;
        rows.forEach(function (row, index) {
          const amount = index === rows.length - 1
            ? money(target - assigned)
            : money(totalWeight ? target * weights[index] / totalWeight : 0);
          row[field] = amount;
          assigned = money(assigned + amount);
        });
      };
      (next.contracts || []).forEach(function (group) {
        const rows = group.rows || [];
        // Las filas de capacidad ya vienen cerradas por cobertura desde la
        // simulacion. Solo las filas normales pueden ser editadas/repartidas
        // por la grilla de contrato.
        const editableRows = rows.filter(function (row) { return !row.contractCapacityAllocation; });
        const totals = group.totals || {};
        if (totals.distributionPercentageCed !== undefined) {
          const percentageCed = placementProportion(Math.max(0, Math.min(100, Number(totals.distributionPercentageCed) || 0)));
          editableRows.forEach(function (row) {
            row.proportionCed = percentageCed;
            const finalPremium = finalCoverageDistributionPremium(group, row);
            const finalSum = finalCoverageDistributionSum(group, row);
            row.premiumCedant = money(finalPremium * percentageCed);
            row.sumInsuredCedant = money(finalSum * percentageCed);
          });
        }
        if (totals.distributionPercentageRe !== undefined) {
          const percentageRe = placementProportion(Math.max(0, Math.min(100, Number(totals.distributionPercentageRe) || 0)));
          editableRows.forEach(function (row) {
            row.proportionRe = percentageRe;
            const finalPremium = finalCoverageDistributionPremium(group, row);
            const finalSum = finalCoverageDistributionSum(group, row);
            row.premiumRe = money(finalPremium * percentageRe);
            row.sumInsuredRe = money(finalSum * percentageRe);
          });
        }
        if (totals.manualRetentionSum !== undefined) allocate(group, editableRows, 'sumInsuredCedant', Number(totals.manualRetentionSum) || 0, finalCoverageSum);
        if (totals.manualRetentionPremium !== undefined) allocate(group, editableRows, 'premiumCedant', Number(totals.manualRetentionPremium) || 0, finalCoveragePremium);
        if (totals.manualCededSum !== undefined) allocate(group, editableRows, 'sumInsuredRe', Number(totals.manualCededSum) || 0, finalCoverageSum);
        if (totals.manualCededPremium !== undefined) allocate(group, editableRows, 'premiumRe', Number(totals.manualCededPremium) || 0, finalCoveragePremium);
        if (totals.commissionPercentage !== undefined) {
          const rate = (Number(totals.commissionPercentage) || 0) / 100;
          editableRows.forEach(function (row) { row.commission = money(numberFrom(row, ['premiumRe']) * rate); });
        }
        if (totals.taxPercentage !== undefined) {
          const rate = (Number(totals.taxPercentage) || 0) / 100;
          editableRows.forEach(function (row) { row.tax = money(numberFrom(row, ['premiumRe']) * rate); });
        }
        if (totals.manualCommission !== undefined) allocate(group, editableRows, 'commission', Number(totals.manualCommission) || 0, function (item, row) { return numberFrom(row, ['premiumRe']); });
        if (totals.manualTax !== undefined) allocate(group, editableRows, 'tax', Number(totals.manualTax) || 0, function (item, row) { return numberFrom(row, ['premiumRe']); });

        recalculateReinsuranceTotals(group);
        const participants = group.participants || [];
        participants.forEach(function (participant) {
          const row = rows.find(function (item) {
            return String(item.coverageCode) === participantCoverageCode(group, participant);
          });
          const split = (Number(participant.split) || 0) / 100;
          participant.sumInsured = money(numberFrom(row || group.totals, row ? ['sumInsuredRe'] : ['sumRe']) * split);
          participant.premium = money(numberFrom(row || group.totals, row ? ['premiumRe'] : ['re']) * split);
          participant.commission = money(numberFrom(row || group.totals, row ? ['commission'] : ['commission']) * split);
          participant.tax = money(numberFrom(row || group.totals, row ? ['tax'] : ['tax']) * split);
        });
        // Ajusta automaticamente el ultimo centavo por cobertura para que la
        // suma de aceptantes coincida exactamente con la linea cedida.
        redistributeParticipantRounding(group);
        delete totals.manualRetentionSum;
        delete totals.manualRetentionPremium;
        delete totals.manualCededSum;
        delete totals.manualCededPremium;
        delete totals.manualCommission;
        delete totals.manualTax;
      });
      const byCoverage = {};
      (next.contracts || []).forEach(function (group) {
        (group.rows || []).forEach(function (row) {
          // No reconciliar filas de capacidad: sus importes ya vienen
          // distribuidos por cobertura y deben persistirse sin reconstruirlos.
          if (row.contractCapacityAllocation) return;
          const code = String(row.coverageCode);
          if (!byCoverage[code]) byCoverage[code] = { rows: [], expectedPremium: finalCoverageDistributionPremium(group, row), expectedSum: finalCoverageDistributionSum(group, row) };
          byCoverage[code].rows.push({ group: group, row: row });
        });
      });
      Object.keys(byCoverage).forEach(function (code) {
        const item = byCoverage[code];
        let assignedPremium = 0;
        let assignedSum = 0;
        item.rows.forEach(function (pair) {
          const totals = pair.group.totals || {};
          const retentionPercentage = totals.distributionPercentageCed !== undefined
            ? Math.max(0, Math.min(100, Number(totals.distributionPercentageCed) || 0))
            : Math.max(0, numberFrom(pair.row, ['proportionCed']) * 100);
          const cededPercentage = totals.distributionPercentageRe !== undefined
            ? Math.max(0, Math.min(100, Number(totals.distributionPercentageRe) || 0))
            : Math.max(0, numberFrom(pair.row, ['proportionRe']) * 100);
          const previousCededPremium = numberFrom(pair.row, ['premiumRe']);
          const commissionRate = previousCededPremium
            ? numberFrom(pair.row, ['commission', 'comissionCedant']) / previousCededPremium
            : 0;
          const taxRate = previousCededPremium ? numberFrom(pair.row, ['tax']) / previousCededPremium : 0;

          pair.row.proportionCed = placementProportion(retentionPercentage);
          pair.row.proportionRe = placementProportion(cededPercentage);
          pair.row.premiumCedant = money(item.expectedPremium * retentionPercentage / 100);
          pair.row.premiumRe = money(item.expectedPremium * cededPercentage / 100);
          pair.row.sumInsuredCedant = money(item.expectedSum * retentionPercentage / 100);
          pair.row.sumInsuredRe = money(item.expectedSum * cededPercentage / 100);
          pair.row.commission = money(pair.row.premiumRe * commissionRate);
          pair.row.tax = money(pair.row.premiumRe * taxRate);
          assignedPremium = money(assignedPremium + pair.row.premiumCedant + pair.row.premiumRe);
          assignedSum = money(assignedSum + pair.row.sumInsuredCedant + pair.row.sumInsuredRe);
        });

        // El redondeo se aplica solo como diferencia residual sobre una linea
        // participante. Nunca se traslada el total del contrato a una cobertura.
        const last = item.rows.slice().reverse().find(function (pair) {
          return numberFrom(pair.row, ['proportionRe']) > 0 || numberFrom(pair.row, ['proportionCed']) > 0;
        });
        if (!last) return;
        const premiumField = numberFrom(last.row, ['proportionRe']) > 0 ? 'premiumRe' : 'premiumCedant';
        const sumFieldName = numberFrom(last.row, ['proportionRe']) > 0 ? 'sumInsuredRe' : 'sumInsuredCedant';
        last.row[premiumField] = money(Number(last.row[premiumField] || 0) + item.expectedPremium - assignedPremium);
        last.row[sumFieldName] = money(Number(last.row[sumFieldName] || 0) + item.expectedSum - assignedSum);
      });
      (next.contracts || []).forEach(function (group) {
        recalculateReinsuranceTotals(group);
        (group.participants || []).forEach(function (participant) {
          const row = (group.rows || []).find(function (item) {
            return String(item.coverageCode) === participantCoverageCode(group, participant);
          });
          const split = (Number(participant.split) || 0) / 100;
          participant.sumInsured = money(numberFrom(row || group.totals, row ? ['sumInsuredRe'] : ['sumRe']) * split);
          participant.premium = money(numberFrom(row || group.totals, row ? ['premiumRe'] : ['re']) * split);
          participant.commission = money(numberFrom(row || group.totals, row ? ['commission'] : ['commission']) * split);
          participant.tax = money(numberFrom(row || group.totals, row ? ['tax'] : ['tax']) * split);
        });
        redistributeParticipantRounding(group);
      });
      logReinsurancePersistedState(next.contracts, 'AFTER_MEMORY_SAVE');
      return next;
    });
    A.message.success(t('La distribución cuadra y fue aplicada correctamente.'));
  }

  function editContractPercentage(groupKey, field, value) {
    if (!sim) return;
    setReinsurersReady(false);
    setReaDetailTab('distribution');
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      let group = (next.contracts || []).find(function (item) {
        return String(item.contractId) + '-' + String(item.lineId) === groupKey;
      });
      if (!group) group = ensureSimGroup(next, groupKey);
      const distributionPercentageField = field === 'proportionCed'
        ? 'distributionPercentageCed'
        : 'distributionPercentageRe';
      const percentageValue = placementPercentage(Math.max(0, Math.min(100, Number(value || 0))));
      const totalsBefore = group.totals || {};
      const baseCedPremium = getGroupCurrentAmount(group, 'premiumRe');
      const baseRetPremium = getGroupCurrentAmount(group, 'premiumCedant');
      const currentCedPremium = totalsBefore.manualCededPremium !== undefined ? Number(totalsBefore.manualCededPremium) : baseCedPremium;
      // El encabezado muestra el movimiento (cero en este endoso), pero al
      // ajustar un porcentaje debemos conservar la suma final de cada cesion.
      const totalSum = money((group.rows || []).reduce(function (sum, row) {
        return sum + finalCoverageDistributionSum(group, row);
      }, 0));
      const totalPremium = money(getContractTotal(group, 'movement', baseCedPremium + baseRetPremium + numberFrom(totalsBefore, ['movement'])) * reinsuranceBaseFactor());
      group.totals = Object.assign({}, group.totals || {}, { [distributionPercentageField]: percentageValue });
      if (field === 'proportionCed') {
        // Al cambiar el porcentaje, el monto vuelve a ser calculado a partir
        // del total final. No conservar un monto manual de una edicion previa.
        delete group.totals.manualRetentionSum;
        delete group.totals.manualRetentionPremium;
        // Solo se reemplaza el lado editado; el porcentaje del otro lado debe conservarse.
        group.totals.manualRetentionSum = money(totalSum * percentageValue / 100);
        group.totals.manualRetentionPremium = money(totalPremium * percentageValue / 100);
      } else {
        delete group.totals.manualCededSum;
        delete group.totals.manualCededPremium;
        group.totals.manualCededSum = money(totalSum * percentageValue / 100);
        group.totals.manualCededPremium = money(totalPremium * percentageValue / 100);
      }
      // La retencion no maneja comision ni impuesto. Esos valores solo se
      // recalculan cuando se modifica el porcentaje cedido.
      if (field === 'proportionRe') {
        const visibleCededPremium = group.totals.manualCededPremium !== undefined
          ? Number(group.totals.manualCededPremium)
          : currentCedPremium;
        const commissionPercentage = group.totals.commissionPercentage !== undefined
          ? Number(group.totals.commissionPercentage)
          : (currentCedPremium ? Number((getGroupCurrentAmount(group, ['commission', 'comissionCedant']) / currentCedPremium * 100).toFixed(4)) : 0);
        const taxPercentage = group.totals.taxPercentage !== undefined
          ? Number(group.totals.taxPercentage)
          : (currentCedPremium ? Number((getGroupCurrentAmount(group, 'tax') / currentCedPremium * 100).toFixed(4)) : 0);
        group.totals.commissionPercentage = commissionPercentage;
        group.totals.taxPercentage = taxPercentage;
        group.totals.manualCommission = money(visibleCededPremium * commissionPercentage / 100);
        group.totals.manualTax = money(visibleCededPremium * taxPercentage / 100);
      }
      return next;
    });
  }

  function editContractRate(groupKey, field, value) {
    if (!sim) return;
    setReinsurersReady(false);
    setReaDetailTab('distribution');
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      let group = (next.contracts || []).find(function (item) {
        return String(item.contractId) + '-' + String(item.lineId) === groupKey;
      });
      if (!group) group = ensureSimGroup(next, groupKey);
      const percentageField = field === 'commission' ? 'commissionPercentage' : 'taxPercentage';
      const percentageValue = Math.max(0, Math.min(100, Number(value || 0)));
      const cededPremium = group.totals.manualCededPremium !== undefined
        ? Number(group.totals.manualCededPremium)
        : getGroupCurrentAmount(group, 'premiumRe');
      group.totals = Object.assign({}, group.totals || {}, { [percentageField]: percentageValue });
      group.totals.manualCommission = field === 'commission'
        ? money(cededPremium * percentageValue / 100)
        : group.totals.manualCommission;
      group.totals.manualTax = field === 'tax'
        ? money(cededPremium * percentageValue / 100)
        : group.totals.manualTax;
      return next;
    });
  }

  function contractPercentage(group, field) {
    const rows = group.rows || [];
    const base = rows.reduce(function (sum, row) { return sum + Math.abs(numberFrom(row, ['premiumMovement'])); }, 0);
    if (!base) return 0;
    const amountField = field === 'proportionCed' ? 'premiumCedant' : 'premiumRe';
    return placementPercentage(rows.reduce(function (sum, row) { return sum + Math.abs(numberFrom(row, [amountField])); }, 0) / base * 100);
  }

  function roundedSyntheticPercentages(rows) {
    const eligible = (rows || []).filter(function (row) { return !row.isCoinsurance; });
    const totalSum = eligible.reduce(function (sum, row) { return sum + Math.abs(Number(row.sum || 0)); }, 0);
    const totalPremium = eligible.reduce(function (sum, row) { return sum + Math.abs(Number(row.premium || 0)); }, 0);
    const raw = eligible.map(function (row) {
      if (totalSum > 0) return Math.abs(Number(row.sum || 0)) / totalSum * 100;
      if (totalPremium > 0) return Math.abs(Number(row.premium || 0)) / totalPremium * 100;
      return Number(row.percentage || 0);
    });
    const result = {};
    if (!eligible.length) return result;

    const apply = function (values) {
      eligible.forEach(function (row, index) {
        row.percentage = values[index];
        result[row.key] = values[index];
      });
      return result;
    };

    // Regla común con LoadingEndorsementManager: si existe FAC, la colocación
    // es una proporción real y debe conservarse tal como viene de la póliza.
    // El redondeo por tolerancia solo aplica cuando no hay FAC; así no se
    // altera una colocación facultativa que requiera precision adicional.
    const hasFacultativeLine = (rows || []).some(function (row) {
      const line = txt(row.contractLabel || row.lineId || '').toUpperCase();
      const active = Math.abs(Number(row.percentage || 0)) > 0.000000001
        || Math.abs(Number(row.sum || 0)) > 0.005
        || Math.abs(Number(row.premium || 0)) > 0.005;
      return active && (line === 'FAC' || line.indexOf('FACULT') >= 0);
    });
    if (hasFacultativeLine) {
      return apply(eligible.map(function (row) { return Number(row.percentage || 0); }));
    }

    for (let decimals = 2; decimals <= 10; decimals += 1) {
      const rounded = raw.map(function (value) { return Number(value.toFixed(decimals)); });
      const total = rounded.reduce(function (sum, value) { return sum + value; }, 0);
      // A residual of up to one hundredth of a percentage point can produce
      // only a cent-level monetary difference after applying the split.
      const residual = Number((100 - total).toFixed(decimals));
      if (Math.abs(residual) > 0.01) continue;
      const lastIndex = rounded.length - 1;
      rounded[lastIndex] = Number((rounded[lastIndex] + residual).toFixed(decimals));
      if (Math.abs(rounded.reduce(function (sum, value) { return sum + value; }, 0) - 100) > 0.000001) continue;
      const changesWithinTolerance = rounded.every(function (value, index) {
        const row = eligible[index];
        const calculatedSum = money(totalSum * value / 100);
        const calculatedPremium = money(totalPremium * value / 100);
        return Math.abs(calculatedSum - money(Number(row.sum || 0))) <= 0.01
          && Math.abs(calculatedPremium - money(Number(row.premium || 0))) <= 0.01;
      });
      if (!changesWithinTolerance) continue;
      return apply(rounded);
    }

    return apply(raw);
  }

  function formatSyntheticPercentage(value) {
    const numeric = Number(value || 0);
    if (!Number.isFinite(numeric)) return '0.00';
    const roundedToCents = Number(numeric.toFixed(2));
    if (Math.abs(numeric - roundedToCents) < 0.00001) return roundedToCents.toFixed(2);
    for (let decimals = 2; decimals <= 10; decimals += 1) {
      if (Number(numeric.toFixed(decimals)) === numeric) return numeric.toFixed(decimals);
    }
    return numeric.toFixed(10);
  }

  // GLOB-1201: sin FAC solo se corrige ruido de coma flotante cercano a 2
  // decimales; con FAC se conserva la precision original del reaseguro.
  function normalizeRatePercentage(value, hasFacultativeLine, premium, amount) {
    const numeric = Number(value || 0);
    if (!Number.isFinite(numeric) || hasFacultativeLine) return numeric;
    const basePremium = Number(premium);
    const expectedAmount = Number(amount);
    for (let decimals = 2; decimals <= 10; decimals += 1) {
      const rounded = Number(numeric.toFixed(decimals));
      if (!Number.isFinite(basePremium) || !Number.isFinite(expectedAmount)
        || Math.abs(money(basePremium * rounded / 100) - money(expectedAmount)) <= 0.01) {
        return rounded;
      }
    }
    return numeric;
  }

  function renderContractEditor(group, groupKey) {
    const totals = group.totals || {};
    const sumCedant = totals.sumCedant !== undefined
      ? totals.sumCedant
      : (group.rows || []).reduce(function (sum, row) { return sum + numberFrom(row, ['sumInsuredCedant']); }, 0);
    const sumRe = totals.sumRe !== undefined
      ? totals.sumRe
      : (group.rows || []).reduce(function (sum, row) { return sum + numberFrom(row, ['sumInsuredRe']); }, 0);
    return (
      <div className="axx-rea-editor">
        <span className="axx-rea-editor-label">{t('Editar contrato')}</span>
        <label>{t('Pct. Retencion')}<InputNumber size="small" min={0} max={100} value={contractPercentage(group, 'proportionCed')} onChange={function (v) { editContractPercentage(groupKey, 'proportionCed', v); }} /></label>
        <label>{t('Suma retencion')}<InputNumber size="small" value={sumCedant} onChange={function (v) { distributeContractValue(groupKey, 'sumInsuredCedant', v); }} /></label>
        <label>{t('Prima retencion')}<InputNumber size="small" value={totals.cedant || 0} onChange={function (v) { distributeContractValue(groupKey, 'premiumCedant', v); }} /></label>
        <label>{t('Pct. Cedido')}<InputNumber size="small" min={0} max={100} value={contractPercentage(group, 'proportionRe')} onChange={function (v) { editContractPercentage(groupKey, 'proportionRe', v); }} /></label>
        <label>{t('Suma cedida')}<InputNumber size="small" value={sumRe} onChange={function (v) { distributeContractValue(groupKey, 'sumInsuredRe', v); }} /></label>
        <label>{t('Prima cedida')}<InputNumber size="small" value={totals.re || 0} onChange={function (v) { distributeContractValue(groupKey, 'premiumRe', v); }} /></label>
        <label>{t('Comision')}<InputNumber size="small" value={totals.commission || 0} onChange={function (v) { distributeContractValue(groupKey, 'commission', v); }} /></label>
        <label>{t('Impuesto')}<InputNumber size="small" value={totals.tax || 0} onChange={function (v) { distributeContractValue(groupKey, 'tax', v); }} /></label>
      </div>
    );
  }

  function closeEnough(left, right) {
    // Comparar enteros en centavos evita que 0.01 se convierta en
    // 0.010000000009 por la representacion binaria de JavaScript.
    return Math.abs(Math.round(Number(left || 0) * 100) - Math.round(Number(right || 0) * 100)) <= 1;
  }

  function percentageCloseTo100(value) {
    // Evita rechazar combinaciones validas por la precision binaria de JavaScript.
    return Math.abs(Number(value || 0) - 100) <= 0.000100001;
  }

  function sumField(rows, names) {
    return money((rows || []).reduce(function (total, row) {
      return total + numberFrom(row, names);
    }, 0));
  }

  function validateReinsuranceDistribution() {
    const errors = [];
    if (!calc || !sim || !Array.isArray(sim.contracts)) {
      errors.push(t('La distribución de reaseguro todavía no está cargada.'));
      return { ok: false, errors: errors };
    }

    const expectedPremium = money(Number(calc.billing && calc.billing.premium ? calc.billing.premium.after : 0)
      - Number(calc.billing && calc.billing.premium ? calc.billing.premium.before : 0));
    const distributedPremium = numberFrom(sim, ['movement']);
    if (!closeEnough(expectedPremium, distributedPremium)) {
      errors.push(t('La prima distribuida no coincide con la prima del endoso.') + ' ' + fmt(distributedPremium) + ' / ' + fmt(expectedPremium));
    }

    const coverageDistribution = {};
    (sim.contracts || []).forEach(function (group) {
      const groupName = t('Contrato') + ' ' + group.contractId + ' ' + t('linea') + ' ' + group.lineId;
      const rows = group.rows || [];
      const placementRows = rows.filter(function (row) {
        return Math.abs(finalCoveragePremium(group, row)) > 0.01 || Math.abs(finalCoverageSum(group, row)) > 0.01;
      });

      placementRows.forEach(function (row) {
        const code = String(row.coverageCode);
        const negativeFields = [
          numberFrom(row, ['premiumCedant']),
          numberFrom(row, ['premiumRe']),
          numberFrom(row, ['sumInsuredCedant']),
          numberFrom(row, ['sumInsuredRe'])
        ];
        if (negativeFields.some(function (value) { return value < -0.01; })) {
          errors.push(groupName + ': ' + t('la cobertura') + ' ' + code + ' ' + t('tiene importes negativos en su distribución.'));
        }
        if (!coverageDistribution[code]) {
          // La validacion de la distribucion por cobertura debe usar la suma
          // bruta de cada cobertura. `finalCoverageSum` solo representa la
          // suma que participa en la capacidad contractual y devuelve cero
          // para dependientes como 312/314, aunque su cesion conserva la
          // suma asegurada propia de la cobertura.
          const expectedCoverageSum = finalCoverageGrossSum(group, row);
          coverageDistribution[code] = {
            premium: 0,
            sum: 0,
            placement: 0,
            expectedPremium: finalCoveragePremium(group, row),
            expectedSum: expectedCoverageSum,
            coinsurancePremium: money(finalCoveragePremium(group, row) * coinsurancePercentage() / 100),
            coinsuranceSum: money(expectedCoverageSum * coinsurancePercentage() / 100)
          };
        }
        const totals = group.totals || {};
        const retention = totals.distributionPercentageCed !== undefined
          ? Number(totals.distributionPercentageCed) / 100
          : numberFrom(row, ['proportionCed']);
        const ceded = totals.distributionPercentageRe !== undefined
          ? Number(totals.distributionPercentageRe) / 100
          : numberFrom(row, ['proportionRe']);
        coverageDistribution[code].placement += retention + ceded;
        coverageDistribution[code].premium += numberFrom(row, ['premiumCedant']) + numberFrom(row, ['premiumRe']);
        coverageDistribution[code].sum += numberFrom(row, ['sumInsuredCedant']) + numberFrom(row, ['sumInsuredRe']);
      });

      const cededPremium = sumField(rows, ['premiumRe']);
      const cededSum = sumField(rows, ['sumInsuredRe']);
      const participants = getLineParticipants(group);
      if (cededPremium > 0.01 || cededSum > 0.01) {
        if (!participants.length) {
          errors.push(groupName + ': ' + t('un contrato cedido debe tener aceptantes distribuidos al 100%.'));
        } else {
          const split = sumField(participants, ['split']);
          if (Math.abs(split - 100) > 0.01) {
            errors.push(groupName + ': ' + t('los aceptantes de la linea') + ' ' + t('deben sumar 100%.'));
          }

          if (!closeEnough(sumField(participants, ['sumInsured']), cededSum)) {
            errors.push(groupName + ': ' + t('la suma de aceptantes no coincide con la suma cedida.'));
          }
          if (!closeEnough(sumField(participants, ['premium']), cededPremium)) {
            errors.push(groupName + ': ' + t('la prima de aceptantes no coincide con la prima cedida.'));
          }
          if (!closeEnough(sumField(participants, ['commission']), sumField(rows, ['commission']))) {
            errors.push(groupName + ': ' + t('la comision de aceptantes no coincide con la linea.'));
          }
          if (!closeEnough(sumField(participants, ['tax']), sumField(rows, ['tax']))) {
            errors.push(groupName + ': ' + t('el impuesto de aceptantes no coincide con la linea.'));
          }
        }
      }
    });

    // RET, Cuota Parte, FAC y las demas lineas son partes complementarias.
    // La colocacion del 100% se valida acumulada por cobertura, no por linea.
    Object.keys(coverageDistribution).forEach(function (code) {
      const item = coverageDistribution[code];
      if (!percentageCloseTo100(item.placement * 100)) {
        errors.push(t('La colocacion de la cobertura') + ' ' + code + ' ' + t('debe sumar 100%.'));
      }
      if (!closeEnough(item.premium + item.coinsurancePremium, item.expectedPremium)) {
        errors.push(t('La prima distribuida más coaseguro de la cobertura') + ' ' + code + ' ' + t('no coincide con el total emitido.')
          + ' ' + fmt(item.premium + item.coinsurancePremium) + ' / ' + fmt(item.expectedPremium));
      }
      if (!closeEnough(item.sum + item.coinsuranceSum, item.expectedSum)) {
        errors.push(t('La suma distribuida más coaseguro de la cobertura') + ' ' + code + ' ' + t('no coincide con el total emitido.')
          + ' ' + fmt(item.sum + item.coinsuranceSum) + ' / ' + fmt(item.expectedSum));
      }
    });

    // Cierre por contrato: el reaseguro usa el remanente y la fila de
    // coaseguro completa la diferencia hasta el total emitido.
    (contractRows || []).forEach(function (contract) {
      const rows = getDistributionRows(contract);
      const distributedSum = rows.reduce(function (sum, row) { return sum + Number(row.sum || 0); }, 0);
      const distributedPremium = rows.reduce(function (sum, row) { return sum + Number(row.premium || 0); }, 0);
      if (!closeEnough(distributedSum, contract.distributionSum)) {
        errors.push(t('La suma de la distribución más coaseguro del contrato') + ' ' + contract.contractId
          + ' ' + t('no coincide con el total emitido.') + ' ' + fmt(distributedSum) + ' / ' + fmt(contract.distributionSum));
      }
      if (!closeEnough(distributedPremium, contract.movement)) {
        errors.push(t('La prima de la distribución más coaseguro del contrato') + ' ' + contract.contractId
          + ' ' + t('no coincide con el total emitido.') + ' ' + fmt(distributedPremium) + ' / ' + fmt(contract.movement));
      }
    });

    return { ok: errors.length === 0, errors: errors };
  }

  function readPolicyId() {
    const href = String(window.location.href || '').replace('#/', '');
    const m = /[?&]policyId=(\d+)/.exec(href);
    if (m) return Number(m[1]);
    if (context && context.policyId) return Number(context.policyId);
    return 0;
  }

  // ------------------------------------------------------------- carga inicial
  function loadPolicy(id) {
    if (!id) { return; }
    setLoading(true);
    setError(null);
    // Igual que ProceedOrderEndorsement, la vista debe cargar los recargos y
    // descuentos vigentes para conservarlos al enviar el nuevo snapshot.
    exe('RepoLifePolicy', { operation: 'GET', filter: 'id=' + id, include: ['Coverages', 'Coverages.Loadings', 'Product'], size: 1 })
      .then(function (r) {
        if (!r || !r.ok || !r.outData || !r.outData.length) {
          setLoading(false); setError(t('No se encontro la poliza') + ' ' + id); return null;
        }
        const p = r.outData[0];
        return Promise.all([
          exe('GetFullTable', { table: 'cfgCoberturaProductoReaFianza' }),
          exe('RepoCurrency', { operation: 'GET', filter: "code='" + txt(p.currency).replace(/'/g, "''") + "'", size: 1 }),
          exe('RepoCession', { operation: 'GET', filter: 'lifePolicyId=' + id + ' AND overwritten=0', size: 0 }),
          exe('RepoCoCession', { operation: 'GET', filter: 'lifePolicyId=' + id + ' AND parentCoCession IS NULL AND overwritten=0', include: ['Contact'], size: 0 })
            .catch(function () { return { outData: [] }; }),
          exe('LoadEntities', {
            entity: 'Contact',
            fields: 'id, name, middlename, surname1, surname2, isPerson',
            filter: "exists (select 1 from contactRole r where r.contactId = contact.id and r.role = 'REI')"
          }).catch(function () { return { outData: [] }; }),
          exe('LoadEntities', {
            entity: 'Contact',
            fields: 'id, name, middlename, surname1, surname2, isPerson',
            filter: "exists (select 1 from contactRole r where r.contactId = contact.id and r.role = 'RIN')"
          }).catch(function () { return { outData: [] }; }),
          exe('LoadEntities', {
            entity: 'Contact',
            fields: 'id, name, middlename, surname1, surname2, isPerson',
            filter: "exists (select 1 from contactRole r where r.contactId = contact.id and r.role = 'COI')"
          }).catch(function () { return { outData: [] }; })
        ]).then(function (responses) {
          const tr = responses[0];
          const currencyResponse = responses[1];
          const currency = currencyResponse && currencyResponse.outData && currencyResponse.outData[0];
          setBaseCessions((responses[2] && responses[2].outData) || []);
          setCoinsuranceCessions((responses[3] && responses[3].outData) || []);
          const brokerRows = (responses[4] && responses[4].outData) || [];
          setReinsuranceBrokers(brokerRows.map(function (item) {
            const name = item.isPerson
              ? [item.name, item.middlename || item.middleName, item.surname1, item.surname2].filter(Boolean).join(' ').trim()
              : String(item.surname2 || item.name || '').trim();
            return { id: Number(item.id), name: name };
          }).filter(function (item) { return item.id > 0 && item.name; }));
          const reinsurerRows = (responses[5] && responses[5].outData) || [];
          setReinsuranceContacts(reinsurerRows.map(function (item) {
            const name = item.isPerson
              ? [item.name, item.middlename || item.middleName, item.surname1, item.surname2].filter(Boolean).join(' ').trim()
              : String(item.surname2 || item.name || '').trim();
            return { id: Number(item.id), name: name };
          }).filter(function (item) { return item.id > 0 && item.name; }));
          const coinsurerRows = (responses[6] && responses[6].outData) || [];
          setCoinsuranceContacts(coinsurerRows.map(function (item) {
            const name = item.isPerson
              ? [item.name, item.middlename || item.middleName, item.surname1, item.surname2].filter(Boolean).join(' ').trim()
              : String(item.surname2 || item.name || '').trim();
            return { id: Number(item.id), name: name };
          }).filter(function (item) { return item.id > 0 && item.name; }));
          setPolicy(Object.assign({}, p, { Currency: currency || p.Currency }));
          setLoading(false);
          let rows = (tr && tr.outData) || [];
          if (typeof rows === 'string') rows = JSON.parse(rows);
          const cfg = {};
          for (let i = 1; i < rows.length; i++) {
            if (txt(rows[i][1]) !== txt(p.productCode)) continue;
            cfg[txt(rows[i][3])] = {
              principal: txt(rows[i][7]),
              parent: txt(rows[i][8]),
              isCoverage: up(rows[i][5]) === 'SI'
            };
          }
          setCoverageReinsuranceConfig(cfg);
          const list = [];
          const covs = p.Coverages || [];
          const isTechnicalCar = txt(p.lob) === '96' && up(p.productCode) === 'CAR';
          for (let i = 0; i < covs.length; i++) {
            const c = txt(covs[i].code);
            const row = cfg[c];
            // principal del producto (coberturaPrincipal = -1) y mantenimiento 313 cuando esta contratada
            // Para ramo 96 / producto CAR tambien se permite el cambio de
            // vigencia de las coberturas A (20) y D (23), sin quitar las
            // coberturas que ya eran elegibles para fianzas.
            if ((isTechnicalCar && (c === '20' || c === '23')) || c === '313' || (row && row.principal === '-1')) {
              list.push({ code: c, name: covs[i].name, end: covs[i].end, start: covs[i].start, premium: covs[i].premium });
            }
          }
          setEligible(list);
          setInstallmentSetup({ count: null, frequency: null });
          setInstallmentDraft({ count: null, frequency: null });
          setPayPlanPreview([]); setPayPlanInfo(null); setPayPlanBase(null); setInstallmentError(null);
          if (list.length) {
            setCovCode(list[0].code);
            if (list[0].end) {
              setNewEnd(moment(day10(list[0].end), 'YYYY-MM-DD', true));
            } else {
              setNewEnd(null);
            }
          }
          return null;
        });
      })
      .catch(function (e) { setLoading(false); setError(String(e)); });
  }

  async function loadPayPlanSnapshot(id) {
    const response = await exe('RepoPayPlan', {
      operation: 'GET',
      filter: 'lifePolicyId=' + Number(id) + ' AND cancellationDate IS NULL',
      include: ['PayPlanDetail'],
      size: 0
    });
    if (!response || !response.ok) {
      throw new Error((response && response.msg) || t('No se pudo consultar el plan de pagos actual'));
    }
    return Array.isArray(response.outData) ? response.outData : [];
  }

  // MSN-000184: el movimiento se reparte entre las cuotas pendientes y el saldo sin cuotas pendientes
  // sigue el calendario de la poliza; lo calcula el comando con la configuracion de la poliza.
  // MSN-000027: installmentPlan = { count, frequency } elegido en la pestana de cuotas; sin cantidad la cadena aplica el
  // pago unico de las cuotas propias (cfgEndosoCuotasIndependientes). Las demas polizas lo ignoran.
  async function distributePolicyPayPlan(oldPayPlan, difference, effectiveDate, lifePolicyId, endDate, installmentPlan) {
    const response = await exe('ExeChain', {
      chain: 'cmdEndorsementPayPlanByPolicy',
      context: JSON.stringify({
        mode: 'DISTRIBUTE',
        policyId: Number(lifePolicyId),
        effectiveDate: effectiveDate,
        difference: Number(difference || 0),
        payPlan: Array.isArray(oldPayPlan) ? oldPayPlan : [],
        endorsement: 'ChangeCoverageSuretyEndorsement',
        endDate: endDate || null,
        installmentCount: installmentPlan && installmentPlan.count ? Number(installmentPlan.count) : null,
        installmentFrequency: installmentPlan && installmentPlan.count && installmentPlan.frequency ? Number(installmentPlan.frequency) : null
      })
    });
    let data = response && response.outData;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (parseError) { data = null; }
    }
    if (Array.isArray(data) && data.length === 1) data = data[0];
    if (!response || response.ok === false || !data || data.ok === false || !Array.isArray(data.plan)) {
      throw new Error((data && data.msg) || (response && response.msg) || t('No se pudo calcular el plan de pagos de la poliza'));
    }
    return data;
  }

  function payPlanNoon(value) {
    const date = day10(value);
    return date ? date + 'T12:00:00' : '';
  }

  // Filas de la grilla de cuotas: el plan vigente con su importe actual y las cuotas nuevas del endoso.
  function buildPayPlanPreview(oldPayPlan, newPayPlan) {
    const oldAmountsById = {};
    oldPayPlan.forEach(function (item) {
      oldAmountsById[String(item.id)] = money(item.minimum !== undefined ? item.minimum : item.expected);
    });
    return newPayPlan.map(function (item, index) {
      const amount = money(item.minimum !== undefined ? item.minimum : item.expected);
      const currentAmount = Number(item.id || 0) ? oldAmountsById[String(item.id)] : 0;
      return {
        key: String(item.id || 'new') + '-' + index,
        number: item.numberInYear || index + 1,
        currentAmount: currentAmount,
        amount: amount,
        difference: money(amount - Number(currentAmount || 0)),
        paid: item.payed !== undefined ? item.payed : item.paid,
        dueDate: item.dueDate || item.normalDueDate,
        isNew: !Number(item.id || 0)
      };
    });
  }

  // MSN-000027: frecuencias que acepta cmdEndorsementPayPlanByPolicy para las cuotas propias del endoso.
  const installmentFrequencies = [
    { value: 1, label: t('Mensual') },
    { value: 2, label: t('Bimestral') },
    { value: 3, label: t('Trimestral') },
    { value: 6, label: t('Semestral') },
    { value: 12, label: t('Anual') }
  ];

  function frequencyLabel(frequency) {
    const option = installmentFrequencies.find(function (item) { return item.value === Number(frequency); });
    return option ? option.label : String(frequency || '') + ' ' + t('meses');
  }

  // Cuantas cuotas caben en la vigencia del endoso con esa frecuencia (lo calcula la cadena en cada respuesta).
  function installmentMaximum(frequency) {
    const limits = (payPlanInfo && payPlanInfo.maxInstallments) || {};
    const maximum = Number(limits[String(frequency)]);
    return Number.isFinite(maximum) && maximum > 0 ? maximum : 1;
  }

  function installmentProblem(draft) {
    if (!payPlanInfo) return null;
    const count = Number(draft && draft.count);
    const frequency = Number(draft && draft.frequency);
    if (!Number.isInteger(count) || count < 1) return t('Indique una cantidad de cuotas entera mayor que cero.');
    if (!installmentFrequencies.some(function (item) { return item.value === frequency; })) return t('Seleccione la frecuencia de las cuotas.');
    const maximum = installmentMaximum(frequency);
    if (count > maximum) {
      return t('Las cuotas deben vencer dentro de la vigencia del endoso') + ' (' + day10(payPlanInfo.validity.start) + ' - '
        + day10(payPlanInfo.validity.end) + '): ' + t('con frecuencia') + ' ' + frequencyLabel(frequency).toLowerCase() + ' '
        + t('caben como máximo') + ' ' + maximum + ' ' + t('cuota(s).');
    }
    return null;
  }

  // Guarda la respuesta INDEPENDENT de la cadena; el plan aplicado es el que se ejecuta.
  function applyPayPlanInfo(distribution, installmentPlan) {
    if (!distribution || !distribution.independent) { setPayPlanInfo(null); return; }
    const count = Number(distribution.installmentCount || 1);
    const frequency = Number(distribution.installmentFrequency || 1);
    setPayPlanInfo({ count: count, frequency: frequency, validity: distribution.validity || {}, maxInstallments: distribution.maxInstallments || {} });
    setInstallmentSetup(installmentPlan && installmentPlan.count ? { count: count, frequency: frequency } : { count: null, frequency: null });
    setInstallmentDraft({ count: count, frequency: frequency });
  }

  // MSN-000027: vista previa de cuotas despues de cada calculo: el plan vigente mas las cuotas del movimiento, como se
  // enviaran al ejecutar (misma cadena, misma fecha efectiva y la nueva fecha fin como fin de la vigencia del endoso).
  // Si el plan aplicado ya no cabe en la vigencia de este calculo se vuelve al pago unico y se avisa.
  async function prepararCuotas(calculation, calculationVersion) {
    setInstallmentLoading(true);
    try {
      const oldPayPlan = await loadPayPlanSnapshot(policyId);
      if (calculationVersion === requestVersion.calculation) {
        const oldTotal = oldPayPlan.reduce(function (total, item) {
          return total + Number(item && (item.minimum !== undefined ? item.minimum : item.expected) || 0);
        }, 0);
        const newTotal = calculation && calculation.billing && calculation.billing.total
          ? Number(calculation.billing.total.after || 0)
          : oldTotal;
        const base = {
          oldPayPlan: oldPayPlan,
          difference: newTotal - oldTotal,
          effectiveDate: payPlanNoon(calculation.effectiveDate || (policy && (policy.activeDate || policy.start))),
          endDate: payPlanNoon(calculation.rows && calculation.rows[0] && calculation.rows[0].newEnd)
        };
        let installmentPlan = installmentSetup;
        let installmentNotice = null;
        let distribution = null;
        try {
          distribution = await distributePolicyPayPlan(base.oldPayPlan, base.difference, base.effectiveDate, policyId, base.endDate, installmentPlan);
        } catch (planError) {
          if (!installmentPlan || !installmentPlan.count) throw planError;
          installmentNotice = String(planError && planError.message ? planError.message : planError);
          installmentPlan = { count: null, frequency: null };
          distribution = await distributePolicyPayPlan(base.oldPayPlan, base.difference, base.effectiveDate, policyId, base.endDate, installmentPlan);
        }
        if (calculationVersion === requestVersion.calculation) {
          setPayPlanPreview(buildPayPlanPreview(base.oldPayPlan, distribution.plan));
          setPayPlanBase(base);
          applyPayPlanInfo(distribution, installmentPlan);
          setInstallmentError(installmentNotice
            ? t('El plan de cuotas elegido no cabe en este cálculo; se volvió al pago único') + ': ' + installmentNotice
            : null);
        }
      }
    } catch (e) {
      if (calculationVersion === requestVersion.calculation) {
        setInstallmentError(t('No se pudo preparar la vista previa de cuotas') + ': ' + String(e && e.message ? e.message : e));
      }
    }
    setInstallmentLoading(false);
  }

  // Recalcula solo las cuotas con la cantidad y la frecuencia elegidas, sobre el plan y el importe del ultimo calculo.
  async function aplicarCuotas(draft) {
    const problem = installmentProblem(draft);
    if (problem) { setInstallmentError(problem); return; }
    if (!payPlanBase || installmentLoading) return;
    const version = requestVersion.calculation;
    const installmentPlan = { count: Number(draft.count), frequency: Number(draft.frequency) };
    setInstallmentLoading(true);
    setInstallmentError(null);
    try {
      const distribution = await distributePolicyPayPlan(payPlanBase.oldPayPlan, payPlanBase.difference, payPlanBase.effectiveDate, policyId, payPlanBase.endDate, installmentPlan);
      if (version === requestVersion.calculation) {
        setPayPlanPreview(buildPayPlanPreview(payPlanBase.oldPayPlan, distribution.plan));
        applyPayPlanInfo(distribution, installmentPlan);
      }
    } catch (e) {
      if (version === requestVersion.calculation) setInstallmentError(String(e && e.message ? e.message : e));
    }
    setInstallmentLoading(false);
  }

  // Abierta desde el menu no llega ?policyId=: se busca por numero o por codigo de poliza.
  function buscar() {
    const v = txt(buscarPoliza);
    if (!v) { setError(t('Indique el numero o el codigo de la poliza')); return; }
    invalidate(); setPolicy(null); setEligible([]); setCovCode(null); setNewEnd(null);
    if (/^[0-9]+$/.test(v)) { setPolicyId(Number(v)); loadPolicy(Number(v)); return; }
    setLoading(true); setError(null);
    exe('RepoLifePolicy', { operation: 'GET', filter: "code='" + v.replace(/'/g, "''") + "'", size: 1 })
      .then(function (r) {
        setLoading(false);
        if (!r || !r.ok || !r.outData || !r.outData.length) { setError(t('No se encontro la poliza') + ' ' + v); return; }
        setPolicyId(r.outData[0].id);
        loadPolicy(r.outData[0].id);
      })
      .catch(function (e) { setLoading(false); setError(String(e)); });
  }

  function retornarAPoliza() {
    if (!policyId) return;
    window.location.hash = '#/lifepolicy/' + policyId;
  }

  useEffect(function () {
    const id = readPolicyId();
    setPolicyId(id);
    loadPolicy(id);
  }, []);

  // el alto de la grilla se mide en cada render: .ant-table-pagination no existe hasta que hay filas
  useEffect(function () {
    const root = document.querySelector('.axx299');
    if (!root) return;
    const body = root.querySelector('.ant-table-body');
    if (!body) return;
    const disponible = window.innerHeight - body.getBoundingClientRect().top - 90;
    if (disponible > 120 && Math.abs(disponible - altoGrilla) > 4) setAltoGrilla(Math.round(disponible));
  });

  const selected = (function () {
    for (let i = 0; i < eligible.length; i++) { if (eligible[i].code === covCode) return eligible[i]; }
    return null;
  })();
  const selectedPolicyCoverage = (policy && Array.isArray(policy.Coverages)
    ? policy.Coverages.find(function (coverage) { return txt(coverage.code) === txt(covCode); })
    : null) || selected;

  // la distribucion en memoria se invalida en cuanto cambia el calculo o la poliza
  function invalidate() {
    setCalc(null); setSim(null); setResult(null); setKey(null); setSplits([]);
    setPayPlanPreview([]); setPayPlanInfo(null); setPayPlanBase(null); setInstallmentError(null);
    setReinsurersReady(false); setReinsuranceConfirmed(false); setSelectedReinsuranceLineKey(null); setReaDetailTab('distribution');
  }

  // Los aceptantes se editan sobre la simulacion actual, sin volver a cargar datos obsoletos.
  function editarSplit(cessionId, contactId, value, targetGroupKey) {
    if (!sim) return;
    setReinsuranceConfirmed(false);
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      (next.contracts || []).forEach(function (group) {
        const groupKey = String(group.contractId) + '-' + String(group.lineId);
        if (targetGroupKey && groupKey !== targetGroupKey) return;
        const participants = group.participants || [];
        const brokerId = participants.length ? participants[0].brokerId : null;
        const matches = participants.filter(function (item) {
          return String(item.contactId) === String(contactId)
            && String(item.brokerId || '') === String(brokerId || '');
        });
        if (!matches.length) {
          const source = (group.contractParticipants || []).find(function (item) {
            return String(item.contactId) === String(contactId);
          });
          if (!source) return;
          (group.rows || []).forEach(function (row) {
            group.participants = group.participants || [];
            group.participants.push(Object.assign({}, source, {
              cessionId: row.basedOnCessionId || cessionId,
              coverageCode: row.coverageCode,
              lineId: group.lineId,
              split: Number(value || 0)
            }));
          });
        } else {
          matches.forEach(function (participant) { participant.split = Number(value || 0); });
        }
        (group.participants || []).filter(function (item) {
          return String(item.contactId) === String(contactId)
            && String(item.brokerId || '') === String(brokerId || '');
        }).forEach(function (participant) {
          const row = (group.rows || []).find(function (item) {
            return String(item.coverageCode) === participantCoverageCode(group, participant);
          });
          const split = (Number(participant.split) || 0) / 100;
          participant.sumInsured = money((row ? numberFrom(row, ['sumInsuredRe']) : numberFrom(group.totals, ['sumRe'])) * split);
          participant.premium = money((row ? numberFrom(row, ['premiumRe']) : numberFrom(group.totals, ['re'])) * split);
          participant.commission = money((row ? numberFrom(row, ['commission']) : numberFrom(group.totals, ['commission'])) * split);
          participant.tax = money((row ? numberFrom(row, ['tax']) : numberFrom(group.totals, ['tax'])) * split);
        });
      });
      return next;
    });
  }

  function editarAceptanteCampo(row, field, value) {
    if (!sim) return;
    setReinsuranceConfirmed(false);
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      (next.contracts || []).forEach(function (group) {
        const groupKey = String(group.contractId) + '-' + String(group.lineId);
        if (row._groupKey && groupKey !== row._groupKey) return;
        const matches = (group.participants || []).filter(function (item) {
          return String(item.contactId) === String(row.contactId)
            && String(item.brokerId || '') === String(row.brokerId || '');
        });
        if (field === 'contactId' || field === 'brokerId') {
          matches.forEach(function (participant) {
            participant[field] = value;
            if (field === 'contactId') {
              participant.contactName = contactNameById(value, reinsuranceContacts, participant.contactName);
              participant.name = participant.contactName || participant.name;
            } else {
              participant.brokerName = contactNameById(value, reinsuranceBrokers, participant.brokerName);
            }
          });
          return;
        }
        const target = Number(value || 0);
        const weights = matches.map(function (participant) { return Math.abs(numberFrom(participant, [field])); });
        const totalWeight = weights.reduce(function (sum, item) { return sum + item; }, 0);
        let assigned = 0;
        matches.forEach(function (participant, index) {
          const amount = index === matches.length - 1
            ? money(target - assigned)
            : money(totalWeight ? target * weights[index] / totalWeight : target / (matches.length || 1));
          participant[field] = amount;
          assigned = money(assigned + amount);
        });
      });
      return next;
    });
  }

  function eliminarAceptante(row) {
    if (!sim) return;
    setReinsuranceConfirmed(false);
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      (next.contracts || []).forEach(function (group) {
        const groupKey = String(group.contractId) + '-' + String(group.lineId);
        if (row._groupKey && groupKey !== row._groupKey) return;
        group.participants = (group.participants || []).filter(function (item) {
          return !(String(item.contactId) === String(row.contactId)
            && String(item.brokerId || '') === String(row.brokerId || ''));
        });
      });
      return next;
    });
  }

  function agregarAceptante(group) {
    if (!sim) return;
    setReinsuranceConfirmed(false);
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      const target = (next.contracts || []).find(function (item) {
        return String(item.contractId) + '-' + String(item.lineId)
          === String(group.contractId) + '-' + String(group.lineId);
      });
      if (!target) return next;
      target.participants = target.participants || [];
      (target.rows || []).forEach(function (row, index) {
        target.participants.push({
          id: 'new-' + Date.now() + '-' + index,
          cessionId: row.basedOnCessionId || 0,
          coverageCode: row.coverageCode || null,
          lineId: target.lineId,
          contactId: null,
          brokerId: null,
          split: 0,
          sumInsured: 0,
          premium: 0,
          commission: 0,
          tax: 0
        });
      });
      return next;
    });
  }

  function guardarAceptantesMemoria() {
    setReinsuranceConfirmed(false);
    const validation = validateReinsuranceDistribution();
    if (!validation.ok) {
      const message = validation.errors.join(' ');
      setError(message);
      A.message.error(message);
      return;
    }
    setSim(function (current) {
      const next = JSON.parse(JSON.stringify(current));
      (next.contracts || []).forEach(function (group) {
        syncParticipantContactNames(group);
        redistributeParticipantRounding(group);
      });
      return next;
    });
    setError(null);
    A.message.success(t('La distribución de aceptantes cuadra y fue guardada correctamente.'));
  }

  function redistributeParticipantRounding(group) {
    const fields = [
      { participant: 'sumInsured', line: 'sumInsuredRe' },
      { participant: 'premium', line: 'premiumRe' },
      { participant: 'commission', line: 'commission' },
      { participant: 'tax', line: 'tax' }
    ];
    (group.rows || []).forEach(function (line) {
      const participants = (group.participants || []).filter(function (item) {
        return participantCoverageCode(group, item) === String(line.coverageCode);
      });
      if (!participants.length) return;
      const totalSplit = participants.reduce(function (sum, item) { return sum + Number(item.split || 0); }, 0);
      if (Math.abs(totalSplit - 100) > 0.01) return;
      fields.forEach(function (field) {
        const target = numberFrom(line, [field.line]);
        let assigned = 0;
        participants.forEach(function (participant, index) {
          const amount = index === participants.length - 1
            ? money(target - assigned)
            : money(target * (Number(participant.split || 0) / totalSplit));
          participant[field.participant] = amount;
          assigned = money(assigned + amount);
        });
      });
    });
  }

  function reconcileInitialCoverageRounding(groups) {
    const byCoverage = {};
    (groups || []).forEach(function (group) {
      (group.rows || []).forEach(function (row) {
        // Las filas de capacidad ya vienen cerradas por la simulacion. El
        // residual de centavos solo se corrige en filas normales; tocar RET,
        // CP o FAC aqui altera la capacidad calculada por cobertura.
        if (row.contractCapacityAllocation) return;
        const code = String(row.coverageCode);
        if (!byCoverage[code]) {
          byCoverage[code] = {
            expectedPremium: finalCoverageDistributionPremium(group, row),
            rows: []
          };
        }
        byCoverage[code].rows.push({ group: group, row: row });
      });
    });

    Object.keys(byCoverage).forEach(function (code) {
      const item = byCoverage[code];
      const last = item.rows.slice().reverse().find(function (pair) {
        return numberFrom(pair.row, ['proportionRe']) > 0 || numberFrom(pair.row, ['proportionCed']) > 0;
      });
      if (!last) return;

      const assignedPremium = money(item.rows.reduce(function (sum, pair) {
        return sum + numberFrom(pair.row, ['premiumCedant']) + numberFrom(pair.row, ['premiumRe']);
      }, 0));
      const premiumField = numberFrom(last.row, ['proportionRe']) > 0 ? 'premiumRe' : 'premiumCedant';

      // Al cargar la simulacion cada linea se redondea por separado. El
      // residual de prima se asigna a la ultima linea participante para que
      // la prima de la cobertura cierre exactamente contra su total final.
      // La suma no se reconcilia aqui: CP y FAC tienen distribuciones
      // independientes y su suma debe conservarse por linea.
      last.row[premiumField] = money(numberFrom(last.row, [premiumField]) + item.expectedPremium - assignedPremium);
    });

    (groups || []).forEach(function (group) {
      recalculateReinsuranceTotals(group);
      redistributeParticipantRounding(group);
    });
  }

  function contactNameById(id, catalog, fallback) {
    const contact = (catalog || []).find(function (item) {
      return String(item.id) === String(id);
    });
    return contact && contact.name ? contact.name : (fallback || contactDirectory[String(id)] || '');
  }

  function syncParticipantContactNames(group) {
    (group.participants || []).forEach(function (participant) {
      if (participant.brokerId) {
        participant.brokerName = contactNameById(participant.brokerId, reinsuranceBrokers, participant.brokerName);
      }
      if (participant.contactId) {
        participant.contactName = contactNameById(participant.contactId, reinsuranceContacts, participant.contactName || participant.name);
        participant.name = participant.contactName || participant.name;
      }
    });
  }

  function getLineParticipants(group) {
    const grouped = {};
    (group.participants || []).forEach(function (participant) {
      const participantKey = String(participant.contactId || '') + '|' + String(participant.brokerId || '');
      if (!grouped[participantKey]) {
        grouped[participantKey] = Object.assign({}, participant, {
          _groupKey: String(group.contractId) + '-' + String(group.lineId),
          split: Number(participant.split || 0),
          sumInsured: 0,
          premium: 0,
          commission: 0,
          tax: 0
        });
      }
    });
    Object.keys(grouped).forEach(function (participantKey) {
      const participant = grouped[participantKey];
      // La fila agrupada debe representar el movimiento real de sus
      // aceptantes. No usar los totales generales de la linea, porque pueden
      // corresponder al estado final y mezclarlo con una variacion negativa.
      const sourceParticipants = (group.participants || []).filter(function (item) {
        return String(item.contactId || '') + '|' + String(item.brokerId || '') === participantKey;
      });
      participant.sumInsured = money(sourceParticipants.reduce(function (sum, item) {
        return sum + numberFrom(item, ['sumInsured']);
      }, 0));
      participant.premium = money(sourceParticipants.reduce(function (sum, item) {
        return sum + numberFrom(item, ['premium']);
      }, 0));
      participant.commission = money(sourceParticipants.reduce(function (sum, item) {
        return sum + numberFrom(item, ['commission']);
      }, 0));
      participant.tax = money(sourceParticipants.reduce(function (sum, item) {
        return sum + numberFrom(item, ['tax']);
      }, 0));
      const brokerCatalog = group.brokers && group.brokers.length
        ? group.brokers
        : (group.reinsuranceBrokers && group.reinsuranceBrokers.length ? group.reinsuranceBrokers : reinsuranceBrokers);
      participant.brokerOptions = (brokerCatalog || []).map(function (item) {
        return { value: item.id || item.value, label: contactDirectory[String(item.id || item.value)] || item.nombre || item.name || item.label || String(item.id || item.value) };
      });
      participant.reinsurerOptions = (reinsuranceContacts || []).map(function (item) {
        return { value: item.id, label: item.name };
      });
      (group.participants || []).forEach(function (item) {
        if (item.contactId && !participant.reinsurerOptions.some(function (option) { return String(option.value) === String(item.contactId); })) {
          participant.reinsurerOptions.push({
            value: item.contactId,
            label: contactDirectory[String(item.contactId)] || item.name || item.contactName || String(item.contactId)
          });
        }
        if (item.brokerId && !participant.brokerOptions.some(function (option) { return String(option.value) === String(item.brokerId); })) {
          participant.brokerOptions.push({
            value: item.brokerId,
            label: contactDirectory[String(item.brokerId)] || item.brokerName || String(item.brokerId)
          });
        }
      });
      if (participant.brokerId && !participant.brokerOptions.some(function (item) { return String(item.value) === String(participant.brokerId); })) {
        participant.brokerOptions.push({ value: participant.brokerId, label: String(contactDirectory[String(participant.brokerId)] || participant.brokerName || participant.brokerId) });
      }
      if (participant.contactId && !participant.reinsurerOptions.some(function (item) { return String(item.value) === String(participant.contactId); })) {
        participant.reinsurerOptions.push({ value: participant.contactId, label: String(contactDirectory[String(participant.contactId)] || participant.name || participant.contactName || participant.contactId) });
      }
      participant.displayName = contactDirectory[String(participant.contactId)] || participant.name || participant.contactName || participant.contactId;
      participant.brokerDisplayName = contactDirectory[String(participant.brokerId)] || participant.brokerName || participant.brokerId;
    });
    return Object.keys(grouped).map(function (participantKey) { return grouped[participantKey]; });
  }

  function getCoverageParticipants(group, coverageCode) {
    const grouped = {};
    (group.participants || []).filter(function (participant) {
      return participantCoverageCode(group, participant) === String(coverageCode || '');
    }).forEach(function (participant) {
      const participantKey = String(participant.contactId || '') + '|' + String(participant.brokerId || '');
      if (!grouped[participantKey]) {
        grouped[participantKey] = Object.assign({}, participant, {
          _groupKey: String(group.contractId) + '-' + String(group.lineId),
          split: Number(participant.split || 0),
          sumInsured: 0,
          premium: 0,
          commission: 0,
          tax: 0
        });
      }
      grouped[participantKey].sumInsured += numberFrom(participant, ['sumInsured']);
      grouped[participantKey].premium += numberFrom(participant, ['premium']);
      grouped[participantKey].commission += numberFrom(participant, ['commission']);
      grouped[participantKey].tax += numberFrom(participant, ['tax']);
    });
    return Object.keys(grouped).map(function (participantKey) {
      const participant = grouped[participantKey];
      participant.sumInsured = money(participant.sumInsured);
      participant.premium = money(participant.premium);
      participant.commission = money(participant.commission);
      participant.tax = money(participant.tax);
      return participant;
    });
  }

  function normalizedReinsuranceLine(lineId) {
    const line = up(lineId);
    if (line === 'RET' || line.indexOf('RETEN') >= 0) return 'RETENCION';
    if (line === 'CP' || line.indexOf('CUOTA') >= 0 || line.indexOf('QUOTA') >= 0) return 'CUOTA PARTE';
    if (line === 'EX1' || line.indexOf('EXCEDENTE') >= 0) return 'EXCEDENTE 1';
    if (line === 'FAC' || line.indexOf('FACULT') >= 0) return 'FAC';
    if (line === 'FRO' || line.indexOf('FRONT') >= 0) return 'FRO';
    return line;
  }

  function hasExplicitRetentionLine(group, groups) {
    if (normalizedReinsuranceLine(group && group.lineId) !== 'CUOTA PARTE') return false;
    const hasSimulationRetention = (groups || []).some(function (candidate) {
      return candidate !== group
        && String(candidate.contractId) === String(group.contractId)
        && normalizedReinsuranceLine(candidate.lineId) === 'RETENCION';
    });
    if (hasSimulationRetention) return true;
    // Algunas simulaciones reutilizan CP para pintar la retencion y no
    // devuelven la linea RET. La cesion vigente sigue siendo la fuente para
    // evitar aplicar esa retencion dos veces al reconstruir el estado final.
    return (baseCessions || []).some(function (cession) {
      return String(cession.contractId) === String(group.contractId)
        && normalizedReinsuranceLine(cession.lineId) === 'RETENCION';
    });
  }

  function isRetentionOwner(group, groups) {
    const line = normalizedReinsuranceLine(group && group.lineId);
    if (line === 'RETENCION') return true;
    if (hasExplicitRetentionLine(group, groups)) return false;
    // Sin una linea RET, Cuota Parte representa la retencion. Las lineas
    // complementarias (FAC, EX, etc.) no pueden volver a aplicarla.
    if (line === 'CUOTA PARTE') return true;
    const sameContract = (groups || []).filter(function (candidate) {
      return String(candidate.contractId) === String(group.contractId);
    });
    const hasQuotaShare = sameContract.some(function (candidate) {
      return normalizedReinsuranceLine(candidate.lineId) === 'CUOTA PARTE';
    });
    return !hasQuotaShare && sameContract[0] === group;
  }

  function initialContractPercentages(group, groups) {
    const retentionOwner = isRetentionOwner(group, groups);
    const rows = (baseCessions || []).filter(function (row) {
      return String(row.contractId) === String(group.contractId)
        && String(row.lineId) === String(group.lineId);
    });
    const toPercentage = function (value) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return null;
      return Math.abs(numeric) <= 1 ? numeric * 100 : numeric;
    };
    const sourceCed = rows.map(function (row) { return toPercentage(row.proportionCed); })
      .find(function (value) { return value !== null; });
    const sourceRe = rows.map(function (row) { return toPercentage(row.proportionRe); })
      .find(function (value) { return value !== null; });
    const hasSourceCed = sourceCed !== null && sourceCed !== undefined;
    const hasSourceRe = sourceRe !== null && sourceRe !== undefined;
    if (hasSourceCed || hasSourceRe) {
      const ced = !hasSourceCed ? Math.max(0, 100 - sourceRe) : sourceCed;
      const re = !hasSourceRe ? Math.max(0, 100 - ced) : sourceRe;
      // A policy can have RET as its own line. In that case, retaining the
      // same proportion inside Cuota Parte makes the coverage add up to 105%.
      return { ced: retentionOwner ? ced : 0, re: re };
    }
    const retention = rows.reduce(function (sum, row) { return sum + numberFrom(row, ['premiumCedant']); }, 0);
    const ceded = rows.reduce(function (sum, row) { return sum + numberFrom(row, ['premiumRe']); }, 0);
    const total = retention + ceded;
    if (total > 0) {
      return {
        ced: retentionOwner ? retention / total * 100 : 0,
        re: ceded / total * 100
      };
    }
    return {
      ced: retentionOwner ? contractPercentage(group, 'proportionCed') : 0,
      re: contractPercentage(group, 'proportionRe')
    };
  }

  function hydrateFinalDistribution(group, groups) {
    const percentages = initialContractPercentages(group, groups);
    const totals = group.totals || {};
    totals.distributionPercentageCed = percentages.ced;
    totals.distributionPercentageRe = percentages.re;
    // La grilla muestra el estado final de la cesion. La variacion que la
    // compone ya incluye el recargo/descuento del endoso.
    const baseRows = (baseCessions || []).filter(function (cession) {
      return String(cession.contractId) === String(group.contractId)
        && String(cession.lineId) === String(group.lineId);
    });
    const baseCededPremium = baseRows.reduce(function (sum, cession) {
      return sum + numberFrom(cession, ['premiumRe']);
    }, 0);
    const baseCommission = baseRows.reduce(function (sum, cession) {
      return sum + numberFrom(cession, ['commission', 'comissionCedant']);
    }, 0);
    const baseTax = baseRows.reduce(function (sum, cession) {
      return sum + numberFrom(cession, ['tax']);
    }, 0);
    const commissionRate = baseCededPremium
      ? baseCommission / baseCededPremium
      : 0;
    const taxRate = baseCededPremium ? baseTax / baseCededPremium : 0;
    (group.rows || []).forEach(function (row) {
      // En fianzas, las filas marcadas por cmdSimReaChangeCoverage como
      // contractCapacityAllocation ya contienen la fotografia final de la
      // capacidad por cobertura y linea (RET/CP/FAC). Recalcularlas aqui
      // con el porcentaje global vuelve a repartir una misma cobertura y
      // puede duplicar la suma o la prima en el snapshot que se persiste.
      if (row.contractCapacityAllocation) return;
      const finalPremium = finalCoverageDistributionPremium(group, row);
      const finalSum = finalCoverageDistributionSum(group, row);
      row.proportionCed = placementProportion(percentages.ced);
      row.proportionRe = placementProportion(percentages.re);
      row.premiumCedant = money(finalPremium * percentages.ced / 100);
      row.premiumRe = money(finalPremium * percentages.re / 100);
      const persistedRows = getBaseCoverageRows(group, row).filter(function (cession) {
        return normalizedReinsuranceLine(cession.lineId) === normalizedReinsuranceLine(group.lineId);
      });
      if (persistedRows.length) {
        // La extensión conserva la colocación de suma que ya tenía la póliza.
        // Solo la prima cambia con la nueva vigencia.
        row.sumInsuredCedant = money(persistedRows.reduce(function (sum, cession) {
          return sum + numberFrom(cession, ['sumInsuredCedant']);
        }, 0));
        row.sumInsuredRe = money(persistedRows.reduce(function (sum, cession) {
          return sum + numberFrom(cession, ['sumInsuredRe']);
        }, 0));
      } else {
        row.sumInsuredCedant = money(finalSum * percentages.ced / 100);
        row.sumInsuredRe = money(finalSum * percentages.re / 100);
      }
      row.commission = money(row.premiumRe * commissionRate);
      row.tax = money(row.premiumRe * taxRate);
    });
    group.totals = totals;
    recalculateReinsuranceTotals(group);
    (group.participants || []).forEach(function (participant) {
      const row = (group.rows || []).find(function (item) {
        return String(item.coverageCode) === participantCoverageCode(group, participant);
      });
      const split = (Number(participant.split) || 0) / 100;
      participant.sumInsured = money(numberFrom(row || group.totals, row ? ['sumInsuredRe'] : ['sumRe']) * split);
      participant.premium = money(numberFrom(row || group.totals, row ? ['premiumRe'] : ['re']) * split);
      participant.commission = money(numberFrom(row || group.totals, row ? ['commission'] : ['commission']) * split);
      participant.tax = money(numberFrom(row || group.totals, row ? ['tax'] : ['tax']) * split);
    });
    return group;
  }

  // ------------------------------------------------------------- pestania 1
  function prepararNuevasCoberturas(result) {
    const adjustment = money(Number(surcharge || 0) - Number(discount || 0));
    const quote = result && result.quote;
    let coverages = [];
    try {
      coverages = JSON.parse(quote && quote.jNewCoverages ? quote.jNewCoverages : '[]');
    } catch (e) {
      throw new Error(t('El cálculo no devolvió coberturas nuevas válidas'));
    }
    if (!Array.isArray(coverages) || !coverages.length) {
      throw new Error(t('El cálculo no devolvió coberturas nuevas'));
    }

    // El cálculo puede devolver Loadings vacio aunque la poliza ya tenga
    // recargos/descuentos. No permitimos que esa respuesta borre la
    // configuracion vigente: ChangeCoverage debe enviarla como ProceedOrder.
    const currentCoverages = (policy && Array.isArray(policy.Coverages)) ? policy.Coverages : [];
    coverages = coverages.map(function (coverage) {
      const current = currentCoverages.find(function (item) {
        return txt(item && item.code) === txt(coverage && coverage.code);
      });
      const currentLoadings = current && (current.Loadings || current.loadings);
      const calculatedLoadings = coverage && (coverage.Loadings || coverage.loadings);
      if (Array.isArray(currentLoadings) && currentLoadings.length
        && (!Array.isArray(calculatedLoadings) || !calculatedLoadings.length)) {
        return Object.assign({}, coverage, {
          Loadings: JSON.parse(JSON.stringify(currentLoadings))
        });
      }
      return coverage;
    });

    const rowsByCode = {};
    (result.rows || []).forEach(function (row) { rowsByCode[txt(row.code)] = row; });
    // El recargo/descuento pertenece únicamente a la cobertura seleccionada.
    // Las demás coberturas solo cambian su vigencia.
    const adjustmentToAllocate = adjustment;
    let allocated = 0;

    coverages.forEach(function (coverage) {
      const code = txt(coverage.code);
      const selected = code === txt(covCode);
      const share = selected ? adjustmentToAllocate : 0;
      if (selected) {
        // cmdCalcChangeCoverageSurety ya incorporo el recargo/descuento en la
        // cotizacion nativa. No volver a sumarlo aqui: hacerlo sobre
        // extraPremium duplicaria el ajuste y desalinearia la prima persistida
        // frente al snapshot de reaseguro.
        coverage.basePremium = money(coverage.basePremium);
        coverage.extraPremium = money(coverage.extraPremium);
        coverage.premium = money(coverage.premium);
      }
      allocated = money(allocated + share);

      const row = rowsByCode[code];
      if (row) {
        const nativePremium = money(coverage.premium);
        // jNewCoverages es la fuente que se envia y persiste. Usamos siempre
        // su prima nativa para que la grilla, la facturacion y el snapshot
        // no puedan divergir por una variacion manual de la vista.
        const commandPremium = nativePremium;
        if (selected) coverage.premium = commandPremium;
        row.newPremium = commandPremium;
        row.adjustedPremium = commandPremium;
        row.variation = money(commandPremium - Number(row.oldPremium || 0));
      }
    });

    const finalPremium = money(coverages.reduce(function (sum, coverage) { return sum + Number(coverage.premium || 0); }, 0));
    const beforePremium = Number(result.billing && result.billing.premium ? result.billing.premium.before : 0);
    // La facturacion debe salir de la misma fuente que se persiste: la suma
    // de las primas nativas de jNewCoverages, con o sin loading.
    const billingFinalPremium = finalPremium;
    const nativeFinalPremium = Number(result.billing && result.billing.premium ? result.billing.premium.after : 0);
    const nativeFinalTax = Number(result.billing && result.billing.tax ? result.billing.tax.after : 0);
    const nativeTaxRate = nativeFinalPremium ? nativeFinalTax / nativeFinalPremium : 0;
    const finalTax = money(billingFinalPremium * nativeTaxRate);
    const finalFee = money(result.billing && result.billing.fee ? result.billing.fee.after : 0);
    const finalTotal = money(billingFinalPremium + finalTax + finalFee);
    const calculatedPremium = money(billingFinalPremium - adjustment);
    const calculatedTax = money(calculatedPremium * nativeTaxRate);
    if (result.billing && result.billing.premium) {
      result.billing.premium.calculated = calculatedPremium;
      result.billing.premium.after = billingFinalPremium;
      result.billing.tax.calculated = calculatedTax;
      result.billing.tax.after = finalTax;
      result.billing.total.calculated = money(calculatedPremium + calculatedTax + finalFee);
      result.billing.total.after = finalTotal;
      result.billing.movement.premium = money(billingFinalPremium - beforePremium);
      result.billing.movement.tax = money(finalTax - Number(result.billing.tax.before || 0));
      result.billing.movement.total = money(finalTotal - Number(result.billing.total.before || 0));
    }
    const expectedPremium = Number(result.billing && result.billing.premium ? result.billing.premium.after : 0);
    if (!closeEnough(allocated, adjustmentToAllocate) || !closeEnough(finalPremium, expectedPremium)) {
      throw new Error(t('La distribución del recargo o descuento no coincide con la prima final calculada'));
    }

    quote.jNewCoverages = JSON.stringify(coverages);
    result.finalCoverages = coverages;
    result.coverageAdjustmentApplied = adjustmentToAllocate;
    return result;
  }

  function calcular() {
    setError(null); setResult(null);
    setReinsuranceConfirmed(false);
    if (!covCode) { setError(t('Seleccione la cobertura a endosar')); return; }
    if (!newEnd) { setError(t('Indique la nueva fecha final')); return; }
    const calculationVersion = ++requestVersion.calculation;
    // Invalida tambien cualquier simulacion iniciada con el calculo anterior.
    ++requestVersion.simulation;
    setLoading(true);
    setCalc(null);
    setSim(null);
    setSimLoading(false);
    setPayPlanPreview([]); setPayPlanInfo(null); setPayPlanBase(null); setInstallmentError(null);
    const ctx = {
      policyId: policyId, coverageCode: covCode,
      newEnd: moment(newEnd).format('YYYY-MM-DD'),
      surcharge: Number(surcharge || 0), discount: Number(discount || 0)
    };
    exe('ExeChain', { chain: 'cmdCalcChangeCoverageSurety', context: JSON.stringify(ctx) })
      .then(function (r) {
        if (calculationVersion !== requestVersion.calculation) return null;
        if (!r || !r.ok) {
          setLoading(false);
          setError(String((r && r.msg) || t('Error de calculo')).replace(/formula ->[\s\S]*/, '').trim());
          return null;
        }
        let o = r.outData;
        if (typeof o === 'string') o = JSON.parse(o);
        if (o && o.length !== undefined && o.length >= 0 && !o.rows) o = o[0];
        o = prepararNuevasCoberturas(o);
        setCalc(o);
        prepararCuotas(o, calculationVersion);
        setKey('AXX299-' + policyId + '-' + covCode + '-' + moment().format('YYYYMMDDHHmmss'));
        setLoading(false);
        return null;
      })
      .catch(function (e) {
        if (calculationVersion !== requestVersion.calculation) return;
        setLoading(false);
        setError(String(e));
      });
  }

  // Recargo y descuento invalidan el calculo, pero conservan los aceptantes capturados.
  function onAjuste(kind, value) {
    const v = value === null || value === undefined ? 0 : Number(value);
    if (kind === 'surcharge') setSurcharge(v); else setDiscount(v);
    // El resultado vigente fue calculado con otro ajuste. Limpiarlo impide que
    // el efecto de reaseguro simule nuevamente con esa prima anterior.
    ++requestVersion.calculation;
    ++requestVersion.simulation;
    setCalc(null);
    setSim(null);
    setLoading(false);
    setSimLoading(false);
    setReinsurersReady(false);
    setSelectedReinsuranceLineKey(null);
    setReinsuranceConfirmed(false);
  }

  // ------------------------------------------------------------- pestania 2
  function simular() {
    if (!calc) { setError(t('Calcule el endoso antes de simular el reaseguro')); return; }
    const simulationVersion = ++requestVersion.simulation;
    const calculationSnapshot = calc;
    setReinsuranceConfirmed(false);
    setReinsurersReady(false);
    setSelectedReinsuranceLineKey(null);
    setReaDetailTab('distribution');
    setSimLoading(true); setError(null);
    const rows = [];
    for (let i = 0; i < calculationSnapshot.rows.length; i++) {
      // variation contiene la prima final del movimiento, incluyendo recargos
      // o descuentos. El prorrateado se conserva solo como referencia.
      rows.push({
        code: calculationSnapshot.rows[i].code,
        variation: calculationSnapshot.rows[i].variation,
        prorated: calculationSnapshot.rows[i].prorated,
        // La simulacion conserva la fotografia final para no reconstruirla
        // sumando Cession de lineas complementarias (CP/FAC).
        finalPremium: calculationSnapshot.rows[i].adjustedPremium !== undefined
          ? calculationSnapshot.rows[i].adjustedPremium
          : calculationSnapshot.rows[i].newPremium
      });
    }
    exe('ExeChain', {
      chain: 'cmdSimReaChangeCoverage',
      context: JSON.stringify({ policyId: policyId, rows: rows, participants: splits })
    })
      .then(function (r) {
        if (simulationVersion !== requestVersion.simulation) return;
        setSimLoading(false);
        if (!r || !r.ok) { setError(String((r && r.msg) || '').replace(/formula ->[\s\S]*/, '').trim()); return; }
        let o = r.outData;
        if (typeof o === 'string') o = JSON.parse(o);
        if (o && o.length !== undefined && !o.contracts) o = o[0];
        (o.contracts || []).forEach(function (group) { hydrateFinalDistribution(group, o.contracts || []); });
        reconcileInitialCoverageRounding(o.contracts || []);
        logReinsurancePersistedState(o.contracts, 'AFTER_CALCULATION', o.coinsurance || coinsuranceCessions);
        const contactIds = [];
        (o.contracts || []).forEach(function (group) {
          (group.participants || []).forEach(function (participant) {
            if (participant.contactId) contactIds.push(participant.contactId);
            if (participant.brokerId) contactIds.push(participant.brokerId);
          });
        });
        const uniqueContactIds = contactIds.filter(function (id, index) {
          return contactIds.findIndex(function (item) { return String(item) === String(id); }) === index;
        });
        const loadNames = uniqueContactIds.length
          ? exe('LoadEntities', {
            entity: 'Contact',
            fields: 'id, name, middlename, surname1, surname2, isPerson',
            filter: 'id in (' + uniqueContactIds.join(',') + ')'
          }).catch(function () { return { outData: [] }; })
          : Promise.resolve({ outData: [] });
        loadNames.then(function (contacts) {
          if (simulationVersion !== requestVersion.simulation) return;
          const directory = {};
          ((contacts && contacts.outData) || []).forEach(function (contact) {
            const name = contact.isPerson
              ? [contact.name, contact.middlename || contact.middleName, contact.surname1, contact.surname2].filter(Boolean).join(' ').trim()
              : String(contact.surname2 || contact.name || '').trim();
            if (name) directory[String(contact.id)] = name;
          });
          setContactDirectory(directory);
          setSim(o);
          setSelectedReinsuranceKey(o && o.contracts && o.contracts.length ? String(o.contracts[0].contractId) : null);
        });
      })
      .catch(function (e) {
        if (simulationVersion !== requestVersion.simulation) return;
        setSimLoading(false);
        setError(String(e));
      });
  }

  // Tambien cuando una edicion invalida la distribucion: sin `sim` en las dependencias, editar
  // o agregar un aceptante limpiaba la simulacion y nadie la volvia a pedir.
  useEffect(function () {
    if (calc && !sim && !simLoading) simular();
  }, [tab, calc, sim, splits]);

  // ------------------------------------------------------------- ejecucion
  function confirmarReaseguro() {
    if (simLoading) {
      A.message.info(t('La distribución de reaseguro todavía se está cargando.'));
      return;
    }
    if (!sim) {
      A.message.error(t('La distribución de reaseguro todavía no está cargada.'));
      return;
    }
    const validation = validateReinsuranceDistribution();
    if (!validation.ok) {
      const message = validation.errors.join(' ');
      setError(message);
      A.message.error(message);
      setReinsuranceConfirmed(false);
      return;
    }
    setError(null);
    setReinsuranceConfirmed(true);
    A.message.success(t('El reaseguro está validado y todo está en orden.'));
  }

  async function ejecutar() {
    if (lock.busy || running) return;
    if (!txt(note)) { setNoteTouched(true); return; }
    const distributionValidation = validateReinsuranceDistribution();
    if (!distributionValidation.ok) {
      setError(distributionValidation.errors.join(' '));
      return;
    }

    lock.busy = true;
    setRunning(true); setError(null); setModal(false);
    const failures = [];
    let keepExecutionLocked = false;
    const cleanMessage = function (response) {
      return String((response && response.msg) || '').replace(/formula ->[\s\S]*/, '').trim();
    };
    const dateAtNoon = function (value) {
      const date = day10(value);
      return date ? date + 'T12:00:00' : '';
    };
    const persistMaximumCoveragePolicyEnd = async function (changeId, jNewCoverages) {
      let coverages = [];
      try {
        coverages = typeof jNewCoverages === 'string' ? JSON.parse(jNewCoverages || '[]') : (jNewCoverages || []);
      } catch (parseError) {
        throw new Error(t('No se pudieron leer las coberturas del endoso para guardar la vigencia final'));
      }
      const policyEnd = coverages.reduce(function (maximum, coverage) {
        const end = day10(coverage && coverage.end);
        return /^\d{4}-\d{2}-\d{2}$/.test(end) && (!maximum || end > maximum) ? end : maximum;
      }, '');
      if (!policyEnd) throw new Error(t('El endoso no contiene una fecha final de cobertura válida'));

      const changeResponse = await exe('LoadEntity', {
        entity: 'Change', fields: 'id,jDetail', filter: 'id=' + Number(changeId), noTracking: true
      });
      const data = changeResponse && changeResponse.outData;
      const change = Array.isArray(data) ? (data[0] || {}) : (data || {});
      if (!changeResponse || !changeResponse.ok || !change.id) {
        throw new Error(t('No se pudo cargar el detalle del endoso para guardar la vigencia final'));
      }
      let detail = {};
      try { detail = JSON.parse(change.jDetail || '{}'); } catch (parseError) { detail = {}; }
      detail.policyEnd = policyEnd;
      const saved = await exe('SetField', {
        entity: 'Change', entityId: Number(changeId),
        fieldValue: "jDetail='" + JSON.stringify(detail).replace(/'/g, "''") + "'", raw: true
      });
      if (!saved || !saved.ok) throw new Error(t('No se pudo guardar la vigencia final del endoso'));
      return policyEnd;
    };
    const oldCoverages = policy && Array.isArray(policy.Coverages) ? policy.Coverages : [];
    const finalCoverages = calc && Array.isArray(calc.finalCoverages) ? calc.finalCoverages : [];
    const newCoverages = oldCoverages.map(function (coverage) {
      const calculated = finalCoverages.find(function (item) { return txt(item.code) === txt(coverage.code); });
      const next = Object.assign({}, coverage, calculated || {});
      const currentLoadings = coverage && (coverage.Loadings || coverage.loadings);
      const calculatedLoadings = calculated && (calculated.Loadings || calculated.loadings);
      // No se debe perder el loading vigente solo porque la respuesta del
      // calculo no lo repita. El snapshot enviado debe conservarlo intacto.
      if (Array.isArray(currentLoadings) && currentLoadings.length
        && (!Array.isArray(calculatedLoadings) || !calculatedLoadings.length)) {
        next.Loadings = JSON.parse(JSON.stringify(currentLoadings));
      }
      if (next.start) next.start = dateAtNoon(next.start);
      if (next.end) next.end = dateAtNoon(next.end);
      return next;
    });
    const reinsuranceSnapshot = {
      // La vista calcula el estado final. El comando solo lo versiona y lo
      // persiste; no debe volver a sumar el movimiento del endoso.
      persistFinalSnapshotOnly: true,
      distribution: [],
      participants: [],
      coinsurance: [],
      sourceCessionIds: (baseCessions || []).map(function (cession) {
        return Number(cession.id || 0);
      }).filter(function (id) { return id > 0; }),
      sourceCoinsuranceIds: (coinsuranceCessions || []).map(function (cession) {
        return Number(cession.id || 0);
      }).filter(function (id) { return id > 0; })
    };
    const coinsuranceBase = finalCoinsuranceBase();
    (coinsuranceCessions || []).forEach(function (cession) {
      const percentage = coinsuranceNumber(cession.percentage);
      const sourcePremium = coinsuranceNumber(cession.premiumCeded || cession.premium);
      const premiumCeded = money(coinsuranceBase.premium * percentage / 100);
      reinsuranceSnapshot.coinsurance.push({
        id: Number(cession.id || 0),
        contactId: Number(cession.contactId || 0),
        percentage: percentage,
        sumInsured: money(coinsuranceBase.sum),
        premium: money(coinsuranceBase.premium),
        sumInsuredCeded: money(coinsuranceBase.sum * percentage / 100),
        premiumCeded: premiumCeded,
        commission: sourcePremium ? money(premiumCeded * coinsuranceNumber(cession.commission) / sourcePremium) : 0,
        tax: sourcePremium ? money(premiumCeded * coinsuranceNumber(cession.tax) / sourcePremium) : 0
      });
    });
    (sim && sim.contracts || []).forEach(function (group) {
      (group.rows || []).forEach(function (row) {
        // No deduplicar `premiumMovement` en el snapshot: el comando necesita
        // la variacion por fila para versionar CP/FAC, mientras que la
        // deduplicacion aplica solamente al resumen sintetico de la vista.
        reinsuranceSnapshot.distribution.push({
          contractId: group.contractId, lineId: group.lineId, coverageCode: row.coverageCode,
          contractCapacityAllocation: row.contractCapacityAllocation === true,
          premiumMovement: row.premiumMovement, sumInsuredMovement: row.sumInsuredMovement,
          finalGrossPremium: finalCoveragePremium(group, row),
          finalGrossSum: finalCoverageGrossSum(group, row),
          premiumCedant: row.premiumCedant, sumInsuredCedant: row.sumInsuredCedant,
          premiumRe: row.premiumRe, sumInsuredRe: row.sumInsuredRe,
          commission: row.commission, tax: row.tax,
          proportionCed: row.proportionCed, proportionRe: row.proportionRe
        });
      });
      (group.participants || []).forEach(function (participant) {
        reinsuranceSnapshot.participants.push({
          contractId: group.contractId, lineId: group.lineId,
          coverageCode: participantCoverageCode(group, participant),
          cessionId: participant.cessionId,
          contactId: participant.contactId, brokerId: participant.brokerId, split: participant.split,
          sumInsured: participant.sumInsured, premium: participant.premium,
          commission: participant.commission, tax: participant.tax
        });
      });
    });
    // MSN-000333: el documento del endoso se genera dentro de ChangeCoverage ADD (paso del workflow), antes de
    // ejecutar, y el Change guarda jNewCoverages con las fechas viejas: las fechas exactas viajan en jAdditional.
    const coverageTerms = newCoverages.map(function (coverage) {
      const previous = oldCoverages.find(function (item) { return txt(item && item.code) === txt(coverage && coverage.code); }) || {};
      return {
        code: txt(coverage && coverage.code),
        oldStart: day10(previous.start), oldEnd: day10(previous.end),
        newStart: day10(coverage && coverage.start), newEnd: day10(coverage && coverage.end)
      };
    }).filter(function (term) {
      return term.code && (term.oldStart !== term.newStart || term.oldEnd !== term.newEnd);
    });
    const payload = {
      policyId: policyId,
      jOldCoverages: JSON.stringify(oldCoverages),
      jNewCoverages: JSON.stringify(newCoverages),
      jOldPayPlan: null,
      jNewPayPlan: null,
      newStart: dateAtNoon(calc.rows[0] && calc.rows[0].newStart),
      newEnd: dateAtNoon(calc.rows[0] && calc.rows[0].newEnd),
      effectiveDate: dateAtNoon(calc.effectiveDate || (policy && (policy.activeDate || policy.start))),
      note: txt(note),
      operation: 'ADD',
      code: null,
      jAdditional: JSON.stringify({
        endorsementType: 'CHANGE_COVERAGE_SURETY',
        surcharge: Number(surcharge || 0),
        discount: Number(discount || 0),
        premium: calc.billing && calc.billing.premium ? calc.billing.premium.after : 0,
        tax: calc.billing && calc.billing.tax ? calc.billing.tax.after : 0,
        total: calc.billing && calc.billing.total ? calc.billing.total.after : 0,
        reinsuranceSnapshot: reinsuranceSnapshot,
        coverageTerms: coverageTerms,
        selectedCoverage: txt(calc.rows[0] && calc.rows[0].code)
      })
    };

    const generateEndorsementDocument = async function (endorsementChangeId) {
      const response = await exe('ExeChain', {
        chain: 'cmdGenertFormatoEmdoso',
        context: JSON.stringify({ changeId: Number(endorsementChangeId) })
      });
      const data = response && response.outData;
      if (!response || !response.ok || (data && data.ok === false)) {
        throw new Error((data && data.msg) || (response && response.msg) || t('No se pudo generar el documento del endoso'));
      }
    };

    const runReinsuranceMode = async function (endorsementChangeId, mode) {
      const response = await exe('ExeChain', {
        chain: 'cmdApplyReaChangeCoverage',
        context: JSON.stringify({ changeId: Number(endorsementChangeId), mode: mode })
      });
      let data = response && response.outData;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (parseError) { data = null; }
      }
      if (Array.isArray(data) && data.length === 1) data = data[0];
      if (!response || response.ok === false || (data && data.ok === false)) {
        throw new Error((data && data.msg) || (response && response.msg) || t('No se pudo procesar el reaseguro del endoso'));
      }
      return data || response;
    };

    let changeId = 0;
    let reinsurancePrepared = false;
    let reinsuranceExecuted = false;
    try {
      const oldPayPlan = await loadPayPlanSnapshot(policyId);
      payload.jOldPayPlan = JSON.stringify(oldPayPlan);
      const oldTotal = oldPayPlan.reduce(function (total, item) {
        return total + Number(item && (item.minimum !== undefined ? item.minimum : item.expected) || 0);
      }, 0);
      const newTotal = calc && calc.billing && calc.billing.total
        ? Number(calc.billing.total.after || 0)
        : oldTotal;
      const distribution = await distributePolicyPayPlan(
        oldPayPlan,
        newTotal - oldTotal,
        payload.effectiveDate,
        policyId,
        payload.newEnd,
        installmentSetup
      );
      payload.jNewPayPlan = JSON.stringify(distribution.plan);
      // MSN-000023: endoso con cuotas propias; la marca viaja en el jAdditional del endoso.
      if (distribution.independent && distribution.marker) {
        payload.jAdditional = JSON.stringify(Object.assign(JSON.parse(payload.jAdditional || '{}'), distribution.marker));
      }
      const createdResponse = await exe('ChangeCoverage', payload);
      if (!createdResponse || !createdResponse.ok || !createdResponse.outData || !createdResponse.outData.id) {
        throw new Error(t('El endoso no pudo ser creado') + ': ' + cleanMessage(createdResponse));
      }
      const created = Array.isArray(createdResponse.outData) ? createdResponse.outData[0] : createdResponse.outData;
      changeId = Number(created.id || 0);
      setKey(String(changeId));
      await persistMaximumCoveragePolicyEnd(changeId, payload.jNewCoverages);
      let processId = Number(created.processId || 0);
      if (!processId) {
        const changeEntity = await exe('LoadEntity', { entity: 'Change', fields: 'id,processId', filter: 'id=' + changeId, noTracking: true });
        const loadedChange = changeEntity && changeEntity.outData ? changeEntity.outData : {};
        processId = Number(loadedChange.processId || 0);
      }
      if (!processId) throw new Error(t('No se pudo determinar el workflow del endoso'));
      const workflow = await exe('GotoStep', { procesoId: processId, estado: 'APROVED' });
      const workflowResponse = Array.isArray(workflow) ? (workflow[0] || {}) : workflow;
      if (!workflowResponse || !workflowResponse.ok) throw new Error(t('No se pudo aprobar el workflow del endoso') + ': ' + cleanMessage(workflowResponse));

      if (reinsuranceSnapshot.distribution.length) {
        reinsurancePrepared = true;
        await runReinsuranceMode(changeId, 'PREPARE_EXECUTION');
      }

      const executed = await exe('ExeChangeCoverage', { changeId: changeId, exeNow: true, operation: 'EXECUTE', noTracking: true });
      if (!executed || !executed.ok) {
        throw new Error(t('El endoso fue creado pero no pudo ejecutarse') + ': ' + cleanMessage(executed));
      }
      reinsuranceExecuted = true;

      // ExeChangeCoverage con exeNow no sincroniza las cuotas. Actualizamos
      // las cuotas distribuidas y solo creamos una cuota de ajuste si queda
      // un remanente que no se puede distribuir.
      try {
        const plannedRows = JSON.parse(payload.jNewPayPlan || '[]');
        const oldRowsById = {};
        oldPayPlan.forEach(function (item) { oldRowsById[String(item.id)] = item; });
        for (let i = 0; i < plannedRows.length; i++) {
          const planned = plannedRows[i];
          const current = oldRowsById[String(planned && planned.id)];
          if (!current || !Number(current.id) || current.cancellationDate) continue;
          const before = money(current.minimum !== undefined ? current.minimum : current.expected);
          const after = money(planned.minimum !== undefined ? planned.minimum : planned.expected);
          const paid = money(current.payed !== undefined ? current.payed : current.paid);
          if (after < paid) {
            throw new Error(t('La distribución intentó reducir una cuota por debajo de lo ya pagado'));
          }
          if (before === after) continue;
          const update = await exe('SetField', {
            entity: 'PayPlan',
            entityId: Number(current.id),
            fieldValue: 'expected=' + after.toFixed(2) + ',minimum=' + after.toFixed(2),
            raw: true
          });
          if (!update || !update.ok) {
            throw new Error((update && update.msg) || t('No se pudo actualizar una cuota distribuida'));
          }
        }

        const newInstallments = plannedRows.filter(function (item) {
          return !Number(item && item.id || 0);
        });
        // Con varias cuotas nuevas el impuesto del movimiento se reparte en proporcion a su importe.
        const movementTax = calc && calc.billing && calc.billing.tax
          ? money(calc.billing.tax.after - calc.billing.tax.before) : 0;
        const movementTaxCents = Math.round(movementTax * 100);
        const newInstallmentsCents = newInstallments.reduce(function (total, item) {
          return total + Math.round(money(item.minimum !== undefined ? item.minimum : item.expected) * 100);
        }, 0);
        let taxCentsLeft = movementTaxCents;
        const endorsementInstallments = newInstallments.map(function (item, index) {
          const installmentAmount = money(item.minimum !== undefined ? item.minimum : item.expected);
          const taxCents = index === newInstallments.length - 1
            ? taxCentsLeft
            : (newInstallmentsCents ? Math.round(movementTaxCents * Math.round(installmentAmount * 100) / newInstallmentsCents) : 0);
          taxCentsLeft -= taxCents;
          const installmentTax = money(taxCents / 100);
          const detailTax = Math.abs(installmentTax) <= Math.abs(installmentAmount) ? installmentTax : 0;
          const detailConcept = 'Detalle de cuota #' + (item.numberInYear || '');
          return Object.assign({}, item, { changeId: changeId, PayPlanDetail: [
            { amount: money(installmentAmount - detailTax), concept: detailConcept, detail: 'Prima Cobertura', order: 1, paid: 0 },
            { amount: detailTax, concept: detailConcept, detail: 'Impuesto de Seguros', order: 2, paid: 0 }
          ] });
        });
        if (endorsementInstallments.length) {
          const payPlanResponse = await exe('MakePayPlan', {
            policyId: policyId,
            Change: {
              id: changeId,
              lifePolicyId: policyId,
              effectiveDate: payload.effectiveDate,
              jNewPayPlan: JSON.stringify(endorsementInstallments)
            },
            policy: {
              id: policyId,
              payerId: policy.payerId,
              holderId: policy.holderId,
              contractYear: policy.contractYear,
              currency: policy.currency
            }
          });
          if (!payPlanResponse || !payPlanResponse.ok) {
            failures.push(t('cuota del endoso') + ': ' + cleanMessage(payPlanResponse));
          }
        }
      } catch (payPlanError) {
        failures.push(t('cuota del endoso') + ': '
          + String(payPlanError && payPlanError.message ? payPlanError.message : payPlanError));
      }

      // El flujo anterior fijaba las vigencias en un segundo paso despues del
      // ADD. Repetimos ese paso explicitamente para la cobertura seleccionada
      // y sus dependientes antes de sincronizar la poliza.
      try {
        const parseAtNoon = function (value) {
          const raw = String(value || '').trim();
          if (!raw) return null;
          const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : raw + 'Z';
          const date = new Date(normalized);
          return Number.isNaN(date.getTime()) ? null : date;
        };
        const sameCalendarDate = function (left, right) {
          const a = parseAtNoon(left);
          const b = parseAtNoon(right);
          return a && b && a.getTime() === b.getTime();
        };
        const coverageUpdates = [];
        newCoverages.forEach(function (coverage) {
          const coverageId = Number(coverage && coverage.id || 0);
          const previous = oldCoverages.find(function (item) {
            return Number(item && item.id || 0) === coverageId;
          });
          if (coverageId <= 0 || !previous || !coverage.start || !coverage.end) return;
          if (sameCalendarDate(previous.start, coverage.start)
            && sameCalendarDate(previous.end, coverage.end)) return;
          coverageUpdates.push({
            id: coverageId,
            start: dateAtNoon(coverage.start),
            end: dateAtNoon(coverage.end)
          });
        });

        for (let i = 0; i < coverageUpdates.length; i++) {
          const update = coverageUpdates[i];
          const coverageResponse = await exe('SetField', {
            entity: 'LifeCoverage',
            entityId: update.id,
            fieldValue: "start='" + update.start + "', [end]='" + update.end + "'",
            raw: true
          });
          if (!coverageResponse || !coverageResponse.ok) {
            throw new Error(t('No se pudo actualizar la vigencia de la cobertura') + ' ' + update.id
              + ': ' + cleanMessage(coverageResponse));
          }
        }

        const addYears = function (date, years) {
          const result = new Date(date.getTime());
          const month = result.getUTCMonth();
          result.setUTCDate(1);
          result.setUTCFullYear(result.getUTCFullYear() + years);
          result.setUTCMonth(month);
          result.setUTCDate(Math.min(date.getUTCDate(), new Date(Date.UTC(result.getUTCFullYear(), month + 1, 0)).getUTCDate()));
          return result;
        };
        const addMonths = function (date, months) {
          const result = new Date(date.getTime());
          const day = result.getUTCDate();
          result.setUTCDate(1);
          result.setUTCMonth(result.getUTCMonth() + months);
          result.setUTCDate(Math.min(day, new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate()));
          return result;
        };
        const dates = newCoverages.map(function (coverage) {
          return { start: parseAtNoon(coverage.start), end: parseAtNoon(coverage.end) };
        }).filter(function (item) { return item.start && item.end; });
        if (!dates.length) throw new Error(t('No se pudo determinar la vigencia final de la póliza'));
        const startDate = new Date(Math.min.apply(null, dates.map(function (item) { return item.start.getTime(); })));
        const endDate = new Date(Math.max.apply(null, dates.map(function (item) { return item.end.getTime(); })));
        let years = endDate.getUTCFullYear() - startDate.getUTCFullYear();
        let cursor = addYears(startDate, years);
        if (cursor.getTime() > endDate.getTime()) { years -= 1; cursor = addYears(startDate, years); }
        let months = (endDate.getUTCFullYear() - cursor.getUTCFullYear()) * 12 + endDate.getUTCMonth() - cursor.getUTCMonth();
        cursor = addMonths(cursor, months);
        if (cursor.getTime() > endDate.getTime()) { months -= 1; cursor = addMonths(startDate, years * 12 + months); }
        const days = Math.floor((endDate.getTime() - cursor.getTime()) / 86400000);
        const validityResponse = await exe('SetField', {
          entity: 'LifePolicy',
          entityId: policyId,
          fieldValue: [
            "start='" + dateAtNoon(startDate.toISOString()) + "'",
            "[end]='" + dateAtNoon(endDate.toISOString()) + "'",
            'duration=' + years,
            'durationMonths=' + months,
            'durationDays=' + days
          ].join(', '),
          raw: true
        });
        if (!validityResponse || !validityResponse.ok) {
          failures.push(t('actualización de vigencia y duración') + ': ' + cleanMessage(validityResponse));
        }
      } catch (validityError) {
        failures.push(t('actualización de vigencia y duración') + ': ' + String(validityError && validityError.message ? validityError.message : validityError));
      }

      // Mantiene la grilla de tarifas del objeto asegurado alineada con las
      // vigencias finales que este endoso dejó en cada cobertura.
      try {
        const synced = await exe('ExeChain', {
          chain: 'cmdUpdateInsuredObjectData',
          context: JSON.stringify({ policyId: policyId, jNewCoverages: newCoverages, syncDays: true })
        });
        const syncData = synced && synced.outData;
        if (!synced || !synced.ok || !syncData || syncData.ok === false) {
          failures.push(t('sincronización del objeto asegurado') + ': '
            + String((syncData && syncData.msg) || (synced && synced.msg) || ''));
        }
      } catch (syncError) {
        failures.push(t('sincronización del objeto asegurado') + ': '
          + String(syncError && syncError.message ? syncError.message : syncError));
      }

      // La generación automática del documento del endoso está temporalmente deshabilitada.
      // try {
      //   await generateEndorsementDocument(changeId);
      // } catch (documentError) {
      //   failures.push(t('documento del endoso') + ': ' + String(documentError && documentError.message ? documentError.message : documentError));
      // }

      const message = failures.length
        ? t('El endoso se ejecutó correctamente, pero hubo problemas en: ') + failures.join(' | ')
        : t('El endoso se ejecutó correctamente y la póliza fue actualizada.');
      setResult({ ok: true, changeId: changeId, msg: message });
      if (failures.length) A.message.warning(message); else A.message.success(message);
      setSim(null);
      keepExecutionLocked = true;
      await new Promise(function (resolve) { setTimeout(resolve, 700); });
      retornarAPoliza();
    } catch (e) {
      if (reinsurancePrepared && !reinsuranceExecuted && changeId) {
        try {
          await runReinsuranceMode(changeId, 'ROLLBACK');
        } catch (rollbackError) {
          failures.push(t('restauración del reaseguro anterior') + ': ' + String(rollbackError && rollbackError.message ? rollbackError.message : rollbackError));
        }
      }
      const message = String(e && e.message ? e.message : e);
      setError(message);
      A.message.error(message);
    } finally {
      if (!keepExecutionLocked) {
        lock.busy = false;
        setRunning(false);
      }
    }
  }

  // ------------------------------------------------------------- columnas
  const colsGrid = [
    { title: t('Codigo'), dataIndex: 'code', width: 80 },
    { title: t('Nombre'), dataIndex: 'name' },
    { title: t('Tipo'), dataIndex: 'reason', width: 110, render: function (v) {
      if (v === 'SELECTED') return <Tag color="blue">{t('Seleccionada')}</Tag>;
      if (v === 'DEPENDENT') return <Tag color="gold">{t('Dependiente recalculada')}</Tag>;
      if (v === 'SHARED_VALIDITY') return <Tag color="cyan">{t('Vigencia compartida')}</Tag>;
      return <Tag>{t('Sin cambio')}</Tag>;
    } },
    { title: t('Prima anterior'), dataIndex: 'oldPremium', align: 'right', width: 120, render: function (v) { return <span className="axx-antes">{fmt(v)}</span>; } },
    { title: t('Vigencia inicial anterior'), dataIndex: 'oldStart', width: 140, render: function (v) { return <span className="axx-antes">{day10(v)}</span>; } },
    { title: t('Vigencia final anterior'), dataIndex: 'oldEnd', width: 140, render: function (v) { return <span className="axx-antes">{day10(v)}</span>; } },
    { title: t('Nueva prima'), dataIndex: 'newPremium', align: 'right', width: 120, render: function (v) { return <span className="axx-nuevo">{fmt(v)}</span>; } },
    { title: t('Variacion'), dataIndex: 'variation', align: 'right', width: 110, render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } },
    { title: t('Nueva vigencia inicial'), dataIndex: 'newStart', width: 140, render: function (v, row) { return <span className={row.oldStart === row.newStart ? '' : 'axx-nuevo'}>{day10(v)}</span>; } },
    { title: t('Nueva vigencia final'), dataIndex: 'newEnd', width: 140, render: function (v) { return <span className="axx-nuevo">{day10(v)}</span>; } }
  ];

  const colsResumen = [
    { title: t('Concepto'), dataIndex: 'label' },
    { title: t('Anterior'), dataIndex: 'before', align: 'right', render: function (v) { return <span className="axx-antes">{fmt(v)}</span>; } },
    { title: t('Calculado'), dataIndex: 'calculated', align: 'right', render: function (v) { return fmt(v); } },
    { title: t('Nuevo'), dataIndex: 'after', align: 'right', render: function (v) { return <span className="axx-nuevo">{fmt(v)}</span>; } }
  ];

  const filasResumen = calc ? [
    // Calculado representa la porción del endoso. La prima base no incluye
    // el ajuste, que se muestra por separado en la fila Ajustes.
    { key: 'p', label: t('Prima'), before: calc.billing.premium.before, calculated: calc.billing.premium.calculated - calc.billing.premium.before, after: calc.billing.premium.calculated },
    { key: 'a', label: t('Ajustes'), before: calc.billing.adjustments.before, calculated: calc.billing.adjustments.after - calc.billing.adjustments.before, after: calc.billing.adjustments.after },
    { key: 'g', label: t('Gasto'), before: calc.billing.fee.before, calculated: calc.billing.fee.after - calc.billing.fee.before, after: calc.billing.fee.after },
    { key: 'i', label: t('Impuesto'), before: calc.billing.tax.before, calculated: calc.billing.tax.after - calc.billing.tax.before, after: calc.billing.tax.after },
    { key: 'T', label: t('Total'), before: calc.billing.total.before, calculated: calc.billing.total.after - calc.billing.total.before, after: calc.billing.total.after }
  ].filter(function (row) {
    if (!isCarPolicy() || (row.key !== 'a' && row.key !== 'g')) return true;
    return [row.before, row.calculated, row.after].some(function (v) { return Math.abs(Number(v || 0)) >= 0.005; });
  }) : [];
  const filasGrilla = calc ? calc.rows.filter(function (row) { return isCoverageShown(row.code); }).sort(function (a, b) {
    return isCarPolicy() ? carCoverageRank(a.code) - carCoverageRank(b.code) : 0;
  }) : [];

  const colsAceptantes = [
    { title: t('Corredor de reaseguro'), dataIndex: 'brokerId', width: 170, render: function (v, row) {
      return <Select size="small" value={v || undefined} placeholder={t('Seleccione')} style={{ width: 150 }}
        onChange={function (x) { editarAceptanteCampo(row, 'brokerId', x); }}>
        {(row.brokerOptions || []).map(function (option) {
          return <Select.Option key={String(option.value)} value={option.value}>{option.label}</Select.Option>;
        })}
      </Select>;
    } },
    { title: t('Reasegurador'), dataIndex: 'contactId', width: 420, render: function (v, row) {
      return <Select size="small" value={v || undefined} style={{ width: 400 }} dropdownMatchSelectWidth={false}
        dropdownStyle={{ minWidth: 420 }}
        onChange={function (x) { editarAceptanteCampo(row, 'contactId', x); }}>
        {(row.reinsurerOptions || []).map(function (option) {
          return <Select.Option key={String(option.value)} value={option.value}>{option.label}</Select.Option>;
        })}
      </Select>;
    } },
    { title: t('Linea'), dataIndex: 'lineId', width: 130 },
    {
      title: t('Participacion %'), dataIndex: 'split', width: 150, render: function (v, row) {
        return <EditableFormattedNumber value={v} decimals={4} onCommit={function (x) {
          editarSplit(row.cessionId, row.contactId, x, row._groupKey);
        }} />;
      }
    },
    { title: t('Suma cedida'), dataIndex: 'sumInsured', align: 'right', width: 130, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} onCommit={function (x) { editarAceptanteCampo(row, 'sumInsured', x); }} />;
    } },
    { title: t('Prima cedida'), dataIndex: 'premium', align: 'right', width: 130, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} onCommit={function (x) { editarAceptanteCampo(row, 'premium', x); }} />;
    } },
    { title: t('Comision'), dataIndex: 'commission', align: 'right', width: 120, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} onCommit={function (x) { editarAceptanteCampo(row, 'commission', x); }} />;
    } },
    { title: t('Impuesto'), dataIndex: 'tax', align: 'right', width: 120, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} onCommit={function (x) { editarAceptanteCampo(row, 'tax', x); }} />;
    } },
    { title: t('Acciones'), width: 100, render: function (_, row) {
      return <Button type="link" danger size="small" onClick={function () { eliminarAceptante(row); }}>{t('Eliminar')}</Button>;
    } }
  ];

  const colsCoberturaAceptantes = [
    { title: t('Corredor de reaseguro'), dataIndex: 'brokerName', width: 170, render: function (v, row) {
      return contactDirectory[String(row.brokerId)] || v || row.Broker && row.Broker.name || row.brokerName || '-';
    } },
    { title: t('Reasegurador'), dataIndex: 'name', width: 170, render: function (v, row) {
      return contactDirectory[String(row.contactId)] || v || row.contactName || row.contactId || '-';
    } },
    { title: t('Participacion %'), dataIndex: 'split', align: 'right', width: 130, render: function (v) {
      return Number(v || 0).toFixed(4) + '%';
    } },
    { title: t('Suma cedida'), dataIndex: 'sumInsured', align: 'right', width: 130, render: function (v) { return fmt(v); } },
    { title: t('Prima cedida'), dataIndex: 'premium', align: 'right', width: 130, render: function (v) { return fmt(v); } },
    { title: t('Comision'), dataIndex: 'commission', align: 'right', width: 120, render: function (v) { return fmt(v); } },
    { title: t('Impuesto'), dataIndex: 'tax', align: 'right', width: 120, render: function (v) { return fmt(v); } }
  ];

  function renderCoinsuranceTab() {
    if (!calc) return <Empty description={t('Calcule el endoso para visualizar el coaseguro')} />;
    const finalCoverages = Array.isArray(calc.finalCoverages) ? calc.finalCoverages : [];
    const base = finalCoverages.reduce(function (total, coverage) {
      total.sum += reinsuranceCoverageSum(coverage.code, coinsuranceNumber(coverage.limit || coverage.sumInsured));
      total.premium += coinsuranceNumber(coverage.premium || coverage.newPremium);
      return total;
    }, { sum: 0, premium: 0 });
    const rows = (coinsuranceCessions || []).map(function (cession, index) {
      const percentage = coinsuranceNumber(cession.percentage);
      const premium = money(base.premium * percentage / 100);
      const sourcePremium = coinsuranceNumber(cession.premiumCeded || cession.premium);
      const commissionRate = sourcePremium ? coinsuranceNumber(cession.commission) / sourcePremium : 0;
      const taxRate = sourcePremium ? coinsuranceNumber(cession.tax) / sourcePremium : 0;
      const catalogContact = (coinsuranceContacts || []).find(function (item) {
        return String(item.id) === String(cession.contactId);
      });
      return {
        key: cession.id || String(cession.contactId) + '-' + index,
        name: (catalogContact && catalogContact.name)
          || (cession.Contact && (cession.Contact.name || cession.Contact.description)) || String(cession.contactId || '-'),
        leader: Number(cession.leader) === 1 || cession.leader === true,
        percentage: percentage,
        sum: money(base.sum * percentage / 100),
        premium: premium,
        commission: money(premium * commissionRate),
        tax: money(premium * taxRate)
      };
    });
    const placedPercentage = rows.reduce(function (sum, row) { return sum + row.percentage; }, 0);
    const companyPercentage = Math.max(0, 100 - placedPercentage);
    const company = {
      key: 'company', name: t('Compañía'), leader: Number(policy && policy.coinsurance) === 1,
      percentage: companyPercentage, sum: money(base.sum * companyPercentage / 100),
      premium: money(base.premium * companyPercentage / 100), commission: 0, tax: 0
    };
    const displayRows = rows.concat([company]);
    const columns = [
      { title: t('Coasegurador'), dataIndex: 'name' },
      { title: t('Lider'), dataIndex: 'leader', align: 'center', render: function (v) { return v ? t('Si') : t('No'); } },
      { title: t('Participacion %'), dataIndex: 'percentage', align: 'right', render: function (v) { return Number(v || 0).toFixed(4) + '%'; } },
      { title: t('Suma'), dataIndex: 'sum', align: 'right', render: function (v) { return fmt(v); } },
      { title: t('Prima'), dataIndex: 'premium', align: 'right', render: function (v) { return fmt(v); } },
      { title: t('Comision'), dataIndex: 'commission', align: 'right', render: function (v) { return fmt(v); } },
      { title: t('Impuesto'), dataIndex: 'tax', align: 'right', render: function (v) { return fmt(v); } }
    ];
    return <div className="axx-coaseguro-view">
      <Alert type="info" showIcon message={t('Coaseguro informativo')} description={t('Los valores se calculan con el estado final del endoso y no son editables. La distribución de reaseguro utiliza únicamente la porción restante.')} />
      <Table size="small" pagination={false} rowKey="key" dataSource={displayRows} columns={columns}
        summary={function () { return <Table.Summary><Table.Summary.Row className="axx-rea-total-row">
          <Table.Summary.Cell index={0}><b>{t('Totales')}</b></Table.Summary.Cell>
          <Table.Summary.Cell index={1}></Table.Summary.Cell>
          <Table.Summary.Cell index={2} align="right">{Number(displayRows.reduce(function (sum, row) { return sum + row.percentage; }, 0)).toFixed(4)}%</Table.Summary.Cell>
          <Table.Summary.Cell index={3} align="right">{fmt(displayRows.reduce(function (sum, row) { return sum + row.sum; }, 0))}</Table.Summary.Cell>
          <Table.Summary.Cell index={4} align="right">{fmt(displayRows.reduce(function (sum, row) { return sum + row.premium; }, 0))}</Table.Summary.Cell>
          <Table.Summary.Cell index={5} align="right">{fmt(displayRows.reduce(function (sum, row) { return sum + row.commission; }, 0))}</Table.Summary.Cell>
          <Table.Summary.Cell index={6} align="right">{fmt(displayRows.reduce(function (sum, row) { return sum + row.tax; }, 0))}</Table.Summary.Cell>
        </Table.Summary.Row></Table.Summary>; }} />
    </div>;
  }

  const colsPersistida = [
    { title: t('Contrato'), dataIndex: 'contractId', width: 100 },
    { title: t('Linea'), dataIndex: 'lineId', width: 130 },
    { title: t('Cobertura'), dataIndex: 'coverageCode', width: 110 },
    { title: t('Movimiento'), dataIndex: 'premium', align: 'right', width: 130, render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } },
    { title: t('Retencion'), dataIndex: 'premiumCedant', align: 'right', width: 130, render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } },
    { title: t('Cedido'), dataIndex: 'premiumRe', align: 'right', width: 130, render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } }
  ];

  const colsRea = [
    { title: t('Cobertura'), dataIndex: 'coverageCode', width: 100 },
    { title: t('Descripcion'), dataIndex: 'cover' },
    { title: t('Suma para el contrato'), dataIndex: 'counts', width: 160, render: function (v) { return v ? <Tag color="blue">{t('Si')}</Tag> : <Tag>{t('No')}</Tag>; } },
    { title: t('Suma movimiento'), dataIndex: 'sumInsuredMovement', align: 'right', width: 130, render: function (v, row) { return fmt(rowSumMovement(row)); } },
    { title: t('Movimiento'), dataIndex: 'premiumMovement', align: 'right', width: 120, render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } },
    { title: t('Base prorrateada'), dataIndex: 'proratedMovement', align: 'right', width: 140, render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } },
    { title: t('Pct. Retencion'), dataIndex: 'proportionCed', align: 'right', width: 120, render: function (v) { return placementPercentage(Number(v || 0) * 100).toFixed(10) + '%'; } },
    { title: t('Suma retencion'), dataIndex: 'sumInsuredCedant', align: 'right', width: 130, render: function (v) { return fmt(v); } },
    { title: t('Prima retencion'), dataIndex: 'premiumCedant', align: 'right', width: 130, render: function (v) { return fmt(v); } },
    { title: t('Pct. Cedido'), dataIndex: 'proportionRe', align: 'right', width: 110, render: function (v) { return placementPercentage(Number(v || 0) * 100).toFixed(10) + '%'; } },
    { title: t('Suma cedida'), dataIndex: 'sumInsuredRe', align: 'right', width: 130, render: function (v) { return fmt(v); } },
    { title: t('Prima cedida'), dataIndex: 'premiumRe', align: 'right', width: 130, render: function (v) { return fmt(v); } },
    { title: t('Comision'), dataIndex: 'commission', align: 'right', width: 120, render: function (v) { return fmt(v); } },
    { title: t('Impuesto'), dataIndex: 'tax', align: 'right', width: 120, render: function (v) { return fmt(v); } }
  ];

  const contractRows = (function () {
    const grouped = {};
    ((sim && sim.contracts) || []).forEach(function (group) {
      const contractId = String(group.contractId);
      if (!grouped[contractId]) {
        grouped[contractId] = {
          key: contractId,
          contractId: group.contractId,
          policyId: policy ? policy.id : '',
          endorsement: calc && calc.changeId ? calc.changeId : 0,
          movementType: calc && calc.direction === 'EXTENSION' ? t('Extension') : t('Endoso'),
          groups: [],
          lines: 0,
          movement: 0,
          sum: 0,
          cedant: 0,
          sumCedant: 0,
          re: 0,
          sumRe: 0,
          commission: 0,
          tax: 0,
          coverages: 0
        };
      }
      const row = grouped[contractId];
      row.groups.push(group);
      row.lines += 1;
      row.movement += numberFrom(group.totals, ['movement']);
      row.sum += numberFrom(group.totals, ['sumMovement']);
      row.cedant += numberFrom(group.totals, ['cedant']);
      row.sumCedant += numberFrom(group.totals, ['sumCedant']);
      row.re += numberFrom(group.totals, ['re']);
      row.sumRe += numberFrom(group.totals, ['sumRe']);
      row.commission += numberFrom(group.totals, ['commission']);
      row.tax += numberFrom(group.totals, ['tax']);
      row.coverages += (group.rows || []).length;
    });
    return Object.keys(grouped).map(function (key) {
      const row = grouped[key];
      const currentRows = (baseCessions || []).filter(function (cession) {
        return String(cession.contractId) === String(row.contractId);
      });
      currentRows.forEach(function (cession) {
        row.sum += numberFrom(cession, ['sumInsured']);
        row.movement += numberFrom(cession, ['premium']);
        row.cedant += numberFrom(cession, ['premiumCedant']);
        row.sumCedant += reinsuranceCoverageSum(cession, numberFrom(cession, ['sumInsuredCedant']));
        row.re += numberFrom(cession, ['premiumRe']);
        row.sumRe += reinsuranceCoverageSum(cession, numberFrom(cession, ['sumInsuredRe']));
        row.commission += numberFrom(cession, ['comissionCedant', 'commission']);
        row.tax += numberFrom(cession, ['tax']);
      });
      const coverageRows = {};
      (row.groups || []).forEach(function (group) {
        (group.rows || []).forEach(function (coverage) {
          const code = configuredCoverageCode(coverage);
          if (code && !coverageRows[code]) coverageRows[code] = { group: group, coverage: coverage };
        });
      });
      row.distributionSum = money(Object.keys(coverageRows).reduce(function (sum, code) {
        const item = coverageRows[code];
        return sum + finalCoverageSum(item.group, item.coverage);
      }, 0));
      // Cession repite la prima bruta por linea (RET/CP/FAC); sumarla y luego
      // agregar el movimiento duplica la prima. La facturacion ya entrega la
      // prima nueva total de la poliza para esta extension.
      row.movement = numberFrom(calc && calc.billing && calc.billing.premium, ['after']);
      // El encabezado representa el estado final de la distribucion. La
      // pestana de movimiento calcula su suma (cero) de forma independiente.
      row.sum = row.distributionSum;
      // El encabezado debe reflejar la misma distribucion que se muestra
      // debajo, incluyendo las lineas creadas en memoria.
      const distributionRows = getDistributionRows(row);
      row.cedant = distributionRows.reduce(function (sum, item) {
        return sum + (item.isRetention ? Number(item.premium || 0) : 0);
      }, 0);
      row.sumCedant = distributionRows.reduce(function (sum, item) {
        return sum + (item.isRetention ? Number(item.sum || 0) : 0);
      }, 0);
      row.re = distributionRows.reduce(function (sum, item) {
        return sum + (item.canViewReinsurers ? Number(item.premium || 0) : 0);
      }, 0);
      row.sumRe = distributionRows.reduce(function (sum, item) {
        return sum + (item.canViewReinsurers ? Number(item.sum || 0) : 0);
      }, 0);
      row.commission = distributionRows.reduce(function (sum, item) { return sum + Number(item.commission || 0); }, 0);
      row.tax = distributionRows.reduce(function (sum, item) { return sum + Number(item.tax || 0); }, 0);
      row.movement = money(row.movement);
      row.sum = money(row.sum);
      row.cedant = money(row.cedant);
      row.sumCedant = money(row.sumCedant);
      row.re = money(row.re);
      row.sumRe = money(row.sumRe);
      row.commission = money(row.commission);
      row.tax = money(row.tax);
      return row;
    });
  })();

  const colsContracts = [
    { title: t('Poliza'), dataIndex: 'policyId', width: 100 },
    { title: t('Contrato'), dataIndex: 'contractId', width: 105 },
    { title: t('Movimiento'), children: [
      { title: t('Endoso'), dataIndex: 'endorsement', width: 85 },
      { title: t('Tipo'), dataIndex: 'movementType', width: 100 }
    ] },
    { title: t('Totales'), children: [
      { title: t('Suma'), dataIndex: 'sum', align: 'right', width: 125, render: function (v) { return fmt(v); } },
      { title: t('Prima'), dataIndex: 'movement', align: 'right', width: 125, render: function (v) { return fmt(v); } }
    ] },
    { title: t('Retencion'), children: [
      { title: t('Prima Ret'), dataIndex: 'cedant', align: 'right', width: 125, render: function (v) { return fmt(v); } },
      { title: t('Suma Ret'), dataIndex: 'sumCedant', align: 'right', width: 125, render: function (v) { return fmt(v); } }
    ] },
    { title: t('Cedido'), children: [
      { title: t('Prima Ced'), dataIndex: 're', align: 'right', width: 125, render: function (v) { return fmt(v); } },
      { title: t('Suma Ced'), dataIndex: 'sumRe', align: 'right', width: 125, render: function (v) { return fmt(v); } }
    ] },
    { title: t('Otros'), children: [
      { title: t('Comision'), dataIndex: 'commission', align: 'right', width: 115, render: function (v) { return fmt(v); } },
      { title: t('Impuesto'), dataIndex: 'tax', align: 'right', width: 115, render: function (v) { return fmt(v); } }
    ] }
  ];

  const colsDistribution = [
    { title: t('Contrato'), dataIndex: 'contractLabel', width: 145, render: function (v, row) {
      return <span className="axx-rea-line-label">
        <span>{v}</span>
        {row.canViewReinsurers ? <Button type="text" size="small" className="axx-folder-btn"
          aria-label={t('Ver reaseguradores')} title={t('Ver reaseguradores')}
          onClick={function (event) {
            event.stopPropagation();
            setSelectedReinsuranceLineKey(row.groupKey);
            setReinsurersReady(true);
            setReaDetailTab('reinsurers');
          }}><FolderIcon /></Button> : null}
      </span>;
    } },
    { title: t('Porcentaje (%)'), dataIndex: 'percentage', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={10} readOnly={row.isCoinsurance} onCommit={function (x) { editContractPercentage(row.groupKey, row.percentageField, x); }} />;
    } },
    { title: t('Suma'), dataIndex: 'sum', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} readOnly={row.isCoinsurance} onCommit={function (x) { setManualContractAmount(row.groupKey, row.manualPrefix + 'Sum', x); }} />;
    } },
    { title: t('Prima'), dataIndex: 'premium', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} readOnly={row.isCoinsurance} onCommit={function (x) { setManualContractAmount(row.groupKey, row.manualPrefix + 'Premium', x); }} />;
    } },
    { title: t('Pct. Comision'), dataIndex: 'commissionPercentage', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={normalizeRatePercentage(v, row.hasFacultativeLine, row.premium, row.commission)} decimals={10} disabled={row.isRetention} readOnly={row.isCoinsurance} onCommit={function (x) { editContractRate(row.groupKey, 'commission', x); }} />;
    } },
    { title: t('Comision'), dataIndex: 'commission', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} disabled={row.isRetention} readOnly={row.isCoinsurance} onCommit={function (x) { setManualContractAmount(row.groupKey, 'Commission', x); }} />;
    } },
    { title: t('Pct. Impuesto'), dataIndex: 'taxPercentage', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={normalizeRatePercentage(v, row.hasFacultativeLine, row.premium, row.tax)} decimals={10} disabled={row.isRetention} readOnly={row.isCoinsurance} onCommit={function (x) { editContractRate(row.groupKey, 'tax', x); }} />;
    } },
    { title: t('Impuesto'), dataIndex: 'tax', align: 'right', width: 135, render: function (v, row) {
      return <EditableFormattedNumber value={v} decimals={2} disabled={row.isRetention} readOnly={row.isCoinsurance} onCommit={function (x) { setManualContractAmount(row.groupKey, 'Tax', x); }} />;
    } },
    { title: t('Saldo Rea.'), dataIndex: 'reinsuranceBalance', align: 'right', width: 135, render: function (v) { return fmt(v); } }
  ];

  function getDistributionRows(contract) {
    const lineDefinitions = [
      { key: 'NO TECNICA', label: 'No Técnica' },
      { key: 'RETENCION', label: 'Retención' },
      { key: 'CUOTA PARTE', label: 'Cuota Parte' },
      { key: 'EXCEDENTE 1', label: 'Excedente 1' },
      { key: 'FAC', label: 'Facultativo' },
      { key: 'FRO', label: 'Fronting' },
      { key: 'COASEGURO', label: 'Coaseguro' }
    ];
    const normalizeLine = function (value) {
      const line = txt(value).toUpperCase();
      if (line === 'NT' || line.indexOf('NO TEC') >= 0) return 'NO TECNICA';
      if (line === 'RET' || line.indexOf('RETEN') >= 0) return 'RETENCION';
      if (line === 'CP' || line.indexOf('CUOTA') >= 0 || line.indexOf('QUOTA') >= 0) return 'CUOTA PARTE';
      if (line === 'EX1' || line.indexOf('EXCEDENTE') >= 0) return 'EXCEDENTE 1';
      if (line === 'FAC' || line.indexOf('FACULT') >= 0) return 'FAC';
      if (line === 'FRO' || line.indexOf('FRONT') >= 0) return 'FRO';
      if (line === 'CO' || line.indexOf('COASEG') >= 0) return 'COASEGURO';
      return line;
    };
    const aggregate = function (rows) {
      return rows.reduce(function (total, row) {
        total.sum += numberFrom(row, ['sumInsured']);
        total.premium += numberFrom(row, ['premium']);
        total.sumRet += numberFrom(row, ['sumInsuredCedant']);
        total.premiumRet += numberFrom(row, ['premiumCedant']);
        total.sumCed += numberFrom(row, ['sumInsuredRe']);
        total.premiumCed += numberFrom(row, ['premiumRe']);
        total.commission += numberFrom(row, ['comissionCedant', 'commission']);
        total.tax += numberFrom(row, ['tax']);
        return total;
      }, { sum: 0, premium: 0, sumRet: 0, premiumRet: 0, sumCed: 0, premiumCed: 0, commission: 0, tax: 0 });
    };
    const groupsByLine = {};
    (contract.groups || []).forEach(function (group) { groupsByLine[normalizeLine(group.lineId)] = group; });
    const baseByLine = {};
    (baseCessions || []).filter(function (row) { return String(row.contractId) === String(contract.contractId); }).forEach(function (row) {
      const key = normalizeLine(row.lineId);
      if (!baseByLine[key]) baseByLine[key] = [];
      baseByLine[key].push(row);
    });
    const rows = lineDefinitions.map(function (definition) {
      const isRetention = definition.key === 'RETENCION';
      // El formulario guarda la retencion dentro de la linea Cuota Parte cuando
      // no existe una cesion separada con lineId RET.
      const g = groupsByLine[definition.key] || (isRetention ? groupsByLine['CUOTA PARTE'] : null);
      const sourceBaseRows = baseByLine[definition.key] && baseByLine[definition.key].length
        ? baseByLine[definition.key]
        : (isRetention ? (baseByLine['CUOTA PARTE'] || []) : []);
      const base = aggregate(sourceBaseRows);
      const totals = g && g.totals ? g.totals : {};
      const premium = base.premium + numberFrom(totals, ['movement']);
      // hydrateFinalDistribution recalculates these values over the final
      // ceded premium. Do not add the historical base again.
      const commission = g ? numberFrom(totals, ['commission']) : base.commission;
      const tax = g ? numberFrom(totals, ['tax']) : base.tax;
      // La distribucion debe cerrar contra el total del movimiento del grupo.
      // Los campos cedente/cedido de la base pueden incluir ya la variacion,
      // por lo que no se vuelven a sumar para obtener el total.
      const fallbackGroupTotalPremium = base.premium + numberFrom(totals, ['movement']);
      const fallbackGroupTotalSum = base.sum + numberFrom(totals, ['sumMovement']);
      // Todas las lineas se distribuyen sobre el mismo total final del contrato.
      // Usar el total de cada grupo por separado dejaba primas diferentes cuando
      // se combinaban RET, Cuota Parte, FAC u otras lineas.
      const groupTotalPremium = Number(contract.movement || fallbackGroupTotalPremium);
      // La distribucion final muestra la suma vigente unica de la cobertura,
      // aun cuando el movimiento de este endoso tenga suma cero.
      const groupTotalSum = contract.distributionSum === undefined || contract.distributionSum === null
        ? Number(fallbackGroupTotalSum)
        : Number(contract.distributionSum);
      const groupKey = g ? String(g.contractId) + '-' + String(g.lineId) : String(contract.contractId) + '-' + definition.key;
      // Retencion puede reutilizar el grupo de Cuota Parte; la fila visual
      // necesita una clave propia para que React no mezcle sus valores.
      const lineKey = groupKey + '-' + definition.key;
      const isCoinsurance = definition.key === 'COASEGURO';
      const coinsurance = isCoinsurance ? contractCoinsuranceTotals(contract) : null;
      const isCededLine = !isRetention && !isCoinsurance && definition.key !== 'NO TECNICA';
      const configuredRet = g && totals.distributionPercentageCed !== undefined
        ? Number(totals.distributionPercentageCed)
        : null;
      const configuredCed = g && totals.distributionPercentageRe !== undefined
        ? Number(totals.distributionPercentageRe)
        : null;
      const inferredRet = groupTotalPremium ? base.premiumRet / groupTotalPremium * 100 : 0;
      const inferredCed = groupTotalPremium ? base.premiumCed / groupTotalPremium * 100 : 0;
      const retentionPercentage = configuredRet === null ? inferredRet : configuredRet;
      const cededPercentage = configuredCed === null ? inferredCed : configuredCed;
      const finalPremiumRet = isRetention ? groupTotalPremium * reinsuranceBaseFactorForContract(contract) * retentionPercentage / 100 : 0;
      const finalSumRet = isRetention ? groupTotalSum * reinsuranceBaseFactorForContract(contract) * retentionPercentage / 100 : 0;
      const finalPremiumCed = isCededLine ? groupTotalPremium * reinsuranceBaseFactorForContract(contract) * cededPercentage / 100 : 0;
      const finalSumCed = isCededLine ? groupTotalSum * reinsuranceBaseFactorForContract(contract) * cededPercentage / 100 : 0;
      const manualSumField = isRetention ? 'manualRetentionSum' : 'manualCededSum';
      const manualPremiumField = isRetention ? 'manualRetentionPremium' : 'manualCededPremium';
      const displaySum = isCoinsurance ? coinsurance.sum : (totals[manualSumField] !== undefined ? Number(totals[manualSumField]) : (isRetention ? finalSumRet : finalSumCed));
      const displayPremium = isCoinsurance ? coinsurance.premium : (totals[manualPremiumField] !== undefined ? Number(totals[manualPremiumField]) : (isRetention ? finalPremiumRet : finalPremiumCed));
      const displayCommission = isCoinsurance ? coinsurance.commission : (isRetention ? 0 : (totals.manualCommission !== undefined ? Number(totals.manualCommission) : commission));
      const displayTax = isCoinsurance ? coinsurance.tax : (isRetention ? 0 : (totals.manualTax !== undefined ? Number(totals.manualTax) : tax));
      return {
        key: lineKey,
        groupKey: groupKey,
        contractLabel: definition.label,
        isRetention: isRetention,
        isCoinsurance: isCoinsurance,
        canViewReinsurers: isCededLine,
        manualPrefix: isRetention ? 'Retention' : 'Ceded',
        percentageField: isRetention ? 'proportionCed' : 'proportionRe',
        percentageConfigured: isCoinsurance || (g && totals[isRetention ? 'distributionPercentageCed' : 'distributionPercentageRe'] !== undefined),
        percentage: isCoinsurance ? coinsurancePercentageForContract(contract) : (g && totals[isRetention ? 'distributionPercentageCed' : 'distributionPercentageRe'] !== undefined
          ? Number(totals[isRetention ? 'distributionPercentageCed' : 'distributionPercentageRe'])
          : (g ? contractPercentage(g, isRetention ? 'proportionCed' : 'proportionRe') : 0)),
        // Los porcentajes pueden requerir precision adicional, pero los
        // importes de la distribucion siempre se manejan en centavos.
        sum: money(displaySum),
        premium: money(displayPremium),
        amountField: isRetention ? 'sumInsuredCedant' : 'sumInsuredRe',
        premiumField: isRetention ? 'premiumCedant' : 'premiumRe',
        premiumRet: money(finalPremiumRet),
        sumRet: money(finalSumRet),
        premiumCed: money(finalPremiumCed),
        sumCed: money(finalSumCed),
        commissionPercentage: isCoinsurance ? (coinsurance.premium ? coinsurance.commission / coinsurance.premium * 100 : 0) : (isRetention ? 0 : (g && totals.commissionPercentage !== undefined
          ? Number(totals.commissionPercentage)
          : ((finalPremiumCed || finalPremiumRet) ? Number((displayCommission / (finalPremiumCed || finalPremiumRet) * 100).toFixed(2)) : 0))),
        commission: money(displayCommission),
        taxPercentage: isCoinsurance ? (coinsurance.premium ? coinsurance.tax / coinsurance.premium * 100 : 0) : (isRetention ? 0 : (g && totals.taxPercentage !== undefined
          ? Number(totals.taxPercentage)
          : ((finalPremiumCed || finalPremiumRet) ? Number((displayTax / (finalPremiumCed || finalPremiumRet) * 100).toFixed(2)) : 0))),
        tax: money(displayTax),
        reinsuranceBalance: isRetention || isCoinsurance ? 0 : money(finalPremiumCed - displayCommission),
        movementPremium: money(premium)
      };
    });
    const totalSum = rows.reduce(function (sum, row) { return sum + Number(row.sum || 0); }, 0);
    const totalPremium = rows.reduce(function (sum, row) { return sum + Number(row.premium || 0); }, 0);
    const lastParticipating = rows.slice().reverse().find(function (row) {
      return Number(row.percentage || 0) > 0;
    });
    if (lastParticipating) {
      lastParticipating.sum = money(Number(lastParticipating.sum || 0) + Number(contract.distributionSum || 0) - totalSum);
      lastParticipating.premium = money(Number(lastParticipating.premium || 0) + Number(contract.movement || 0) - totalPremium);
    }
    rows.forEach(function (row) {
      if (!row.percentageConfigured) {
        row.percentage = totalSum ? placementPercentage(Number(row.sum || 0) / totalSum * 100) : 0;
      }
    });
    const hasFacultativeLine = rows.some(function (row) {
      const label = String(row.contractLabel || '').toUpperCase();
      const configured = row.percentageConfigured === true;
      return label.indexOf('FAC') >= 0 && (configured || (
        Math.abs(Number(row.sum || 0)) > 0.005
        || Math.abs(Number(row.premium || 0)) > 0.005
        || Math.abs(Number(row.percentage || 0)) > 0.000000001
      ));
    });
    rows.forEach(function (row) { row.hasFacultativeLine = hasFacultativeLine; });
    return rows;
  }

  function renderSelectedLines(contract, mode) {
    if (mode === 'movementDistribution') {
      // Caso fianzas: CP y FAC pueden repetir la misma cobertura y el comando
      // devuelve la variacion completa en ambos grupos. La variacion pertenece
      // a la cobertura, no a cada linea; sumar los totales de cada grupo
      // duplicaba el movimiento (por ejemplo, 687,375.01 x 2). Aqui solo se
      // deduplica la vista sintetica. El saldo final y el snapshot mantienen
      // los importes completos de cada linea para no alterar la persistencia.
      const movementByCoverage = {};
      (contract.groups || []).forEach(function (group) {
        (group.rows || []).forEach(function (item, index) {
          const coverageCode = configuredCoverageCode(item) || ('row-' + index);
          if (movementByCoverage[coverageCode]) return;
          movementByCoverage[coverageCode] = {
            sum: item.counts ? numberFrom(item, ['sumInsuredMovement']) : 0,
            premium: numberFrom(item, ['premiumMovement'])
          };
        });
      });
      const movementTotals = Object.keys(movementByCoverage).reduce(function (total, coverageCode) {
        const movement = movementByCoverage[coverageCode];
        total.sum += movement.sum;
        total.premium += movement.premium;
        return total;
      }, { sum: 0, premium: 0 });
      const finalDistributionRows = getDistributionRows(contract);
      const roundedPercentages = roundedSyntheticPercentages(finalDistributionRows);
      // El movimiento conserva la distribucion vigente de la poliza.
      // Solo cambia el importe aplicado, no el porcentaje de cada linea.
      const finalDistributionPremium = finalDistributionRows.reduce(function (total, row) {
        return total + (row.isCoinsurance ? 0 : Math.abs(Number(row.premium || 0)));
      }, 0);
      const rows = finalDistributionRows.map(function (row) {
        const group = (contract.groups || []).find(function (item) {
          return String(item.contractId) + '-' + String(item.lineId) === row.groupKey;
        });
        const policyPercentage = row.isCoinsurance
          ? 0
          : (finalDistributionPremium
            ? (roundedPercentages[row.key] !== undefined
              ? roundedPercentages[row.key]
              : Math.abs(Number(row.premium || 0)) / finalDistributionPremium * 100)
            : (roundedPercentages[row.key] !== undefined
              ? roundedPercentages[row.key]
              : Number(row.percentage || 0)));
        const movement = movementTotals;
        const factor = row.isCoinsurance
          ? coinsurancePercentageForContract(contract) / 100
          : reinsuranceBaseFactorForContract(contract) * policyPercentage / 100;
        const premium = money(movement.premium * factor);
        const sum = money(movement.sum * factor);
        const commissionRate = Number(row.premium || 0) ? Number(row.commission || 0) / Number(row.premium || 0) : 0;
        const taxRate = Number(row.premium || 0) ? Number(row.tax || 0) / Number(row.premium || 0) : 0;
        return Object.assign({}, row, {
          movementGroup: group,
          percentage: policyPercentage,
          sum: sum,
          premium: premium,
          commission: money(premium * commissionRate),
          tax: money(premium * taxRate),
          reinsuranceBalance: row.isRetention ? 0 : money(premium - (premium * commissionRate) - (premium * taxRate)),
          // Retención y No Técnica no tienen aceptantes que consultar.
          canViewReinsurers: !row.isRetention && row.contractLabel !== 'No Técnica'
        });
      });
      const selected = rows.find(function (row) {
        return row.canViewReinsurers && row.groupKey === selectedReinsuranceLineKey;
      }) || rows.find(function (row) { return row.canViewReinsurers; });
      const participants = selected && selected.movementGroup ? getLineParticipants(selected.movementGroup).map(function (item) {
        const factor = Number(item.split || 0) / 100;
        return Object.assign({}, item, {
          sumInsured: money(Number(selected.sum || 0) * factor),
          premium: money(Number(selected.premium || 0) * factor),
          commission: money(Number(selected.commission || 0) * factor),
          tax: money(Number(selected.tax || 0) * factor)
        });
      }) : [];
      const readonlyColumns = colsDistribution.map(function (column) {
        if (column.dataIndex === 'contractLabel') {
          return Object.assign({}, column, { render: function (v, row) {
            return <span className="axx-rea-line-label"><span>{v}</span>{row.canViewReinsurers ? <Button type="text" size="small" className="axx-folder-btn"
              aria-label={t('Ver reaseguradores')} title={t('Ver reaseguradores')}
              onClick={function (event) { event.stopPropagation(); setSelectedReinsuranceLineKey(row.groupKey); }}><FolderIcon /></Button> : null}</span>;
          } });
        }
        if (column.dataIndex === 'percentage') return Object.assign({}, column, { render: function (v) { return formatSyntheticPercentage(v); } });
        if (column.dataIndex === 'sum' || column.dataIndex === 'premium' || column.dataIndex === 'commission' || column.dataIndex === 'tax' || column.dataIndex === 'reinsuranceBalance') return Object.assign({}, column, { render: function (v) { return fmt(v); } });
        if (column.dataIndex === 'commissionPercentage' || column.dataIndex === 'taxPercentage') return Object.assign({}, column, { render: function (v, row) {
          const amount = column.dataIndex === 'commissionPercentage' ? row.commission : row.tax;
          return normalizeRatePercentage(v, row.hasFacultativeLine, row.premium, amount).toFixed(10);
        } });
        return column;
      });
      return <div className="axx-rea-line-detail">
        <Alert type="info" showIcon message={t('Distribución del Movimiento')} description={t('Valores informativos calculados únicamente sobre la porción cambiada por el endoso.')} />
        <Table size="small" pagination={false} rowKey="key" scroll={{ x: 1250 }} dataSource={rows} columns={readonlyColumns}
          summary={function (pageData) {
            const total = function (field) { return money(pageData.reduce(function (sum, row) { return sum + Number(row[field] || 0); }, 0)); };
            return <Table.Summary><Table.Summary.Row className="axx-rea-total-row">
              <Table.Summary.Cell index={0}><b>{t('Totales')}</b></Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">{placementPercentage(pageData.reduce(function (sum, row) { return sum + (row.isCoinsurance ? 0 : Number(row.percentage || 0)); }, 0)).toFixed(10)}</Table.Summary.Cell>
              <Table.Summary.Cell index={2} align="right">{fmt(total('sum'))}</Table.Summary.Cell>
              <Table.Summary.Cell index={3} align="right">{fmt(total('premium'))}</Table.Summary.Cell>
              <Table.Summary.Cell index={4}></Table.Summary.Cell>
              <Table.Summary.Cell index={5} align="right">{fmt(total('commission'))}</Table.Summary.Cell>
              <Table.Summary.Cell index={6}></Table.Summary.Cell>
              <Table.Summary.Cell index={7} align="right">{fmt(total('tax'))}</Table.Summary.Cell>
              <Table.Summary.Cell index={8} align="right">{fmt(total('reinsuranceBalance'))}</Table.Summary.Cell>
            </Table.Summary.Row></Table.Summary>;
          }} />
        {selected ? <div className="axx-coverage-participants axx-movement-participants"><div className="axx-coverage-participants-title">{t('Aceptantes de la línea')}</div>
          <Table size="small" pagination={false} rowKey={function (item, index) { return String(item.contactId || '') + '-' + String(item.brokerId || '') + '-' + index; }} dataSource={participants} columns={colsCoberturaAceptantes} />
        </div> : null}
      </div>;
    }
    if (mode === 'distribution') {
      const distributionRows = getDistributionRows(contract).map(function (row) {
        return Object.assign({}, row);
      });
      // GLOB-1201: the final balance grid uses a derived copy of the active
      // distribution. Apply the same cent-tolerance normalization used by
      // the movement grid when no effective FAC line exists. Real FAC keeps
      // its stored precision, and the persisted snapshot is not modified.
      roundedSyntheticPercentages(distributionRows);
      return <Table size="small" pagination={false} rowKey="key" scroll={{ x: 1250 }}
        dataSource={distributionRows} columns={colsDistribution}
        summary={function (pageData) {
          const total = function (field) { return money(pageData.reduce(function (sum, row) { return sum + Number(row[field] || 0); }, 0)); };
          return (
            <Table.Summary>
              <Table.Summary.Row className="axx-rea-total-row">
                <Table.Summary.Cell index={0}><b>{t('Totales')}</b></Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">{placementPercentage(pageData.reduce(function (sum, row) { return sum + (row.isCoinsurance ? 0 : Number(row.percentage || 0)); }, 0)).toFixed(10)}</Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">{fmt(total('sum'))}</Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">{fmt(total('premium'))}</Table.Summary.Cell>
                <Table.Summary.Cell index={4}></Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">{fmt(total('commission'))}</Table.Summary.Cell>
                <Table.Summary.Cell index={6}></Table.Summary.Cell>
                <Table.Summary.Cell index={7} align="right">{fmt(total('tax'))}</Table.Summary.Cell>
                <Table.Summary.Cell index={8} align="right">{fmt(total('reinsuranceBalance'))}</Table.Summary.Cell>
              </Table.Summary.Row>
            </Table.Summary>
          );
        }} />;
    }
    const groupsToRender = mode === 'reinsurers' && selectedReinsuranceLineKey
      ? contract.groups.filter(function (item) {
        return String(item.contractId) + '-' + String(item.lineId) === selectedReinsuranceLineKey;
      })
      : contract.groups;
    return groupsToRender.map(function (g) {
      const groupKey = String(g.contractId) + '-' + String(g.lineId);
      const groupRows = (g.rows || []).map(function (row) {
        return Object.assign({}, row, { _groupKey: groupKey });
      });
      const lineParticipants = getLineParticipants(g);
      return (
        <div key={mode + groupKey} className="axx-rea-line-detail">
          <div className="axx-rea-toolbar">
            <div className="axx-rea-summary">
              <b>{t('Contrato')}:</b> {g.contractId} {' | '} <b>{t('Linea')}:</b> {g.lineId} {' | '}
              <b>{t('Movimiento')}:</b> {conSigno(g.totals.movement)} {' | '}
              <b>{t('Coberturas que suman')}:</b> {g.totals.coveragesCounted}/{groupRows.length}
            </div>
          </div>
          {mode === 'coverage' ? (
            <Table size="small" pagination={false} rowKey="coverageCode" scroll={{ x: 1700 }}
              dataSource={groupRows} columns={colsRea}
              expandable={{
                expandedRowRender: function (row) {
                  const participants = getCoverageParticipants(g, row.coverageCode);
                  return <div className="axx-coverage-participants">
                    <div className="axx-coverage-participants-title">{t('Aceptantes de la cobertura')}</div>
                    <Table size="small" pagination={false} rowKey={function (item) {
                      return String(item.contactId || '') + '-' + String(item.brokerId || '') + '-' + String(row.coverageCode);
                    }} dataSource={participants} columns={colsCoberturaAceptantes} />
                  </div>;
                },
                rowExpandable: function (row) {
                  return getCoverageParticipants(g, row.coverageCode).length > 0;
                }
              }} />
          ) : null}
          {mode === 'reinsurers' ? (
            <>
            <div className="axx-rea-actions">
              <Button type="primary" size="small" onClick={function () { agregarAceptante(g); }}>
                {t('Agregar aceptante')}
              </Button>
              <Button size="small" onClick={guardarAceptantesMemoria}>
                {t('Guardar distribución')}
              </Button>
              <span>{t('Distribución de aceptantes')}</span>
            </div>
            <Table className="axx-aceptantes" size="small" pagination={false}
              rowKey={function (r) { return r.id || (r.cessionId + '-' + r.contactId + '-' + (r.brokerId || '')); }}
              dataSource={lineParticipants} columns={colsAceptantes}
              />
            </>
          ) : null}
        </div>
      );
    });
  }

  const colsCuotas = [
    { title: t('No. cuota'), dataIndex: 'number', width: 110, align: 'center' },
    { title: t('Importe actual'), dataIndex: 'currentAmount', width: 150, align: 'right', render: function (v) { return <span className="axx-antes">{fmt(v)}</span>; } },
    { title: t('Importe con endoso'), dataIndex: 'amount', width: 170, align: 'right', render: function (v, row) { return <span className={row.isNew ? 'axx-nuevo' : ''}>{fmt(v)}</span>; } },
    { title: t('Diferencia'), dataIndex: 'difference', width: 140, align: 'right', render: function (v) { return <span className={signo(v)}>{conSigno(v)}</span>; } },
    { title: t('Pagado'), dataIndex: 'paid', width: 130, align: 'right', render: function (v) { return fmt(v); } },
    { title: t('Fecha de vencimiento'), dataIndex: 'dueDate', width: 170, align: 'center', render: function (v, row) { return <span className={row.isNew ? 'axx-nuevo' : ''}>{day10(v)}</span>; } },
    { title: t('Movimiento'), dataIndex: 'isNew', width: 150, render: function (v) { return v ? <Tag color="blue">{t('Cuota del endoso')}</Tag> : <Tag>{t('Vigente')}</Tag>; } }
  ];

  // MSN-000027: fila de total de la grilla de cuotas.
  function renderPayPlanSummary(rows) {
    if (!rows || !rows.length) return null;
    const total = function (field) {
      return money(rows.reduce(function (sum, row) { return sum + Number(row[field] || 0); }, 0));
    };
    const newRows = rows.filter(function (row) { return row.isNew; }).length;
    return (
      <Table.Summary.Row className="axx-cuotas-total">
        <Table.Summary.Cell index={0} align="center"><b>{t('Total')}</b></Table.Summary.Cell>
        <Table.Summary.Cell index={1} align="right"><b className="axx-antes">{fmt(total('currentAmount'))}</b></Table.Summary.Cell>
        <Table.Summary.Cell index={2} align="right"><b>{fmt(total('amount'))}</b></Table.Summary.Cell>
        <Table.Summary.Cell index={3} align="right"><b className={signo(total('difference'))}>{conSigno(total('difference'))}</b></Table.Summary.Cell>
        <Table.Summary.Cell index={4} align="right"><b>{fmt(total('paid'))}</b></Table.Summary.Cell>
        <Table.Summary.Cell index={5} align="center">{rows.length} {t('cuota(s)')}</Table.Summary.Cell>
        <Table.Summary.Cell index={6}>{newRows ? newRows + ' ' + t('del endoso') : ''}</Table.Summary.Cell>
      </Table.Summary.Row>
    );
  }

  // MSN-000027: cantidad y frecuencia de las cuotas propias del endoso, validadas contra su vigencia.
  function renderInstallmentEditor() {
    if (!calc || !payPlanInfo) return null;
    const draftFrequency = Number(installmentDraft.frequency || payPlanInfo.frequency);
    const draftProblem = installmentProblem({ count: installmentDraft.count, frequency: draftFrequency });
    const busy = running || loading || installmentLoading;
    return (
      <div className="axx-cuotas-plan">
        <div className="axx-filtros">
          <div className="axx-campo">
            <label>{t('Cantidad de cuotas')}</label>
            <InputNumber id="numCuotasEndoso" min={1} precision={0} style={{ width: 120 }} value={installmentDraft.count} disabled={busy}
              onChange={function (value) { setInstallmentDraft({ count: value, frequency: draftFrequency }); setInstallmentError(null); }} />
          </div>
          <div className="axx-campo">
            <label>{t('Frecuencia')}</label>
            <Select id="selFrecuenciaCuotas" style={{ width: 150 }} value={draftFrequency} options={installmentFrequencies} disabled={busy}
              onChange={function (value) { setInstallmentDraft({ count: installmentDraft.count, frequency: value }); setInstallmentError(null); }} />
          </div>
          <Button id="btnAplicarCuotas" type="primary" loading={installmentLoading} disabled={busy || !installmentDirty || !!draftProblem}
            onClick={function () { aplicarCuotas({ count: installmentDraft.count, frequency: draftFrequency }); }}>
            {t('Aplicar cuotas')}
          </Button>
          <Button id="btnPagoUnico" disabled={busy || (payPlanInfo.count === 1 && !installmentDirty)}
            onClick={function () { aplicarCuotas({ count: 1, frequency: draftFrequency }); }}>
            {t('Pago único')}
          </Button>
        </div>
        <div className="axx-cuotas-ayuda">
          {t('Vigencia del endoso')}: <b>{day10(payPlanInfo.validity.start)}</b> {t('al')} <b>{day10(payPlanInfo.validity.end)}</b>.{' '}
          {t('Con frecuencia')} {frequencyLabel(draftFrequency).toLowerCase()} {t('caben como máximo')} <b>{installmentMaximum(draftFrequency)}</b> {t('cuota(s)')}.{' '}
          {t('Plan aplicado')}: <b>{payPlanInfo.count === 1
            ? t('pago único')
            : payPlanInfo.count + ' ' + t('cuotas') + ', ' + t('frecuencia') + ' ' + frequencyLabel(payPlanInfo.frequency).toLowerCase()}</b>.
        </div>
        {draftProblem ? <Alert type="error" showIcon style={{ marginBottom: 8 }} message={draftProblem} /> : null}
        {!draftProblem && installmentDirty
          ? <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={t('Aplique los cambios de las cuotas: el endoso se ejecuta con el plan que muestra la grilla.')} />
          : null}
      </div>
    );
  }

  const css = `
.axx299 { display:flex; flex-direction:column; min-width:0; overflow:hidden; font-size:13px; }
.axx299 .axx-topbar { display:flex; align-items:center; gap:8px; padding:4px 0; margin:0 4px 2px 4px;
          background:transparent; border:1px solid #e6ebf2; border-radius:6px; }
.axx299 .axx-topbar > * { margin-left:4px; }
.axx299 .axx-topbar .axx-return-btn { margin-left:auto; }
.axx299 .axx-status { background:#1677ff; color:#fff;
          padding:4px 10px; border-radius:4px; margin:0 4px 4px 4px; font-size:13px; }
.axx299 .axx-status b { color:#fff; }
.axx299 .axx-tabs { min-width:0; margin:0 4px; }
.axx299 .axx-tabs .ant-tabs-tabpane-hidden { display:none !important; }
.axx299 .axx-tabs .ant-tabs-content { min-width:0; }
.axx299 .axx-tabs .ant-tabs-tabpane-active { min-width:0; }
.axx299 .axx-tabs .ant-tabs-tab { border:1px solid #cbd1d8 !important; border-radius:6px 6px 0 0 !important;
          margin-right:2px !important; background:#f7f9fb; position:relative; }
.axx299 .axx-tabs .ant-tabs-tab-active { border-color:#1677ff !important; background:#fff; }
.axx299 .axx-tabs .ant-tabs-tab-active .ant-tabs-tab-btn { color:#1677ff; }
.axx299 .axx-tabs .ant-tabs-tab-active::after { content:''; position:absolute; left:0; right:0; bottom:-1px;
          height:1px; background:#fff; }
.axx299 .axx-panel { border:1px solid #cbd1d8; border-top:none; background:#fff; min-width:0; }
.axx299 .axx-panel .ant-card { border:none; }
.axx299 .axx-panel .ant-card-body { padding:4px; }
.axx299 .ant-table-wrapper { border:1px solid #cbd1d8; min-width:0; }
.axx299 .ant-table-thead > tr > th { background:#bfbfbf !important; color:#262626;
          border-right:1px solid #cbd1d8 !important; border-bottom:1px solid #cbd1d8 !important;
          font-size:12px; line-height:18px; padding:5px 8px !important; }
.axx299 .ant-table-thead > tr > th:last-child { border-right:none !important; }
.axx299 .ant-table-thead > tr > th::before { display:none !important; }
.axx299 .ant-table-tbody > tr > td { border-right:none !important;
          border-bottom:1px solid #cbd1d8 !important; font-size:12px; line-height:18px;
          padding:5px 8px !important; }
.axx299 .ant-table-tbody > tr:hover > td { background:#b7d7ff !important; }
.axx299 .ant-table-tbody > tr.ant-table-row-selected > td { background:#86b4ff !important; }
/* Valores anteriores en rojo, valores nuevos en azul (criterio de la grilla antes/despues) */
.axx299 .axx-antes { color:#cf1322; }
.axx299 .axx-nuevo { color:#1677ff; }
.axx299 .axx-monto-pos { color:#237804; }
.axx299 .axx-monto-neg { color:#cf1322; }
.axx299 .axx-monto-cero { color:#262626; font-weight:normal; }
.axx299 .axx-btn-sec, .axx299-modal .axx-btn-sec { border-color:#8f9aa7 !important; }
.axx299 .ant-btn[disabled], .axx299-modal .ant-btn[disabled] {
          border-color:#6f7b88 !important; opacity:1 !important; }
.axx299 .axx-pie { padding:4px 8px; text-align:right; }
.axx299 .axx-filtros { display:flex; flex-wrap:wrap; align-items:flex-end; gap:10px; padding:6px 4px; }
.axx299 .axx-campo { display:flex; flex-direction:column; }
.axx299 .axx-cuotas-ayuda { padding:2px 4px 8px; color:#595959; }
.axx299 .axx-cuotas-total td { background:#fafafa; }
.axx299 .axx-campo label { font-size:12px; color:#5a6572; margin-bottom:2px; }
.axx299-modal .ant-modal-body { font-size:13px; }
.axx299 .axx-aceptantes-barra { display:flex; align-items:center; gap:8px; }
.axx299 .axx-rea-toolbar { display:flex; align-items:center; flex-wrap:wrap; gap:8px; padding:6px 8px; margin-bottom:4px; background:#e6f4ff; border:1px solid #91caff; border-radius:4px; color:#1f1f1f; }
.axx299 .axx-rea-toolbar .axx-rea-summary { display:flex; align-items:center; flex-wrap:wrap; gap:4px; font-size:12px; }
.axx299 .axx-rea-toolbar .axx-rea-summary b { color:#1677ff; }
.axx299 .axx-rea-editor { display:flex; flex-wrap:wrap; align-items:flex-end; gap:8px; padding:6px; margin-bottom:4px; background:#f7f9fb; border:1px solid #d9e2ec; }
.axx299 .axx-rea-editor-label { font-weight:600; color:#334155; margin-right:4px; }
.axx299 .axx-rea-editor label { display:flex; flex-direction:column; gap:2px; color:#5a6572; font-size:11px; }
.axx299 .axx-rea-editor .ant-input-number { width:105px; }
.axx299 .axx-rea-line-detail { margin-top:8px; padding:4px; border:1px solid #d9e2ec; background:#fff; }
.axx299 .axx-rea-detail-tabs .ant-table-summary .axx-rea-total-row > td { background:#86b4ff !important; color:#0b1f3a; font-weight:700; }
.axx299 .axx-rea-line-label { display:flex; align-items:center; justify-content:space-between; gap:6px; }
.axx299 .axx-folder-btn { color:#1677ff; min-width:24px; height:24px; padding:2px 4px; }
.axx299 .axx-folder-btn:hover { color:#0958d9; background:#e6f4ff; }
.axx299 .axx-rea-detail-tabs .ant-input-number-input { text-align:right !important; }
.axx299 .axx-coverage-participants { margin:0 8px 4px 24px; padding:6px; background:#f7f9fb; border:1px solid #d9e2ec; }
.axx299 .axx-movement-participants { margin:0; padding:0; border:none; background:transparent; }
.axx299 .axx-movement-participants .axx-coverage-participants-title { margin:4px 0; }
.axx299 .axx-coverage-participants-title { margin-bottom:4px; color:#334155; font-weight:600; font-size:12px; }
.axx299 .axx-coverage-participants .ant-table-wrapper { border:1px solid #d9e2ec; }
.axx299 .axx-rea-actions { display:flex; align-items:center; gap:8px; padding:6px 8px; margin-bottom:6px; background:#e6f4ff; border:1px solid #91caff; border-radius:4px; color:#334155; font-size:12px; }
.axx299 .axx-execution-mask { position:fixed; inset:0; z-index:1000000; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.58); cursor:wait; }
.axx299 .axx-execution-mask > div { display:flex; align-items:center; gap:10px; padding:14px 18px; background:#fff; border:1px solid #91caff; border-radius:6px; box-shadow:0 4px 16px rgba(0,0,0,.16); color:#1677ff; font-weight:600; }
`;

  // MSN-000027: cantidad o frecuencia cambiadas sin aplicar; el endoso se ejecuta con el plan que muestra la grilla.
  const installmentDirty = !!(payPlanInfo && (Number(installmentDraft.count) !== payPlanInfo.count
    || (Number(installmentDraft.count) > 1 && Number(installmentDraft.frequency) !== payPlanInfo.frequency)));
  const puedeEjecutar = !!(calc && calc.rows && calc.rows.length && !running && reinsuranceConfirmed);
  const reinsuranceValidation = calc && sim
    ? validateReinsuranceDistribution()
    : { ok: false, errors: [t('La distribución de reaseguro todavía no está cargada.')] };
  const openedWithPolicy = /[?&]policyId=\d+/.test(String(window.location.href || ''));

  return (
    <DefaultPage title={t('Endoso de cambio de vigencia por cobertura')} subTitle={policy ? policy.code : ''}>
      <div className="axx299">
        <style>{css}</style>

        {running ? (
          <div className="axx-execution-mask" role="alert" aria-busy="true">
            <div><Spin size="small" /> {t('Procesando endoso, espere por favor...')}</div>
          </div>
        ) : null}

        <div className="axx-status">
          <b>{t('Poliza')}:</b> {policy ? policy.code + ' — ' + ((policy.Product && (policy.Product.name || policy.Product.description)) || policy.productCode) + ' — ' + ((policy.Currency && (policy.Currency.name || policy.Currency.description)) || policy.currency) : t('sin cargar')}
          {policy ? <span>{' | '}<b>{t('Estado')}:</b> {policy.entityState === 'ACTIVE' ? t('Activo') : (policy.entityState === 'INACTIVE' ? t('Inactivo') : t(policy.entityState))}</span> : null}
          {calc ? <span>{' | '}<b>{t('Movimiento')}:</b> {calc.direction === 'EXTENSION' ? t('Extension') : t('Reduccion')} ({calc.deltaDays} {t('dias')})</span> : null}
        </div>

        <div className="axx-topbar">
          {!openedWithPolicy ? (
            <>
            <span>{t('Poliza')}</span>
            <Input id="txtBuscarPoliza" style={{ width: 200 }} placeholder={t('Numero o codigo')}
              value={buscarPoliza} onChange={function (e) { setBuscarPoliza(e.target.value); }}
              onPressEnter={buscar} />
            <Button id="btnBuscarPoliza" onClick={buscar} loading={loading}>{t('Cargar poliza')}</Button>
            {!policy ? <span style={{ color: '#5a6572' }}>{t('Abra la vista desde la poliza o indique aqui su numero o codigo')}</span> : null}
            </>
          ) : null}
          <Button type="primary" onClick={confirmarReaseguro} disabled={!calc || running}>
            {t('Confirmar reaseguro')}
          </Button>
          <Button id="btnEjecutar" type="primary" disabled={!puedeEjecutar} loading={running}
            onClick={function () {
              if (installmentDirty || installmentLoading) {
                setTab('cuotas');
                setError(t('Aplique o descarte los cambios de las cuotas del endoso antes de ejecutar.'));
                return;
              }
              setNote(''); setNoteTouched(false); setModal(true);
            }}>
            {t('Ejecutar endoso')}
          </Button>
          <Button className="axx-btn-sec axx-return-btn" icon={<ReturnIcon />} onClick={retornarAPoliza} disabled={!policyId || running}>
            {t('Retornar')}
          </Button>
        </div>

        {error ? <Alert className="axx-alerta" type="error" showIcon message={error} closable onClose={function () { setError(null); }} /> : null}

        {result ? (
          <Alert type={result.ok === false ? 'error' : 'success'} showIcon
            message={result.ok === false ? t('El endoso no se completo') : t('Endoso procesado')}
            description={result.msg} closable onClose={function () { setResult(null); }} />
        ) : null}

        {result && result.persistedDistribution && result.persistedDistribution.length ? (
          <div className="axx-panel">
            <Table className="axx-persistida" size="small" pagination={false} rowKey="id"
              dataSource={result.persistedDistribution} columns={colsPersistida}
              title={function () {
                return t('Cesion escrita por el endoso') + (result.rounding && result.rounding.length
                  ? ' — ' + t('con ajuste de redondeo de un centavo en') + ' ' + result.rounding.length + ' ' + t('importe(s)')
                  : '');
              }} />
          </div>
        ) : null}

        <Tabs className="axx-tabs" activeKey={tab} onChange={setTab} type="card"
          items={[
            {
              key: 'calc', label: t('Calculo de cobertura'), children: (
                <div className="axx-panel">
                  <Card bordered={false}>
                    <div className="axx-filtros">
                      <div className="axx-campo" style={{ minWidth: 260 }}>
                        <label>{t('Cobertura a endosar')}</label>
                        <Select id="cbxCobertura" value={covCode} style={{ width: 260 }}
                          onChange={function (v) {
                            setCovCode(v);
                            const selectedCoverage = (policy && Array.isArray(policy.Coverages)
                              ? policy.Coverages.find(function (item) { return txt(item.code) === txt(v); })
                              : null) || eligible.find(function (item) { return item.code === v; });
                            setNewEnd(selectedCoverage && selectedCoverage.end
                              ? moment(day10(selectedCoverage.end), 'YYYY-MM-DD', true)
                              : null);
                            invalidate();
                          }}
                          options={eligible.map(function (c) { return { value: c.code, label: c.code + ' — ' + c.name }; })} />
                      </div>
                      <div className="axx-campo">
                        <label>{t('Fecha final actual')}</label>
                        <Input id="txtFinActual" readOnly style={{ width: 140 }} value={selectedPolicyCoverage ? day10(selectedPolicyCoverage.end) : ''} />
                      </div>
                      <div className="axx-campo">
                        <label>{t('Nueva fecha final')}</label>
                        <DatePicker id="dtpNuevoFin" style={{ width: 150 }} value={newEnd}
                          onChange={function (v) { setNewEnd(v); invalidate(); }} />
                      </div>
                      <div className="axx-campo">
                        <label>{t('Recargo')}</label>
                        <InputNumber id="numRecargo" min={0} step={1} style={{ width: 120 }} value={surcharge}
                          onChange={function (v) { onAjuste('surcharge', v); }} />
                      </div>
                      <div className="axx-campo">
                        <label>{t('Descuento')}</label>
                        <InputNumber id="numDescuento" min={0} step={1} style={{ width: 120 }} value={discount}
                          onChange={function (v) { onAjuste('discount', v); }} />
                      </div>
                      <Button id="btnCalcular" type="primary" loading={loading}
                        disabled={!covCode || !newEnd} onClick={calcular}>{t('Calcular endoso')}</Button>
                    </div>

                    <Spin spinning={loading}>
                      {calc ? (
                        <div>
                          <Table className="axx-grilla" size="small" pagination={false} rowKey="code"
                            dataSource={filasGrilla} columns={colsGrid} scroll={{ y: altoGrilla }} />
                          <div style={{ height: 8 }} />
                          <Table className="axx-resumen" size="small" pagination={false} rowKey="key"
                            dataSource={filasResumen} columns={colsResumen}
                            title={function () { return t('Resumen de facturacion') + ' (' + calc.billing.currency + ')'; }} />
                          <div className="axx-pie">
                            {t('Movimiento')}: <span className={signo(calc.billing.movement.premium)}>{conSigno(calc.billing.movement.premium)}</span>
                            {' '}{t('prima')} {' | '}
                            <span className={signo(calc.billing.movement.tax)}>{conSigno(calc.billing.movement.tax)}</span> {t('impuesto')} {' | '}
                            <span className={signo(calc.billing.movement.total)}>{conSigno(calc.billing.movement.total)}</span> {t('total')}
                            {' | '}{t('Fecha efectiva')}: {day10(calc.effectiveDate)}
                          </div>
                        </div>
                      ) : <Empty description={t('Indique la nueva fecha final y pulse Calcular endoso')} />}
                    </Spin>
                  </Card>
                </div>
              )
            },
            {
              key: 'rea', label: t('Reinsurance'), children: (
                <div className="axx-panel">
                  <Card bordered={false}>
                    <Alert type="info" showIcon
                      message={t('Distribución de reaseguro')} />
                    <Spin spinning={simLoading}>
                      {!calc ? <Empty description={t('Calcule el endoso en la primera pestania')} /> : null}
                      {calc && sim && sim.contracts && sim.contracts.length ? (
                        <div>
                          <Table className="axx-rea-contracts" size="small" pagination={false} rowKey="key"
                            dataSource={contractRows} columns={colsContracts}
                            rowSelection={{ type: 'radio', selectedRowKeys: selectedReinsuranceKey ? [selectedReinsuranceKey] : [], onChange: function (keys) {
                              setSelectedReinsuranceKey(keys[0] || null);
                              setSelectedReinsuranceLineKey(null);
                              setReinsurersReady(false);
                              setReaDetailTab('distribution');
                            } }}
                            onRow={function (row) { return { onClick: function () { setSelectedReinsuranceKey(row.key); } }; }} />
                          {contractRows.filter(function (row) { return row.key === selectedReinsuranceKey; }).map(function (contract) {
                            return (
                              <Tabs className="axx-rea-detail-tabs" type="card" activeKey={reaDetailTab} onChange={setReaDetailTab}>
                                <Tabs.TabPane tab={t('Distribución del Movimiento')} key="movementDistribution">
                                  {renderSelectedLines(contract, 'movementDistribution')}
                                </Tabs.TabPane>
                                <Tabs.TabPane tab={t('Distribucion')} key="distribution">
                                  <div className="axx-rea-actions">
                                    <Button type="primary" onClick={guardarDistribucionMemoria}>{t('Guardar')}</Button>
                                    <span>{t('Distribución de reaseguro')}</span>
                                  </div>
                                  {renderSelectedLines(contract, 'distribution')}
                                </Tabs.TabPane>
                                <Tabs.TabPane tab={t('Reaseguradores')} key="reinsurers" disabled={!reinsurersReady}>
                                  {reinsurersReady ? renderSelectedLines(contract, 'reinsurers') : <Empty description={t('Seleccione ver aceptantes en una línea cedida')} />}
                                </Tabs.TabPane>
                                <Tabs.TabPane tab={t('Coaseguro')} key="coinsurance">
                                  {renderCoinsuranceTab()}
                                </Tabs.TabPane>
                                <Tabs.TabPane tab={t('Cobertura')} key="coverage">
                                  {renderSelectedLines(contract, 'coverage')}
                                </Tabs.TabPane>
                              </Tabs>
                            );
                          })}
                          {sim.warnings && sim.warnings.length
                            ? <Alert type="warning" showIcon message={sim.warnings.join(' | ')} /> : null}
                          {!reinsuranceValidation.ok
                            ? <Alert type="error" showIcon message={t('La distribución no permite ejecutar el endoso')} description={reinsuranceValidation.errors.join(' ')} />
                            : <Alert type="success" showIcon message={t('La distribución de reaseguro es válida para ejecutar')} />}
                          <div className="axx-pie">
                            {t('Prima final del endoso')}: {fmt(calc.billing.premium.after)} {' | '}
                            {t('Prima final distribuida')}: {fmt(calc.billing.premium.after)} {' | '}
                            {t('Estado')}: {' '}
                            {reinsuranceValidation.ok ? <Tag color="blue">{t('Cuadrado')}</Tag> : <Tag color="red">{t('Descuadrado')}</Tag>}
                          </div>
                        </div>
                      ) : null}
                      {calc && sim && (!sim.contracts || !sim.contracts.length)
                        ? <Empty description={sim.msg || t('La poliza no tiene reaseguro vigente para este movimiento')} /> : null}
                    </Spin>
                  </Card>
                </div>
              )
            },
            {
              key: 'cuotas', label: t('Vista previa de cuotas'), children: (
                <div className="axx-panel">
                  <Card bordered={false}>
                    {!calc ? (
                      <Alert type="info" showIcon style={{ marginBottom: 8 }}
                        message={t('Calcule el endoso para ver la vista previa de las cuotas.')} />
                    ) : null}
                    {renderInstallmentEditor()}
                    {calc && installmentError ? <Alert type="error" showIcon style={{ marginBottom: 8 }} message={installmentError} /> : null}
                    <Spin spinning={installmentLoading}>
                      <Table className="axx-grilla" size="small" bordered pagination={false} rowKey="key"
                        dataSource={calc ? payPlanPreview : []} columns={colsCuotas} summary={renderPayPlanSummary}
                        locale={{ emptyText: t('Calcule el endoso para ver la vista previa de las cuotas.') }} />
                    </Spin>
                  </Card>
                </div>
              )
            }
          ]} />

        <Modal wrapClassName="axx299-modal" title={t('Confirmar ejecucion del endoso')} open={modal}
          okText={t('Confirmar')} cancelText={t('Cancelar')} confirmLoading={running}
          okButtonProps={{ id: 'btnConfirmar', disabled: running }}
          onOk={ejecutar}
          onCancel={function () { if (!running) { setModal(false); } }}>
          <div>
            {calc ? (
              <div style={{ marginBottom: 8 }}>
                {t('Cobertura modificada')}: <b>{calc.rows[0].code}</b><br />
                {t('Cambio de vigencia')}: <b>{conSigno(moment(calc.rows[0].newEnd).startOf('day').diff(moment(calc.rows[0].oldEnd).startOf('day'), 'days'))} {t('dias')}</b><br />
                {t('Prima del endoso')}: <b>{conSigno(calc.billing.movement && calc.billing.movement.premium)}</b> {calc.billing.currency}<br />
                {t('Total del endoso')}: <b>{conSigno(calc.billing.movement && calc.billing.movement.total)}</b> {calc.billing.currency}
                {payPlanInfo ? (
                  <span><br />{t('Cuotas del endoso')}: <b>{payPlanInfo.count === 1
                    ? t('pago único')
                    : payPlanInfo.count + ' ' + t('cuotas') + ', ' + t('frecuencia') + ' ' + frequencyLabel(payPlanInfo.frequency).toLowerCase()}</b></span>
                ) : null}
              </div>
            ) : null}
            <label>{t('Observacion')} *</label>
            <Input.TextArea id="txtObservacion" rows={3} value={note} maxLength={500}
              onChange={function (e) { setNote(e.target.value); setNoteTouched(true); }} />
            {noteTouched && !txt(note)
              ? <div style={{ color: '#cf1322' }}>{t('La observacion es obligatoria')}</div> : null}
          </div>
        </Modal>
      </div>
    </DefaultPage>
  );
}
