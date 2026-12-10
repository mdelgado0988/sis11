# Mapeo de Siniestros

## Objetivo

Documentar el mapeo de campos entre la versión legacy y SIS11, tomando como referencia la vista `InformaciónResumenDelReclamo`.

## Criterios del mapeo

- Identificar el campo equivalente entre legacy y SIS11.
- Indicar el origen real del dato.
- Señalar si el campo se captura o guarda mediante un formulario.
- Documentar el formulario, la estructura de almacenamiento y los catálogos involucrados.
- Registrar transformaciones, reglas, diferencias y pendientes de validación.

## Mapeo de campos

| Etiqueta legacy | Campo SIS11 / vista | Estructura de registro SIS11 | ¿Form? / formulario | Catálogo u origen | Regla o transformación | Estado |
|---|---|---|---|---|---|---|
| Nº Siniestro | `Claim.code` / `claimNumber` | Columna `Claim.code`; fallback visual a `Claim.id` | No | — | No corresponde directamente a `Claim.id` cuando existe `code` | Mapeado |
| Asignado a | `hiddenAjustador`, `ajustadorName`, `ajustadorEmail` en `Detalle del Siniestro` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / **Detalle del Siniestro** | `Contact`, catálogo de ajustadores | Se actualizan código, nombre y correo en forma atómica | Mapeado |
| Estado | `Claim.stageCode` / `stageCode` | Columna `Claim.stageCode` | No | `ClaimStage`; operación `SetClaimStage` | Código de etapa SIS11 | Mapeado |
| Reclamante | `tipoReclamante` en `Detalle del Siniestro` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / **Detalle del Siniestro** | Valores: `Afectado`, `Asegurado`, `Tercera Persona` | No es `Claim.claimerId`; ese campo identifica el contacto | Mapeado |
| Causa | `Claim.eventReason` / `eventReasonCode` | Columna `Claim.eventReason` | No | `RepoEventReasonCatalog`; matriz `SysInsuredEventsPerCoverage` | Se conserva el código del catálogo | Mapeado |
| Culpable | `InformacionResumenDelReclamo.culpable` | `Claim.jCustomForms` → sección JSON → `userData[]` | Sí / formulario adicional | Checkbox | `true` o vacío | Mapeado |
| Posible Recupero | `InformacionResumenDelReclamo.posibleRecupero` | `Claim.jCustomForms` → sección JSON → `userData[]` | Sí / formulario adicional | Checkbox | `true` o vacío | Mapeado |
| Pérdida Total | `InformacionResumenDelReclamo.perdidaTotal` | `Claim.jCustomForms` → sección JSON → `userData[]` | Sí / formulario adicional | Checkbox | En Auto activa la validación de `tipoPerdida` | Mapeado |
| Tipo de pérdida total | `InformacionResumenDelReclamo.tipoPerdida` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | `RepoGenericCatalog`, módulo `Claims`, catálogo `TipoPerdida` | Obligatorio si `perdidaTotal=true` en ramo Auto | Mapeado |
| Formato de Tránsito / Formato Policivo / Certificado de la Autoridad | `InformacionResumenDelReclamo.formatoTransito` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Texto libre | SIS11 unifica las tres etiquetas legacy en un solo campo | Parcial |
| Conductor | `InformacionResumenDelReclamo.conductor` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Texto libre | Se complementa con los checkboxes `asegurador`, `pagador` y `otro` | Mapeado |
| Asegurador | `asegurador` + `conductor` | `Claim.jCustomForms` → sección JSON | Sí / formulario adicional | Checkbox + texto | No se encontró en SIS11 la consulta automática a `numecedu_ase` | Pendiente funcional |
| Pagador | `pagador` + `conductor` | `Claim.jCustomForms` → sección JSON | Sí / formulario adicional | Checkbox + texto | No se encontró en SIS11 la consulta automática a `numecedu` | Pendiente funcional |
| Otro | `otro` + `conductor` | `Claim.jCustomForms` → sección JSON | Sí / formulario adicional | Checkbox + texto | Permite texto manual; la exclusividad legacy no aparece implementada en la vista | Parcial |
| Edad del Conductor | `InformacionResumenDelReclamo.edadConductor` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Texto | — | Mapeado |
| Fecha del Siniestro | `Claim.occurrence` / `occurrenceDate` | Columna `Claim.occurrence datetime2` | No | — | Se almacena como fecha/hora ISO y se presenta en zona Panamá | Mapeado |
| Hora — hora | `Claim.occurrence` / `occurrenceHour` | Columna `Claim.occurrence datetime2` | No | — | Se extrae de `occurrence`; no hay columna separada | Mapeado |
| Hora — minutos | `Claim.occurrence` / `occurrenceMinute` | Columna `Claim.occurrence datetime2` | No | — | Se extrae de `occurrence`; no hay columna separada | Mapeado |
| Hora — am/pm | `Claim.occurrence` / `occurrencePeriod` | Columna `Claim.occurrence datetime2` | No | — | Se convierte a la hora ISO guardada | Mapeado |
| Provincia | `InformacionResumenDelReclamo.cmbProvincia` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | `RepoStateCatalog`, `countryCode='591'` | Se guarda el código de provincia | Mapeado |
| Ciudad | `InformacionResumenDelReclamo.cmbMunicipio` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | `RepoCityCatalog`, filtrado por `stateCode` | Se guarda el código de ciudad | Mapeado |
| Lugar | `InformacionResumenDelReclamo.lugar` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Texto libre | Obligatorio para ramo Auto | Mapeado |
| Fecha de audiencia | `InformacionResumenDelReclamo.fechaAudiencia` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Control `date` | Fecha ISO | Mapeado |
| Lugar de audiencia | `InformacionResumenDelReclamo.lugarAudiencia` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Texto libre | — | Mapeado |
| Fecha de Notificación | `Claim.notification` / `notificationDate` | Columna `Claim.notification datetime2` | No | — | No puede ser anterior a `occurrence` | Mapeado |
| Fecha Vencimiento Lic. | `InformacionResumenDelReclamo.fechaVencimientoLicencia` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Control `date` | Fecha ISO | Mapeado |
| Número de Licencia | `InformacionResumenDelReclamo.numeroLicencia` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / formulario adicional | Texto libre | — | Mapeado |
| Descripción del Siniestro | `Claim.description` / `description` | Columna `Claim.description nvarchar(max)` | No | — | Texto libre | Mapeado |
| Observaciones Adicionales | `descripcion` en `Detalle del Siniestro` / `additionalObservations` | `Claim.jCustomForms` → sección JSON → `userData[0]` | Sí / **Detalle del Siniestro** | Textarea | Se guarda separado de `Claim.description` | Mapeado |

## Lógica legacy de `MSiniestros.Quien`

El campo `MSiniestros.Quien` concentra el valor del conductor y depende de tres opciones excluyentes:

- **Asegurador:** se asigna el nombre del asegurado asociado a `MSiniestros.numecedu_ase`.
- **Pagador:** se asigna el nombre del pagador asociado a `MSiniestros.numecedu`.
- **Otro:** se limpia el valor y el usuario ingresa manualmente el nombre del conductor.
- Las tres opciones son excluyentes; al seleccionar una, se desmarcan las demás.
- Si no se selecciona ninguna opción, `Quien` conserva el texto ingresado manualmente como conductor.

## Estructura de registro SIS11

La vista registra la información en la entidad `Claim`. El guardado se realiza mediante `RepoClaim` con operación `UPDATE`; antes de actualizar se vuelve a leer el reclamo para detectar modificaciones concurrentes.

### Columnas directas de `Claim`

```text
Claim.code
Claim.stageCode
Claim.eventReason
Claim.occurrence
Claim.notification
Claim.description
Claim.jCustomForms
```

### Estructura de `Claim.jCustomForms`

`jCustomForms` es un JSON externo con una propiedad por sección. Los valores de cada formulario se almacenan como un JSON serializado dentro de la propiedad de la sección:

```json
{
  "InformacionResumenDelReclamo": "[{\"name\":\"culpable\",\"type\":\"checkbox-group\",\"userData\":[\"true\"]}]",
  "Detalle del Siniestro": "[{\"name\":\"tipoReclamante\",\"userData\":[\"Asegurado\"]}]"
}
```

La forma efectiva de un campo es:

```json
{
  "type": "text|date|select|checkbox-group|textarea",
  "name": "nombreTecnico",
  "label": "Etiqueta visible",
  "userData": ["valor"]
}
```

Para checkboxes, `userData` contiene normalmente `"true"` cuando está marcado y queda vacío cuando no lo está. Para selects se almacena el código seleccionado, no necesariamente la descripción.

### Flujo de guardado

1. La vista lee `Claim` y deserializa `jCustomForms`.
2. Hidrata las definiciones de los formularios y sus valores `userData`.
3. El usuario modifica los controles de la vista o los formularios.
4. La vista serializa nuevamente las secciones y arma la entidad `Claim`.
5. Envía `RepoClaim` con `operation: UPDATE` y la entidad completa.
6. SIS11 persiste las columnas directas y el JSON `jCustomForms`.

## Ejemplos de `Claim.jCustomForms` por ramo

Los siguientes ejemplos son representativos de la estructura que construye SIS11. Los `formId`, nombres de formularios adicionales y campos de secciones condicionadas deben confirmarse contra `configProfile.Claim.customForms` del ambiente correspondiente.

### Póliza de incendio

En incendio se conserva la sección común del resumen y la sección `Detalle del Siniestro`. Los campos específicos de Auto, como ubicación obligatoria, pueden existir en la definición, pero la vista los deja deshabilitados cuando `Policy.lob` no es `6`.

```json
{
  "InformacionResumenDelReclamo": "[{\"type\":\"checkbox-group\",\"name\":\"culpable\",\"label\":\"Culpable\",\"userData\":[]},{\"type\":\"checkbox-group\",\"name\":\"posibleRecupero\",\"label\":\"Posible Recupero\",\"userData\":[\"true\"]},{\"type\":\"checkbox-group\",\"name\":\"perdidaTotal\",\"label\":\"Pérdida Total\",\"userData\":[]},{\"type\":\"select\",\"name\":\"tipoPerdida\",\"label\":\"Tipo de pérdida\",\"userData\":[]},{\"type\":\"text\",\"name\":\"formatoTransito\",\"label\":\"Formato Tránsito\",\"userData\":[]},{\"type\":\"text\",\"name\":\"conductor\",\"label\":\"Conductor\",\"userData\":[]},{\"type\":\"text\",\"name\":\"edadConductor\",\"label\":\"Edad del Conductor\",\"userData\":[]},{\"type\":\"select\",\"name\":\"cmbProvincia\",\"label\":\"Provincia\",\"userData\":[]},{\"type\":\"select\",\"name\":\"cmbMunicipio\",\"label\":\"Ciudad\",\"userData\":[]},{\"type\":\"text\",\"name\":\"lugar\",\"label\":\"Lugar\",\"userData\":[]},{\"type\":\"date\",\"name\":\"fechaAudiencia\",\"label\":\"Fecha de audiencia\",\"userData\":[\"2026-12-15\"]},{\"type\":\"text\",\"name\":\"lugarAudiencia\",\"label\":\"Lugar de audiencia\",\"userData\":[\"Juzgado Primero\"]},{\"type\":\"date\",\"name\":\"fechaVencimientoLicencia\",\"label\":\"Fecha Vencimiento Licencia\",\"userData\":[]},{\"type\":\"text\",\"name\":\"numeroLicencia\",\"label\":\"Número de Licencia\",\"userData\":[]}]",
  "Detalle del Siniestro": "[{\"type\":\"hidden\",\"name\":\"hiddenAjustador\",\"userData\":[\"125\"]},{\"type\":\"text\",\"name\":\"ajustadorName\",\"userData\":[\"Ajustador Incendio\"]},{\"type\":\"text\",\"name\":\"ajustadorEmail\",\"userData\":[\"ajustador@ejemplo.com\"]},{\"type\":\"hidden\",\"name\":\"tipoReclamante\",\"userData\":[\"Asegurado\"]},{\"type\":\"textarea\",\"name\":\"descripcion\",\"userData\":[\"Daño por incendio en la estructura principal.\"]}]"
}
```

En este ejemplo, `claim.description` seguiría siendo una columna independiente de `Claim`; el campo `Detalle del Siniestro.descripcion` representa las observaciones adicionales.

### Póliza de auto

En Auto (`Policy.lob = '6'`) la vista habilita y valida Provincia, Ciudad y Lugar. También exige `tipoPerdida` cuando `perdidaTotal` está marcado. Si la configuración del producto tiene objetos afectados, se agrega la sección `ObjetosAfectados`.

```json
{
  "InformacionResumenDelReclamo": "[{\"type\":\"checkbox-group\",\"name\":\"culpable\",\"label\":\"Culpable\",\"userData\":[\"true\"]},{\"type\":\"checkbox-group\",\"name\":\"posibleRecupero\",\"label\":\"Posible Recupero\",\"userData\":[]},{\"type\":\"checkbox-group\",\"name\":\"perdidaTotal\",\"label\":\"Pérdida Total\",\"userData\":[\"true\"]},{\"type\":\"select\",\"name\":\"tipoPerdida\",\"label\":\"Tipo de pérdida\",\"userData\":[\"PT_ROBO\"]},{\"type\":\"text\",\"name\":\"formatoTransito\",\"label\":\"Formato Tránsito\",\"userData\":[\"FORMATO-TR-001\"]},{\"type\":\"text\",\"name\":\"conductor\",\"label\":\"Conductor\",\"userData\":[\"Juan Pérez\"]},{\"type\":\"checkbox-group\",\"name\":\"asegurador\",\"label\":\"Asegurador\",\"userData\":[\"true\"]},{\"type\":\"checkbox-group\",\"name\":\"pagador\",\"label\":\"Pagador\",\"userData\":[]},{\"type\":\"checkbox-group\",\"name\":\"otro\",\"label\":\"Otro\",\"userData\":[]},{\"type\":\"text\",\"name\":\"edadConductor\",\"label\":\"Edad del Conductor\",\"userData\":[\"38\"]},{\"type\":\"select\",\"name\":\"cmbProvincia\",\"label\":\"Provincia\",\"userData\":[\"8\"]},{\"type\":\"select\",\"name\":\"cmbMunicipio\",\"label\":\"Ciudad\",\"userData\":[\"808\"]},{\"type\":\"text\",\"name\":\"lugar\",\"label\":\"Lugar\",\"userData\":[\"Vía España, frente al parque\"]},{\"type\":\"date\",\"name\":\"fechaAudiencia\",\"label\":\"Fecha de audiencia\",\"userData\":[]},{\"type\":\"text\",\"name\":\"lugarAudiencia\",\"label\":\"Lugar de audiencia\",\"userData\":[]},{\"type\":\"date\",\"name\":\"fechaVencimientoLicencia\",\"label\":\"Fecha Vencimiento Licencia\",\"userData\":[\"2027-04-30\"]},{\"type\":\"text\",\"name\":\"numeroLicencia\",\"label\":\"Número de Licencia\",\"userData\":[\"LIC-987654\"]}]",
  "Detalle del Siniestro": "[{\"type\":\"hidden\",\"name\":\"hiddenAjustador\",\"userData\":[\"125\"]},{\"type\":\"text\",\"name\":\"ajustadorName\",\"userData\":[\"Ajustador Auto\"]},{\"type\":\"text\",\"name\":\"ajustadorEmail\",\"userData\":[\"auto@ejemplo.com\"]},{\"type\":\"hidden\",\"name\":\"tipoReclamante\",\"userData\":[\"Afectado\"]},{\"type\":\"textarea\",\"name\":\"descripcion\",\"userData\":[\"Colisión con daños materiales.\"]}]",
  "ObjetosAfectados": "[{\"key\":\"AffectedObject_123_456_1\",\"coverageId\":123,\"formId\":456,\"description\":\"Vehículo asegurado\",\"formName\":\"CustomClaimAffectedObjectForm\",\"fields\":[{\"type\":\"text\",\"name\":\"Descripcion\",\"userData\":[\"Sedán Toyota\"]},{\"type\":\"select\",\"name\":\"cmbProvincia\",\"userData\":[\"8\"]},{\"type\":\"select\",\"name\":\"cmbMunicipio\",\"userData\":[\"808\"]}]}]"
}
```

`ObjetosAfectados` es opcional y depende de `CustomClaimAffectedObjectConfig`, la cobertura y el producto. Sus `formId`, `coverageId` y campos son ilustrativos; no deben copiarse entre ambientes sin consultar la configuración vigente.

## Formularios SIS11 identificados

| Formulario / sección | Identificación | Campos relacionados | Persistencia | Observaciones |
|---|---|---|---|---|
| Formulario adicional oculto | Sección `InformacionResumenDelReclamo`; el `formId` se obtiene de `configProfile.Claim.customForms` | `culpable`, `posibleRecupero`, `perdidaTotal`, `tipoPerdida`, `formatoTransito`, `conductor`, `asegurador`, `pagador`, `otro`, `edadConductor`, `cmbProvincia`, `cmbMunicipio`, `lugar`, `fechaAudiencia`, `lugarAudiencia`, `fechaVencimientoLicencia`, `numeroLicencia` | `Claim.jCustomForms["InformacionResumenDelReclamo"]` | La definición se valida contra `EXTRA_FIELDS` en la vista. |
| `Detalle del Siniestro` | Formulario configurado dinámicamente en `configProfile.Claim.customForms`; en scripts de carga masiva se referencia el formulario 371 (`frmDescripcionSiniestro`) | `tipoReclamante`, `ajustadorName`, `ajustadorEmail`, `hiddenAjustador`, `descripcion` | `Claim.jCustomForms["Detalle del Siniestro"]` | El ID debe confirmarse en el ambiente SIS11; la vista resuelve el formulario mediante configuración. |
| `frmInformacionResumenDelReclamo` | Registro local encontrado: ID 675 | Campos de la definición local: 16; no incluye `tipoPerdida` | No se evidencia que la vista lo use directamente como formulario persistente | No debe confundirse con la sección dinámica `InformacionResumenDelReclamo`: el archivo local 675 no coincide completamente con `EXTRA_FIELDS` de la vista. |

## Catálogos y fuentes SIS11

| Catálogo | Campo relacionado | Valores legacy | Valores SIS11 | Equivalencias / diferencias | Observaciones |
|---|---|---|---|---|---|
| `Contact` / catálogo de ajustadores | Asignado a | `cci_rif` | ID, nombre y correo del `Contact`; se guardan en `hiddenAjustador`, `ajustadorName`, `ajustadorEmail` | El código legacy no es la misma clave que el ID SIS11 | — |
| `ClaimStage` | Estado | `ccodigo` | `ClaimStage.code` | Códigos y nombres SIS11 | — |
| Valores fijos de la vista | Reclamante | `ccodigo` | `Afectado`, `Asegurado`, `Tercera Persona` | No se usa `macodigos` | Se almacena en `tipoReclamante` |
| `RepoEventReasonCatalog` | Causa | `ccausa` | `Claim.eventReason` | Código del catálogo SIS11 | Se restringe por `SysInsuredEventsPerCoverage` |
| `RepoGenericCatalog` | Tipo de pérdida total | `ccodigo` | Filtro `[module]=N'Claims' AND [catalog]=N'TipoPerdida'` | El valor SIS11 se guarda en `tipoPerdida` | — |
| `RepoStateCatalog` | Provincia | `MAESTADOS.CESTADO` | `code`, filtrado por `countryCode='591'` | Equivalencia de código pendiente de validar | — |
| `RepoCityCatalog` | Ciudad | `maciudades.cciudad` | `code`, filtrado por `stateCode` | Equivalencia de código pendiente de validar | — |

## Campos sin correspondencia

| Campo | Versión | Motivo / análisis | Acción requerida |
|---|---|---|---|
| Regla automática de `Quien` | Legacy → SIS11 | SIS11 expone `conductor` y tres checkboxes, pero no se encontró en la vista la búsqueda automática del asegurado/pagador ni la exclusividad entre opciones | Confirmar si la regla debe implementarse |
| Separación de `formpolicivo` | Legacy → SIS11 | Legacy agrupa tres conceptos; SIS11 tiene `formatoTransito` | Confirmar si basta el campo único |

## Pendientes de validación

- Confirmar en el ambiente SIS11 el `formId` vigente de `InformacionResumenDelReclamo` y de `Detalle del Siniestro`.
- Confirmar si el formulario local ID 675 corresponde a una versión anterior o a un formulario de workflow distinto.
- Validar equivalencias de códigos entre `MAESTADOS`/`maciudades` y `RepoStateCatalog`/`RepoCityCatalog`.
- Confirmar si SIS11 debe replicar la lógica automática y excluyente de `MSiniestros.Quien`.
- Validar los valores reales de `ClaimStage`, `RepoEventReasonCatalog` y `TipoPerdida` en el ambiente destino.

