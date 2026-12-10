# Mapeo Objeto Afectado SIS9 a SIS11

## 1. Objetivo y alcance

Este documento define cómo transformar los objetos afectados de SIS9 hacia SIS11. SIS9 se trata únicamente como sistema origen: se leen sus valores funcionales, principalmente de `VhAfectadoSin`, y se convierten al modelo dinámico de SIS11. Se eliminan las referencias a archivos de código fuente SIS9 porque no son necesarias para la migración.

La unidad de homologación es:

```text
Ramo + producto/plan + cobertura + tipo de objeto + campo SIS9
```

No debe realizarse una copia directa por nombre de columna, porque varias columnas SIS9 cambian de significado según ramo y cobertura.

## 2. Estructura destino SIS11

Los valores funcionales se guardan en `Claim.jCustomForms`, dentro de la sección `ObjetosAfectados`. La relación con un objeto asegurado existente es opcional y se registra en `CustomClaimAffectedObjects`, almacenada como JSON en `dbo.[Table].data`.

```text
Claim.jCustomForms
  └── ObjetosAfectados[]
      └── fields[].userData
```

La instancia SIS11 debe tener esta estructura:

```json
{
  "key": "AffectedObject_<coverageId>_<formId>_<consecutivo>",
  "coverageId": 123,
  "formId": 678,
  "description": "Asegurado colectivo",
  "formName": "frmOAAseguradoColectivo",
  "fields": [
    {
      "type": "text",
      "label": "Asegurado",
      "name": "colAsegurado",
      "userData": ["Nombre de ejemplo"]
    }
  ]
}
```

La configuración de formulario se consulta en la tabla lógica:

```sql
SELECT [id], [name], [data]
FROM dbo.[Table]
WHERE [name] = N'CustomClaimAffectedObjectConfig';
```

Sus columnas esperadas son `Lob`, `ProductCode`, `CoverageCode`, `FormId`, `Description`, `MaxObjects` y `Active`. `ProductCode` y `CoverageCode` pueden usar `*`; debe seleccionarse la regla activa más específica.

La relación opcional utiliza:

| Campo SIS11 | Valor |
|---|---|
| `ClaimId` | Reclamo SIS11 |
| `LifePolicyId` | Póliza, cuando corresponda |
| `LifeCoverageId` | Cobertura SIS11 |
| `InsuredObjectId` | Objeto asegurado SIS11 |
| `ObjectDefinitionId` | Definición del objeto SIS11 |
| `CreatedAt` | Fecha de creación |

No se debe inventar `InsuredObjectId` ni `ObjectDefinitionId`. Si no existen, se registra el contenido en `Claim.jCustomForms` y se reporta la relación pendiente.

## 3. Flujo de migración

```text
VhAfectadoSin SIS9
  → reclamo, ramo, producto, plan y cobertura
  → clasificación del tipo de objeto
  → regla de CustomClaimAffectedObjectConfig
  → formulario SIS11 real obtenido por FormId
  → homologación de contactos y catálogos
  → transformación de fechas, números y códigos
  → fields[].userData
  → Claim.jCustomForms.ObjetosAfectados[]
  → CustomClaimAffectedObjects, si existen IDs SIS11
  → validación y reporte de excepciones
```

Reglas:

1. Resolver primero el reclamo y la cobertura destino.
2. Determinar `FormId` por ramo, producto, cobertura y tipo de objeto.
3. Usar los nombres funcionales de los campos SIS11.
4. Guardar códigos de catálogo en `userData`; usar la descripción para presentación.
5. Resolver contactos por documento o identificador.
6. Generar una clave única `AffectedObject_<coverageId>_<formId>_<consecutivo>`.
7. Validar los controles obligatorios visibles según la cobertura.
8. Reportar cualquier valor ambiguo o sin equivalencia.

## 4. Clasificación de objetos

| Tipos SIS9 | Tipo funcional destino | Formularios SIS11 candidatos |
|---|---|---|
| `1`, `6` | Persona, asegurado o beneficiario | `frmOAPersonaAfectada`, `frmOAPersonaAsegurada`, `frmOAAseguradoColectivo` |
| `2`, `5` | Vehículo | Formulario específico configurado por cobertura |
| `3`, `8` | Inmueble/objeto geográfico | `CustomClaimAffectedObjectForm`, `frmOARamoTecnico` o formulario específico |
| `4`, `7` | Objeto varios/colectivo | Formulario configurado por cobertura |
| `9` | Estructura especial | Formulario configurado por cobertura |
| `10`, `11` | Objeto ampliado | Separar persona, técnica y ubicación según formulario |
| `12`, `14` | Objeto especial | No asumir persona o vehículo genérico |
| Fianza | `OBJFIANZA` | `CustomClaimAffectedBondForm` |
| Fraude de tarjeta | Riesgos varios | `frmOATarjetaFraude` |
| Tarjeta VISA | Riesgos varios | `frmOATarjetaVISA` |
| Ramo técnico | Objeto técnico | `frmOARamoTecnico` |

## 5. Mapeo general SIS9 → SIS11

| Campo SIS9 | Significado | Destino SIS11 | Regla |
|---|---|---|---|
| `NSiniestro` | Reclamo | `ClaimId`/reclamo destino | Resolver el reclamo; no duplicarlo como campo del objeto |
| `ccobertura` | Cobertura origen | `coverageId`, `LifeCoverageId` | Homologar contra la cobertura SIS11 |
| `tipoObjeto` | Tipo origen | `objectType`, `ObjectDefinitionId` | No convertir directamente a `FormId` |
| `cobjeto` | Consecutivo | Consecutivo de `key` | Conservar en auditoría y generar clave SIS11 |
| `cci_rif` | Ente relacionado | `contactId`/asegurado/propietario | Resolver en contactos SIS11 |
| `vhIdPropietario` | ID del propietario | Campo oculto de contacto | Resolver el ID SIS11; no copiarlo sin validar |
| `mvalor` | Valor monetario | Campo financiero del formulario | Determinar si es valor, suma, monto o saldo |
| `ctipoOAF` | Tipo de objeto afectado | Tipo/catálogo SIS11 | Homologar por ramo y cobertura |
| `condi` | Condición | Regla de visibilidad o transformación | `P` puede habilitar datos técnicos |
| `OASini` | Asociación al siniestro | `CustomClaimAffectedObjects` | Solo si existen IDs SIS11 |
| `cusuario` | Usuario de origen | Bitácora de migración | No inventar campo del formulario |

## 6. Personas, asegurados y beneficiarios

| Campo SIS9 | Etiqueta SIS11 | Campo SIS11 | Regla |
|---|---|---|---|
| `cvnombre` + `cvapellido` | Nombre/Asegurado | `benNombre`, `asegNombre` o `colAsegurado` | Concatenar cuando SIS11 use un campo |
| `cvcedula` | Cédula | `benCedula`, `asegCedula`, `incCedula` o `colCedula` | Conservar como texto |
| `cvestadocivil` | Estado Civil | `asegEstadoCivil` | Homologar a `RepoMaritalStatusCatalog` |
| `cvsexo` | Sexo | `incSexo`, `asegSexo` o `colSexo` | Homologar a `M`/`F` |
| `qedad` | Edad | `benEdad`, `incEdad` o `colEdad` | Convertir a número; recalcular si hay fecha de nacimiento |
| `cocupacion` | Ocupación | Campo configurado | Si no existe, reportar sin equivalencia |
| `cvobservacion` | Motivo/observación | `incMotivo`, `asegMotivo` o descripción | Texto libre |
| `cci_rif` | Contacto | `benContactId`, `asegContactId`, `incContactId` o `colContactId` | Resolver contra SIS11 |

### Ejemplo: persona afectada

Entrada SIS9:

```json
{
  "NSiniestro": "SIN-10025",
  "ccobertura": "35",
  "tipoObjeto": "1",
  "cvnombre": "Ana",
  "cvapellido": "Pérez Gómez",
  "cvcedula": "8-123-456",
  "cvsexo": "F",
  "qedad": "42"
}
```

Salida SIS11:

```json
{
  "key": "AffectedObject_135_676_1",
  "coverageId": 135,
  "formId": 676,
  "description": "Persona afectada",
  "formName": "frmOAPersonaAfectada",
  "fields": [
    { "type": "text", "label": "Nombre", "name": "benNombre", "userData": ["Ana Pérez Gómez"] },
    { "type": "text", "label": "Cédula", "name": "benCedula", "userData": ["8-123-456"] },
    { "type": "number", "label": "Edad", "name": "benEdad", "userData": [42] },
    { "type": "select", "label": "Nacionalidad", "name": "benNacionalidad", "userData": ["591"] },
    { "type": "select", "label": "Relación", "name": "benRelacion", "userData": ["<codigo_sis11>"] },
    { "type": "hidden", "label": "Contacto", "name": "benContactId", "userData": ["<contactId>"] }
  ]
}
```

## 7. Vehículos

Aplica principalmente a tipos SIS9 `2` y `5`. En el conjunto SIS11 revisado no existe un formulario universal de vehículo; se debe utilizar el formulario real asignado en `CustomClaimAffectedObjectConfig`.

| Campo SIS9 | Concepto | Campo destino recomendado | Regla |
|---|---|---|---|
| `vhmarca` | Marca | Control de marca del formulario | Homologar por ramo |
| `vhmodelo` | Modelo | Control de modelo | Homologar por marca y ramo |
| `vhcano` | Año | Control de año | Convertir a número solo si el control lo requiere |
| `vhcolor` | Color | Control de color | Homologar catálogo si existe |
| `vhtipoAuto` | Tipo de vehículo | Control de tipo | No confundir con definición de objeto |
| `vhuso` | Uso | Control de uso | Homologar catálogo |
| `vhxseriemot` | Serie/referencia | Serie o referencia | No asumir que siempre es motor |
| `vhxseriecar` | Serie/valor especial | Serie, referencia o campo financiero | Confirmar por cobertura |
| `vhvin` | VIN/referencia | VIN | Validar formato solo si el formulario lo exige |
| `vhxplaca` | Placa/referencia | Placa | Puede representar tarjeta en coberturas especiales |
| `vhxpropietario` | Propietario | Propietario | Resolver contacto cuando sea posible |
| `vhIdPropietario` | ID propietario | ID oculto/contacto | Resolver ID SIS11 |
| `nombreConductor` | Conductor | Campo de conductor | Mantener separado del propietario |
| `vhxobservacion` | Observación | Observación/descripción | No interpretar como fecha sin evidencia |

### Ejemplo: vehículo

Los `name` marcados como `vehicle*` son ilustrativos. Deben reemplazarse por los nombres del formulario que devuelva `GetForms`.

```json
{
  "key": "AffectedObject_210_<formId>_1",
  "coverageId": 210,
  "formId": "<formId_configurado>",
  "description": "Vehículo afectado",
  "formName": "<formName_configurado>",
  "fields": [
    { "type": "text", "label": "Marca", "name": "vehicleBrand", "userData": ["<codigo_marca>"] },
    { "type": "text", "label": "Modelo", "name": "vehicleModel", "userData": ["<codigo_modelo>"] },
    { "type": "number", "label": "Año", "name": "vehicleYear", "userData": [2022] },
    { "type": "text", "label": "VIN", "name": "vehicleVin", "userData": ["JTDBU4EE9B9123456"] },
    { "type": "text", "label": "Placa", "name": "vehiclePlate", "userData": ["ABC123"] },
    { "type": "text", "label": "Propietario", "name": "ownerName", "userData": ["Carlos Rodríguez"] },
    { "type": "hidden", "label": "Contacto propietario", "name": "ownerId", "userData": ["<contactId_sis11>"] }
  ]
}
```

## 8. Inmuebles y objetos de incendio

| Campo SIS9 | Etiqueta SIS11 | Campo destino | Regla |
|---|---|---|---|
| `nbtipoobj` | Tipo de objeto | Control de tipo configurado | Guardar código SIS11 |
| `nbdescripcion` | Descripción | `description`, `txtDescripcion` o `Descripcion` | Texto libre |
| `nbpais` | País | `countryCode` / `cmbPais` | `RepoCountryCatalog.code` |
| `nbprovincia` | Provincia | `provinceCode` / `cmbProvincia` | `RepoStateCatalog`, filtrado por país |
| `nbdistrito` | Ciudad/Distrito | `cityCode` / `cmbMunicipio` | `RepoCityCatalog`, filtrado por provincia |
| `nbcorregimiento` | Corregimiento | `corregimientoCode` / `cmbSector` | `RepoSectorCatalog`, filtrado por ciudad |
| `nbdetalledir` | Dirección | `txtLocalizacion`, `direccionexacta` o equivalente | Texto libre |
| `vhxpropietario` | Propietario | `ownerName` | Resolver contacto |
| `vhIdPropietario` | Documento/ID | `ownerIdNumber` o control oculto | Separar documento de `contactId` |
| `mvalor` | Valor del objeto | Campo financiero configurado | No colocarlo en descripción |

### Ejemplo: inmueble de incendio

```json
{
  "key": "AffectedObject_310_670_1",
  "coverageId": 310,
  "formId": 670,
  "description": "Objeto asegurado de incendio",
  "formName": "CustomClaimAffectedObjectForm",
  "fields": [
    { "type": "text", "label": "Propietario", "name": "ownerName", "userData": ["Comercial ABC, S.A."] },
    { "type": "text", "label": "Cédula", "name": "ownerIdNumber", "userData": ["<documento>"] },
    { "type": "select", "label": "País", "name": "countryCode", "userData": ["591"] },
    { "type": "select", "label": "Provincia", "name": "provinceCode", "userData": ["8"] },
    { "type": "select", "label": "Ciudad", "name": "cityCode", "userData": ["0810"] },
    { "type": "select", "label": "Corregimiento", "name": "corregimientoCode", "userData": ["081001"] },
    { "type": "textarea", "label": "Descripción", "name": "description", "userData": ["Bodega de almacenamiento. Av. Principal, lote 10"] }
  ],
  "sourceValues": { "mvalor": "250000.00", "requiresFinancialMapping": true }
}
```

El formulario genérico identificado en SIS11 contiene propietario, documento, país, provincia, ciudad, corregimiento y descripción. `mvalor` debe enviarse a un campo financiero solo si el formulario configurado lo define; de lo contrario, debe quedar en auditoría.

## 9. Objetos varios, colectivos y especiales

Aplica principalmente a tipos `4`, `7`, `9`, `10`, `11`, `12` y `14`.

| Campo SIS9 | Campo SIS11 | Regla |
|---|---|---|
| `cbobservacion` | Descripción, motivo o razón | Seleccionar según formulario |
| `nbtipoobj` | Tipo de objeto | Homologar catálogo SIS11 |
| `nbdescripcion` | Descripción | Conservar texto completo |
| `vhxseriemot` | Serie/referencia | No interpretar sin contexto |
| `vhuso` | Uso | Homologar catálogo |
| `CSaDetalle` | Detalle técnico | Requiere control SIS11; si no existe, reportar |
| `mvalor` | Monto/valor/saldo | Determinar por cobertura |
| `condi` | Regla de visibilidad | No guardarlo como sustituto del formulario |

### Ejemplo: objeto técnico

Formulario identificado: `frmOARamoTecnico`, ID 680, utilizado por el ramo 96.

```json
{
  "key": "AffectedObject_410_680_1",
  "coverageId": 410,
  "formId": 680,
  "description": "Objeto técnico afectado",
  "formName": "frmOARamoTecnico",
  "fields": [
    { "type": "text", "label": "Actividad Económica", "name": "txtActividadEconomica", "userData": ["<codigo_actividad>"] },
    { "type": "textarea", "label": "Descripción del Objeto Asegurado", "name": "txtDescripcion", "userData": ["Equipo industrial"] },
    { "type": "textarea", "label": "Localización del Objeto Asegurado", "name": "txtLocalizacion", "userData": ["Planta principal"] },
    { "type": "text", "label": "Marca", "name": "txtMarca", "userData": ["<codigo_marca>"] },
    { "type": "text", "label": "Modelo", "name": "txtModelo", "userData": ["<codigo_modelo>"] },
    { "type": "text", "label": "Año", "name": "txAnio", "userData": ["2020"] },
    { "type": "text", "label": "Serie", "name": "txtSerie", "userData": ["SER-001"] },
    { "type": "text", "label": "Cantidad", "name": "txtCantidad", "userData": ["1"] },
    { "type": "hidden", "label": "Objeto asegurado", "name": "hdnInsuredObjectId", "userData": ["<insuredObjectId>"] }
  ]
}
```

Los campos de actividad, categoría, marca y modelo pueden mostrar descripción y conservar código en controles ocultos. Deben migrarse ambos cuando existan.

## 10. Objeto afianzado

Cuando el objeto corresponda a fianza, debe mapearse a `OBJFIANZA` y no a un formulario genérico.

| Campo SIS9 | Campo SIS11 | Regla |
|---|---|---|
| `nbdescripcion` | `description` | Descripción del objeto afianzado |
| `cbobservacion` | `description` como fallback | Usar solo si falta descripción principal |
| `tipoObjeto`/`ctipoOAF` | `ObjectDefinition.code` | Homologar a `OBJFIANZA` |

Ejemplo:

```json
{
  "key": "AffectedObject_510_674_1",
  "coverageId": 510,
  "formId": 674,
  "description": "Objeto afianzado",
  "formName": "CustomClaimAffectedBondForm",
  "fields": [
    { "type": "textarea", "label": "Descripción", "name": "description", "userData": ["Contrato de suministro de equipos"] }
  ]
}
```

## 11. Asegurado colectivo de vida

Formulario `frmOAAseguradoColectivo`, ID 678.

| Campo SIS9 | Campo SIS11 | Regla |
|---|---|---|
| `cvnombre` + `cvapellido` | `colAsegurado` | Concatenar nombre y apellidos |
| `cvcedula` | `colCedula` | Texto |
| `cvsexo` | `colSexo` | `M`/`F` |
| Fecha nacimiento | `colFechaNacimiento` | Convertir a fecha |
| `qedad` | `colEdad` | Recalcular con fecha si existe |
| Fecha inicial préstamo | `colFechaInicioPrestamo` | Fecha SIS11 |
| Fecha notificación | `colFechaNotificacion` | Fecha SIS11 |
| Tipo préstamo | `colTipoPrestamo` | `tbTipoPrestamoColectivo`: código `valor`, texto `texto` |
| Monto | `colMonto` | Número; puede alimentar reserva |
| Saldo | `colSaldo` | Número; puede alimentar reserva |
| Causa fallecimiento | `colCausaFallecimiento` | `tbCausaFallecimiento`: código `valor`, texto `texto` |
| Razón/observación | `colRazonFallecimiento` | Texto libre |
| Sucursal | `colSucursal` | `RepoBranch` |
| Provincia | `colProvincia` | `RepoStateCatalog` |
| Contacto | `colContactId` | Resolver contacto SIS11 |

Ejemplo:

```json
{
  "key": "AffectedObject_610_678_1",
  "coverageId": 610,
  "formId": 678,
  "description": "Asegurado colectivo",
  "formName": "frmOAAseguradoColectivo",
  "fields": [
    { "type": "text", "label": "Asegurado", "name": "colAsegurado", "userData": ["Luis Martínez"] },
    { "type": "text", "label": "No. SIS", "name": "colNoSis", "userData": ["SIS-00991"] },
    { "type": "text", "label": "Cédula", "name": "colCedula", "userData": ["8-700-200"] },
    { "type": "select", "label": "Sexo", "name": "colSexo", "userData": ["M"] },
    { "type": "date", "label": "F. Nacimiento", "name": "colFechaNacimiento", "userData": ["1980-05-10"] },
    { "type": "number", "label": "Edad", "name": "colEdad", "userData": [46] },
    { "type": "select", "label": "Tipo de Préstamo", "name": "colTipoPrestamo", "userData": ["<valor_catalogo>"] },
    { "type": "number", "label": "Monto", "name": "colMonto", "userData": [25000] },
    { "type": "number", "label": "Saldo", "name": "colSaldo", "userData": [18000] },
    { "type": "select", "label": "Causa Fallecimiento", "name": "colCausaFallecimiento", "userData": ["<valor_catalogo>"] },
    { "type": "hidden", "label": "Contacto", "name": "colContactId", "userData": ["<contactId>"] }
  ]
}
```

En producto `20_7`, la cobertura puede ocultar o relabelar campos. Por ejemplo, puede ocultar saldo, sucursal, provincia o causa; la cobertura 122 puede cambiar la etiqueta a **Causa Invalidez**. Debe aplicarse la regla de cobertura real.

## 12. Fraude de tarjeta y tarjeta VISA

### Fraude de tarjeta

Formulario `frmOATarjetaFraude`, ID 681.

| Campo origen | Campo SIS11 | Regla |
|---|---|---|
| Nombre asegurado | `colAsegurado` | Cargar desde contacto |
| Documento | `colCedula` | Prioridad: `cnp`, `nationalId` o pasaporte |
| Sexo | `colSexo` | `M`/`F` |
| Fecha nacimiento | `colFechaNacimiento` | Fecha; recalcular edad |
| Edad | `colEdad` | Número calculado |
| Tarjetahabiente | `colTarjetaHabiente` | `EXTENSIÓN`/`PRINCIPAL` |
| Tipo tarjeta | `colTipoTarjeta` | `MASTER CARD`/`VISA`/`VISA DEBIT` |
| Tipo transacción | `colTipoTransaccion` | `COMPRA ON LINE`/`TARJETA PRESENTE` |
| Cantidad transacciones | `colCantTransacciones` | Número |
| Monto | `colMonto` | Número; reserva automática posible |
| Lugar siniestro | `colLugarSiniestro` | `EXTRANJERO`/`PANAMÁ` |
| Comercios afectados | `colComercios` | Texto libre |
| Contacto | `colContactId` | ID SIS11 |

Ejemplo:

```json
{
  "key": "AffectedObject_710_681_1",
  "coverageId": 710,
  "formId": 681,
  "description": "Fraude de tarjeta",
  "formName": "frmOATarjetaFraude",
  "fields": [
    { "type": "text", "label": "Asegurado", "name": "colAsegurado", "userData": ["María López"] },
    { "type": "text", "label": "Cédula", "name": "colCedula", "userData": ["8-111-222"] },
    { "type": "select", "label": "Tarjeta Habiente", "name": "colTarjetaHabiente", "userData": ["PRINCIPAL"] },
    { "type": "select", "label": "Tipo de Tarjeta", "name": "colTipoTarjeta", "userData": ["VISA"] },
    { "type": "select", "label": "Tipo de Transacción", "name": "colTipoTransaccion", "userData": ["COMPRA ON LINE"] },
    { "type": "number", "label": "Cant. de Transacciones", "name": "colCantTransacciones", "userData": [3] },
    { "type": "number", "label": "Monto", "name": "colMonto", "userData": [850.75] },
    { "type": "select", "label": "Lugar del Siniestro", "name": "colLugarSiniestro", "userData": ["PANAMÁ"] },
    { "type": "textarea", "label": "Comercios Más Afectados", "name": "colComercios", "userData": ["Comercio A; Comercio B"] },
    { "type": "hidden", "label": "Contacto", "name": "colContactId", "userData": ["<contactId>"] }
  ]
}
```

### Tarjeta VISA

Formulario `frmOATarjetaVISA`, ID 682. Su campo identificado es:

| Campo SIS11 | Tipo | Transformación |
|---|---|---|
| `colDescripcion` | Área de texto | Aplicar `trim` al valor |

Ejemplo:

```json
{
  "key": "AffectedObject_720_682_1",
  "coverageId": 720,
  "formId": 682,
  "description": "Tarjeta VISA",
  "formName": "frmOATarjetaVISA",
  "fields": [
    { "type": "textarea", "label": "Descripción", "name": "colDescripcion", "userData": ["Consumo no reconocido"] }
  ]
}
```

## 13. Catálogos y reglas de transformación

| Concepto | Catálogo SIS11 | Código almacenado | Descripción |
|---|---|---|---|
| País | `RepoCountryCatalog` | `code` | Nombre del país |
| Provincia | `RepoStateCatalog` | Código de estado | Descripción |
| Ciudad | `RepoCityCatalog` | Código de ciudad | Descripción |
| Corregimiento | `RepoSectorCatalog` | Código de sector | Descripción |
| Estado civil | `RepoMaritalStatusCatalog` | Valor | Descripción |
| Relación beneficiario | `RepoRelationshipCatalog` | Valor | Descripción |
| Tipo préstamo | `tbTipoPrestamoColectivo` | `valor` | `texto` |
| Causa fallecimiento | `tbCausaFallecimiento` | `valor` | `texto` |
| Sucursal | `RepoBranch` | Código | Nombre |
| Actividad económica | `TablaActividadEconomica` | Código | Descripción |
| Categoría técnica | `TablaCategoria` | Código oculto | Descripción |
| Marca técnica | `tbMarcas` | Código | Descripción |
| Modelo técnico | `tbModelos` | Código | Descripción |

Reglas:

- Concatenar `cvnombre` y `cvapellido` solo cuando el formulario SIS11 tenga un único campo.
- Conservar documentos como texto.
- Convertir fechas válidas a `yyyy-MM-dd`.
- Convertir edades, cantidades y montos a número según el tipo del control.
- Homologar sexo a `M`/`F`.
- Mantener `S`/`N` para fallecimiento cuando el formulario lo use.
- No asumir que `vhxplaca` siempre es placa, `vhvin` siempre es VIN o `vhxseriecar` siempre es serie.
- No guardar una descripción SIS9 en lugar de un código SIS11.
- `colMonto` y `colSaldo` pueden producir una reserva, pero la reserva es un proceso separado del objeto afectado.

## 14. Campos sin equivalencia directa

No deben asignarse automáticamente sin revisar el formulario destino:

- `cocupacion` si el formulario no tiene ocupación.
- `CSaDetalle` si no existe un control técnico equivalente.
- `vhxseriecar` si puede significar serie, valor o saldo.
- `vhxplaca` si puede significar placa o tarjeta.
- `vhvin` si puede significar VIN, lugar o referencia.
- `vhxobservacion` si contiene una fecha embebida.
- `mvalor` si no es claro si representa valor, suma asegurada, monto o saldo.
- Cualquier código SIS9 sin equivalencia vigente en SIS11.

En estos casos debe registrarse: **“No se encontró equivalencia determinable en la configuración revisada”**. El valor original debe conservarse en la auditoría de migración, no forzarse dentro de un control SIS11 incorrecto.

## 15. Validaciones y excepciones

- Existe el reclamo SIS11.
- Existe la cobertura SIS11 y pertenece a la póliza.
- Existe una regla activa de formulario.
- `FormId` existe y devuelve un único formulario.
- Los `name` de `fields` existen en el JSON real del formulario.
- Los campos obligatorios visibles tienen valor.
- Los códigos de catálogo existen o quedan reportados.
- Los contactos se resolvieron o quedaron pendientes.
- No se confundieron referencias, placas, tarjetas, fechas y montos.
- No se creó una relación sin IDs SIS11 válidos.
- No se duplicó una instancia para la misma cobertura y objeto.

| Excepción | Tratamiento |
|---|---|
| Reclamo no encontrado | No migrar y reportar `NSiniestro` |
| Cobertura sin equivalencia | Homologación manual |
| Formulario no configurado | No inventar `FormId` |
| Tipo ambiguo | Resolver por ramo/producto/cobertura |
| Catálogo sin equivalencia | Conservar valor origen y reportar |
| Contacto no encontrado | Guardar texto si el formulario lo permite y reportar |
| Campo sin control SIS11 | Registrar en auditoría |
| Fecha inválida | No convertir silenciosamente |
| Monto ambiguo | No asignar a reserva sin regla |
| Duplicado | No insertar otra instancia |

## 16. Nivel de certeza

| Elemento | Nivel | Justificación |
|---|---|---|
| `Claim.jCustomForms` como destino | Confirmado | SIS11 actualiza `entity.jCustomForms` mediante `RepoClaim UPDATE` |
| Sección `ObjetosAfectados` | Confirmado | La vista lee y escribe la sección |
| Estructura `key`, `coverageId`, `formId`, `description`, `formName`, `fields` | Confirmado | La vista construye y valida las instancias |
| `CustomClaimAffectedObjectConfig` | Confirmado | Se consulta desde `dbo.[Table]` con las columnas indicadas |
| `CustomClaimAffectedObjects` | Confirmado | Flujo separado para IDs y fecha en `dbo.[Table].data` |
| Formularios 670, 674, 676, 677, 678, 680, 681 y 682 | Confirmado | Definiciones SIS11 disponibles |
| Campo SIS9 → campo SIS11 específico | Inferido hasta confirmar cobertura | El significado de columnas SIS9 cambia por contexto |
| Formulario final de vehículo | No determinado | Falta validar la regla vigente en `CustomClaimAffectedObjectConfig` |
| `tipoObjeto` → `ObjectDefinitionId` | No determinado | Requiere catálogo SIS11 de definiciones |
| Códigos SIS9 → códigos SIS11 | No determinado | Requiere catálogos vigentes de ambos sistemas |

## 17. Recomendación de implementación

Implementar tres capas:

1. **Modelo canónico:** conservar origen, contexto, objeto, ubicación, contactos y campos no homologados.
2. **Resolución de formulario:** consultar `CustomClaimAffectedObjectConfig`, obtener el formulario por `FormId` y usar sus controles reales.
3. **Persistencia:** guardar `ObjetosAfectados[]` en `Claim.jCustomForms` y crear `CustomClaimAffectedObjects` solo con IDs SIS11 válidos.

El migrador debe generar un diccionario de equivalencias por `ramo + producto + cobertura + tipoObjeto`, no uno global por nombre de columna.

## 18. Referencias SIS11 utilizadas

- `Forms Objetos Afectados.md`: formularios, campos, catálogos, reglas y persistencia SIS11.
- `vistas/InformaciónResumenDelReclamo.jsx`: configuración, renderizado, validación y actualización.
- `forms (Design)/CustomClaimAffectedObjectForm.json`.
- `forms (Design)/CustomClaimAffectedBondForm.json`.
- `forms (Design)/frmOAPersonaAfectada.json`.
- `forms (Design)/frmOAPersonaAsegurada.json`.
- `forms (Design)/frmOAAseguradoColectivo.json`.
- `forms (Design)/frmOARamoTecnico.json`.
- `forms (Design)/frmOATarjetaFraude.json`.
- `forms (Design)/frmOATarjetaVISA.json`.
- `scripts/BD SIS11.sql`: `Claim.jCustomForms` y entidades SIS11.

SIS9 se menciona únicamente como sistema origen, tabla fuente y conjunto de campos funcionales. No se incluyen referencias a sus archivos de código fuente.
