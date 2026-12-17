# Observaciones de Migración

## Pólizas (`LifePolicy`)

Durante la migración de pólizas, el campo `LifePolicy.activeDate` debe cargarse con el valor del campo `femision` de `adrecibos` correspondiente a la emisión de la póliza.

El valor debe registrarse siempre en formato **UTC**.

La fecha debe quedar disponible en la actividad o historial de la póliza para que el usuario pueda determinar cuándo fue emitida o activada. El dato mostrado debe corresponder a `adrecibos.femision` y no a la fecha en que se ejecutó la migración.

Si una póliza tiene varios recibos, se debe utilizar el `femision` del recibo correspondiente a la emisión de la póliza. Si el valor no existe o no puede determinarse, el caso debe reportarse como pendiente de validación.

## Cambios (`Change`)

Durante la migración de cambios, el campo `Change.executionDate` debe cargarse con el valor del campo `femision` de `adrecibos` correspondiente a la emisión del cambio.

El valor debe registrarse siempre en formato **UTC**.

## Mapeo de prima no técnica: SIS9 a SIS11

En SIS9, la prima no técnica se encuentra en `adrecibos.mpcat`. Este campo representa un monto global para la emisión o recibo; no corresponde trasladarlo directamente como un único total de póliza en SIS11.

En SIS11, el destino funcional es:

```text
Cession.nonTechnicalPremium
```

El formulario `frmDistribucionReaseguro` muestra este total como `mpnot` y lo distribuye entre las coberturas de la emisión o del endoso usando la prima bruta de cada cobertura.

### Regla de distribución

Para cada cobertura `i`:

```text
proporcionCobertura_i = Cession.premium_i / PrimaBrutaTotal
nonTechnicalPremium_i = redondear(mpcat * proporcionCobertura_i, 2)
```

Donde:

- `mpcat` es el valor global de `adrecibos.mpcat`.
- `Cession.premium_i` es la prima bruta de la cobertura.
- `PrimaBrutaTotal` es la prima total de la emisión/endoso que utiliza el formulario.
- El valor se redondea a dos decimales.

La suma de los valores migrados a `nonTechnicalPremium` debe ser igual a `adrecibos.mpcat`. Si existen diferencias de centavos por redondeo, la diferencia debe ajustarse en la primera cobertura, que es la misma regla aplicada por el formulario.

### Consideraciones de almacenamiento

- El valor se guarda en `Cession.nonTechnicalPremium`, no en `CessionPart`.
- La distribución debe hacerse por `coverageCode`; si existen varias filas de `Cession` para una misma cobertura, la prima no técnica debe contarse una sola vez por cobertura en los totales.
- La prima no técnica no se reparte entre aceptantes. Primero se calcula la prima técnica: `primaTecnica = Cession.premium - Cession.nonTechnicalPremium`; luego sobre esa base se calculan `premiumCedant` y `premiumRe`.
- Si la prima bruta total es cero, la proporción es cero y no debe generarse una distribución distinta de cero.
- El registro debe quedar asociado al movimiento correcto: emisión de `LifePolicy` o endoso de `Change`, según el recibo de origen.

### Ejemplo

Si `adrecibos.mpcat = 100.00` y la emisión tiene dos coberturas con primas brutas de `600.00` y `400.00`:

```text
Cobertura 1: 100.00 * 600.00 / 1,000.00 = 60.00
Cobertura 2: 100.00 * 400.00 / 1,000.00 = 40.00
Total SIS11: 100.00
```

La lógica de referencia está en `forms/frmDistribucionReaseguro.js`, donde `mpnot` se asigna proporcionalmente a `nonTechnicalPremium` y luego se persiste mediante `RepoCession`.

## Mapeo de referido: SIS9 a SIS11

### Formulario y destino en SIS11

El formulario `frmRegistroReferido` corresponde al formulario **649** y se utiliza mediante la definición de objeto asegurado:

```text
ObjectDefinition.id   = 48
ObjectDefinition.code = REFE
ObjectDefinition.name = Referido
ObjectDefinition.formId = 649
```

Por lo tanto, el referido no debe guardarse como una columna directa de `LifePolicy`. Debe crearse un registro en `InsuredObject` asociado a la póliza:

```text
InsuredObject.lifePolicyId      = LifePolicy.id
InsuredObject.objectDefinitionId = 48
InsuredObject.jValues           = JSON del formulario frmRegistroReferido
```

### Fuente SIS9

La fuente es:

```text
adrecibos.creferido
```

`creferido` es el identificador legacy del referido. No debe copiarse directamente como `hiddenCodigoReferido` sin resolverlo contra SIS11, porque el formulario de SIS11 guarda el identificador interno de `Contact`.

### Resolución del referido

El mapeo recomendado es:

```text
adrecibos.creferido
    -> registro legacy del referido / cci_rif
    -> Contact.id en SIS11
    -> InsuredObject REFE asociado a LifePolicy
```

La resolución debe validar que el contacto destino corresponda al referido de SIS9 y que tenga el rol `EMP`, que es el filtro usado por el formulario para cargar el autocomplete. No se debe asumir que el valor numérico de `creferido` es igual a `Contact.id`.

Si `creferido` es `NULL`, cero, vacío o no se puede resolver de forma unívoca, no debe crearse un objeto `REFE`; el caso debe quedar reportado como pendiente de homologación.

### Estructura de `jValues`

Debe conservarse la estructura completa definida por `RepoObjectDefinition`/`Form.json`, actualizando únicamente los valores de los dos campos:

```json
[
  {
    "type": "text",
    "required": true,
    "label": "Referido",
    "className": "form-control",
    "name": "selectReferido",
    "access": false,
    "subtype": "text",
    "userData": ["<nombre completo del contacto SIS11>"]
  },
  {
    "type": "hidden",
    "name": "hiddenCodigoReferido",
    "access": false,
    "userData": ["<Contact.id>"]
  }
]
```

El nombre de `selectReferido` debe construirse con el nombre del contacto utilizado por el formulario: para personas, `name + middleName + surname1 + surname2`; para empresas, el nombre empresarial almacenado en el contacto. El valor de `hiddenCodigoReferido` debe ser el `Contact.id` convertido a texto.

### Ejemplo validado en UAT

La póliza `LifePolicy.id = 740627` tiene un objeto referido existente:

```text
InsuredObject.id          = 1392587
lifePolicyId              = 740627
objectDefinitionId        = 48
ObjectDefinition.code     = REFE
selectReferido            = JUAN CARLOS  VALENCIA
hiddenCodigoReferido     = 84
```

El `Contact.id = 84` corresponde a **JUAN CARLOS VALENCIA**. La estructura observada en la póliza es:

```json
[
  {
    "type": "text",
    "required": true,
    "label": "Referido",
    "className": "form-control",
    "name": "selectReferido",
    "access": false,
    "subtype": "text",
    "userData": ["JUAN CARLOS  VALENCIA"]
  },
  {
    "type": "hidden",
    "name": "hiddenCodigoReferido",
    "access": false,
    "userData": ["84"]
  }
]
```

### Reglas de carga

1. Resolver primero `adrecibos.creferido` al contacto SIS11.
2. Obtener la definición vigente `REFE` por código; no asumir que el ID numérico es permanente entre ambientes.
3. Construir `jValues` a partir de `Form.json`, conservando metadata y nombres de campo.
4. Crear un único `InsuredObject` `REFE` por póliza, salvo que el ambiente permita explícitamente más de un referido.
5. Asociarlo con `lifePolicyId`; el dato pertenece a la póliza, no al contratante ni a un `InsuredObject` técnico como `DT_RAMO_TECNICO`.
6. Validar después de la carga que `RepoInsuredObject GET` devuelva `objectDefinitionId = 48` y que ambos `userData` estén completos.

La definición y la póliza de referencia fueron consultadas mediante el API documentado en [API-CONEXION-SISOS.md](C:\Proyectos\Global\API-CONEXION-SISOS.md).

## Observación faltante en objeto técnico (`DT_RAMO_TECNICO`)

Durante la validación de la póliza `RT-CAR-001664-0`, vigencia 2026, se identificó una diferencia en el mapeo de la observación del objeto asegurado de riesgos técnicos.

### Mapeo esperado

De acuerdo con el archivo de comentarios de migración:

```text
GlobalSIS_AG01.rgcerti.xobserva -> SIS11.InsuredObject.jValues[txtDescripcion].userData
```

La regla está documentada en [Comentarios Migración OA - Varios.md](C:\Proyectos\Global\Comentarios Migración OA - Varios.md), sección `5.5 Varios / Riesgos técnicos`.

### Evidencia validada

| Fuente | Identificador | Campo | Valor |
|---|---:|---|---|
| SIS9 `GlobalSIS_AG01.rgcerti` | `cpoliza = 203182`, `ccerti = 0` | `xobserva` | `observacion` |
| SIS11 UAT API | `LifePolicy.id = 735890`, `InsuredObject.id = 979485` | `txtDescripcion` | vacío |

El objeto destino sí existe y corresponde a `ObjectDefinition.code = DT_RAMO_TECNICO`. Los demás valores revisados del objeto, como actividad económica, suma asegurada, uso del bien, período de mantenimiento, localización, país, provincia y Zona Cresta, fueron encontrados en el destino según sus respectivos mapeos.

### Conclusión y acción requerida

La observación no se perdió por la visualización del formulario: el valor no fue cargado en `InsuredObject.jValues` durante la migración. El formulario únicamente puede mostrar el contenido que exista en `txtDescripcion`.

Se debe corregir el proceso de migración para trasladar `rgcerti.xobserva` a `txtDescripcion` y volver a validar la póliza. La corrección debe conservar la estructura completa de `jValues` y actualizar únicamente el `userData` del campo `txtDescripcion`.

### Tipo no trasladado en `RT-MQ-001471-0`

Durante la revisión de la póliza `RT-MQ-001471-0` se identificó una segunda diferencia en los datos adicionales del objeto técnico.

#### Mapeo esperado

```text
GlobalSIS_AG01.rgcert_datos_adicional.ctipo -> SIS11.InsuredObject.jValues[txtTipo].userData
```

La regla general está documentada como `ctipo → txtTipo` en la sección `5.5 Varios / Riesgos técnicos` de [Comentarios Migración OA - Varios.md](C:\Proyectos\Global\Comentarios Migración OA - Varios.md).

#### Evidencia validada

| Fuente | Identificador | Campo | Valor |
|---|---:|---|---|
| SIS9 `GlobalSIS_AG01.rgcert_datos_adicional` | `cpoliza = 172252`, `fanopol = 2026`, `cplan = MQ` | `ctipo` | `MQ` |
| SIS11 UAT API | `LifePolicy.id = 484736`, `InsuredObject.id = 978971` | `txtTipo` | vacío |

El resto de los datos adicionales revisados sí se encuentra en UAT, incluyendo categoría `2`, marca `136`, modelo `8`, año `2014`, serie `HFB147233`, propiedad del equipo y cantidad `1`.

#### Conclusión y acción requerida

El valor `MQ` existe en SIS9, pero no fue trasladado a `txtTipo` dentro de `InsuredObject.jValues`. El formulario no está ocultando el valor; recibe el campo vacío.

Se debe corregir el proceso de migración para cargar `rgcert_datos_adicional.ctipo` en `txtTipo` y volver a validar la póliza. La corrección debe conservar la estructura completa de `jValues` y actualizar únicamente el `userData` del campo `txtTipo`.

## Cierres contables

Actualmente, el módulo de cierres contables no muestra información. Se revisó la tabla correspondiente y no se detectó información migrada. Se debe revisar este proceso de la migración, ya que en la versión anterior sí se visualizaban datos en este módulo.

## Solicitudes de pago

En la migración de solicitudes se debe conservar el mismo identificador utilizado en SIS9. El identificador corresponde al campo `numesoli` de la tabla `dsolicit`.

Este identificador debe mantenerse en la tabla `ClaimPayment` de SISOS, donde se registran las solicitudes de pago. No se debe generar un identificador nuevo ni perder la relación con el número original de SIS9.

Esta sección queda pendiente de ampliación con el detalle de los demás campos, relaciones y reglas de transformación de las solicitudes.

### Mapeo de solicitudes fusionadas SIS9 a SISOS

Una fusión se representa en SISOS mediante la estructura de datos de `ClaimPayment`. La solicitud resultante es la solicitud padre y las solicitudes originales son sus solicitudes hijas.

#### Identificación en SIS9

Una solicitud se identifica como resultante de una fusión cuando existe un registro en `usolicit` cuyo `nuevonro` coincide con el número de solicitud consultado:

```text
dsolicit.numesoli = usolicit.nuevonro
```

En `usolicit`:

- `nuevonro` identifica la solicitud resultante de la fusión.
- `numesoli` identifica cada solicitud original.

Durante la fusión legacy, cada solicitud original se registra en `usolicit`, se actualiza en `dsolicit` con `statsoli = 'U'` y se crea una nueva fila en `dsolicit` con `statsoli = 'P'`. El concepto de la nueva solicitud inicia con `Fusión de Solicitudes:` y contiene los números de las solicitudes originales.

#### Mapeo a `ClaimPayment`

Se deben cargar primero todas las solicitudes conservando el mismo número SIS9 en `ClaimPayment.id`:

| SIS9 | SISOS | Regla |
|---|---|---|
| `dsolicit.numesoli` | `ClaimPayment.id` | Mantener el mismo número de solicitud. La carga debe preservar la identidad del registro porque `ClaimPayment.id` es autogenerado en SISOS. |
| Solicitud original relacionada en `usolicit.numesoli` | `ClaimPayment.parentId` | Asignar el número de la solicitud resultante identificado por `usolicit.nuevonro`. |
| Solicitud resultante `usolicit.nuevonro` | `ClaimPayment.id` de la solicitud padre | Crear o cargar la solicitud resultante con el mismo número SIS9. |
| `dsolicit.statsoli = 'U'` | `ClaimPayment.entityState = 'MERGED'` | Marcar la solicitud original como hija fusionada. |
| `dsolicit.statsoli = 'P'` de la solicitud resultante | Estado activo del flujo de `ClaimPayment` | Mantener la solicitud padre disponible para el flujo de pago. No marcar la solicitud padre como `MERGED`. |
| `dsolicit.concepto` | `ClaimPayment.concept` | Conservar el texto completo, incluyendo el prefijo `Fusión de Solicitudes:` y los números originales. |
| Origen de la fusión | `ClaimPayment.producer = 'MERGED'` en la solicitud padre | Es la marca que utiliza SISOS para mostrar la solicitud como fusionada. |

La relación debe quedar de esta forma:

```text
ClaimPayment padre
  id = usolicit.nuevonro
  producer = 'MERGED'
  parentId = NULL
  entityState = estado activo del flujo
  concept = 'Fusión de Solicitudes: <numesoli1>,<numesoli2>,...'

ClaimPayment hija 1
  id = usolicit.numesoli
  parentId = usolicit.nuevonro
  entityState = 'MERGED'

ClaimPayment hija 2
  id = usolicit.numesoli
  parentId = usolicit.nuevonro
  entityState = 'MERGED'
```

El valor `reference` puede conservar el número o referencia de negocio que corresponda, pero no debe utilizarse como único indicador de fusión. La identificación funcional depende de `producer = 'MERGED'` en la solicitud padre y de `parentId` en las solicitudes originales.

#### Validación de datos en SISOS

La estructura migrada debe cumplir estas condiciones:

1. La solicitud padre debe tener `producer = 'MERGED'`.
2. Cada solicitud hija debe tener `entityState = 'MERGED'`.
3. Cada solicitud hija debe tener `parentId` igual al `id` de la solicitud padre.
4. La solicitud padre debe conservar el monto consolidado y el concepto de la fusión.
5. La solicitud padre debe conservar un estado activo del flujo de pago.

Al reconstruir una fusión se deben validar además los datos de cada grupo: deben existir al menos dos solicitudes originales, todas deben pertenecer al mismo beneficiario, usar la misma moneda, tener montos válidos y no estar previamente fusionadas ni en un estado terminal.

Por este motivo, migrar únicamente la solicitud resultante, guardar el número original en otro campo o cargar las solicitudes sin `parentId` impedirá reconstruir correctamente la fusión en SISOS. La validación posterior debe confirmar que cada `usolicit.numesoli` tenga un `ClaimPayment` hijo, que `parentId` sea igual a `usolicit.nuevonro`, que la solicitud padre tenga `producer = 'MERGED'` y que el concepto conserve el prefijo y los números originales.

#### Alcance de la homologación y detalle de cada fusión

La homologación de fusiones incluye la relación y el detalle de todas las solicitudes que forman cada grupo. No es suficiente migrar la solicitud resultante ni conservar únicamente el texto del concepto.

Para cada valor de `usolicit.nuevonro` se debe:

1. Crear o conservar un registro padre en `ClaimPayment` con el número de la solicitud resultante.
2. Crear o conservar un registro hijo en `ClaimPayment` por cada `usolicit.numesoli` relacionado.
3. Mantener en cada hijo los datos de su fila original de `dsolicit`, incluyendo número, beneficiario, monto, moneda, fecha, concepto y estado de origen cuando existan equivalentes en SISOS.
4. Relacionar cada hijo con el padre mediante `parentId`.
5. Mantener en el padre los datos de la nueva fila de `dsolicit`, incluyendo el monto consolidado, la moneda, el beneficiario, la fecha y el concepto de la fusión.
6. Permitir consultar el padre y obtener el listado completo de solicitudes originales asociadas.

Una fusión se considera homologada únicamente cuando se puede reconstruir el grupo completo: la solicitud resultante, todas sus solicitudes originales, los datos individuales de cada original y la relación entre cada hijo y el padre. Si falta una solicitud original, su detalle o la relación `parentId`, el caso debe reportarse como una migración incompleta.

## Identificación de usuarios en la migración

Se deben revisar los nombres de los usuarios registrados durante la migración. Actualmente, todas las cargas se han realizado con el usuario `SUPERVISOR` y no se muestra el nombre ni el correo electrónico del usuario de SIS9 que originó cada registro.

En cada carga se debe mapear al menos uno de estos datos:

- Nombre del usuario de SIS9.
- Correo electrónico del usuario de SIS9.

La información debe conservarse en todas las tablas y procesos migrados que registren usuario, creador, responsable o cualquier otro dato de trazabilidad. Esto permitirá identificar el origen de cada carga y mantener la correspondencia con el usuario que realizó la operación en SIS9.

El cliente indicó que la ausencia de esta información puede constituir un hallazgo de auditoría, por lo que su migración debe considerarse prioritaria y validarse para todas las cargas.
