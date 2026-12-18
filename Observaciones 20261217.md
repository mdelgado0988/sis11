# Observaciones — 2026-12-17

## Resumen del incidente de PolicyBilling

Se investigaron dos errores relacionados con la póliza **740614** (`AU-OB-101610-0`) y la vista personalizada **35 — PolicyBilling**.

Ambos errores tienen la misma causa: un endoso de cancelación migrado desde SIS9 tiene incompletos dos campos obligatorios.

No se realizaron cambios en el entorno. Toda la investigación fue de solo lectura.

## Cambios necesarios en la migración SIS9 de endosos CAR

El documento **MSN-000039** agrega una regla para la migración de endosos CAR. Esta regla es independiente del problema de la vista 35 descrito arriba.

### Cuándo aplica

Aplicar el cambio únicamente cuando se cumplan todas estas condiciones:

1. La póliza pertenece al ramo `96` y al producto `CAR`.
2. El endoso SIS9 es de uno de estos tipos:
   - `23` — Extensión de Vigencias, que se carga como `TermChange` mediante la vista 54 (`ChangeCoverageSuretyEndorsement`).
   - `2` — Aumento de Suma Asegurada, que se carga como `CapitalChange` mediante la vista 57 (`ChangeInsuredSumEndorsement`).
3. El endoso tiene recibo/cuotas propias y la suma de sus cuotas es mayor que cero.

No aplicar esta regla a primas cero o negativas, ni a otros tipos de endoso. En esos casos la carga debe conservar el comportamiento actual y las cuotas deben permanecer dentro de la secuencia de la póliza.

### Datos que debe generar la migración

Para cada endoso seleccionado:

- En `Change.jAdditional`, agregar `"installmentMode":"INDEPENDENT"`. Si `jAdditional` ya contiene información, conservarla y agregar la nueva propiedad; no reemplazar el JSON existente.
- En cada cuota `PayPlan` del endoso, conservar fechas, importes, pagos, concepto, año contractual y recibo; establecer `changeId` con el identificador del endoso y `numberInYear = 0`.
- Las cuotas propias de la póliza y las cuotas de endosos no seleccionados deben numerarse `1, 2, 3...` por fecha de vencimiento. Las cuotas del endoso seleccionado no deben consumir un número de esa secuencia.

La marca `INDEPENDENT` sin `changeId` y `numberInYear = 0` no es suficiente: la línea puede mostrarse separada, pero la cobranza puede ser rechazada por el orden de aplicación de primas. Ambos datos deben quedar cargados.

La configuración vigente en `cfgEndosoCuotasIndependientes` debe contener, como mínimo:

```text
Ramo | Producto | Endoso                          | Activo
96   | CAR      | ChangeCoverageSuretyEndorsement | SI
96   | CAR      | ChangeInsuredSumEndorsement     | SI
```

Si se agregan nuevos productos o vistas a esta tabla, también debe agregarse el tipo SIS9 equivalente y conservarse la condición de prima propia mayor que cero.

### Validación posterior

Realizar estas comprobaciones en modo de solo lectura:

- Todos los endosos CAR migrados de tipo 23 o 2 con prima positiva deben tener la marca `INDEPENDENT` y todas sus cuotas deben tener `numberInYear = 0`.
- Ningún otro endoso migrado debe quedar marcado como independiente.
- Como referencia de la corrección del 17/12/2026: **560 endosos** (491 de tipo 23 y 69 de tipo 2), pertenecientes a **170 pólizas**, con **1,417 cuotas**.
- En Caja, cada endoso debe aparecer en su propia línea. En morosidad y en el histórico de facturación (vista 40) debe mostrarse con el formato `<póliza> / Endoso <n>`.
- La cobranza de la primera cuota pendiente del endoso debe poder validarse sin el error `Pending premiums must be allocated in order`; una cuota de póliza enviada sin sus cuotas pendientes anteriores debe seguir siendo rechazada.

Si la migración se vuelve a cargar sin esta regla, puede sobrescribir `jAdditional`, `changeId` o `numberInYear`. En ese caso se debe repetir la corrección únicamente para los endosos que cumplan las condiciones anteriores, guardando antes los valores actuales para permitir reversión.

### Límites conocidos

- Las cuotas de un mismo endoso independiente pueden cobrarse entre sí en cualquier orden.
- Los endosos con prima negativa permanecen en la línea de la póliza.
- La reversión de una cuota ya cobrada puede ser rechazada si existe una cuota de póliza del mismo año contractual ya pagada; es una limitación conocida de la funcionalidad.

## Elementos afectados

- **Vista:** 35 — `PolicyBilling` (`#/view/35`)
- **Póliza:** 740614 — `AU-OB-101610-0`
- **Producto:** `OB-EFEC`
- **Endoso:** 239725
- **Tipo de endoso:** cancelación migrada desde SIS9
- **Referencia SIS9:** 1012610/1

## Problemas observados

1. La vista 35 no puede cargar la póliza ni mostrar sus recibos.
2. Al abrir el endoso 239725 aparece el error:

   `Object reference not set to an instance of an object.`

3. La carga de la póliza falla con:

   `HTTP 500 — Error processing request`

La vista 35 no es la causa del problema. Esta vista carga la póliza junto con sus endosos; al intentar construir el endoso incompleto, el servidor falla.

## Causa técnica

El endoso 239725 no tiene valores en estos campos:

- `byHolder` — indica si la cancelación fue solicitada por el titular.
- `cancellationProrateMode` — indica el modo de prorrateo de la cancelación.

Estos campos son obligatorios para las cancelaciones. La ausencia de valores impide que el servidor construya y devuelva correctamente el endoso.

## Alcance del problema

La ejecución de `RepairChangeValues` en modo de prueba (`dryRun: true`) detectó:

- **60,664 endosos afectados**.
- **57,574 pólizas involucradas**.
- **60,571 cancelaciones migradas desde SIS9** sin los dos campos requeridos.
- **93 bajas de cobertura migradas desde SIS9** sin el modo correspondiente (`remove` o `expire`).
- Solo **2 endosos** pertenecen a pólizas activas.

La prueba también confirmó que las cancelaciones creadas directamente en SISos tienen los valores correctos y se abren normalmente.

## Evidencia adicional

- El mismo problema se reproduce en otros endosos migrados desde SIS9 de tipo cancelación y baja de cobertura.
- Otros tipos de endoso migrados y los endosos creados en SISos funcionan correctamente.
- Las cadenas de reaseguro y coaseguro de la vista 35 no presentan errores para esta póliza.
- Las vistas y cadenas que mencionan estos campos no dependen de valores vacíos en endosos existentes; los usan principalmente al crear nuevos endosos o procesar importaciones.

## Corrección recomendada

Ejecutar `RepairChangeValues` como un administrador identificado, no como `SUPERVISOR`.

### Paso 1: validar la póliza afectada

Ejecutar la reparación únicamente para la póliza `740614` con `dryRun: false`.

Después:

1. Abrir nuevamente la vista 35.
2. Abrir el endoso 239725.
3. Confirmar que ambos funcionan correctamente.

### Paso 2: corregir todo el entorno

Si la validación es exitosa, ejecutar `RepairChangeValues` para todo el entorno con `dryRun: false`.

Luego ejecutar nuevamente el modo de prueba y confirmar que el resultado esperado sea **0 registros pendientes**.

## Valores que debe completar la reparación

- Cancelaciones migradas:
  - `byHolder = false`
  - `cancellationProrateMode = 0` — prorrateo diario
- Bajas de cobertura migradas:
  - modo `0` — `remove`

Estos valores son informativos en endosos ya ejecutados: solo los utiliza la cotización de cancelación y el endoso ejecutado no vuelve a procesarse.

## Alternativa preventiva

Si se planifican nuevas migraciones desde SIS9, se debe corregir el proceso de migración para que complete estos campos al crear cancelaciones y bajas de cobertura.

## Estado actual

- Diagnóstico completado.
- Causa identificada y reproducida en modo de solo lectura.
- Alcance medido.
- Corrección recomendada, aún no aplicada.
- No se modificaron vistas, configuraciones ni endosos.

## Estado de las solicitudes de pago migradas desde SIS9

Para las solicitudes de pago migradas, el estado de SIS9 (`statsoli`) debe ser la fuente de verdad. No se debe inferir que una solicitud está pendiente únicamente porque no tenga número de cheque. La regla correcta debe cruzar el número de solicitud SIS9, cargado en SISos en el campo `Reference`, con su `statsoli`.

La migración o la corrección de los datos debe dejar los registros de esta forma:

| `statsoli` en SIS9 | Significado | Estado que debe quedar en SISos | Resultado en la vista Control de Pago |
|---|---|---|---|
| `A` | Solicitud impresa y ya ejecutada | `EXECUTED` | No debe aparecer |
| `B` | Solicitud anulada | `CANCELLED` | No debe aparecer |
| `U` | Solicitud fusionada | `MERGED` | No deben aparecer los registros hijos |
| Código que SIS9 defina como pendiente | Solicitud aún pendiente | `APROVED` | Debe aparecer para su gestión |

En una fusión, los registros hijos con `statsoli = U` deben quedar como `MERGED` y ocultarse. Si SISos conserva o genera un único registro padre consolidado, este debe mantenerse como la representación de la fusión conforme a la regla normal de SISos; los hijos no deben quedar como solicitudes independientes.

La regla anterior debe aplicarse en los datos de la migración, no solamente mediante un filtro de la vista. Después de la carga o corrección se debe reconciliar nuevamente la vista Control de Pago y comprobar que ninguna solicitud con `statsoli = A`, `B` o `U` permanezca como `APROVED` visible y ejecutable. Solo deben quedar visibles las solicitudes cuyo estado SIS9 confirme como pendiente.

Las solicitudes sin número SIS9 (`Reference` vacío) no pueden cruzarse directamente con `statsoli`. Deben identificarse como excepciones no conciliadas y no deben clasificarse automáticamente como pendientes ejecutables hasta resolverlas mediante revisión adicional.

## Relación SIS9 entre la solicitud y el comprobante contable

SIS9 sí conserva una relación directa entre la solicitud de pago y el comprobante contable. La relación se obtiene mediante las tablas `dsolicit` y `masicon`:

```sql
SELECT TOP 10
    d.numesoli,
    m.numeames,
    m.numecomp
FROM masicon m
INNER JOIN dsolicit d
    ON d.numesoli = m.numesoli;
```

La interpretación de los campos es:

| Campo | Significado |
|---|---|
| `dsolicit.numesoli` | Número de solicitud SIS9 |
| `masicon.numeames` | Mes contable del comprobante |
| `masicon.numecomp` | Número del comprobante o voucher SIS9 |
| Relación | `dsolicit.numesoli = masicon.numesoli` |

Esta información permite identificar el asiento migrado mediante su referencia:

```text
SIS9-<numeames>-<numecomp>
```

Por lo tanto, el problema diagnosticado no es que SIS9 carezca de la relación, sino que la extracción o la migración de solicitudes no incluyó `numeames` y `numecomp`. La migración debe extraer esos campos y conservarlos como la clave de trazabilidad entre cada solicitud y su comprobante.

### Cómo debe utilizarse en la migración

Para cada solicitud relacionada con un comprobante SIS9:

1. Obtener `numesoli`, `numeames` y `numecomp` mediante la relación entre `dsolicit` y `masicon`.
2. Localizar el asiento SIS11 migrado por la referencia `SIS9-<numeames>-<numecomp>`.
3. Crear o completar el vínculo del asiento con `entity = 'ClaimPayment'` y `entityId =` el ID de la solicitud en SISos.
4. Mantener la referencia original del voucher para permitir auditoría y trazabilidad.
5. Vincular también las reversiones con el asiento original cuando SIS9 proporcione esa relación.

Si un voucher contiene varias solicitudes, no se debe asumir que existe una relación uno a uno entre voucher y solicitud. Debe conservarse la separación por solicitud utilizando el par débito/crédito que corresponde a cada una. Los importes contables totales por cuenta y fecha no deben cambiar.

Antes de aplicar la corrección se debe validar:

- solicitudes sin coincidencia en `masicon`;
- solicitudes con más de un comprobante;
- comprobantes asociados a varias solicitudes;
- duplicados de `numesoli`, `numeames` y `numecomp`;
- comprobantes de reversión y su asiento original;
- referencias SIS11 inexistentes o inconsistentes.

Esta relación contable es independiente del estado operativo `statsoli`. El vínculo `numeames`/`numecomp` identifica dónde está contabilizada la solicitud; `statsoli` determina si debe quedar `EXECUTED`, `CANCELLED`, `MERGED` o `APROVED` en SISos y si debe aparecer en la vista Control de Pago.

## Relación SIS9 para pagos que no son `ALLOCATION`

No todos los pagos migrados corresponden a una asignación de prima (`ALLOCATION`). Para los movimientos de caja que no tengan `allocationId`, la relación con el voucher SIS9 se obtiene mediante `cbmovcaj_e` y `masicon`:

```sql
SELECT TOP 10
    d.cpago,
    m.numeames,
    m.numecomp
FROM cbmovcaj_e d
INNER JOIN masicon m
    ON d.cpago = m.numecaja
WHERE m.numeames = 202512
ORDER BY d.cpago DESC;
```

La condición `m.numeames = 202512` es únicamente un ejemplo para consultar un mes; en la migración debe parametrizarse o eliminarse para procesar todo el período correspondiente.

La interpretación de la relación es:

| Campo | Significado |
|---|---|
| `cbmovcaj_e.cpago` | Identificador del pago o movimiento de caja SIS9 |
| `masicon.numecaja` | Identificador del mismo movimiento de caja en el voucher |
| `masicon.numeames` | Mes contable del voucher |
| `masicon.numecomp` | Número del comprobante o voucher SIS9 |
| Relación | `cbmovcaj_e.cpago = masicon.numecaja` |

### Regla de migración

Para pagos con `allocationId`, el asiento debe vincularse con:

```text
entity = ALLOCATION
entityId = allocationId
```

Para otros pagos que no sean de `ALLOCATION` y que se relacionen mediante `cpago`/`numecaja`, el asiento debe vincularse con:

```text
entity = TRANSFER
entityId = transferId
```

El proceso debe primero relacionar `cpago` con el `Transfer` migrado, usando la identificación SIS9 conservada en el pago, y luego usar `numeames` y `numecomp` para localizar el asiento correspondiente. No se debe forzar `ALLOCATION` cuando el pago no tenga una asignación.

La relación de solicitudes de reclamo (`dsolicit.numesoli = masicon.numesoli`) es distinta de esta relación de movimientos de caja (`cbmovcaj_e.cpago = masicon.numecaja`). Cada tipo de pago debe usar la entidad de origen que corresponda:

| Tipo de registro | Relación SIS9 | Vínculo en el asiento SISos |
|---|---|---|
| Pago con asignación de prima | `allocationId` | `ALLOCATION` + `allocationId` |
| Pago de caja sin asignación | `cpago = numecaja` | `TRANSFER` + `transferId` |
| Solicitud de pago de reclamo | `numesoli` | `ClaimPayment` + ID de solicitud |

Antes de aplicar la corrección se debe comprobar que cada `cpago` se relacione con un único `Transfer`, que el voucher exista en SISos y que no haya duplicados, pagos sin voucher o vouchers asociados a varios pagos sin una regla de separación definida.

## Instrucción para el analista y la IA

Este archivo documenta dos temas independientes generados por la migración SIS9:

- El problema de datos de cancelaciones y bajas de cobertura que afecta a la vista 35; no tratarlo como un defecto de esa vista.
- El cambio preventivo para que ciertos endosos CAR tengan cuotas independientes desde la migración.

Antes de aplicar cambios:

1. Confirmar el entorno correcto.
2. Ejecutar primero la reparación sobre la póliza 740614.
3. Verificar la vista 35 y el endoso 239725.
4. Registrar el resultado.
5. Solo después ejecutar la reparación masiva.
6. Ejecutar un nuevo `dryRun` y conservar el registro de los identificadores corregidos.

Para la migración CAR, antes de cargar datos:

1. Confirmar ramo `96`, producto `CAR`, tipo SIS9 `23` o `2` y prima propia mayor que cero.
2. Generar la marca `installmentMode = INDEPENDENT` y las cuotas con `changeId` y `numberInYear = 0`.
3. Verificar que el resto de las cuotas conserve la secuencia normal por fecha de vencimiento.
4. Validar Caja, morosidad, histórico de facturación y orden de cobranza en modo de solo lectura.
5. Registrar los identificadores y valores modificados, conservando los valores anteriores antes de una corrección manual.

