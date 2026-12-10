# Forms Objetos Afectados

## 1. Resumen general

En SIS11 se identifican dos mecanismos relacionados, pero distintos, para los objetos afectados:

1. **Registro dinámico del formulario del reclamo.** La pestaña **Objetos afectados** abre el formulario configurado para la combinación de ramo, producto y cobertura. Al guardar, los controles se serializan en `Claim.jCustomForms`, dentro de la sección `ObjetosAfectados`, y se ejecuta `RepoClaim` con operación `UPDATE`.
2. **Asociación de objetos asegurados.** Existe además un flujo alterno que valida y registra asociaciones en la tabla lógica `CustomClaimAffectedObjects`, almacenada como fila JSON en `dbo.[Table].data`. Este flujo conserva la relación entre reclamo, póliza, cobertura, objeto asegurado y definición del objeto; no sustituye al JSON de los campos dinámicos.

La configuración que determina qué formulario se ofrece por ramo/producto/cobertura se encuentra en la tabla lógica `CustomClaimAffectedObjectConfig`, también dentro de `dbo.[Table]`, en la columna `data`. La vista espera las columnas:

`Lob`, `ProductCode`, `CoverageCode`, `FormId`, `Description`, `MaxObjects`, `Active`.

El repositorio contiene las definiciones de formularios y la lógica de captura, pero no contiene las filas de datos vigentes de `CustomClaimAffectedObjectConfig`. Por ello, la asociación exacta producto/cobertura → formulario se marca como **No determinado** cuando no puede probarse desde el código.

### Estructura de una instancia persistida

La sección `ObjetosAfectados` de `Claim.jCustomForms` contiene un JSON serializado como texto. Cada instancia tiene esta forma conceptual:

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

La vista guarda el arreglo anterior como el valor de `jCustomForms.ObjetosAfectados`; al escribir el reclamo, la propiedad exterior `jCustomForms` se vuelve a serializar como `nvarchar(max)` en `Claim.jCustomForms`.

## 2. Flujo de registro

El flujo observado es:

```text
Formulario dinámico
  → renderizado de fields
  → sincronización de userData
  → validación de campos visibles y obligatorios
  → lógica embebida del formulario
  → construcción de la instancia AffectedObject
  → Claim.jCustomForms.ObjetosAfectados
  → RepoClaim UPDATE
  → Claim.jCustomForms (nvarchar(max))
```

La vista `vistas/InformaciónResumenDelReclamo.jsx` realiza lo siguiente:

- Lee `CustomClaimAffectedObjectConfig` desde `dbo.[Table]`.
- Filtra por `lob`, producto y cobertura; admite comodines `*` y selecciona la regla más específica.
- Obtiene el formulario mediante `GetForms` usando `FormId`.
- Parsea `form.json` y renderiza sus controles.
- Sincroniza los valores del formulario en `fields[].userData`.
- Ejecuta la lógica embebida del formulario cuando se configuran valores, cambia un control o se edita el formulario.
- Valida los controles visibles configurados como obligatorios.
- Genera una clave `AffectedObject_<coverageId>_<formId>_<consecutivo>`.
- Actualiza `Claim.jCustomForms` mediante `RepoClaim`, operación `UPDATE`.

El flujo alterno de asociación es:

```text
Objeto/póliza/cobertura seleccionados
  → validación de esquema, cobertura, definición y límite
  → validación de duplicado
  → JSON de relación
  → JSON_MODIFY(..., 'append $', ...)
  → dbo.[Table].data para CustomClaimAffectedObjects
```

Referencia principal: `vistas/InformaciónResumenDelReclamo.jsx`, aproximadamente líneas 3061-3436 para formularios dinámicos y 3632-3809 para asociaciones.

## 3. Mapeo detallado por ramo y tipo de objeto

### 3.1 Formulario genérico de objeto afectado

Este formulario se identifica como `CustomClaimAffectedObjectForm`, formulario 670. En la vista también se usa como plantilla de lectura/previsualización de un `InsuredObject` existente. Sus campos funcionales son los siguientes.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | Propietario | Texto | `ownerName` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | Contacto obtenido por `GetContacts`; la tabla física no está expuesta en este código | Se muestra el nombre derivado del contacto; el campo forma parte del arreglo JSON | Visible en el formulario genérico | No consta configuración dinámica | No se encontró persistencia en el código revisado como columna individual; se utiliza dentro de `Claim.jCustomForms` |
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | Cédula | Texto | `ownerIdNumber` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | Contacto vía `GetContacts`; código de identidad según respuesta del componente | Se toma identidad del contacto; la vista distingue `cnp` y no sustituye automáticamente por `nationalId` en la previsualización | Visible en el formulario genérico | No consta | Se conserva como valor de formulario, no como columna de `Claim` identificada |
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | País | Combo | `countryCode` / `cmbPais` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoCountryCatalog`: código `code`, descripción mostrada por el catálogo | Se guarda el código seleccionado; la etiqueta se resuelve para mostrarla | Visible | No consta | Código y descripción son distintos: el JSON conserva el valor seleccionado y la vista puede enriquecer la descripción |
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | Provincia | Combo | `provinceCode` / `cmbProvincia` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoStateCatalog`: código del estado; se filtra por `countryCode` | Se guarda código; descripción se obtiene del catálogo | Visible dependiendo del país | No consta | La dependencia padre es País |
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | Ciudad | Combo | `cityCode` / `cmbMunicipio` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoCityCatalog`: código de ciudad; se filtra por `stateCode` | Se guarda código; descripción se obtiene del catálogo | Visible dependiendo de Provincia | No consta | La dependencia padre es Provincia |
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | Corregimiento | Combo | `corregimientoCode` / `cmbSector` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoSectorCatalog`: código de sector; se filtra por `cityCode` | Se guarda código; descripción se obtiene del catálogo | Visible dependiendo de Ciudad | No consta | La dependencia padre es Ciudad |
| Ramo variable | Objeto asegurado genérico | `CustomClaimAffectedObjectForm` | Descripción | Área de texto | `description` / `Descripcion` / `descripcion` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | No aplica | Se toma el primer valor de `userData`; en previsualización se obtiene de `jValues` del objeto | Visible | No consta | Es también el fallback usado para rotular un objeto afectado |

### 3.2 Objeto afianzado

`CustomClaimAffectedBondForm`, formulario 674, contiene únicamente el campo funcional **Descripción**. La vista identifica un objeto afianzado cuando `ObjectDefinition.code` es `OBJFIANZA`.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ramo 81/82/83/84 según lógica del formulario genérico | `OBJFIANZA` | `CustomClaimAffectedBondForm` | Descripción | Área de texto | `description` / `desc_objeto_afianzado` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | No aplica | La previsualización exige un único valor string `desc_objeto_afianzado`; no se aplican valores ficticios | Visible para objeto afianzado | El JSON del formulario declara `required: false`; la persistencia no muestra una columna aparte | El objeto original puede contener otros datos, pero la vista de resumen solo usa esta descripción |

### 3.3 Persona afectada

Formulario `frmOAPersonaAfectada`, formulario 676. La configuración de campos está en `forms (Design)/frmOAPersonaAfectada.json:1`; la lógica embebida también está en esa línea porque el archivo es JSON de una sola línea.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ramo 31/20/71 según `OBJECT_CODES` | Persona afectada | `frmOAPersonaAfectada` / Datos del Beneficiario | Nombre | Texto | `benNombre` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | `GetContacts` | Puede cargarse por búsqueda de contacto; no se identificó INSERT de una columna de contacto en este flujo | Visible | No | Se usa para formar la instancia JSON |
| Ramo 31/20/71 | Persona afectada | Datos del Beneficiario | Cédula | Texto | `benCedula` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se carga la identidad encontrada; puede corresponder a `cnp`, `nationalId` o pasaporte según lógica | Visible | Sí | No se encontró equivalencia directa a tabla.campo en el registro dinámico |
| Ramo 31/20/71 | Persona afectada | Datos del Beneficiario | Edad | Número | `benEdad` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Valor numérico; puede ser derivado o cargado desde el contacto | Visible | Sí | No se observó persistencia individual |
| Ramo 31/20/71 | Persona afectada | Datos del Beneficiario | Nacionalidad | Combo | `benNacionalidad` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoCountryCatalog` | Se guarda el código seleccionado; la descripción es de presentación | Visible | Sí | Código y etiqueta se mantienen conceptualmente separados |
| Ramo 31/20/71 | Persona afectada | Datos del Beneficiario | Relación | Combo | `benRelacion` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoRelationshipCatalog`, filtro `principalType='BENEFICIARY'` | Se guarda código/valor del catálogo | Visible | Sí | El nombre exacto de la tabla física no está definido en el código revisado |
| Ramo 31/20/71 | Persona afectada | Datos del Beneficiario | Identificador interno del contacto | Oculto | `benContactId` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se asigna al contacto elegido; no se observó transformación adicional | No visible | No | Campo auxiliar para búsquedas y validaciones |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Nombre | Texto | `incNombre` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se carga del contacto encontrado | Visible | No | No se identificó una tabla destino individual |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Cédula | Texto | `incCedula` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se toma la identidad del contacto | Visible | Sí | Campo JSON del formulario |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Edad | Número | `incEdad` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Número cargado o derivado del contacto | Visible | Sí | Sin persistencia individual identificada |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | No. Tarjeta | Texto | `incNoTarjeta` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Se conserva como texto | Visible | No | Campo de negocio del formulario |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Sexo | Combo | `incSexo` | `Claim` | `jCustomForms` → `fields[].userData` | Valores `M` y `F` | Se guarda código; la etiqueta visible es el valor mostrado por el control | Visible | Sí | El código no se homologa a una tabla en el código revisado |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Nacionalidad | Combo | `incNacionalidad` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoCountryCatalog` | Código de país | Visible | Sí | Catálogo de país |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Motivo | Área de texto | `incMotivo` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre | Visible | Sí | No se encontró columna destino individual |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | F. de Evento | Fecha | `incFechaEvento` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Se conserva en el formato entregado por el control; no se observó conversión SQL | Visible | Sí | Documentado como JSON, no como fecha física de Claim |
| Ramo 31/20/71 | Persona afectada | Datos del Incapacitado/Fallecido | Identificador interno del contacto | Oculto | `incContactId` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Identificador técnico para localizar el contacto | No visible | No | Auxiliar |

### 3.4 Persona asegurada

Formulario `frmOAPersonaAsegurada`, formulario 677.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ramo variable | Persona asegurada | `frmOAPersonaAsegurada` / Datos del Asegurado | Nombre | Texto | `asegNombre` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | `RepoLifePolicy` + `Insureds` + `GetContacts` | Se carga del asegurado principal de la póliza | Visible | No | El usuario normalmente no es la fuente final del valor |
| Ramo variable | Persona asegurada | Datos del Asegurado | Cédula | Texto | `asegCedula` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se deriva de la identidad del asegurado | Visible | No | Puede quedar bloqueado por la lógica del formulario |
| Ramo variable | Persona asegurada | Datos del Asegurado | Sexo | Combo | `asegSexo` | `Claim` | `jCustomForms` → `fields[].userData` | Datos del contacto | Código/valor cargado desde contacto | Visible | No | Campo editable según estado de la lógica |
| Ramo variable | Persona asegurada | Datos del Asegurado | Estado Civil | Combo | `asegEstadoCivil` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoMaritalStatusCatalog` | Se almacena el valor seleccionado del catálogo | Visible | No | La tabla física del catálogo no se expone en este formulario |
| Ramo variable | Persona asegurada | Datos del Asegurado | Motivo | Área de texto | `asegMotivo` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre | Visible | Sí | Campo principal introducido por el usuario |
| Ramo variable | Persona asegurada | Datos del Asegurado | Identificador de póliza | Oculto | `asegPolicyId` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoLifePolicy` | Se obtiene del contexto, control oculto o ruta | No visible | No | Auxiliar para cargar al asegurado correcto |
| Ramo variable | Persona asegurada | Datos del Asegurado | Identificador del contacto | Oculto | `asegContactId` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se asigna al contacto principal | No visible | No | Auxiliar |

### 3.5 Asegurado colectivo de vida

Formulario `frmOAAseguradoColectivo`, formulario 678. Su configuración contiene los datos del asegurado, del préstamo y del evento. La vista aplica además reglas especiales para el ramo 20 y producto `20_7`.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20 | Asegurado colectivo | `frmOAAseguradoColectivo` / Colectivo de Vida | Asegurado | Texto | `colAsegurado` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | `GetContacts` | Nombre del contacto asegurado | Visible | Sí | La lógica valida el contacto seleccionado |
| 20 | Asegurado colectivo | Colectivo de Vida | No. SIS | Texto | `colNoSis` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Identificador cargado desde contacto | Visible | Sí | No se encontró columna física individual |
| 20 | Asegurado colectivo | Colectivo de Vida | No. Cobis | Texto | `colNoCobis` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Identificador cargado desde contacto o edición | Visible | No | Campo opcional |
| 20 | Asegurado colectivo | Colectivo de Vida | Cédula | Texto | `colCedula` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Identidad del contacto | Visible | Sí | Valor de negocio almacenado dentro del JSON |
| 20 | Asegurado colectivo | Colectivo de Vida | Sexo | Combo | `colSexo` | `Claim` | `jCustomForms` → `fields[].userData` | Valores `M` y `F` | Código seleccionado | Visible | Sí | No se identificó catálogo externo |
| 20 | Asegurado colectivo | Colectivo de Vida | F. Nacimiento | Fecha | `colFechaNacimiento` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Se usa también para calcular edad | Visible | Sí | La conversión a columna de fecha no es visible |
| 20 | Asegurado colectivo | Colectivo de Vida | Edad | Número | `colEdad` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Edad calculada a partir de fecha de nacimiento; máximo 130 | Visible salvo coberturas específicas | Sí, salvo regla | En coberturas de invalidez/accidente puede ocultarse o cambiar de etiqueta |
| 20 | Asegurado colectivo | Colectivo de Vida | F. Inicial Préstamo | Fecha | `colFechaInicioPrestamo` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Se usa para calcular edad de ingreso | Visible | Sí | Puede cambiar de etiqueta para determinadas coberturas |
| 20 | Asegurado colectivo | Colectivo de Vida | F. Notificación | Fecha | `colFechaNotificacion` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Fecha del evento/notificación | Visible | Sí | La etiqueta puede cambiar por cobertura |
| 20 | Asegurado colectivo | Colectivo de Vida | F. Fin de Préstamo | Fecha | `colFechaFinPrestamo` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Fecha conservada como texto/valor del control | Visible | No | No se identificó persistencia individual |
| 20 | Asegurado colectivo | Colectivo de Vida | Tipo de Préstamo | Combo | `colTipoPrestamo` | `Claim` | `jCustomForms` → `fields[].userData` | `GetFullTable('tbTipoPrestamoColectivo')`, código `valor`, descripción `texto` | Se guarda el código/valor; se muestra `texto` | Visible salvo cobertura 119/121 | Sí, salvo regla | El catálogo está explícito en `cmdListCatalogData.js` |
| 20 | Asegurado colectivo | Colectivo de Vida | Edad de Ingreso | Número | `colEdadIngreso` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Diferencia calculada entre fecha de nacimiento y fecha inicial del préstamo/ingreso | Visible | Sí | Campo calculado |
| 20 | Asegurado colectivo | Colectivo de Vida | Fallecimiento | Combo | `colFallecimiento` | `Claim` | `jCustomForms` → `fields[].userData` | Valores `S` y `N` | Código booleano funcional | Visible | Sí, salvo lógica de colectivo | La vista puede hacer opcionales los controles de fecha y causa para colectivo |
| 20 | Asegurado colectivo | Colectivo de Vida | Monto | Número | `colMonto` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Número monetario; se usa como reserva automática candidata | Visible salvo cobertura | Sí | Para cobertura 126 puede representar monto de cobertura según etiqueta ajustada |
| 20 | Asegurado colectivo | Colectivo de Vida | Letra | Número | `colLetra` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Valor numérico | Visible | No | Campo financiero del formulario |
| 20 | Asegurado colectivo | Colectivo de Vida | F. Fallecimiento | Fecha | `colFechaFallecimiento` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Fecha del fallecimiento | Visible salvo regla | Sí, pero puede volverse opcional en colectivo | Se valida para pago en el caso colectivo si falta |
| 20 | Asegurado colectivo | Colectivo de Vida | Saldo | Número | `colSaldo` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Número monetario; se usa como reserva automática candidata | Visible salvo cobertura | No | Para cobertura 126 puede ocultarse; puede cambiar de etiqueta a Monto de Cobertura |
| 20 | Asegurado colectivo | Colectivo de Vida | Causa Fallecimiento | Combo | `colCausaFallecimiento` | `Claim` | `jCustomForms` → `fields[].userData` | `GetFullTable('tbCausaFallecimiento')`, código `valor`, descripción `texto` | Se guarda `valor`; se muestra `texto` | Visible salvo coberturas 124-126 o relabel | Sí, pero puede volverse opcional | Para cobertura 122 la etiqueta se cambia a Causa Invalidez |
| 20 | Asegurado colectivo | Colectivo de Vida | Razón Fallecimiento | Área de texto | `colRazonFallecimiento` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre | Visible; puede cambiar a descripción de enfermedad/accidente | No | Etiqueta dinámica según cobertura |
| 20 | Asegurado colectivo | Colectivo de Vida | Nro. de Factura Reembolsando | Texto | `colNroFacturaReembolso` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto conservado | Visible | Sí | No se identificó columna individual |
| 20 | Asegurado colectivo | Colectivo de Vida | Sucursal | Combo | `colSucursal` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoBranch` | Código de sucursal; descripción visible del catálogo | Visible salvo coberturas | Sí, salvo regla | La tabla física se referencia por repositorio, no por nombre confirmado |
| 20 | Asegurado colectivo | Colectivo de Vida | Provincia | Combo | `colProvincia` | `Claim` | `jCustomForms` → `fields[].userData` | `RepoStateCatalog`, país 591 | Se guarda código de provincia/estado | Visible salvo coberturas | Sí, salvo regla | Dependencia de catálogo geográfico |
| 20 | Asegurado colectivo | Colectivo de Vida | Identificador del contacto | Oculto | `colContactId` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Identificador técnico | No visible | No | Auxiliar |

### 3.6 Ramo técnico

Formulario `frmOARamoTecnico`, formulario 680. La lógica embebida describe el uso para ramo 96 (`DT_RAMO_TECNICO`). Los nombres de las tablas de catálogo se mencionan en el código del formulario, pero no se encontró INSERT de sus códigos a columnas de una tabla de objetos afectados.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 96 | Objeto técnico | `frmOARamoTecnico` | Actividad Económica | Texto | `txtActividadEconomica` / `hdnActividadEconomica` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | `TablaActividadEconomica` | La descripción visible se acompaña de código oculto | Visible; control de texto de solo lectura | No consta | Código y descripción se manejan separadamente en el formulario |
| 96 | Objeto técnico | `frmOARamoTecnico` | Descripción del Objeto Asegurado | Área de texto | `txtDescripcion` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre, con valor inicial desde `InsuredObject.jValues` cuando existe | Visible y editable | No consta | No se encontró tabla destino individual |
| 96 | Objeto técnico | `frmOARamoTecnico` | Localización del Objeto Asegurado | Área de texto | `txtLocalizacion` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre, prellenado desde `jValues` | Visible y editable | No consta | Se conserva dentro del JSON |
| 96 | Objeto técnico | `frmOARamoTecnico` | Descripción del Proyecto Asociado | Área de texto | `txtProyecto` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre, prellenado si existe | Visible y editable | No consta | Sin columna física identificada |
| 96 | Objeto técnico | `frmOARamoTecnico` | Descripción del Evento | Área de texto | `txtDescripcionEvento` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre | Visible | No consta | No se observó transformación |
| 96 | Objeto técnico | `frmOARamoTecnico` | Categoría | Texto | `txtCategoria` / `hdnCategoria` | `Claim` | `jCustomForms` → `fields[].userData` | `TablaCategoria` | Se carga descripción visible y código oculto | Visible, solo lectura | No consta | El nombre de la tabla proviene del código del formulario |
| 96 | Objeto técnico | `frmOARamoTecnico` | Marca | Texto | `txtMarca` / `hdnMarca` | `Claim` | `jCustomForms` → `fields[].userData` | `tbMarcas` | Marca filtrada por ramo; se conserva código y descripción | Visible, solo lectura | No consta | El modelo depende de marca y ramo |
| 96 | Objeto técnico | `frmOARamoTecnico` | Modelo | Texto | `txtModelo` / `hdnModelo` | `Claim` | `jCustomForms` → `fields[].userData` | `tbModelos` | Modelo filtrado por ramo y marca | Visible, solo lectura | No consta | Código oculto y descripción visible |
| 96 | Objeto técnico | `frmOARamoTecnico` | Año | Texto | `txAnio` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto/número según control | Visible, solo lectura | No consta | No se identificó conversión a entero |
| 96 | Objeto técnico | `frmOARamoTecnico` | Serie | Texto | `txtSerie` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto | Visible, solo lectura | No consta | Persistencia dentro del JSON |
| 96 | Objeto técnico | `frmOARamoTecnico` | Tipo | Texto | `txtTipo` | `Claim` | `jCustomForms` → `fields[].userData` | No identificado | Texto cargado desde el objeto | Visible, solo lectura | No consta | El catálogo exacto no pudo confirmarse |
| 96 | Objeto técnico | `frmOARamoTecnico` | Propiedad Equipo | Texto | `txtPropietario` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto | Visible, solo lectura | No consta | No se encontró tabla.campo destino |
| 96 | Objeto técnico | `frmOARamoTecnico` | Cantidad | Texto | `txtCantidad` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto según definición del control | Visible, solo lectura | No consta | No se observó conversión numérica |
| 96 | Objeto técnico | `frmOARamoTecnico` | Identificador de objeto asegurado | Oculto | `hdnInsuredObjectId` | `Claim` | `jCustomForms` → `fields[].userData` | `InsuredObject` | Se carga para vincular el formulario con el objeto fuente | No visible | No | Auxiliar; no se identificó escritura separada |

### 3.7 Tarjeta fraude

Formulario `frmOATarjetaFraude`, formulario 681. La lista de catálogos de `cmdListCatalogData.js` relaciona este formulario con campos de tipo de tarjeta, tarjetahabiente, transacción y lugar del siniestro.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Asegurado | Texto | `colAsegurado` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | `GetContacts` | Se carga nombre del contacto | Visible | Sí | La lógica usa el contacto y valida su identificador |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | No. SIS | Texto | `colNoSis` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se asigna desde `contact.id` según lógica | Visible | No | Campo de identificación del negocio |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | No. Cobis | Texto | `colNoCobis` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se asigna desde `nationalId` u otro valor del contacto | Visible | No | La fuente exacta depende de la respuesta de `GetContacts` |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Cédula | Texto | `colCedula` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Prioridad observada: `cnp`, `nationalId`, pasaporte | Visible | Sí | Regla de transformación en la lógica del formulario |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Sexo | Combo | `colSexo` | `Claim` | `jCustomForms` → `fields[].userData` | Valores `M`/`F` y datos del contacto | Código seleccionado o cargado | Visible | Sí | No se identificó tabla de catálogo adicional |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | F. Nacimiento | Fecha | `colFechaNacimiento` | `Claim` | `jCustomForms` → `fields[].userData` | Contacto | Se carga desde el contacto | Visible | Sí | Se usa para recalcular edad |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Edad | Número | `colEdad` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Se calcula a partir de la fecha de nacimiento; se recalcula al cambiarla | Visible | Sí | Campo calculado |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Tarjeta Habiente | Combo | `colTarjetaHabiente` | `Claim` | `jCustomForms` → `fields[].userData` | Valores configurados: `EXTENSIÓN`, `PRINCIPAL` | Se guarda el valor seleccionado | Visible | Sí | Catálogo de valores embebido/configurado |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Tipo de Tarjeta | Combo | `colTipoTarjeta` | `Claim` | `jCustomForms` → `fields[].userData` | `MASTER CARD`, `VISA`, `VISA DEBIT` | Se guarda valor/ código mostrado por el control | Visible | Sí | Catálogo relacionado en `cmdListCatalogData.js` |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Tipo de Transacción | Combo | `colTipoTransaccion` | `Claim` | `jCustomForms` → `fields[].userData` | `COMPRA ON LINE`, `TARJETA PRESENTE` | Valor seleccionado | Visible | Sí | Catálogo embebido/configurado |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Cant. de Transacciones | Número | `colCantTransacciones` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Conversión a número por el control | Visible | Sí | No se identificó columna individual |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Monto | Número | `colMonto` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Número monetario; la vista lo puede tomar como reserva automática | Visible | Sí | Mapeo de reserva automática en la vista |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Lugar del Siniestro | Combo | `colLugarSiniestro` | `Claim` | `jCustomForms` → `fields[].userData` | `EXTRANJERO`, `PANAMÁ` | Valor seleccionado | Visible | Sí | Catálogo de valores embebido/configurado |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Comercios Más Afectados | Área de texto | `colComercios` | `Claim` | `jCustomForms` → `fields[].userData` | No aplica | Texto libre | Visible | Sí | Sin persistencia individual identificada |
| 52 | Tarjeta fraude | `frmOATarjetaFraude` | Identificador de contacto | Oculto | `colContactId` | `Claim` | `jCustomForms` → `fields[].userData` | `GetContacts` | Se almacena el ID técnico del contacto | No visible | No | Auxiliar |

### 3.8 Tarjeta VISA

Formulario `frmOATarjetaVISA`, formulario 682.

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ramo según configuración | Tarjeta VISA | `frmOATarjetaVISA` | Descripción | Área de texto | `colDescripcion` | `Claim` | `jCustomForms` → `ObjetosAfectados[].fields[].userData` | No aplica | La lógica agrega clase CSS y aplica `trim` al perder el foco | Visible | Sí | No se identificó tabla destino individual |

### 3.9 Relación de asociaciones de objetos

Cuando se utiliza el flujo alterno `saveAffectedObject`, la relación que se agrega a `CustomClaimAffectedObjects` contiene los campos exactos siguientes:

| Ramo | Tipo de objeto | Sección/Formulario | Etiqueta del campo | Tipo de dato | Campo origen del formulario | Tabla destino | Campo destino | Catálogo de valores | Regla de transformación | Condición de visibilidad | Obligatorio | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Variable | Objeto asegurado asociado | Asociación de objeto afectado | Identificador del reclamo | Entero/ID | Contexto del reclamo | `dbo.[Table]` con `name='CustomClaimAffectedObjects'` | `ClaimId` | `Claim` | Se valida que exista | No aplica | Sí | Fila JSON de relación |
| Variable | Objeto asegurado asociado | Asociación de objeto afectado | Identificador de póliza de vida | Entero/ID | Contexto de póliza | `dbo.[Table]` con `name='CustomClaimAffectedObjects'` | `LifePolicyId` | `LifePolicy` | Se valida la póliza | No aplica | Sí | Fila JSON de relación |
| Variable | Objeto asegurado asociado | Asociación de objeto afectado | Identificador de cobertura | Entero/ID | Cobertura seleccionada | `dbo.[Table]` con `name='CustomClaimAffectedObjects'` | `LifeCoverageId` | `LifeCoverage` | Se valida que la cobertura pertenezca a la póliza | No aplica | Sí | Se usa también para reglas y límites |
| Variable | Objeto asegurado asociado | Asociación de objeto afectado | Identificador de objeto asegurado | Entero/ID | Objeto seleccionado | `dbo.[Table]` con `name='CustomClaimAffectedObjects'` | `InsuredObjectId` | `InsuredObject` | Se valida el objeto | No aplica | Sí | No equivale a los campos del JSON dinámico |
| Variable | Objeto asegurado asociado | Asociación de objeto afectado | Identificador de definición de objeto | Entero/ID | Definición del objeto | `dbo.[Table]` con `name='CustomClaimAffectedObjects'` | `ObjectDefinitionId` | `ObjectDefinition` | Se valida contra códigos permitidos | No aplica | Sí | La configuración puede filtrar por `ObjectDefinitionCodes` en el flujo alterno |
| Variable | Objeto asegurado asociado | Asociación de objeto afectado | Fecha de creación | Fecha/hora | Sistema | `dbo.[Table]` con `name='CustomClaimAffectedObjects'` | `CreatedAt` | No aplica | Fecha generada por la operación | No aplica | Sí | Se agrega como parte de la relación |

## 4. Formularios y campos dinámicos

### Configuración de formulario por cobertura

La configuración se lee así:

```sql
SELECT [id], [name], [data]
FROM dbo.[Table]
WHERE [name] = N'CustomClaimAffectedObjectConfig';
```

La vista exige los encabezados `Lob`, `ProductCode`, `CoverageCode`, `FormId`, `Description`, `MaxObjects`, `Active`. Una regla puede usar `*` para producto o cobertura. La puntuación de especificidad privilegia las coincidencias explícitas de producto y cobertura. Una regla activa se transforma a:

```text
{ product, coverage, formId, description, max }
```

El valor de `FormId` se usa con `GetForms`; el formulario devuelto debe ser único y su `json` debe poder parsearse.

### Condiciones observadas

| Condición | Efecto |
|---|---|
| Regla activa de ramo/producto/cobertura | Muestra botón **Agregar** para la cobertura y abre el formulario configurado |
| `MaxObjects` alcanzado | Impide crear otra instancia para la cobertura |
| Formulario en edición | Carga los `fields` existentes por `key` y conserva la misma clave |
| Formulario nuevo | Genera `AffectedObject_<coverageId>_<formId>_<consecutivo>` |
| Control visible y obligatorio | Se valida antes de ejecutar el `UPDATE` |
| Control oculto por lógica | No participa en la validación visual de requerido |
| Ramo 20 y objeto `persona asegurada colectivo` | `F. Fallecimiento` y `Causa Fallecimiento` pueden hacerse opcionales durante el registro; para pago se vuelven exigibles si faltan |
| Cobertura 119/121 del producto 20_7 | Oculta No. de préstamo, Sucursal y Provincia; deshabilita/relaja campos de préstamo según la lógica |
| Cobertura 122 del producto 20_7 | Cambia etiqueta de causa a **Causa Invalidez** |
| Cobertura 124 del producto 20_7 | Oculta Saldo, Edad, Causa y Sucursal; cambia razón a descripción del accidente y Provincia a lugar del accidente |
| Cobertura 125 del producto 20_7 | Oculta campos de edad/saldo/causa/sucursal según la lógica embebida |
| Cobertura 126 del producto 20_7 | Oculta Saldo, Sucursal, Provincia y Causa; cambia etiquetas relacionadas con enfermedad, diagnóstico y médico |
| Objeto afianzado | Usa la plantilla `CustomClaimAffectedBondForm` en la previsualización y el valor `desc_objeto_afianzado` |
| Ramo incendio en previsualización | `CustomClaimAffectedObjectForm` puede enriquecer propietario y documento desde `GetContacts` cuando `ObjectDefinition.code` es `1_9_DT_INCENDIO` o `DT_INCENDIO_V3` |

## 5. Catálogos y homologaciones

| Uso funcional | Repositorio/tabla identificada | Código almacenado | Descripción mostrada | Evidencia/observación |
|---|---|---|---|---|
| País | `RepoCountryCatalog` | `code` | Etiqueta del país | Usado por `cmbPais`, `benNacionalidad`, `incNacionalidad` |
| Provincia/estado | `RepoStateCatalog` | Código del estado | Descripción del estado | Se filtra por `countryCode`; colectivo usa país 591 |
| Ciudad | `RepoCityCatalog` | Código de ciudad | Descripción de ciudad | Se filtra por `stateCode` |
| Corregimiento/sector | `RepoSectorCatalog` | Código de sector | Descripción de sector | Se filtra por `cityCode` |
| Relación del beneficiario | `RepoRelationshipCatalog` | Valor del catálogo | Descripción de relación | Filtro `principalType='BENEFICIARY'` |
| Estado civil | `RepoMaritalStatusCatalog` | Valor del catálogo | Descripción de estado civil | Usado por persona asegurada |
| Tipo de préstamo colectivo | `tbTipoPrestamoColectivo` vía `GetFullTable` | `valor` | `texto` | Confirmado en `cmdListCatalogData.js` |
| Causa de fallecimiento | `tbCausaFallecimiento` vía `GetFullTable` | `valor` | `texto` | Confirmado en `cmdListCatalogData.js` |
| Sucursal | `RepoBranch` | Código de sucursal | Nombre/descripción | Usado por asegurado colectivo |
| Actividad económica | `TablaActividadEconomica` | Código no identificado en este análisis | Descripción | El formulario usa tabla de catálogo, pero no expone persistencia física |
| Categoría técnica | `TablaCategoria` | Código oculto | Descripción | Ramo técnico |
| Marca técnica | `tbMarcas` | Código de marca | Descripción de marca | Filtrada por ramo |
| Modelo técnico | `tbModelos` | Código de modelo | Descripción de modelo | Filtrado por ramo y marca |
| Tarjeta | Valores del formulario / configuración | Valor configurado | `MASTER CARD`, `VISA`, `VISA DEBIT` | Relacionado con `frmOATarjetaFraude` |
| Tarjetahabiente | Valores del formulario / configuración | Valor configurado | `EXTENSIÓN`, `PRINCIPAL` | No se identificó tabla física |
| Tipo de transacción | Valores del formulario / configuración | Valor configurado | `COMPRA ON LINE`, `TARJETA PRESENTE` | No se identificó tabla física |
| Lugar del siniestro | Valores del formulario / configuración | Valor configurado | `EXTRANJERO`, `PANAMÁ` | No se identificó tabla física |

En la previsualización, `vistas/InformaciónResumenDelReclamo.jsx` tiene una tabla de enriquecimiento adicional:

- `cmbTipoObjeto` → `TablaTipoObjeto`.
- `cmbCategoriaActividad` → `TablaCategoriaActividad`.
- `cmbUsoBien` → `TablaUsoBien`.
- `cmbTipoMaterial` → `TablaTipoMaterial`.
- `cmbZonaCresta` → `ZonaCresta`.
- Geografía → `RepoCountryCatalog`, `RepoStateCatalog`, `RepoCityCatalog`, `RepoSectorCatalog`.

La vista distingue código almacenado y descripción mostrada agregando temporalmente el texto en formato `descripción (código guardado)` para la previsualización. Esto no prueba que ese texto combinado sea el valor persistido en `Claim.jCustomForms`; el valor original se toma de `userData`.

## 6. Campos auxiliares y calculados

| Campo/valor | Uso | Persistencia directa |
|---|---|---|
| `key` de instancia | Identifica de forma única objeto, cobertura, formulario y consecutivo | Sí, dentro de `Claim.jCustomForms`, no como columna individual |
| `coverageId` | Relaciona la instancia con la cobertura y aplica reglas/límites | Sí, en la instancia JSON |
| `formId` | Identifica la definición de formulario utilizada | Sí, en la instancia JSON |
| `formName` | Facilita mostrar/editar/previsualizar el formulario | Sí, en la instancia JSON |
| `description` | Etiqueta de la instancia en la tabla de objetos afectados | Sí, en la instancia JSON |
| `fields[].userData` | Valor efectivo de cada control | Sí, en `Claim.jCustomForms` |
| `benContactId`, `incContactId`, `asegContactId`, `colContactId` | Vincular el control con `GetContacts` | Solo dentro del JSON dinámico; no se identificó columna separada |
| `asegPolicyId` | Cargar la póliza y el asegurado principal | Solo dentro del JSON del formulario |
| `hdnInsuredObjectId` | Vincular el formulario técnico con `InsuredObject` | Solo dentro del JSON; el flujo alterno tiene otra columna `InsuredObjectId` |
| `hdnActividadEconomica`, `hdnCategoria`, `hdnMarca`, `hdnModelo` | Conservar códigos detrás de descripciones legibles | Dentro del JSON del formulario |
| Edad | Derivada de la fecha de nacimiento | El control se guarda en el JSON; no se identificó cálculo en BD |
| Edad de ingreso | Diferencia entre nacimiento e inicio del préstamo | Se guarda el valor del control dentro del JSON |
| Edad de fallecimiento/diagnóstico | Calculada por lógica del colectivo cuando la definición la contempla | No aparece en la lista actual de controles visibles revisada; revisar versión del formulario antes de homologar |
| Monto de reserva | `colMonto` en fraude o `colSaldo` en colectivo | Puede producir un `RepoLifeCoveragePayout ADD`; no es el mismo registro que el objeto afectado |
| `ObjectDefinitionId` | Asociación con definición de objeto en flujo alterno | Sí, en `CustomClaimAffectedObjects` |
| `CreatedAt` | Auditoría de asociación | Sí, en `CustomClaimAffectedObjects` |

## 7. Campos sin equivalencia o sin persistencia identificada

La persistencia directa visible para los campos dinámicos es `Claim.jCustomForms`. No se encontró un `INSERT` o `UPDATE` por cada etiqueta en una tabla de objetos afectados. Para esos casos, la persistencia se documenta como el campo JSON `fields[].userData`.

Los siguientes elementos no tienen una tabla.campo individual identificable en el código revisado:

- Nombre, cédula, edad, motivo y fecha de evento de `frmOAPersonaAfectada`.
- Nombre, cédula, sexo, estado civil y motivo de `frmOAPersonaAsegurada`.
- Los campos de negocio de `frmOAAseguradoColectivo`, excepto su aparición dentro de `Claim.jCustomForms`.
- Los datos descriptivos y técnicos de `frmOARamoTecnico`.
- Los datos de `frmOATarjetaFraude` y `frmOATarjetaVISA`.
- La descripción del objeto afianzado.
- Los códigos ocultos de contacto, póliza y objeto asegurado.
- Los catálogos que se consumen por repositorio, cuando no se expone la tabla física.
- La tabla física que atiende `GetContacts`.
- La tabla física del formulario obtenido por `GetForms`.

En todos los casos anteriores, la conclusión correcta es: **“No se encontró persistencia en el código revisado”** como columna individual. Sí se encontró uso y persistencia dentro de `Claim.jCustomForms` cuando el formulario se guarda por `saveAffectedFormModal`.

La tabla `CustomClaimAffectedObjects` sí tiene persistencia identificable, pero solo para la relación de IDs y fecha; no contiene los valores de los controles dinámicos.

## 8. Reglas de transformación

### 8.1 Serialización

- `jCustomForms` es `nvarchar(max)` en `Claim`.
- La propiedad `ObjetosAfectados` contiene un JSON serializado dentro del JSON exterior.
- Al editar, se busca la instancia por `key`; al crear, se agrega una nueva.
- Los controles se almacenan con su definición y `userData`, no como columnas relacionales visibles.

### 8.2 Códigos y descripciones

- Los combos conservan el valor/código seleccionado en `userData`.
- La descripción se obtiene del catálogo para mostrarla en pantalla.
- En la previsualización, la vista puede presentar `descripción (código guardado)`, pero esto es enriquecimiento de lectura.
- Los catálogos geográficos se encadenan país → provincia → ciudad → corregimiento.

### 8.3 Contactos

- La lógica de varios formularios busca contactos con `GetContacts`.
- El formulario puede conservar el identificador técnico oculto y mostrar nombre/documento.
- Para incendio, `enrichAffectedOwner` busca el contacto del tomador/holder cuando el objeto pertenece a los códigos de incendio reconocidos.
- En esa previsualización, `contact.cnp` se utiliza como documento; `nationalId` no se usa como sustituto automático del `cnp`.

### 8.4 Fechas y números

- Los controles de fecha y número se capturan en `userData` según el formato emitido por el componente de formulario.
- La vista no muestra una conversión a columnas SQL para estos valores.
- Edad y edad de ingreso se calculan a partir de fechas; el resultado se conserva como valor del control JSON.
- Montos como `colMonto` y `colSaldo` pueden alimentar la reserva automática, convirtiéndose a número positivo antes de crear el pago.

### 8.5 Booleanos y valores funcionales

- `Fallecimiento` utiliza los valores `S`/`N`, no un booleano SQL observado.
- `Sexo` utiliza `M`/`F`.
- La visibilidad y obligatoriedad se expresan mediante el estado del control y la lógica del formulario, no como columnas de configuración de la instancia.

### 8.6 Limpieza y validación

- `frmOATarjetaVISA` aplica `trim` a la descripción en blur.
- El guardado valida campos visibles obligatorios y las restricciones HTML del formulario.
- La lógica puede crear opciones de catálogo cuando necesita mostrar un valor existente que no estaba cargado en la lista inicial.
- No se identificó una normalización global de mayúsculas/minúsculas para todos los formularios.

## 9. Recomendaciones para homologar con un sistema legacy JSON

Se recomienda un modelo canónico independiente de la etiqueta visual:

```json
{
  "affectedObject": {
    "key": "AffectedObject_123_678_1",
    "lob": 20,
    "productCode": "20_7",
    "coverageId": 123,
    "formId": 678,
    "formName": "frmOAAseguradoColectivo",
    "objectType": "ASEGURADO_COLECTIVO",
    "description": "Asegurado colectivo",
    "values": {
      "insured": { "value": "...", "source": "contact" },
      "identityNumber": { "value": "...", "source": "contact" },
      "birthDate": { "value": "...", "type": "date" },
      "deathCause": { "code": "...", "label": "...", "catalog": "tbCausaFallecimiento" }
    },
    "auxiliary": {
      "contactId": "...",
      "insuredObjectId": "..."
    }
  }
}
```

Para convertir un JSON legacy:

1. Resolver primero ramo, producto, cobertura y tipo de objeto.
2. Seleccionar la regla vigente de `CustomClaimAffectedObjectConfig` por precedencia exacta y comodines.
3. Mapear cada etiqueta legacy al `name` funcional del control SIS11, conservando también la etiqueta original.
4. Convertir catálogos a pares `{code, label}`; guardar el código en el valor SIS11 y usar la descripción solo para presentación.
5. Separar valores derivados de valores introducidos: edad, edad de ingreso, propietario, documento y contacto.
6. Mantener fechas en un formato canónico ISO antes de poblar el control de fecha.
7. No convertir una relación `InsuredObjectId` en un campo de formulario ni al revés: son capas distintas.
8. Generar `fields` usando la definición real de `GetForms`, preservando `type`, `label`, `name` y `userData`.
9. Validar las reglas por cobertura, especialmente las de `20_7` y las reglas de fallecimiento colectivo.
10. Registrar como pendiente cualquier campo legacy sin destino comprobable; no inventar una tabla o columna.

La homologación debería conservar un diccionario de alias, por ejemplo:

| Etiqueta legacy | Campo canónico | Campo SIS11 |
|---|---|---|
| Asegurado | `insured.name` | `colAsegurado` / `asegNombre` |
| Cédula | `insured.identityNumber` | `colCedula` / `asegCedula` / `benCedula` |
| Fecha de nacimiento | `insured.birthDate` | `colFechaNacimiento` |
| Causa de fallecimiento | `event.deathCause` | `colCausaFallecimiento` |
| Monto | `financial.amount` | `colMonto` |
| Saldo | `financial.balance` | `colSaldo` |
| Descripción | `object.description` | `description` / `colDescripcion` / `txtDescripcion` |

## 10. Nivel de certeza

| Área | Nivel | Justificación |
|---|---|---|
| `Claim.jCustomForms` como almacenamiento de formularios dinámicos | Confirmado | `saveAffectedFormModal` asigna `entity.jCustomForms` y ejecuta `RepoClaim UPDATE`; `Claim.jCustomForms` está definido en `scripts/BD SIS11.sql` |
| Estructura `ObjetosAfectados` y clave `AffectedObject_*` | Confirmado | Lectura/escritura explícita en `vistas/InformaciónResumenDelReclamo.jsx` |
| Configuración `CustomClaimAffectedObjectConfig` | Confirmado | Consulta y encabezados requeridos están en la vista |
| Asociación `CustomClaimAffectedObjects` | Confirmado | SQL de validación e inserción lógica mediante `JSON_MODIFY` está en la vista |
| Campos de los formularios 670, 674, 676, 677, 678, 680, 681 y 682 | Confirmado | Definiciones existentes en `forms (Design)/*.json` |
| Persistencia de controles dinámicos como columnas individuales | No determinado | No existe INSERT/UPDATE visible por etiqueta; sí existe persistencia agrupada en `Claim.jCustomForms` |
| Catálogos `tbTipoPrestamoColectivo` y `tbCausaFallecimiento` | Confirmado | Nombres, código `valor` y descripción `texto` aparecen en la lógica/listado de catálogos |
| Catálogos geográficos por repositorio | Confirmado por vista o procedimiento | Se identifican repositorios y filtros, pero no siempre la tabla física subyacente |
| Fuente física de `GetContacts` | Confirmado por vista o procedimiento | Se usa el componente externo, pero la tabla se resuelve fuera del código revisado |
| Asociación exacta producto/cobertura/formulario vigente | No determinado | No se localizaron en el proyecto las filas actuales de `CustomClaimAffectedObjectConfig` |
| Reglas de colectivo y producto `20_7` | Confirmado | Lógica explícita de visibilidad, etiquetas y obligatoriedad en la vista y formulario |
| Reserva automática desde `colMonto`/`colSaldo` | Confirmado | Mapeo explícito en `affectedAutomaticReserveAmount` y creación de `RepoLifeCoveragePayout` |
| Homologación de un campo legacy no presente en las definiciones | Inferido | Solo puede proponerse por similitud funcional; debe validarse con configuración y datos reales |

### Referencias principales

- `vistas/InformaciónResumenDelReclamo.jsx`: configuración, lectura/escritura de `ObjetosAfectados`, validación, actualización de `Claim`, previsualización, catálogos y asociaciones.
- `forms (Design)/CustomClaimAffectedObjectForm.json`: formulario genérico y carga de objetos/contactos/catálogos.
- `forms (Design)/CustomClaimAffectedBondForm.json`: descripción del objeto afianzado.
- `forms (Design)/frmOAPersonaAfectada.json`: beneficiario e incapacitado/fallecido.
- `forms (Design)/frmOAPersonaAsegurada.json`: asegurado principal y póliza.
- `forms (Design)/frmOAAseguradoColectivo.json`: colectivo de vida, préstamo y evento.
- `forms (Design)/frmOARamoTecnico.json`: objeto técnico del ramo 96.
- `forms (Design)/frmOATarjetaFraude.json`: fraude de tarjeta y carga desde contacto.
- `forms (Design)/frmOATarjetaVISA.json`: descripción de tarjeta VISA.
- `scripts/BD SIS11.sql`: columna `Claim.jCustomForms` y entidades relacionales principales.
- `cmdListCatalogData.js`: relaciones de formularios y catálogos de préstamo, causa, tarjeta, tarjetahabiente, transacción y lugar del siniestro.
- `cadena/cmdImportMassiveClaimFraude.js`: generación masiva de `ObjetosAfectados` y uso de configuración/formulario.

Las definiciones de formularios están almacenadas en archivos JSON de una sola línea; por eso la referencia de línea de sus controles y lógica es normalmente la línea 1. Para la vista y el script SQL se deben usar los rangos de líneas del archivo disponible en cada versión del proyecto.
