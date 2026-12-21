# Mapeo de datos para la migración SIS9 → SIS11

**Fecha:** 2026-12-18  
**Fuente:** `Comentarios Migración OA - Varios.md` y observaciones de MSN-000046 revisión 2  
**Alcance:** reglas de mapeo, reconstrucción de datos y validaciones para la migración.

## Regla principal del `jSnapshot`

El `jSnapshot` del aniversario no debe copiarse directamente desde el paquete SIS9 ni construirse con los IDs de SIS9.

Debe generarse **después de crear la póliza en SIS11**, usando la información final que quedó persistida en SIS11:

1. Crear `LifePolicy` a partir de `pol.*`.
2. Crear sus `LifeCoverage` a partir de `cob[]`.
3. Crear sus cuotas `PayPlan` a partir de `pp[]`.
4. Crear los impuestos y demás datos relacionados que correspondan.
5. Crear los objetos asegurados en `InsuredObject.jValues`.
6. Leer nuevamente la póliza completa desde SIS11, con sus coberturas, cuotas, impuestos y objetos.
7. Generar con esa lectura el JSON de `Anniversary.jSnapshot` del aniversario original (`contractYear = 1`).

El snapshot debe representar la póliza tal como quedó en SIS11 al inicio de la vigencia, utilizando IDs y valores de destino. Debe conservar la estructura que devuelve una póliza nativa de SIS11.

## 1. Foto de prima del término original

### Destino

| Entidad | Campo | Condición |
|---|---|---|
| `Anniversary` | `jSnapshot` | Aniversario original de la póliza, normalmente `contractYear = 1` |

Todas las pólizas migradas revisadas tienen este campo vacío. La foto es utilizada por la pestaña de facturación y por el cálculo de cancelación/prorrata.

### Contenido mínimo del snapshot

| Clave del snapshot | Origen principal SIS9 | Valor de SIS11 que debe reflejar |
|---|---|---|
| `coverages` | `pol.coverages` | Prima de coberturas |
| `anualPremium` / `annualPremium` | `pol.anualPremium` | Prima anual |
| `tax` | `pol.tax` | Impuesto |
| `anualTotal` / `annualTotal` | `pol.anualTotal` o total del recibo | Total anual |
| `fee` | `pol.fee` | Gastos |
| `installment` | `pol.installment` | Valor de cuota |
| `insuredSum` | `pol.insuredSum` | Suma asegurada |
| `start`, `end` | `pol.start`, `pol.end` | Inicio y fin en SIS11 |
| `currency` | `pol.moneda9` homologado | Moneda SIS11 |
| `periodicity` | `pol.ifrecuencia` homologado | Periodicidad SIS11 |
| `paymentMethod` | `pol.cforcob` homologado | Forma de pago SIS11 |
| `fiscalNumber` | `adrecibos.crecibo`, si corresponde | Número de recibo |
| `Coverages[]` | `cob[]` → `LifeCoverage` | Coberturas finales de SIS11 |
| `PayPlan[]` | `pp[]` → `PayPlan` | Cuotas finales de SIS11 |
| `TaxGenerated[]` | Impuestos migrados/generados | Impuestos finales |

El snapshot debe incluir también los datos generales que devuelva la póliza nativa.

### Ejemplo de `Anniversary.jSnapshot` generado desde SIS11

El siguiente ejemplo es representativo y usa IDs de destino SIS11. Los IDs del ejemplo son ilustrativos; en la migración deben utilizarse los IDs generados para la póliza, sus coberturas y sus cuotas.

```json
{
  "id": 740625,
  "code": "OFER-RT-CAR-000216",
  "productCode": "CAR",
  "lob": "96",
  "contractYear": 1,
  "currency": "USD",
  "start": "2026-12-01T12:00:00Z",
  "end": "2027-11-16T12:00:00Z",
  "insuredSum": 50000.00,
  "coverages": 200.00,
  "anualPremium": 200.00,
  "annualPremium": 200.00,
  "tax": 10.00,
  "anualTotal": 210.00,
  "annualTotal": 210.00,
  "fee": 0.00,
  "installment": 35.00,
  "periodicity": "m2",
  "paymentMethod": "TF",
  "receiptTypeCode": "1",
  "Coverages": [
    {
      "id": 3448053,
      "code": "20",
      "name": "Cobertura principal",
      "basic": true,
      "number": 1,
      "limit": 50000.00,
      "startLimit": 50000.00,
      "deductible": 500.00,
      "basePremium": 80.00,
      "startBasePremium": 80.00,
      "loading": -13.0375,
      "extraPremium": -10.43,
      "premium": 69.57,
      "startPremium": 69.57,
      "start": "2026-12-01T12:00:00Z",
      "end": "2027-11-16T12:00:00Z",
      "Loadings": [
        {
          "id": 10,
          "lifeCoverageId": 3448053,
          "loading": -13.0375,
          "riskType": "COMMERCIAL",
          "manual": true
        }
      ]
    }
  ],
  "PayPlan": [
    {
      "id": 740700,
      "numberInYear": 1,
      "contractYear": 1,
      "concept": "Premium",
      "expected": 0.00,
      "minimum": 35.00,
      "payed": 0.00,
      "dueDate": "2026-12-01T12:00:00Z"
    }
  ],
  "TaxGenerated": [
    {
      "taxName": "Impuesto de Seguros",
      "amount": 10.00,
      "action": "PREQUOTE"
    }
  ]
}
```

Reglas del ejemplo:

- El `id` de la póliza, las coberturas, las cuotas y los movimientos debe ser de SIS11.
- `Coverages[]` debe reflejar las filas finales de `LifeCoverage`, incluyendo sus `Loadings[]`.
- `PayPlan[]` debe reflejar las filas finales de `PayPlan`, no las filas originales de SIS9 sin transformar.
- `TaxGenerated[]` debe reflejar los impuestos que quedaron registrados en SIS11.
- Las sumas del snapshot deben cuadrar con la póliza creada: `anualTotal = anualPremium + tax` cuando no existan otros componentes.
- El snapshot se guarda en `Anniversary.jSnapshot` después de persistir y volver a leer la póliza completa desde SIS11.

### Regla de consistencia

El `jSnapshot` debe coincidir con los datos que actualmente existen en SIS11:

- `coverages` y primas deben cuadrar con `LifePolicy` y `LifeCoverage`.
- `PayPlan[]` debe corresponder a las cuotas reales creadas en SIS11.
- Los IDs de coberturas, cuotas e impuestos deben ser IDs SIS11.
- Las fechas deben estar en UTC, aplicando la conversión de Panamá cuando la fuente sea SIS9.

No debe generarse un snapshot con valores que ya no coincidan con la póliza creada.

## 2. Endosos de cancelación

### Entidad destino

`Change`, con `Discriminator = 'CancellationChange'`.

| Campo SIS11 | Fuente SIS9 o regla |
|---|---|
| `lifePolicyId` | Póliza SIS11 creada |
| `effectiveDate` | Fecha efectiva del endoso SIS9, convertida a UTC |
| `executionDate` | Fecha de ejecución del endoso, convertida a UTC |
| `byHolder` | `true` para las cancelaciones migradas |
| `cancellationProrateMode` | `2` siempre |
| `reason` / `CancellationChange_reason` | Descripción de la causa obtenida de `maanula.xanula` mediante `adpoliza.canula`; si no existe, `"Cancelación migrada"` |
| `inactiveDate` | Fecha de ejecución de la cancelación |
| `inactiveReason` | Descripción de `maanula.xanula`; si no existe, `"Cancelación migrada"` |

Los campos anteriores no deben quedar `null`. Debe trasladarse la descripción de la causa, no el código `canula`.

## 3. Datos contractuales de la póliza

### Acreedor

| Fuente | Destino |
|---|---|
| `adpoliza.cacreedor` | Mantener el mismo ID en `LifePolicy.cessionBeneficiary` |

El ID de `cacreedor` se conserva igual entre SIS9 y SIS11. `jCessionBeneficiary` no sustituye a `cessionBeneficiary` y no debe llenarse como solución alternativa.

### Número de préstamo

| Ramo | Fuente SIS9 | Objeto SIS11 | Campo `jValues` |
|---|---|---|---|
| Auto | `vhofcert/vhcerti.xnprestamo` | `DTAUT` | `tbnumprestamo` |
| Incendio | `nbofcert/nbcerti.xnprestamo` | `DT_INCENDIO_V3` / `DTINCENDIO_SUMA` | `txtNoPrestamo` |

El valor debe quedar como texto numérico sin espacios.

## 4. Mapeo de objetos asegurados

Todos los datos técnicos deben guardarse dentro de `InsuredObject.jValues`, usando el `ObjectDefinition.code` correspondiente.

### Automóvil

`wucDTAutomovil` → `DTAUT`

| Campo SIS9 | Campo `jValues` SIS11 |
|---|---|
| `vhofcert/vhcerti.ccerti` | `txtCertificado` |
| `vhofcert/vhcerti.xsercar` | `tbseriechasis` |
| `vhofcert/vhcerti.xnprestamo` | `tbnumprestamo` |
| `vhofcert/vhcerti.cmarca` | `cmbMarca` |
| `vhofcert/vhcerti.xsermot` | `tbseriemotor` |
| `vhofcert/vhcerti.ctipo` | `cmbtipo` |
| `vhofcert/vhcerti.cmodelo` | `cmbModelo` |
| `vhofcert/vhcerti.xplaca` | `tbplaca` |
| `vhofcert/vhcerti.cagrupa` | `cmbUsoAuto` |
| `vhofcert/vhcerti.cano` | `txtAnioAuto` |
| `vhofcert/vhcerti.xvin` | `tbVIN` |
| `vhofcert/vhcerti.itipotrans` | `txtTransmision` |
| `vhofcert/vhcerti.xcolor` | `txtColorAuto` |
| `vhofcert/vhcerti.qcilindros` | `cmbCilindrosAuto` |
| `vhofcert/vhcerti.qpuestos` | `txtPuestosAuto` |
| `vhofcert/vhcerti.mvalor` | `txtSA` |
| `vhofcert/vhcerti.mvalor_n` | `txtValorNuevo` |
| `vhofcert/vhcerti.xobserva` | `tbextras` |

`qpuertas` no tiene aún un campo visible equivalente confirmado.

### Incendio

`wucDTIncendio` → `DT_INCENDIO_V3`

| Campo SIS9 | Campo `jValues` SIS11 |
|---|---|
| `nbofcert/nbcerti.ccerti` | `txtCertificado` |
| `nbofcert/nbcerti.xnprestamo` | `txtNoPrestamo` |
| `nbofcert/nbcerti.xnoperacion` | `tipoOperacion` |
| `nbofcert/nbcerti.xngarantia` | `txtNoGarantia` |
| `nbofcert/nbcerti.ctipo` | `cmbTipoObjeto` |
| `nbofcert/nbcerti.cactividad` | `cmbCategoriaActividad` |
| `nbofcert/nbcerti.mvalor` | `txtSA` |
| `nbofcert/nbcerti.criesgo` | `cmbUsoBien` |
| `nbofcert/nbcerti.finca` | `txtFinca` |
| `nbofcert/nbcerti.ctipofac` | `cmbTipoMaterial` |
| `nbofcert/nbcerti.xobsimp` | `txtArea` |
| `nbofcert/nbcerti.descripcion` | `Descripcion` |
| `nbofcert/nbcerti.cpais` | `cmbPais` |
| `nbofcert/nbcerti.cestado` | `cmbProvincia` |
| `nbofcert/nbcerti.cciudad` | `cmbMunicipio` |
| `nbofcert/nbcerti.ccorregi` | `cmbSector` |
| `nbofcert/nbcerti.cbarriada` | `cmbBarriadas` |
| `nbofcert/nbcerti.czoninun` | `manzana` |
| `nbofcert/nbcerti.cedificio` | `cmbEdificios` |
| `nbofcert/nbcerti.edificio_no` | `aptoocasa` |
| `nbofcert/nbcerti.calle_avenida` | `calleoavenida` |
| `nbofcert/nbcerti.czonsism` | `cmbZonaCresta` |
| `nbofcert/nbcerti.xdirecob` | `direccionexacta` |

Para `cmbBarriadas` y `cmbEdificios`, el código se guarda en el campo de selección y el texto visible en `txtBarriadas` y `txtEdificios`.

### Fianzas y proyectos

`wucDTproyectos` → `OBJFIANZA`

| Campo SIS9 | Campo `jValues` SIS11 |
|---|---|
| `proyectos.cbeneficiario` | `cci_rif_afavor` |
| `maentes.xcliente` | `nombre` |
| `proyectos.xnprestamo` | `txtFiprestamo` |
| `proyectos.Vigencia_fianza` | `vigencia_fianza` |
| `proyectos.OProceder` | `ckOrdenProceder` |
| `proyectos.NContrato` | `txtNumeroContratoFianza` |
| `proyectos.num_actoPublico` | `txtActoPublico` |
| `proyectos.num_solprecio` | `txtSolicitudPrecio` |
| `proyectos.NLicitacion` | `txtNumeroLicitacion` |
| `proyectos.num_oc` | `txtOrdenCompra` |
| `proyectos.cclaries` | `clase_riesgo` |
| `proyectos.TLicitacion` | `tipo_licitacion` |
| `proyectos.num_compraMenor` | `txtCompraMenor` |
| `proyectos.num_referencia_ext` | `txtRefrendo` |
| `proyectos.NProyecto` | `txtNumeroProyecto` |
| `proyectos.f_actoPublico` | `f_acto_publico` |
| `proyectos.cactividad` | `actividad` |
| `proyectos.TVigencia` | `tipo_vigencia` |
| `ofproyectos.TCalendario` | `tipo_calendario` |
| `Proyectos.NombProy` | `desc_objeto_afianzado` |
| `proyectos.Suma` | `suma_afianzada` |
| `proyectos.xobsimp` | `txtObservaciones` |
| `proyectos.xobserva` | `txtDescripcionEndoso` |
| `proyectos.valor_garantia` | `valor_garantia` |
| `proyectos.xgarantia` | `desc_garantia` |

Los campos deben validarse contra la definición activa de `OBJFIANZA` antes de cargarlos.

Para el tipo de período de la fianza, el campo origen es `ofproyectos.TCalendario` y debe mapearse a `tipo_calendario` en `OBJFIANZA`:

| `ofproyectos.TCalendario` | Significado |
|---:|---|
| `1` | Día |
| `2` | Mes |
| `3` | Año |

El campo `proyectos.OProceder` debe trasladarse a `ckOrdenProceder`, conservando el valor de la casilla desde SIS9 hacia SIS11. No debe marcarse ni desmarcarse por defecto sin el valor de origen.

### Vida

`wucDTvida` → `DT_ACCIDENTES_V1`

| Campo SIS9 | Campo `jValues` SIS11 |
|---|---|
| `cvcerti.casegurado` | Relación con el contacto asegurado |
| `cvcerti.altura` | `txtAltura` |
| `cvcerti.peso` | `txtPeso` |
| `cvcerti.qedad` | `txtEdadSuscripcion` |
| `cvcerti.sumaasegurada` | `txtSumaAsegurada` |
| `cvcerti.sumaexcedente` | `txtSumaExcedente` |
| `cvcerti.cactividad` | `cmbOcupacion` |
| `cvcerti.tipoprestamo` | `cmbTipoPrestamo` |
| `cvcerti.NoCobis` | `txtNoCobis` |
| `cvcerti.cv_valorfinal` | `txtValorFinal` |
| `cvcerti.cmonedaSalario` | `cmbMonedaSalario` |
| `cvcerti.cv_montomensual` | `txtMontoMensual` |
| `cvcerti.salario` | `txtSalario` |
| `adpoliza.cprog` | `cmbProducto` |
| `cvcerti.cv_tasainteres` | `txtTasaInteres` |
| `cvcerti.cv_valorfaltante` | `txtValorFaltante` |
| `cvcerti.xobserva` | `txtObservaciones` |

La edad debe mapearse directamente desde `cvcerti.qedad` hacia `txtEdadSuscripcion`. No debe recalcularse desde la fecha de nacimiento ni migrarse como cantidad de días.

### Riesgos técnicos / varios

`wucDTmisc1` → `DT_RAMO_TECNICO`

| Campo SIS9 | Campo `jValues` SIS11 |
|---|---|
| `rgofcert/rgcerti.ccerti` | `txtCertificado` |
| `rgofcert/rgcerti.cactividad` | `cmbActividadEconomica` |
| `ccategotr` | `CodigoCategoriaActividad` |
| `rgofcert/rgcerti.xproyecto` | `txtProyecto` |
| `rgofcert/rgcerti.mvalor` | `txtSA` |
| `rgofcert/rgcerti.xper_prue` | `txtPeriodoPrueba` |
| `rgofcert/rgcerti.xper_mant` | `txtPeriodoMantenimiento` |
| `rgofcert/rgcerti.xusobien` | `cmbUsoBien` |
| `rgofcert/rgcerti.cpais` | `cmbPais` |
| `rgofcert/rgcerti.cestado` | `cmbProvincia` |
| `rgofcert/rgcerti.OProceder` | `ckOrdenProceder` |
| `rgofcert/rgcerti.czonsism` | `cmbZonaCresta` |
| `rgofcert/rgcerti.xobserva` | `txtDescripcion` |
| `rgofcert/rgcerti.xdireccion` | `txtLocalizacion` |
| `ccategoria` | `cmbCategoria` |
| `ctipo` | `txtTipo` |
| `cmarca` | `cmbMarca` |
| `ccantidad` | `txtCantidad` |
| `cmodelo` | `cmbModelo` |
| `cpropiedad` | `txtPropietario` |
| `cano` | `txAnio` |
| `cserie` | `txtSerie` |

## 5. Reglas adicionales de migración

| Dato | Fuente | Destino / regla |
|---|---|---|
| Número fiscal | `adrecibos.crecibo` | `fiscalNumber` de pólizas, recibos, `Bill` y movimientos que correspondan |
| Canal de ventas | `ofpolizas.cventa` | `LifePolicy.channel` |
| Observación del certificado | `cvcerti.xobserva` | `InsuredObject.jValues` del objeto correspondiente |
| Producto | `adpoliza.cprog` | Producto SIS11 homologado y/o `cmbProducto` del objeto |
| Tipo de recibo | SIS9; si falta | `receiptTypeCode = "1"` |
| Vigencias | Fechas SIS9 | Interpretar en Panamá y guardar en UTC sumando 5 horas |

## 6. Validaciones de aceptación

1. Cada póliza migrada tiene su aniversario original con `jSnapshot` no nulo.
2. El snapshot coincide con los valores finales de `LifePolicy`, `LifeCoverage`, `PayPlan`, impuestos y objetos creados en SIS11.
3. La pestaña de facturación muestra prima, impuestos, total, cuotas y número de recibo.
4. La cancelación usa la prima e impuesto del snapshot y calcula correctamente la parte no devengada.
5. Ningún `CancellationChange` migrado queda con `byHolder` o `cancellationProrateMode` nulos.
6. Las fechas de póliza, endosos y cuotas no cambian de día por la conversión horaria.
7. Los campos de objetos asegurados usan códigos SIS11 homologados y valores en `userData[0]` cuando corresponde.
8. Los datos no disponibles en SIS9 quedan registrados como pendientes de fuente; no se deben rellenar con valores inventados como `"nombre"` o `"0"` cuando dichos valores no sean reales.
9. La validación debe ejecutarse tanto en base de datos como en las vistas y formularios SIS11.

## 7. Catálogos necesarios para validar la homologación

Los siguientes son los catálogos y campos de SIS9 que deben usarse como fuente para los valores de `jValues` SIS11. Cuando el destino sea un selector, el código debe conservarse solo si es válido en SIS11; de lo contrario, debe aplicarse la homologación correspondiente.

### Auto

| Catálogo | Tabla SIS9 | Código | Descripción |
|---|---|---|---|
| Marca | `MAMARCAS` | `cmarca` | `xmarca` |
| Tipo | `matipos` | `ctipo` | `xtipo` |
| Modelo | `mamodelo` | `cmodelo` | `xmodelo` |
| Uso | `maagrupaciones` | `cagrupa` | `xdescripcion_l` |
| Transmisión | Valores fijos | `itipotrans` | Automático / Manual |
| Cilindros | Valores fijos | `qcilindros` | 02, 03, 04, etc. |

### Incendio

| Catálogo | Tabla SIS9 | Código | Descripción |
|---|---|---|---|
| Tipo de objeto | `matipos` | `ctipo` | `xtipo` |
| Actividad | `mactividad` | `cactividad` | `xactividad` |
| Uso | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='cclarie'` |
| Material | `matipcon` | `ctipcons` | `xcontruc` |
| País | `mapaises` | `cpais` | `xdescripcion_l` |
| Provincia | `maestados` | `cestado` | `xdescripcion_l` |
| Municipio/Distrito | `maciudades` | `cciudad` | `xdescripcion_l` |
| Sector/Corregimiento | `macorregi` | `ccorregi` | `xdescripcion_l` |
| Barriada | `mabarriada` | `cbarriada` | `xdescripcion_l` |
| Edificio | `maedificios` | `cedificio` | `xdescripcion_l` |
| Zona sísmica | `matiprie` | `criesgo` | `xriesgo` |

En SIS9, “sector” corresponde técnicamente a **corregimiento** (`macorregi`).

### Fianzas

| Catálogo | Tabla SIS9 | Código | Descripción |
|---|---|---|---|
| Clase de riesgo | `maclaries` | `cclaries` | `xdescripcion_l` |
| Actividad | `maactivi` | `cactividad` | `xactividad` |
| Tipo de licitación | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='tipolicitacion'` |
| Tipo de vigencia | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='tipovig'` |
| Tipo de calendario | Valores fijos | `TCalendario` | 1=Día, 2=Mes, 3=Año |
| Beneficiario | `maentes` | `cci_rif` | `xcliente` |

### Vida

| Catálogo | Tabla SIS9 | Código | Descripción |
|---|---|---|---|
| Ocupación/Actividad | `mactividad` | `cactividad` | `xactividad` |
| Tipo de préstamo | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='tipoprestamo'` |
| Moneda de salario | `mamonedas` | `cmoneda` | `xdescripcion_l` |
| Producto | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='prodcobis'` |

### Riesgos técnicos

| Catálogo | Tabla SIS9 | Código | Descripción |
|---|---|---|---|
| Actividad económica | `mactividad` | `cactividad` | `xactividad` |
| Categoría | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='categoria'` |
| Uso | `macodigos` | `ccodigo` | `xdescripcion_l`, `xsinonimo='cclarie'` |
| País | `mapaises` | `cpais` | `xdescripcion_l` |
| Provincia | `maestados` | `cestado` | `xdescripcion_l` |
| Zona sísmica | `matiprie` | `criesgo` | `xriesgo` |
| Tipo | Campo libre | `ctipo` | Se captura en `TbTipo` |
| Marca | `MAMARCAS` | `cmarca` | `xmarca` |

## 8. Datos aún pendientes de confirmar

- Confirmar que los nombres de campos usados existan en las definiciones activas de `DTAUT`, `DT_INCENDIO_V3`, `OBJFIANZA`, `DT_ACCIDENTES_V1` y `DT_RAMO_TECNICO`.
- Validar en SIS11 que los códigos de catálogo SIS9 sean aceptados o registrar las equivalencias cuando difieran.
- Confirmar que `maanula.xanula` tenga descripción para todas las causas; si falta, usar `"Cancelación migrada"`.
- Confirmar que `Proyectos.NombProy` contiene el texto real del objeto; si viene vacío o con el relleno `"nombre"`, no presentarlo como dato válido.
