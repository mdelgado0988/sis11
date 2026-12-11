//block
//noreplace

/*
  *@name: cmdCalculatePremiumSuretyBond
  *@Purpose: Comando que realiza cotización de productos de fianzas 
  *@Autor: Michael Delgado
  *@Email: michael.delgado@axxis-systems.com
  *@Created: 18/04/2026
  *@Input: {poliza:_pol,action:_action,extra:_pol.jChangeDto,coverageSumOverrides?}
  *@Output: [{ code, limit, premium, dedutible, description }]
*/

// The quote chain provides the policy as `pol`, while direct callers use
// `poliza`. Support both contracts and derive sum changes from Change.jChangeDto.
const poliza = context.poliza || context.pol || {};
const action = context.action || poliza.action;
const extra = context.extra || poliza.jChangeDto;
const coverageSumOverrides = context.coverageSumOverrides;
const objectDefinitionCode = "OBJFIANZA";
let tarifas;
let oaUserData;
let resultCoverages = [];

try {

  const changeData = getChangeData();
  const additionalData = parseChangeObject(changeData.jAdditional || poliza.jAdditional);
  const endorsementType = getEndorsementType();
  const endorsementAction = String(action || poliza.action || "").toLowerCase();
  const changeCoverageSumOverrides = getChangedCoverageSums();
  const additionalCoverageSumOverrides = getAdditionalCoverageSumOverrides(additionalData);
  const resolvedCoverageSumOverrides = Object.assign(
    {},
    changeCoverageSumOverrides,
    additionalCoverageSumOverrides,
    coverageSumOverrides && typeof coverageSumOverrides === "object" ? coverageSumOverrides : {}
  );
  const isProceedOrder = (endorsementAction === "changeterm" || endorsementAction === "changecoverage")
    && endorsementType === "PROCEEDORDER";
  // A ChangeCoverage with a different limit for an existing coverage is the
  // sum-change endorsement. Date-only changes retain the legacy shortcut.
  const isInsuredSumSurety = endorsementType === "CHANGE_INSURED_SUM_SURETY"
    || Object.keys(changeCoverageSumOverrides).length > 0
    || Object.keys(additionalCoverageSumOverrides).length > 0;
  const newCapital = n(changeData.newCapital);
  const oldCapital = n(changeData.oldCapital !== undefined ? changeData.oldCapital : poliza.insuredSum);
  const capitalAdjustment = n(changeData.surcharge !== undefined ? changeData.surcharge : additionalData.surcharge)
    - n(changeData.discount !== undefined ? changeData.discount : additionalData.discount);
  const coverageAdjustmentMap = additionalData.adjustmentByCoverage && typeof additionalData.adjustmentByCoverage === "object"
    ? additionalData.adjustmentByCoverage : null;
  const amendmentAdjustmentCodes = Array.isArray(additionalData.adjustmentAppliedByAmendments)
    ? additionalData.adjustmentAppliedByAmendments : [];
  const isCapitalChange = endorsementAction === "changepolicycapital"
    || endorsementAction === "capitalchange"
    || (newCapital > 0 && oldCapital > 0 && Math.abs(newCapital - oldCapital) > 0.009);
  // InclusionCobertura y ExclusionCobertura tambien distribuyen el ajuste
  // manual sobre las coberturas que participan en el movimiento. Antes esta
  // ruta solo se activaba para cambios de capital, por lo que el comando
  // recalculaba la prima bruta y terminaba ignorando el recargo/descuento.
  const isIntegralCoverageMovement = endorsementType === "INCLUSIONCOBERTURA"
    || endorsementType === "EXCLUSIONCOBERTURA";

  setResultCoverages();

  // An order-of-proceeding endorsement only moves coverage dates. Keep the
  // current coverage values and skip tariff/object calculations completely.
  if (isProceedOrder) {
    setCurrentCoverageValues();
    return resultCoverages;
  }

  // MSN-000011 rev.2 (option A): a Recargo/Descuento endorsement (view 31:
  // action ChangeLoading, endorsementType LOADING) only changes the loading
  // percentage. Keep each coverage's current base premium, sum, deductible and
  // dates; the engine applies the endorsement percentage on top
  // (premium = base premium x (1 + total %)). Re-rating here moved migrated
  // premiums to today's tariff (the 100.00 minimum of 312/314) and view 31
  // blocked the endorsement.
  const isLoadingEndorsement = endorsementAction === "changeloading"
    && String(endorsementType || additionalData.endorsementType || "").toUpperCase() === "LOADING";
  if (isLoadingEndorsement) {
    setLoadingCoverageValues();
    return resultCoverages;
  }

  // Ordinary ChangeCoverage endorsements use the originally issued premium.
  // CHANGE_INSURED_SUM_SURETY is the exception: it must resolve tariff sums,
  // while its caller still prorates premiums from the issued values.
  if (endorsementAction === "changecoverage" && !isInsuredSumSurety) {
    setChangeCoveragePremiums();
    return resultCoverages;
  }

  log("Calculando tarifas");
  setTarifas();

  log("Calculando objeto asegurado");
  setInsuredObject();

  if (isInsuredSumSurety) {
    applyCoverageSumOverrides(resolvedCoverageSumOverrides);
  }

  // Make every configured coverage sum available to tariff formulas. Covers
  // that are optional in the policy start at zero and overwrite this value
  // only when they are actually quoted below.
  setCoverageFormulaDefaults();
  setCoverageParameterDefaults();

  if (isCapitalChange) {
    if (newCapital <= 0) {
      throw new Error("La nueva suma asegurada debe ser mayor que cero.");
    }

    // Las formulas de tarifa deben evaluar la suma final solicitada por el
    // endoso, no el valor que todavia permanece guardado en el objeto asegurado.
    oaUserData.suma_afianzada = newCapital;
  }

  log("Estableciendo coberturas");
  resultCoverages = [];
  setResultCoverages();

  log("Iterando coberturas para cálculos");
  
  // 312 and 314 can depend on values calculated by the other surety
  // coverages. Quote them last without changing the policy/output order.
  const coveragesForQuotation = (poliza.Coverages || []).slice().sort((left, right) => {
    const priority = { "312": 1, "314": 2 };
    return (priority[String(left.code)] || 0) - (priority[String(right.code)] || 0);
  });

  for (let cov of coveragesForQuotation) {

    const resultCoverage = resultCoverages.find(x => x.code == cov.code);
    // La vigencia pertenece a la configuración de la cobertura, no a una
    // condición de tarifa. Así se conserva aunque ninguna tarifa aplique.
    const cobtar = (oaUserData.cobtar || []).find(x => String(x.COVERAGECODE) === String(cov.code));
    const tariffDates = getTariffCoverageDates(cobtar);
    resultCoverage.fini = tariffDates.start;
    resultCoverage.ffin = tariffDates.end;
    const overrideKey = Object.keys(resolvedCoverageSumOverrides)
      .find(code => String(code) === String(cov.code));
    const insuredSumOverride = overrideKey === undefined
      ? (isCapitalChange ? newCapital : null)
      : resolvedCoverageSumOverrides[overrideKey];
    const obj = getQuotationObject(
      cov.code,
      insuredSumOverride
    );

    //log(`obj: $${JSON.stringify(obj)}`);

    log(`Tarificando cobertura: ${cov.code}`);
    
    //find configs by coverageCode
    const configs = tarifas.filter(x => x.ccobertura == cov.code);
    for (let tarifa of configs) {
      
      log(`Condición: ${tarifa.condicion}`);
      const condicion = evalConfig(obj, tarifa.condicion);      

      //log(`Condición res: ${condicion}`);

      //Si encuentro condición en verdadero recupero los valores y no continuo;
      if(condicion){

        log(`Evaluando suma: ${tarifa.sumaasegurada}`);
        resultCoverage.limit = evalConfig(obj, tarifa.sumaasegurada);    
        resultCoverage.limit = n(resultCoverage.limit);   // a dos decimales
        resultCoverage.tariffApplied = true;
        oaUserData[`SUMA${cov.code}`] = resultCoverage.limit;

        log(`Evaluando prima: ${tarifa.prima}`);
        //log(`objeto: ${JSON.stringify(obj)}`);
        resultCoverage.premium = evalConfig(obj, tarifa.prima);    
        resultCoverage.premium = n(resultCoverage.premium);   // a dos decimales
        oaUserData[`PRIMA${cov.code}`] = resultCoverage.premium;

        log(`Evaluando deducible}: ${tarifa.deducible}`);
        resultCoverage.dedutible = evalConfig(obj, tarifa.deducible);    
        resultCoverage.dedutible = n(resultCoverage.dedutible);   // a dos decimales
        // MSN-000275: deducible mínimo de la fila (columna deducibleMinimo, fórmula como las demás columnas).
        // Si el deducible calculado es menor que el mínimo, aplica el mínimo; 0 o vacío no cambia nada.
        const deducibleMinimo = n(evalConfig(obj, tarifa.deducibleMinimo));
        if (deducibleMinimo > 0 && resultCoverage.dedutible < deducibleMinimo) resultCoverage.dedutible = deducibleMinimo;
        oaUserData[`DEDU${cov.code}`] = resultCoverage.dedutible;

        log(`Evaluando etiqueta}: ${tarifa.etiqueta}`);
        resultCoverage.description = evalConfig(obj, tarifa.etiqueta);    
        oaUserData[`DES${cov.code}`] = resultCoverage.description;

        //Asigno los cobtar de las cobs para usarlas.
        (obj.params || []).forEach(p => {
          oaUserData[`${p}_${cov.code}`] = obj[p];
        });     

        break;
      }
      
    }

  }

  if ((isCapitalChange || isIntegralCoverageMovement) && Math.abs(capitalAdjustment) > 0.009) {
    if (isIntegralCoverageMovement && coverageAdjustmentMap && Object.keys(coverageAdjustmentMap).length) {
      applyCoverageAdjustmentMap(resultCoverages, coverageAdjustmentMap, capitalAdjustment, amendmentAdjustmentCodes);
    } else {
      applyCapitalAdjustment(resultCoverages, poliza.Coverages || [], capitalAdjustment);
    }
  }

  return resultCoverages
  
}
catch(error){
  throw `@${error.toString()}`;
}

function getQuotationObject(coverageCode, insuredSumOverride) {

  log(`Calculando objeto cov: ${coverageCode}`);
  
  // clonar objeto base    
  const obj = JSON.parse(JSON.stringify(oaUserData));

  const isNullOrEmpty = (value) => {
    if (value === null || value === undefined) return true;  
    if (typeof value === "string")
      return value.trim().length === 0;
    
    return false; // números, booleanos, objetos, etc. NO son vacíos
  };

  // buscar en cobtar y asignar valores
  let item = (oaUserData.cobtar || []).find(x => x.COVERAGECODE == coverageCode);

  //Cuando sea null validamos por cualquier eventualidad
  if (!item){
    item = {}
    //si existen campos en cobtar los voy a llenar vacíos para evitar fallos
    if((oaUserData.cobtar || []).length > 0){      
      Object.entries(oaUserData.cobtar[0]).forEach(([key, value]) => {
        if(key != "COVERAGECODE" && key != "coverageName")
        item[key] = "0";
      });
    }
    
  }
    
  Object.entries(item).forEach(([key, value]) => {
    obj[key] = isNullOrEmpty(value) ? "0" : value;
    if(!obj.params) obj.params = [];
    if(key != 'COVERAGECODE') obj.params.push(key);
  });

  //Convertimos a números valores sencibles:
  obj.suma_afianzada = insuredSumOverride !== null
    && insuredSumOverride !== undefined
    ? n(insuredSumOverride)
    : n(obj.suma_afianzada);

  //Calculo de factor de vigencia, ojo
  //* calculamos la duración de la cobertura
  const coveragePolicy = poliza.Coverages.find(x => x.code == coverageCode);
  // Each coverage owns its duration. Do not reuse a duration from another
  // coverage when the hidden form uses a slightly different field name.
  const qDuration = getCoverageDuration(item);
  
  obj["VIGENCIA_FACTOR"] = (qDuration >= 365) ? Number((qDuration / 365).toFixed(4)) : 1;  

  //Normalizamos nombres de los campos del DT para evitar problemas con caracteres especiales.
  const keys = Object.keys(obj);
  const safeKeys = keys.map(sanitizeKey);
  
  const safeObj = {};
  keys.forEach((k, i) => {
    safeObj[safeKeys[i]] = obj[k];
  });

  return safeObj;
}

function setTarifas() {

  doCmd({cmd :"GetFullTable", data: {table: "tarificacionsis9Fianza"}});

   if(!GetFullTable.ok)
      console.error("Error leyendo configuración de tarifas");

  tarifas = mapearTablaConfig(GetFullTable.outData ?? []);
  tarifas = tarifas.filter(x => x.cramo == poliza.lob && x.codigoplan == poliza.productCode);
  
}

function setCoverageFormulaDefaults() {
  const coverageCodes = [...new Set((tarifas || []).map(item => String(item.ccobertura ?? '').trim()))]
    .filter(code => /^[A-Za-z_][A-Za-z0-9_]*$/.test(`SUMA${code}`));

  coverageCodes.forEach(code => {
    oaUserData[`SUMA${code}`] = 0;
  });
}

function setCoverageParameterDefaults() {
  (oaUserData.cobtar || []).forEach(item => {
    const coverageCode = String(item.COVERAGECODE ?? '').trim();
    if (!coverageCode) return;

    Object.entries(item).forEach(([key, value]) => {
      if (key === 'COVERAGECODE') return;
      oaUserData[`${sanitizeKey(key)}_${coverageCode}`] = value;
    });
  });
}

function applyCoverageSumOverrides(overrides) {
  if (!overrides || typeof overrides !== "object") return;

  const normalize = value => String(value ?? "").trim().toUpperCase().replace(/[.\s_]/g, "");
  const isSumField = key => ["SA", "SUMA", "SUMAASEGURADA"].includes(normalize(key));

  Object.keys(overrides).forEach(code => {
    const amount = n(overrides[code]);
    const item = (oaUserData.cobtar || []).find(row => String(row.COVERAGECODE ?? "") === String(code));
    if (!item) return;

    const sumFields = Object.keys(item).filter(isSumField);
    if (sumFields.length) {
      sumFields.forEach(field => { item[field] = amount; });
    } else {
      // SA is the conventional tariff field when the row has no explicit sum column.
      item.SA = amount;
    }
  });

  oaUserData.hiddenCobtar = JSON.stringify(oaUserData.cobtar || []);
}

function setInsuredObject() {
  
  doCmd({cmd: "RepoObjectDefinition", data:{ operation: "GET", filter: `code = '${objectDefinitionCode}'`, noTracking: true}});
  const objectDefinitionId = RepoObjectDefinition.outData?.[0]?.id ?? 0;
  if(objectDefinitionId == 0)
    throw new Error("No se encontró configuración del objeto asegurado ")
  
  doCmd({
      cmd: "LoadEntity",
      data: {
          entity: 'InsuredObject',
          filter: `lifePolicyId = ${poliza.id} and objectDefinitionId in (${objectDefinitionId})`,
          noTracking: true
      }
  });

  if (!LoadEntity.outData) {
      throw ' Debe guardar el objeto asegurado'
  }

  oaUserData = LoadEntity.outData?.jValues ? JSON.parse(LoadEntity.outData?.jValues) : [];
  oaUserData = mapearCamposOA(oaUserData);

  if(!oaUserData)
    throw ' No se pudo recuperar el objeto asegurado, verifique que se haya registrado correctamente.';

  oaUserData.cobtar = oaUserData.hiddenCobtar ? JSON.parse(oaUserData.hiddenCobtar) : [];  
  oaUserData.cobtar = normalizeArray(oaUserData.cobtar);
  // MSN-000124 (AXX-7003): tarifas de entrada de las coberturas que incluye la vista 61
  aplicarCobtarInclusion();

}


/*
  *MSN-000124 (AXX-7003) - Inclusión de coberturas (vista 61 InclusionCobertura)
  *En el endoso ChangeAddCoverage que manda la vista con jAdditional.endorsementType INCLUSIONCOBERTURA,
  *jAdditional.cobtar trae las tarifas de entrada de las coberturas que se incluyen, con el mismo formato que
  *hiddenCobtar (F. Inicial, Duración Días, SA, Porcentajes). El objeto asegurado guardado todavía no las tiene:
  *se suman a su lectura sólo para esas coberturas, y la cotización y el endoso salen con las fechas, la suma y la
  *prima de lo que el usuario digitó. Las filas guardadas de las demás coberturas no cambian. Sin ese marcador no hace nada.
*/
function aplicarCobtarInclusion() {
  if (String(action || poliza.action || "").toLowerCase() !== "changeaddcoverage") return;
  const adicional = parseChangeObject(getChangeData().jAdditional || poliza.jAdditional);
  if (String(adicional.endorsementType || "") !== "INCLUSIONCOBERTURA") return;
  let filas = adicional.cobtar;
  if (typeof filas === "string") {
    try { filas = JSON.parse(filas); } catch (errorFilas) { return; }
  }
  if (!Array.isArray(filas) || !filas.length) return;
  const nuevas = normalizeArray(filas.filter(fila => fila && typeof fila === "object"))
    .filter(fila => String(fila.COVERAGECODE ?? "").trim() !== "");
  if (!nuevas.length) return;
  const codigos = nuevas.map(fila => String(fila.COVERAGECODE).trim());
  oaUserData.cobtar = (oaUserData.cobtar || [])
    .filter(fila => codigos.indexOf(String(fila.COVERAGECODE ?? "").trim()) < 0)
    .concat(nuevas);
}
function setResultCoverages() {
  for (let cov of poliza.Coverages) {
    resultCoverages.push({ code: cov.code.toString(), limit: 0, premium: 0, dedutible: 0, description: "" });    
  }  
}

function setCurrentCoverageValues() {
  for (let cov of (poliza.Coverages || [])) {
    const resultCoverage = resultCoverages.find(x => x.code == cov.code);
    if (!resultCoverage) continue;

    resultCoverage.limit = n(cov.limit !== undefined && cov.limit !== null ? cov.limit : cov.startLimit);
    resultCoverage.premium = n(cov.premium !== undefined && cov.premium !== null ? cov.premium : cov.startPremium);
    resultCoverage.dedutible = n(cov.deductible);
    resultCoverage.description = cov.description || cov.name || cov.commercialName || "";
    resultCoverage.fini = formatDateAtNoon(cov.start);
    resultCoverage.ffin = formatDateAtNoon(cov.end);
  }
}

// MSN-000011 rev.2: values for a Recargo/Descuento quote. The chain returns the
// base premium (before loadings), so the current base premium is kept as is.
// Dates are returned exactly as stored so the coverage periods do not move.
function setLoadingCoverageValues() {
  for (const cov of (poliza.Coverages || [])) {
    const resultCoverage = resultCoverages.find(x => x.code == cov.code);
    if (!resultCoverage) continue;

    resultCoverage.limit = n(cov.limit !== undefined && cov.limit !== null ? cov.limit : cov.startLimit);
    resultCoverage.premium = n(cov.basePremium !== undefined && cov.basePremium !== null ? cov.basePremium : cov.startBasePremium);
    resultCoverage.dedutible = n(cov.deductible);
    resultCoverage.description = cov.description || cov.name || cov.commercialName || "";
    resultCoverage.fini = cov.start || null;
    resultCoverage.ffin = cov.end || null;
  }
}

function setChangeCoveragePremiums() {
  const changeRows = getChangeCoverageRows();
  const oldRows = getOldCoverageRows();
  const changeRowsByCode = {};
  const oldRowsByCode = {};

  changeRows.forEach(row => {
    const code = String(row?.code ?? row?.coverageCode ?? "").trim();
    if (code) changeRowsByCode[code] = row;
  });

  oldRows.forEach(row => {
    const code = String(row?.code ?? row?.coverageCode ?? "").trim();
    if (code) oldRowsByCode[code] = row;
  });

  const globalNewEnd = getChangeCoverageNewEnd(changeRows);
  const policyStart = toDateOnly(poliza?.start);
  const policyEnd = toDateOnly(poliza?.end);
  const policyDays = policyStart && policyEnd
    ? Math.max(diffDays(policyStart, policyEnd), 1)
    : 365;

  for (const cov of (poliza.Coverages || [])) {
    const code = String(cov?.code ?? "").trim();
    const resultCoverage = resultCoverages.find(item => item.code === code);
    if (!resultCoverage) continue;

    const changeRow = changeRowsByCode[code] || null;
    const currentRow = oldRowsByCode[code] || cov;
    const newEndValue = changeRow?.newEnd
      ?? changeRow?.end
      ?? changeRow?.ffinal
      ?? globalNewEnd;
    // ChangeCoverage carries independent dates per coverage. Comparing a
    // coverage with the policy's maximum end can invert the proration when
    // the coverage ends before the policy (for example, the main surety bond).
    const oldEnd = toDateOnly(currentRow?.end ?? cov?.end ?? poliza?.end);
    const newEnd = toDateOnly(newEndValue);
    const currentPremium = getCurrentCoveragePremium(currentRow);
    const originalPremium = getOriginalCoveragePremium(currentRow, currentPremium);
    const changed = Boolean(newEnd && oldEnd);
    const differenceDays = changed ? diffDays(oldEnd, newEnd) : 0;
    const prorata = changed ? differenceDays / policyDays : 0;
    const variation = round2(originalPremium * prorata);
    // The calculation result is the final coverage premium, not only the
    // endorsement movement. Use the current policy balance plus the variation.
    const adjustedPremium = Math.max(0, round2(currentPremium + variation));

    resultCoverage.limit = n(currentRow.limit !== undefined && currentRow.limit !== null ? currentRow.limit : currentRow.startLimit);
    resultCoverage.premium = adjustedPremium;
    resultCoverage.dedutible = n(currentRow.deductible);
    resultCoverage.description = currentRow.description || currentRow.name || currentRow.commercialName || "";
    resultCoverage.fini = formatDateAtNoon(changeRow?.newStart ?? cov.start);
    resultCoverage.ffin = formatDateAtNoon(newEndValue ?? cov.end);
    resultCoverage.premiumOriginal = originalPremium;
    resultCoverage.prorata = prorata;
    resultCoverage.variation = variation;
  }
}

function getChangeData() {
  const parsedExtra = parseChangeObject(extra);
  const extraData = parseChangeObject(parsedExtra.data);
  if (Object.keys(extraData).length) return extraData;
  if (Object.keys(parsedExtra).length) return parsedExtra;

  const parsedDto = parseChangeObject(poliza && poliza.jChangeDto);
  const dtoData = parseChangeObject(parsedDto.data);
  if (Object.keys(dtoData).length) return dtoData;
  if (Object.keys(parsedDto).length) return parsedDto;

  return {};
}

function applyCapitalAdjustment(calculatedCoverages, currentCoverages, adjustment) {
  let affected = calculatedCoverages.filter(result => {
    const current = currentCoverages.find(coverage => String(coverage.code) === String(result.code));
    return current && Math.abs(n(result.limit) - n(current.limit)) > 0.009;
  });

  if (!affected.length) affected = calculatedCoverages.slice();

  let weightTotal = affected.reduce((sum, result) => {
    const current = currentCoverages.find(coverage => String(coverage.code) === String(result.code));
    return sum + Math.abs(n(result.premium) - n(current && current.premium));
  }, 0);
  const useFinalPremium = weightTotal <= 0.009;

  if (useFinalPremium) {
    weightTotal = affected.reduce((sum, result) => sum + Math.abs(n(result.premium)), 0);
  }
  if (weightTotal <= 0.009) {
    throw new Error("No hay una prima válida para distribuir el recargo o descuento.");
  }

  let allocated = 0;
  affected.forEach((result, index) => {
    const current = currentCoverages.find(coverage => String(coverage.code) === String(result.code));
    const weight = useFinalPremium
      ? Math.abs(n(result.premium))
      : Math.abs(n(result.premium) - n(current && current.premium));
    const share = index === affected.length - 1
      ? n(adjustment - allocated)
      : n(adjustment * weight / weightTotal);
    const adjustedPremium = n(result.premium + share);

    if (adjustedPremium < 0) {
      throw new Error("El descuento no puede dejar una cobertura con prima negativa.");
    }

    result.premium = adjustedPremium;
    allocated = n(allocated + share);
  });
}

// InclusionCobertura y ExclusionCobertura ya distribuyen el ajuste por
// cobertura considerando las primas directas y dependientes. El comando debe
// respetar esa distribución para que la cotización y la ejecución sean
// idénticas y para no concentrar el descuento en una sola cobertura.
function applyCoverageAdjustmentMap(calculatedCoverages, adjustmentMap, adjustment, skippedCodes) {
  const skipped = (skippedCodes || []).map(code => String(code).trim().toUpperCase());
  let applied = Object.keys(adjustmentMap).reduce((sum, key) => {
    return skipped.indexOf(String(key).trim().toUpperCase()) >= 0
      ? round2(sum + n(adjustmentMap[key])) : sum;
  }, 0);
  calculatedCoverages.forEach(result => {
    const code = String(result?.code ?? "").trim().toUpperCase();
    const key = Object.keys(adjustmentMap).find(item => String(item).trim().toUpperCase() === code);
    if (key === undefined || skipped.indexOf(code) >= 0) return;

    const share = round2(adjustmentMap[key]);
    const adjustedPremium = round2(n(result.premium) + share);
    if (adjustedPremium < 0) {
      throw new Error("El descuento no puede dejar una cobertura con prima negativa.");
    }
    result.premium = adjustedPremium;
    applied = round2(applied + share);
  });

  if (Math.abs(applied - adjustment) > 0.01) {
    throw new Error("La distribución del recargo o descuento no coincide con la prima del endoso.");
  }
}

function parseChangeObject(value) {
  if (!value) return {};
  if (typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return {};

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    return {};
  }
}

function getChangeCoverageRows() {
  const data = getChangeData();
  const candidates = [
    data.jNewCoverages,
    data.newCoverages,
    extra?.jNewCoverages,
    poliza?.jChangeDto?.jNewCoverages
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const rows = typeof candidate === "string" ? JSON.parse(candidate) : candidate;
      if (Array.isArray(rows)) return rows;
    } catch (error) {
      // Ignore malformed optional endorsement data and use the global date.
    }
  }

  return [];
}

function getOldCoverageRows() {
  const data = getChangeData();
  const candidates = [
    data.jOldCoverages,
    data.oldCoverages,
    extra?.jOldCoverages,
    poliza?.jChangeDto?.jOldCoverages
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const rows = typeof candidate === "string" ? JSON.parse(candidate) : candidate;
      if (Array.isArray(rows)) return rows;
    } catch (error) {
      // Ignore malformed optional endorsement data and use policy values.
    }
  }

  return [];
}

function getChangedCoverageSums() {
  const oldRows = getOldCoverageRows();
  const newRows = getChangeCoverageRows();
  const oldRowsByCode = {};
  const changes = {};

  oldRows.forEach(row => {
    const code = String(row?.code ?? row?.coverageCode ?? "").trim();
    if (code) oldRowsByCode[code] = row;
  });

  newRows.forEach(row => {
    const code = String(row?.code ?? row?.coverageCode ?? "").trim();
    const oldRow = oldRowsByCode[code];
    // Only existing coverage rows identify a change of insured sum. This
    // avoids treating inclusion/exclusion endorsements as sum changes.
    if (!code || !oldRow) return;

    const oldLimit = n(oldRow.limit ?? oldRow.startLimit);
    const newLimit = n(row?.limit ?? row?.startLimit);
    if (Math.abs(newLimit - oldLimit) > 0.009) {
      changes[code] = newLimit;
    }
  });

  return changes;
}

function getAdditionalCoverageSumOverrides(additional) {
  const overrides = {};
  if (!additional || typeof additional !== "object") return overrides;

  const assign = function (code, value) {
    const normalizedCode = String(code ?? "").trim();
    if (!normalizedCode || value === undefined || value === null || value === "") return;
    overrides[normalizedCode] = n(value);
  };
  const readMap = function (value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    Object.keys(value).forEach(function (code) {
      const row = value[code];
      assign(code, row && typeof row === "object"
        ? (row.newSum ?? row.limit ?? row.startLimit ?? row.sumInsured)
        : row);
    });
  };
  const readRows = function (rows) {
    if (!Array.isArray(rows)) return;
    rows.forEach(function (row) {
      if (!row || typeof row !== "object") return;
      assign(row.code ?? row.coverageCode, row.newSum ?? row.limit ?? row.startLimit ?? row.sumInsured);
    });
  };

  // `coverageSumOverrides` is the canonical payload. The alternatives keep
  // compatibility with existing endorsement configurations.
  readMap(additional.coverageSumOverrides);
  readMap(additional.coverageSums);
  readMap(additional.changedCoverageSums);
  readRows(additional.coverages);
  assign(additional.coverageCode, additional.newSum);

  return overrides;
}

function getChangeCoverageNewEnd(changeRows) {
  const data = getChangeData();
  const candidates = [
    data.newEnd,
    data.end,
    data.hasta,
    extra?.newEnd,
    poliza?.jChangeDto?.newEnd
  ];

  const directValue = candidates.find(value => value !== undefined && value !== null && String(value).trim() !== "");
  if (directValue) return directValue;

  const firstRow = (changeRows || []).find(row => row && (row.newEnd || row.end || row.ffinal));
  return firstRow?.newEnd ?? firstRow?.end ?? firstRow?.ffinal ?? null;
}

function getCurrentCoveragePremium(cov) {
  return n(cov?.premium ?? cov?.startPremium ?? 0);
}

function getOriginalCoveragePremium(cov, fallback = 0) {
  const keys = ["startPremium", "startBasePremium", "basePremium", "premium"];
  const key = keys.find(name => cov?.[name] !== undefined && cov?.[name] !== null && String(cov[name]).trim() !== "");
  return key ? n(cov[key]) : n(fallback);
}

function getEndorsementType() {
  let jAdditional = "";

  try {
    const changeData = extra && extra.data ? extra.data : null;
    const contextAdditional = context && context.data && context.data.jAdditional
      ? context.data.jAdditional
      : (context && context.jAdditional ? context.jAdditional : "");
    jAdditional = (changeData && changeData.jAdditional)
      || (extra && extra.jAdditional)
      || contextAdditional
      || "";

    if (!jAdditional && poliza.jChangeDto && poliza.jChangeDto.data) {
      jAdditional = poliza.jChangeDto.data.jAdditional || "";
    }

    if (!jAdditional) return "";
    const parsed = typeof jAdditional === "string" ? JSON.parse(jAdditional) : jAdditional;
    return String(parsed && parsed.endorsementType || "");
  } catch (errorType) {
    return "";
  }
}

function mapearTablaConfig(data) {

  if (!data || !data.length) return [];

  const headersOriginal = data[0];

  // Resolver nombres duplicados
  const headers = [];
  const contador = {};

  headersOriginal.forEach(h => {
    const key = h.trim();

    if (contador[key]) {
      contador[key]++;
      headers.push(`${key}_${contador[key]}`);
    } else {
      contador[key] = 1;
      headers.push(key);
    }
  });

  // Mapear filas
  const result = data.slice(1).map(row => {
    const obj = {};

    headers.forEach((col, i) => {
      obj[col] = row[i];
    });

    return obj;
  });

  return result;
}

function evalConfig(obj, formula) {
  const keys = Object.keys(obj);
  const values = Object.values(obj);
  const fn = new Function(...keys, "n", `return ${formula}`);
  return fn(...values, n);
}

//////////////////////////////////////////////////////////////////////
// AUXILIARES
//////////////////////////////////////////////////////////////////////

function replaceAccents(str) {
  const map = {
    á: "a", à: "a", ä: "a", â: "a",
    é: "e", è: "e", ë: "e", ê: "e",
    í: "i", ì: "i", ï: "i", î: "i",
    ó: "o", ò: "o", ö: "o", ô: "o",
    ú: "u", ù: "u", ü: "u", û: "u",
    ñ: "n",
    Á: "A", À: "A", Ä: "A", Â: "A",
    É: "E", È: "E", Ë: "E", Ê: "E",
    Í: "I", Ì: "I", Ï: "I", Î: "I",
    Ó: "O", Ò: "O", Ö: "O", Ô: "O",
    Ú: "U", Ù: "U", Ü: "U", Û: "U",
    Ñ: "N"
  };

  return str.replace(/[^\u0000-\u007E]/g, char => map[char] || char);
}

function normalizeKey(key) {
  return replaceAccents(key)
    .replace(/\s+/g, "")          // quita espacios
    .replace(/[^a-zA-Z0-9_]/g, "") // limpia símbolos opcional
    .toUpperCase();
}

function normalizeObjectKeys(obj) {
  if (!obj || typeof obj !== "object") return {};

  return Object.keys(obj).reduce((acc, key) => {
    const newKey = normalizeKey(key);
    acc[newKey] = obj[key];
    return acc;
  }, {});
}

function normalizeArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map(normalizeObjectKeys);
}

function mapearCamposOA(arr) {
  if (!Array.isArray(arr)) return {};

  return Object.fromEntries(
    arr
      .filter(x => x && x.name) // evita null/undefined
      .map(x => [
        x.name,
        Array.isArray(x.userData) ? x.userData[0] : x.userData
      ])
  );
}

function n(v) {
  if (v == null) return 0;

  if (typeof v === "number") {
    return isFinite(v) ? round2(v) : 0;
  }

  let s = String(v).trim();
  if (!s) return 0;

  s = s.replace(/\s+/g, "");

  const esEU = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s);

  if (esEU) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else {
    s = s.replace(/,/g, "");
  }

  const num = Number(s);
  return isFinite(num) ? round2(num) : 0;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function sanitizeKey(key) {
  return key.replace(/[^a-zA-Z0-9_]/g, "_");
}

function diffDays(date1, date2) {
  const d1 = toDateOnly(date1);
  const d2 = toDateOnly(date2);

  if (!d1 || !d2) return 0;

  const msPerDay = 24 * 60 * 60 * 1000;

  return Math.floor((d2 - d1) / msPerDay);
}

function toDateOnly(value) {
  if (!value) return null;

  const raw = String(value).trim();
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (isoDate) {
    const date = new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3]));
    return isNaN(date.getTime()) ? null : date;
  }

  const d = (value instanceof Date) ? value : new Date(value);

  if (isNaN(d.getTime())) return null;

  // Normaliza eliminando hora (IMPORTANTE)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseFechaUTCMedioDia(fechaStr) {
  if (!fechaStr) return null;
  return formatDateAtNoon(fechaStr);
}

function formatDateAtNoon(value) {
  if (!value) return null;

  const raw = String(value).trim();
  const datePart = raw.match(/^\d{4}-\d{2}-\d{2}/);
  if (datePart) return `${datePart[0]}T12:00:00`;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const pad = number => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T12:00:00`;
}

function getCoverageDuration(item) {
  if (!item || typeof item !== "object") return 0;

  const keys = ["DURACIONDIAS", "DURACION_DIAS", "DURACIONDIA", "DURACION"];
  const key = keys.find(name => item[name] !== undefined && item[name] !== null && String(item[name]).trim() !== "");
  if (!key) return 0;

  const value = Number(String(item[key]).replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function yearsFromCoverageDuration(duration) {
  const value = Number(duration);
  if (!Number.isInteger(value) || value <= 0) return 0;
  if (value % 365 === 0) return value / 365;
  if (value % 366 === 0) return value / 366;
  return 0;
}

function addCoverageDuration(date, duration) {
  const years = yearsFromCoverageDuration(duration);
  if (!years) {
    date.setDate(date.getDate() + Number(duration));
    return date;
  }

  // GLOBUAT-392: 365/366 y sus multiplos representan anos calendario.
  // El valor configurado de dias se conserva; solo cambia el calculo de fecha.
  const originalMonth = date.getMonth();
  const originalDay = date.getDate();
  date.setFullYear(date.getFullYear() + years);

  // Evita que un aniversario del 29/02 se desplace a marzo en un ano no bisiesto.
  if (originalMonth === 1 && originalDay === 29 && date.getMonth() !== 1) {
    date.setMonth(1, 28);
  }
  return date;
}

function getTariffCoverageDates(item) {
  const start = parseFechaUTCMedioDia(item?.["FINICIAL"]);
  const configuredEnd = parseFechaUTCMedioDia(item?.["FFINAL"]);
  const duration = getCoverageDuration(item);

  // GLOBUAT-392: Duracion Dias is the tariff source of truth. Multiples of
  // 365/366 use calendar years to avoid leap-year shifts; other durations
  // remain exact days. Old policies can contain an obsolete final date in
  // hiddenCobtar, which otherwise shortens proration.
  if (start && duration > 0) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(start);
    if (match) {
      const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
      addCoverageDuration(date, duration);
      return { start: start, end: formatDateAtNoon(date) };
    }
  }

  return { start: start, end: configuredEnd };
}

//////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////

/*
*@test:
poliza:
  id: 885
  lob: 81
  productCode: 81FIAGCCOG
  Coverages: 
    - code: 304
      name: ""
    - code: 312
      name: ""
    - code: 313
      name: ""

  IF ({DURACION_D}>= 365) BEGIN select Convert(decimal(10,4),{DURACION_D}/365.00) END ELSE BEGIN   select 1 END
  SELECT ISNULL(QDURACION,0) AS DURACION_D FROM ofpolcob WHERE ccober = {CCOBER} AND cproces = {CPROCES}


        
*/
