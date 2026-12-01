//block
//noreplace

/*
  *@name: cmdCalculatePremiumAuto
  *@Purpose: Command that performs quotation of automobile insurance products.
  *@Autor: Michael Delgado
  *@Email: michael.delgado@axxis-systems.com
  *@Created: 05/07/2026
  *@Input: {poliza:_pol,action:_action,extra:_pol.jChangeDto}
  *@Output: [{ code, limit, premium, dedutible, description }]
*/

const { poliza, action, extra, autoCobtarOverrides, coverageSumOverrides } = context;
const objectDefinitionCode = "DTAUT";
let tarifas;
let tbTarConfig = [];
let vwGetConfigTar = [];
let tbModelos = [];
let oaUserData;
let resultCoverages = [];
// MSN-000297: capa de renovación sobre la tarifa base. Las filas con cendoso 37 se aplican sólo al cotizar una
// renovación, encima de lo que dio la base (cendoso 36); PRIMAANTERIOR es la prima de la cobertura en la vigencia anterior.
const cendosoRenovacion = 37;
let esRenovacion = false;
let tarifasRenovacion = [];
const primasAnteriores = {};
let vigenciaAnteriorEmitida = null;
const tarifaAuto = [
  { lob: 6, name: "tarificacionSIS9Auto"  }
]

try {
  validateInput();
  esRenovacion = esCotizacionDeRenovacion();

  // log("Calculando tarifas");
  tarifas = getTarifas();

  // log("Cargando tb_tarConfig");
  tbTarConfig = getTarConfigTable();

  // log("Cargando vw_getConfigTar");
  vwGetConfigTar = getVwGetConfigTarTable();

  // log("Calculando objeto asegurado");
  oaUserData = getInsuredObject();

  // Load models once and reuse the filtered list for each coverage quotation object.
  tbModelos = getModelos();

  // log("Estableciendo coberturas");
  resultCoverages = getResultCoverages();

  // log("Iterando coberturas para cálculos");

  for (let cov of poliza.Coverages) {

    const resultCoverage = resultCoverages.find(x => x.code == cov.code);
    const manualSum = Number((coverageSumOverrides || {})[String(cov.code)]);
    const hasManualSum = Number.isFinite(manualSum) && manualSum > 0;
    let tariffApplied = false;
    const obj = getQuotationObject(cov.code);
    const pprima = getPPrima(tbTarConfig, cov.code, obj);
    const porcentaje = getPorcentaje(vwGetConfigTar, cov.code);
    const porcentajeGrupo = getPorcentajePorGrupo(vwGetConfigTar, poliza.productCode, obj?.OPCION ?? 0);
    const porcentajeDedu = getPorcentajeDeduPorGrupo(vwGetConfigTar, poliza.productCode, obj?.OPCION ?? 0);
    obj.pprima = pprima ?? 0;
    obj.porcentaje = porcentaje ?? 0;
    obj.porcentajeGrupo = porcentajeGrupo ?? 0;
    obj.porcentajeDedu = porcentajeDedu ?? 0;

    //log(`obj: $${JSON.stringify(obj)}`);

    // log(`Tarificando cobertura: ${cov.code}`);
    
    //find configs by coverageCode
    const configs = tarifas.filter(x => x.ccobertura == cov.code);    
    for (let tarifa of configs) {
      
      // log(`Condición: ${tarifa.condicion}`);
      const condicion = evalConfig(obj, tarifa.condicion);      

      //log(`Condición res: ${condicion}`);

      //Si encuentro condición en verdadero recupero los valores y no continuo;
      if(condicion){
        tariffApplied = true;

        // log(`Evaluando suma: ${tarifa.sumaasegurada}`);
        resultCoverage.limit = evalConfig(obj, tarifa.sumaasegurada);    
        resultCoverage.limit = n(resultCoverage.limit);   // a dos decimales
        oaUserData[`SUMA${cov.code}`] = resultCoverage.limit;

        // log(`Evaluando prima: ${tarifa.prima}`);
        //log(`objeto: ${JSON.stringify(obj)}`);
        resultCoverage.premium = evalConfig(obj, tarifa.prima);    
        resultCoverage.premium = n(resultCoverage.premium);   // a dos decimales
        oaUserData[`PRIMA${cov.code}`] = resultCoverage.premium;

        // log(`Evaluando deducible}: ${tarifa.deducible}`);
        resultCoverage.dedutible = evalConfig(obj, tarifa.deducible);    
        resultCoverage.dedutible = n(resultCoverage.dedutible);   // a dos decimales
        // MSN-000275: deducible mínimo de la fila (columna deducibleMinimo, fórmula como las demás columnas).
        // Si el deducible calculado es menor que el mínimo, aplica el mínimo; 0 o vacío no cambia nada.
        const deducibleMinimo = n(evalConfig(obj, tarifa.deducibleMinimo));
        if (deducibleMinimo > 0 && resultCoverage.dedutible < deducibleMinimo) resultCoverage.dedutible = deducibleMinimo;
        oaUserData[`DEDU${cov.code}`] = resultCoverage.dedutible;

        // log(`Evaluando etiqueta}: ${tarifa.etiqueta}`);
        resultCoverage.description = evalConfig(obj, tarifa.etiqueta);    
        oaUserData[`DES${cov.code}`] = resultCoverage.description;

        //Asigno los cobtar de las cobs para usarlas.
        (obj.params || []).forEach(p => {
          oaUserData[`${p}_${cov.code}`] = obj[p];
        });     

        //Calculamos la fecha inicial
        const cobtar = oaUserData.cobtar.find(x => getCobtarCoverageCode(x) == tarifa.ccobertura);
        resultCoverage.fini = parseFechaUTCMedioDia(cobtar?.["FINICIAL"]);
        resultCoverage.ffin = parseFechaUTCMedioDia(cobtar?.["FFINAL"]);
        
        break;
      }
      
    }

    // MSN-000297: en una renovación, la fila cendoso 37 de la cobertura reemplaza las columnas que trae llenas.
    if (esRenovacion) aplicarCapaRenovacion(cov, resultCoverage, obj);

    // Las coberturas sin una tarifa de entrada conservan la suma digitada en
    // el endoso. Su prima se prorratea posteriormente en la vista.
    if (!tariffApplied && hasManualSum) {
      resultCoverage.limit = n(manualSum);
    }
    
  }

  return resultCoverages
  
}
catch(error){
  throw `@${error.toString()}`;
}

function validateInput() {
  if (!poliza || typeof poliza !== "object") {
    throw new Error("La póliza no fue enviada o no tiene un formato válido.");
  }

  if (!poliza.id || isNaN(Number(poliza.id))) {
    throw new Error("La póliza no contiene un id válido.");
  }

  if (poliza.lob == null || String(poliza.lob).trim() === "") {
    throw new Error("La póliza no contiene un ramo válido.");
  }

  if (poliza.productCode == null || String(poliza.productCode).trim() === "") {
    throw new Error("La póliza no contiene un código de producto válido.");
  }

  if (!poliza.start || !isValidDate(poliza.start)) {
    throw new Error("La póliza no contiene una fecha de inicio válida.");
  }

  if (!poliza.end || !isValidDate(poliza.end)) {
    throw new Error("La póliza no contiene una fecha de fin válida.");
  }

  if (!Array.isArray(poliza.Coverages) || poliza.Coverages.length === 0) {
    throw new Error("La póliza no contiene coberturas para calcular.");
  }

  const invalidCoverages = poliza.Coverages.filter(function (cov) {
    return !cov || cov.code == null || String(cov.code).trim() === "";
  });

  if (invalidCoverages.length > 0) {
    throw new Error("Existe al menos una cobertura sin código válido en la póliza.");
  }
}

function isValidDate(value) {
  const date = new Date(value);
  return !isNaN(date.getTime());
}

function getQuotationObject(coverageCode) {

  // log(`Calculando objeto cov: ${coverageCode}`);
  
  // clonar objeto base    
  const obj = JSON.parse(JSON.stringify(oaUserData));

  const isNullOrEmpty = (value) => {
    if (value === null || value === undefined) return true;  
    if (typeof value === "string")
      return value.trim().length === 0;
    
    return false; // números, booleanos, objetos, etc. NO son vacíos
  };
  
  // buscar en cobtar y asignar valores
  let item = (oaUserData.cobtar || []).find(x => getCobtarCoverageCode(x) == coverageCode);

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

  // Las fórmulas de Auto usan LIMITE en mayúsculas. La configuración puede
  // exponer ese campo con otra capitalización, por lo que se publica un alias
  // estable para la evaluación de la tarifa.
  const limitKey = Object.keys(obj).find(function (key) {
    return String(key).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase() === 'LIMITE';
  });
  obj.LIMITE = limitKey ? obj[limitKey] : 0;

  //Convertimos a números valores sencibles:
  obj.msumaaseg = n(obj.txtSA);
  obj.txtSumaAsegurada = n(obj.txtSA);
  obj.XMONTH = getMonthsBetween(poliza.start, poliza.end);

  //Calculo de factor de vigencia, ojo
  //* calculamos la duración de la cobertura
  const coveragePolicy = poliza.Coverages.find(x => x.code == coverageCode);
  const qDuration = item?.DURACIONDIAS ?? 0;
  
  obj["VIGENCIA_FACTOR"] = (qDuration >= 365) ? Number((qDuration / 365).toFixed(4)) : 1;  

  //Calculamos para nueva
  const aniosAuto = validaAniosPolizas({
    cendoso: 36,
    canoHof: Number(obj.txtAnioAuto ?? 0),
    currentYear: new Date().getFullYear()
  });

  /*const anos37 = validaAniosPolizas({
    cendoso: 37,
    canoCerti: 2020,
    fdesdeYear: 2021,
    fhastaYear: 2026
  });*/

  obj.ANIOAUTO = aniosAuto ?? 0;
  obj.productCode = poliza?.productCode ?? '';

  // Keep only models matching the policy line and the insured object's brand.
  obj.modelorec = tbModelos
    .filter(item => normalizeComparable(item?.cmarca) === normalizeComparable(obj?.cmbMarca))
    .map(item => item?.cmodelo)
    .filter(value => value !== null && value !== undefined && String(value).trim() !== '');

  //Normalizamos nombres de los campos del DT para evitar problemas con caracteres especiales.
  const keys = Object.keys(obj);
  const safeKeys = keys.map(sanitizeKey);
  
  const safeObj = {};
  keys.forEach((k, i) => {
    safeObj[safeKeys[i]] = obj[k];
  });

  return safeObj;
}

function getTarifas() {

  const tableName = tarifaAuto.find(t => t.lob == poliza.lob)?.name;

  if (!tableName) {
    throw new Error(`No existe una tabla de tarifas configurada para el ramo ${poliza.lob}.`);
  }

  doCmd({cmd :"GetFullTable", data: {table: tableName}});

   if(!GetFullTable || !GetFullTable.ok || !Array.isArray(GetFullTable.outData)) {
      throw new Error("No fue posible leer la configuración de tarifas.");
   }

  tarifas = mapearTablaConfig(GetFullTable.outData ?? []);
  tarifas = tarifas.filter(x => vEqual(x.cramo) == vEqual(poliza.lob) && vEqual(x.codigoplan) == vEqual(poliza.productCode));
  // MSN-000297: las filas cendoso 37 son la capa de renovación; la base es todo lo demás (36), como hasta ahora.
  tarifasRenovacion = tarifas.filter(x => Number(x.cendoso) === cendosoRenovacion);
  tarifas = tarifas.filter(x => Number(x.cendoso) !== cendosoRenovacion);

  if (!Array.isArray(tarifas) || tarifas.length === 0) {
    throw new Error("No existen tarifas configuradas para la póliza.");
  }

  return tarifas;
}

function getTarConfigTable() {
  doCmd({ cmd: "GetFullTable", data: { table: "tb_tarConfig" } });

  if (!GetFullTable || !GetFullTable.ok || !Array.isArray(GetFullTable.outData)) {
    throw new Error("No fue posible leer la tabla tb_tarConfig.");
  }

  return mapTableByHeaders(GetFullTable.outData);
}

function getVwGetConfigTarTable() {
  doCmd({ cmd: "GetFullTable", data: { table: "vw_getConfigTar" } });

  if (!GetFullTable || !GetFullTable.ok || !Array.isArray(GetFullTable.outData)) {
    throw new Error("No fue posible leer la tabla vw_getConfigTar.");
  }

  return mapTableByHeaders(GetFullTable.outData);
}

function getModelos() {
  doCmd({ cmd: "GetFullTable", data: { table: "tbModelos" } });

  if (!GetFullTable || !GetFullTable.ok || !Array.isArray(GetFullTable.outData)) {
    throw new Error("No fue posible leer la tabla tbModelos.");
  }

  const rows = mapTableByHeaders(GetFullTable.outData);
  const policyLob = normalizeComparable(poliza?.lob);

  return rows.filter(item =>
    normalizeComparable(item?.cramo) === policyLob &&
    normalizeComparable(item?.ccategoria) === '1'
  );
}

function getPPrima(table, cober, obj) {
  const rows = Array.isArray(table) ? table : [];
  const coberValue = normalizeComparable(cober);
  const qanos6 = normalizeComparable(obj?.ANIOAUTO ?? 0);
  const cgrupo1 = normalizeComparable(obj?.LIMITE ?? 0);

  const isFirstBranch = rows.some(row =>
    normalizeComparable(row?.cramo) === "6" &&
    normalizeComparable(row?.ccategoria) === "1" &&
    normalizeComparable(row?.Topcion) === coberValue &&
    normalizeComparable(row?.norden) === qanos6 &&
    ["39", "15"].includes(normalizeComparable(row?.Topcion))
  );

  if (isFirstBranch) {
    const row = rows.find(item =>
      normalizeComparable(item?.cramo) === "6" &&
      normalizeComparable(item?.ccategoria) === "1" &&
      normalizeComparable(item?.Topcion) === coberValue &&
      normalizeComparable(item?.norden) === qanos6
    );

    return n(row?.Porcentaje ?? 0);
  }

  const isSecondBranch = rows.some(row =>
    normalizeComparable(row?.cramo) === "6" &&
    normalizeComparable(row?.ccategoria) === "1" &&
    normalizeComparable(row?.Topcion) === coberValue &&
    normalizeComparable(row?.norden) === cgrupo1 &&
    ["12", "13", "14"].includes(normalizeComparable(row?.Topcion))
  );

  if (isSecondBranch) {
    const row = rows.find(item =>
      normalizeComparable(item?.cramo) === "6" &&
      normalizeComparable(item?.ccategoria) === "1" &&
      normalizeComparable(item?.Topcion) === coberValue &&
      normalizeComparable(item?.norden) === cgrupo1
    );

    return n(row?.Porcentaje ?? 0);
  }

  return 0;
}

function getPorcentaje(table, cober, norden = -1) {
  const rows = Array.isArray(table) ? table : [];
  const coberValue = normalizeComparable(cober);
  const nordenValue = normalizeComparable(norden);

  const row = rows.find(item =>
    normalizeComparable(item?.cramo) === "6" &&
    normalizeComparable(item?.Topcion) === coberValue &&
    normalizeComparable(item?.norden) === nordenValue
  );

  return n(row?.Porcentaje ?? 0);
}

function getPorcentajePorGrupo(table, xplan, cgrupo) {
  const rows = Array.isArray(table) ? table : [];
  const planValue = normalizeComparable(xplan);
  const grupoValue = normalizeComparable(cgrupo);

  const row = rows.find(item =>
    normalizeComparable(item?.ccategoria) === "0" &&
    normalizeComparable(item?.cramo) === "6" &&
    normalizeComparable(item?.cplan) === planValue
  ) || null;

  if (!row) {
    return 0;
  }

  const selectedValue = grupoValue === "1"
    ? row?.opt1
    : grupoValue === "2"
      ? row?.opt2
      : grupoValue === "3"
        ? row?.opt3
        : 0;

  return n(100 - Number(selectedValue ?? 0));
}

function getPorcentajeDeduPorGrupo(table, xplan, cgrupo) {
  const rows = Array.isArray(table) ? table : [];
  const planValue = normalizeComparable(xplan);
  const grupoValue = normalizeComparable(cgrupo);

  const row = rows.find(item =>
    normalizeComparable(item?.ccategoria) === "0" &&
    normalizeComparable(item?.cramo) === "6" &&
    normalizeComparable(item?.cplan) === planValue
  ) || null;

  if (!row) {
    return 0;
  }

  const selectedValue = grupoValue === "1"
    ? row?.dedu1
    : grupoValue === "2"
      ? row?.dedu2
      : grupoValue === "3"
        ? row?.dedu3
        : 0;

  return n(Number(selectedValue ?? 0));
}

function getInsuredObject() {
  doCmd({
    cmd: "RepoObjectDefinition",
    data: {
      operation: "GET",
      filter: `code = '${objectDefinitionCode}'`,
      noTracking: true
    }
  });

  if (!RepoObjectDefinition || !RepoObjectDefinition.ok || !Array.isArray(RepoObjectDefinition.outData) || RepoObjectDefinition.outData.length === 0) {
    throw new Error("No se encontró configuración del objeto asegurado.");
  }

  const objectDefinitionId = RepoObjectDefinition.outData?.[0]?.id ?? 0;
  if (objectDefinitionId == 0) {
    throw new Error("No se encontró configuración del objeto asegurado.");
  }

  doCmd({
    cmd: "LoadEntity",
    data: {
      entity: "InsuredObject",
      filter: `lifePolicyId = ${poliza.id} and objectDefinitionId in (${objectDefinitionId})`,
      noTracking: true
    }
  });

  if (!LoadEntity || !LoadEntity.ok || !LoadEntity.outData) {
    throw new Error("Debe guardar el objeto asegurado.");
  }

  oaUserData = safeJsonParse(LoadEntity.outData?.jValues, [], "los valores del objeto asegurado");
  oaUserData = mapearCamposOA(oaUserData);

  if (!oaUserData || typeof oaUserData !== "object") {
    throw new Error("No se pudo recuperar el objeto asegurado, verifique que se haya registrado correctamente.");
  }

  oaUserData.cobtar = safeJsonParse(oaUserData.hiddenCobtar, [], "hiddenCobtar");
  oaUserData.cobtar = normalizeArray(oaUserData.cobtar);

  if (!Array.isArray(oaUserData.cobtar)) {
    throw new Error("El detalle de coberturas del objeto asegurado no es válido.");
  }

  // En inclusión de coberturas, los parámetros nuevos viven en jAdditional
  // hasta ejecutar el endoso. Se combinan solo para esta cotización, sin
  // modificar el objeto asegurado persistido.
  getAdditionalCobtar().forEach(function (addition) {
    const code = getCobtarCoverageCode(addition);
    if (code === null || code === undefined || String(code).trim() === '') return;
    const index = oaUserData.cobtar.findIndex(function (item) {
      return String(getCobtarCoverageCode(item)) === String(code);
    });
    if (index >= 0) oaUserData.cobtar[index] = Object.assign({}, oaUserData.cobtar[index], addition);
    else oaUserData.cobtar.push(Object.assign({}, addition));
  });

  Object.keys(autoCobtarOverrides || {}).forEach(function (coverageCode) {
    const override = autoCobtarOverrides[coverageCode] || {};
    const row = oaUserData.cobtar.find(function (item) { return String(getCobtarCoverageCode(item)) === String(coverageCode); });
    if (!row || !override.field) return;
    const existingField = Object.keys(row).find(function (key) { return String(key).toLowerCase() === String(override.field).toLowerCase(); }) || override.field;
    row[existingField] = override.value;
  });

  return oaUserData;
}

function getCobtarCoverageCode(row) {
  return row && (row.COVERAGECODE !== undefined ? row.COVERAGECODE : row.coverageCode);
}

function getAdditionalCobtar() {
  const parseObject = function (value) {
    if (value && typeof value === 'object') return value;
    if (typeof value !== 'string' || !value.trim()) return {};
    try { return JSON.parse(value); } catch (error) { return {}; }
  };
  const extraData = parseObject(extra);
  const nestedExtra = parseObject(extraData.data);
  const dto = parseObject(poliza && poliza.jChangeDto);
  const nestedDto = parseObject(dto.data);
  const candidates = [
    nestedExtra.jAdditional,
    extraData.jAdditional,
    nestedDto.jAdditional,
    dto.jAdditional,
    poliza && poliza.jAdditional
  ];

  for (let i = 0; i < candidates.length; i++) {
    const additional = parseObject(candidates[i]);
    if (Array.isArray(additional.cobtar)) return additional.cobtar;
    if (typeof additional.cobtar === 'string') {
      const cobtar = parseObject(additional.cobtar);
      if (Array.isArray(cobtar)) return cobtar;
    }
  }
  return [];
}

function getResultCoverages() {
  const coverages = [];

  if (!Array.isArray(poliza?.Coverages)) {
    return coverages;
  }

  for (let cov of poliza.Coverages) {
    if (!cov || cov.code == null) {
      continue;
    }

    coverages.push({
      code: cov.code.toString(),
      limit: 0,
      premium: 0,
      dedutible: 0,
      description: ""
    });
  }

  return coverages;
}

function mapearTablaConfig(data) {

  if (!data || !data.length) return [];

  const headersOriginal = data[0];

  // Resolver nombres duplicados
  const headers = [];
  const contador = {};

  headersOriginal.forEach(h => {
    const key = String(h ?? '').trim();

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

function mapTableByHeaders(data) {
  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }

  const headersOriginal = Array.isArray(data[0]) ? data[0] : Object.values(data[0] || {});
  if (!Array.isArray(headersOriginal) || headersOriginal.length === 0) {
    return [];
  }

  const headers = [];
  const contador = {};

  headersOriginal.forEach(h => {
    const key = normalizeHeaderName(h);

    if (contador[key]) {
      contador[key]++;
      headers.push(`${key}_${contador[key]}`);
    } else {
      contador[key] = 1;
      headers.push(key);
    }
  });

  return data.slice(1).map(row => {
    const values = Array.isArray(row) ? row : Object.values(row || {});
    const obj = {};

    headers.forEach((col, i) => {
      obj[col] = values[i];
    });

    return obj;
  });
}

function normalizeHeaderName(value) {
  return String(value ?? "").trim();
}

function normalizeComparable(value) {
  return String(value ?? "").trim().toUpperCase();
}

function evalConfig(obj, formula) {
  // Las configuraciones históricas no usan una convención única para los
  // nombres de variables (por ejemplo, Suma/SUMA/suma). Como las fórmulas
  // se evalúan en un scope JavaScript, agregamos alias por mayúsculas y
  // minúsculas sin reemplazar una clave explícita que ya exista.
  const scope = Object.create(null);
  const isIdentifier = value => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value);

  Object.keys(obj).forEach(key => {
    scope[key] = obj[key];
  });

  Object.keys(obj).forEach(key => {
    [key.toUpperCase(), key.toLowerCase()].forEach(alias => {
      if (
        isIdentifier(alias) &&
        !Object.prototype.hasOwnProperty.call(scope, alias)
      ) {
        scope[alias] = obj[key];
      }
    });
  });

  const keys = Object.keys(scope);
  const values = Object.values(scope);
  const fn = new Function(...keys, "n", `return ${formula}`);
  return fn(...values, n);
}

function vEqual(value) {
  return String(value || '').trim().toUpperCase()
}

function getMonthsBetween(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    let months = (end.getFullYear() - start.getFullYear()) * 12;
    months += end.getMonth() - start.getMonth();

    // Ajusta si el día final aún no completa el mes
    if (end.getDate() < start.getDate()) {
        months--;
    }

    return months;
}

function getBirthDay() {
  doCmd({cmd: "LoadEntity", data: { entity: "Contact", fields: "birth", filter: `id = ${poliza.MainInsured?.contactId ?? 0}` }})
  return LoadEntity.outData?.birth;
}

function validaAniosPolizas({
  cendoso,
  currentYear = new Date().getFullYear(),
  canoHof = null,
  canoCerti = null,
  fdesdeYear = null,
  fhastaYear = null
}) {
  let anoT = 0;
  let anoA = 0;
  let anoP = 0;

  cendoso = Number(cendoso || 0);

  if (cendoso === 36) {
    anoA = Number(canoHof || 0);
    anoT = currentYear - anoA;

    if (anoT <= 0) {
      anoT = 0;
    }
  }

  if (cendoso === 37) {
    anoA = Number(canoCerti || 0);
    fdesdeYear = Number(fdesdeYear || 0);
    fhastaYear = Number(fhastaYear || 0);

    anoA = fhastaYear - anoA;
    anoP = fdesdeYear - anoA;

    if (anoA === 0) {
      anoT = anoA + 1;
    } else {
      if (anoA === anoP) {
        anoT = anoA + 1;
      } else {
        anoT = anoA;
      }
    }
  }

  return anoT;
}

// MSN-000297: ¿es la cotización de una renovación? La acción de la renovación por lote (ANNIVERSARY o RENEWAL), o
// «Cotizar» sobre la oferta de renovación todavía sin emitir (versión mayor que 0 con póliza anterior).
function esCotizacionDeRenovacion() {
  const accion = String(action || "").trim().toUpperCase();
  const anteriorId = Number(poliza.originalPolicyId || 0);
  if (!(anteriorId > 0) || !(Number(poliza.policyVersion || 0) > 0)) return false;
  if (accion === "ANNIVERSARY" || accion === "RENEWAL") return true;
  if (accion !== "" && accion !== "QUOTE" && accion !== "PREQUOTE") return false;
  return poliza.active !== true && String(poliza.entityState || "").trim().toUpperCase() !== "ACTIVE";
}

// MSN-000297: prima de la cobertura en la vigencia anterior; null si la póliza anterior no se emitió o no tenía la cobertura.
function getPrimaAnterior(coverageCode) {
  const key = String(coverageCode);
  if (Object.prototype.hasOwnProperty.call(primasAnteriores, key)) return primasAnteriores[key];
  const anteriorId = Number(poliza.originalPolicyId || 0);
  let prima = null;
  if (anteriorId > 0 && isVigenciaAnteriorEmitida(anteriorId)) {
    doCmd({ cmd: "LoadEntity", data: { entity: "LifeCoverage", fields: "basePremium", filter: `lifePolicyId = ${anteriorId} and code = '${key.replace(/'/g, "''")}'`, noTracking: true } });
    const fila = LoadEntity && LoadEntity.ok ? LoadEntity.outData : null;
    if (fila && fila.basePremium !== null && fila.basePremium !== undefined) prima = n(fila.basePremium);
  }
  primasAnteriores[key] = prima;
  return prima;
}

function isVigenciaAnteriorEmitida(anteriorId) {
  if (vigenciaAnteriorEmitida === null) {
    doCmd({ cmd: "LoadEntity", data: { entity: "LifePolicy", fields: "activeDate", filter: `id = ${anteriorId}`, noTracking: true } });
    vigenciaAnteriorEmitida = !!(LoadEntity && LoadEntity.ok && LoadEntity.outData && LoadEntity.outData.activeDate);
  }
  return vigenciaAnteriorEmitida;
}

// MSN-000297: capa de renovación. Primera fila cendoso 37 de la cobertura cuya condición se cumple; cada columna llena
// reemplaza el valor de la base (prima, suma, deducible, deducible mínimo, etiqueta) y las vacías lo dejan igual.
function aplicarCapaRenovacion(cov, resultCoverage, obj) {
  const filas = tarifasRenovacion.filter(x => x.ccobertura == cov.code);
  if (filas.length === 0) return;
  const primaAnterior = getPrimaAnterior(cov.code);
  obj.PRIMAANTERIOR = primaAnterior === null ? 0 : primaAnterior;
  obj.TIENEPRIMAANTERIOR = primaAnterior !== null;
  const lleno = v => v !== null && v !== undefined && String(v).trim() !== "";
  for (let fila of filas) {
    if (!evalConfig(obj, fila.condicion)) continue;
    if (lleno(fila.sumaasegurada)) {
      resultCoverage.limit = n(evalConfig(obj, fila.sumaasegurada));
      oaUserData[`SUMA${cov.code}`] = resultCoverage.limit;
    }
    if (lleno(fila.prima)) {
      resultCoverage.premium = n(evalConfig(obj, fila.prima));
      oaUserData[`PRIMA${cov.code}`] = resultCoverage.premium;
    }
    if (lleno(fila.deducible)) resultCoverage.dedutible = n(evalConfig(obj, fila.deducible));
    if (lleno(fila.deducibleMinimo)) {
      const deducibleMinimo = n(evalConfig(obj, fila.deducibleMinimo));
      if (deducibleMinimo > 0 && resultCoverage.dedutible < deducibleMinimo) resultCoverage.dedutible = deducibleMinimo;
    }
    if (lleno(fila.deducible) || lleno(fila.deducibleMinimo)) oaUserData[`DEDU${cov.code}`] = resultCoverage.dedutible;
    if (lleno(fila.etiqueta)) {
      resultCoverage.description = evalConfig(obj, fila.etiqueta);
      oaUserData[`DES${cov.code}`] = resultCoverage.description;
    }
    break;
  }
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
    .toUpperCase().trim();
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

function safeJsonParse(value, fallback, label) {
  if (value == null || String(value).trim() === "") {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error(`El contenido de ${label} no tiene un formato JSON válido.`);
  }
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

  const d = (value instanceof Date) ? value : new Date(value);

  if (isNaN(d.getTime())) return null;

  // Normaliza eliminando hora (IMPORTANTE)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseFechaUTCMedioDia(fechaStr) {
  if (!fechaStr) return null;

  const [year, month, day] = fechaStr.split("-").map(Number);

  // UTC a las 12:00:00 para evitar shift de zona horaria
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

//////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////

/*
*@test:
poliza:
  id: 3435
  lob: 6
  productCode: "6_22"
  start: '2026-05-01'
  end: '2027-05-01'
  Coverages: 
    - code: 12
      name: ""
    - code: 13
      name: ""
    - code: 14
      name: ""
    - code: 15
      name: ""
    - code: 35
      name: ""
    - code: 39
      name: ""
    - code: 90
      name: ""
        
*/
