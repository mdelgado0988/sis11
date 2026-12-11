# Mapeo de Órdenes de Compra SIS9 a SIS11

## 1. Objetivo y alcance

Documentar, a nivel de base de datos, la migración de las órdenes de compra/reparación de SIS9 a SIS11.

La vista `InformaciónResumenDelReclamo` se toma como referencia funcional para identificar las órdenes, el reclamo, la cobertura, el proveedor, las líneas, el impuesto, los estados y los movimientos posteriores. Este documento se limita a datos, relaciones y reglas de migración.

El mapeo debe conservar el historial y las reglas que actualmente se aplican a las órdenes.

## 2. Modelo funcional actual

Una orden contiene:

- Un reclamo y una cobertura con reserva disponible.
- Un proveedor o taller.
- Una o más líneas de artículos, repuestos, servicios o ajustes.
- Cantidad, precio cotizado y total por línea.
- Subtotal, ITBMS, total y monto cubierto por la aseguradora.
- Datos de entrega, referencia del asegurado y factura del proveedor.
- Estado, fechas, usuario creador y usuario que confirma.
- Movimientos de liquidación, pago, cancelación o cancelación de saldo.

Una orden no debe eliminarse físicamente cuando tenga liquidaciones o pagos relacionados.

## 3. Catálogo de partes y categorías

El catálogo de partes es una fuente independiente de las órdenes. Debe migrarse antes del detalle para que cada línea pueda conservar su artículo, descripción y categoría.

### 3.1 Catálogo de partes

| Dato funcional | SIS9 | SIS11 | Regla de migración |
|---|---|---|---|
| Código de parte/artículo | `MPARTES.nlinea` | `Cpt.code` | Conservar el código SIS9 en la tabla de equivalencias. Reutilizar el código en SIS11 cuando no exista conflicto. |
| Descripción | `MPARTES.descripcion` | `Cpt.description` | Migrar la descripción vigente. Si la descripción histórica de una línea difiere, conservar ambas: catálogo actual y descripción usada en la orden. |
| Categoría/tipo de línea | `MPARTES.tipolinea` | `Cpt.parent` → categoría SIS11 | Mapear el código de categoría, no solo el texto descriptivo. |
| Nivel del artículo | Implícito en `MPARTES` | Artículo hijo de una categoría | El artículo debe quedar asociado a una categoría válida y seleccionable. |
| Estado del artículo | No identificado como estado propio | Estado vigente del catálogo SIS11 | No eliminar artículos usados por órdenes históricas; marcarlos como inactivos si ya no están vigentes. |

### 3.2 Catálogo de categorías

En SIS9, la descripción de `MPARTES.tipolinea` se obtiene de `MACODIGOS` mediante registros cuyo identificador funcional es `TIPOLINEA` y cuyo estado es vigente (`V`).

| Dato funcional | SIS9 | SIS11 | Regla de migración |
|---|---|---|---|
| Código de categoría | `MACODIGOS.ccodigo` | `Cpt.code` del nivel categoría | Conservar equivalencia de códigos y evitar crear categorías duplicadas. |
| Descripción de categoría | `MACODIGOS.xdescripcion_l` | `Cpt.description` | Migrar la descripción vigente; conservar la descripción histórica si cambió. |
| Identificador del catálogo | `MACODIGOS.xsinonimo = 'TIPOLINEA'` | Catálogo de categorías de artículos/servicios | Solo incluir categorías pertenecientes al catálogo de partes. |
| Vigencia | `MACODIGOS.iestado = 'V'` | Estado vigente/inactivo del catálogo SIS11 | Las categorías históricas usadas por órdenes deben permanecer consultables aunque ya no admitan nuevas líneas. |

### 3.3 Relación con el detalle

```text
MPARTES.nlinea       -> DOCOMPRA.nlinea -> RepairOrder.jLines[].cptCode
MPARTES.descripcion  -> DOCOMPRA       -> RepairOrder.jLines[].description
MPARTES.tipolinea    -> MACODIGOS.ccodigo -> RepairOrder.jLines[].categoryCode
```

Condiciones:

- Una línea migrada debe conservar el código de parte, la descripción original, la categoría y los importes de la orden.
- Si una parte SIS9 no tiene equivalente en SIS11, debe crearse como artículo histórico o registrarse en excepciones; no se debe sustituir silenciosamente por otra parte.
- El artículo fiscal `ITBMS` se maneja aparte según la sección de impuestos y no debe confundirse con una parte ordinaria.

## 4. Mapeo del maestro de la orden

| Dato funcional | SIS9 | SIS11 | Regla de migración |
|---|---|---|---|
| Identificador de orden | `MOCOMPRA.oc` | `RepairOrder.id` | Conservar una tabla de equivalencias SIS9/SIS11. El número visible puede formarse como `RO-` más el identificador SIS11. |
| Reclamo | `MOCOMPRA.NSiniestro` | `RepairOrder.claimId` → `Claim.id` | Relacionar mediante la equivalencia del reclamo migrado; no usar el texto visible como llave. |
| Póliza | Relación del siniestro | `Claim.lifePolicyId` → `LifePolicy.id` | Validar que la póliza del reclamo sea la misma póliza de origen. |
| Cobertura | `MOCOMPRA.ccobertura` | `RepairOrder.coverageId` | Migrar a la cobertura equivalente de SIS11. Es obligatoria para validar la reserva disponible. |
| Objeto afectado | `MOCOMPRA.ccerti` y relación del ajuste | `Claim.jCustomForms` → sección `ObjetosAfectados` | Mantener la relación con la cobertura de la orden y conservar los datos del objeto afectado en el reclamo. |
| Ajuste | `MOCOMPRA.Najuste` | Relación del reclamo y/o la cobertura | Conservar la referencia histórica; si SIS11 no tiene una llave equivalente, usar una tabla de equivalencias. |
| Proveedor/taller | `MOCOMPRA.CdgoTaller` → `MAENTES.cci_rif` | `RepairOrder.providerCode` → proveedor/contacto | Migrar la relación al proveedor SIS11. Conservar código, nombre, identificación y datos de contacto del proveedor. |
| Moneda | `MOCOMPRA.Monedacot` | Moneda de la orden/documento | Convertir el código a la moneda SIS11 y conservar el valor original cuando no exista equivalencia. |
| Subtotal | `MOCOMPRA.Subtotal` | `RepairOrder.total` + suma de líneas no fiscales | Validar contra el detalle migrado; no tomar el total del maestro sin conciliación. |
| ITBMS | `MOCOMPRA.porcigv` y `MOCOMPRA.Igv` | Línea fiscal identificable en `RepairOrder.jLines` | Ver la sección 6. El porcentaje y el importe de SIS9 deben conservarse y conciliarse. |
| Total | `MOCOMPRA.Total` | `RepairOrder.total` | Debe ser igual a subtotal + ITBMS + ajustes. Permitir valores negativos solo cuando correspondan a una nota de crédito histórica. |
| Deducible | `MOCOMPRA.Deducible` | Dato del reclamo/liquidación o campo equivalente de settlement | No sustituirlo por cero sin validar el origen. Conservar el importe que afecte el pago de la aseguradora. |
| Pago de aseguradora | `MOCOMPRA.Importe` | Total de la orden menos deducible | Migrar como importe calculado y validar contra el valor histórico. |
| Lugar de entrega | `MOCOMPRA.xretira` | `RepairOrder.notes` → `entregarEn` | Conservar el texto original. Si está vacío, el valor funcional por defecto es proveedor + número de reclamo. |
| A nombre de | No separado en SIS9; puede estar en observaciones | `RepairOrder.notes` → `aNombreDe` | Migrar desde el texto disponible; vacío significa usar el proveedor como valor automático. |
| Factura del proveedor | Relación o dato posterior al pago, si existe | `RepairOrder.notes` → `factura` | Conservar el número de factura sin mezclarlo con la nota libre. |
| Observaciones | `MOCOMPRA.Totallet` y/o observaciones relacionadas | `RepairOrder.notes` → `notas` | No perder referencias de nota de crédito, anulación u observaciones. |
| Fecha de creación | `MOCOMPRA.fingreso` / `fsolicitud` | `RepairOrder.created` | Conservar la fecha de negocio y la fecha/hora original cuando estén disponibles. |
| Fecha de entrega | `MOCOMPRA.fentrega` | Fecha de liquidación o dato equivalente | No completar automáticamente si SIS9 la tenía nula. |
| Fecha de pago | `MOCOMPRA.fpagada` | Liquidación/pago relacionado | Migrar desde el movimiento financiero, no solo desde el maestro. |
| Estado | `MOCOMPRA.estado` | `RepairOrder.status` | Aplicar la equivalencia de estados de la sección 8. |

## 5. Mapeo del detalle de la orden

| Dato funcional | SIS9 | SIS11 | Regla de migración |
|---|---|---|---|
| Orden | `DOCOMPRA.oc` | `RepairOrder.id` | Usar la equivalencia de órdenes. |
| Siniestro | `DOCOMPRA.NSiniestro` | `RepairOrder.claimId` | Debe coincidir con el reclamo del maestro. |
| Ajuste | `DOCOMPRA.Najuste` | Referencia del reclamo/cobertura | Conservar la relación original. |
| Artículo o parte | `DOCOMPRA.Nlinea` → `MPARTES.nlinea` | `RepairOrder.jLines[].cptCode` | Relacionar con el catálogo SIS11 de artículos/servicios. Conservar el código SIS9 y la descripción original si no hay equivalencia. |
| Categoría | `MPARTES.tipolinea` / `MACODIGOS` | `RepairOrder.jLines[].categoryCode` | Mapear las categorías vigentes. No inferir una categoría solo por la descripción cuando exista catálogo. |
| Descripción | `MPARTES.descripcion` | `RepairOrder.jLines[].description` | Conservar la descripción histórica y la del catálogo cuando sean distintas. |
| Cantidad | `DOCOMPRA.cantidad` | `RepairOrder.jLines[].qty` | Mantener decimales y signo según el registro original. |
| Precio inicial | `DOCOMPRA.cotizaini` | `RepairOrder.jLines[].publicPrice` o referencia de precio | Conservarlo como precio histórico de referencia cuando exista. |
| Descuento | `DOCOMPRA.mdescuento` | Diferencia de precios de la línea o dato de ajuste | No eliminarlo: debe quedar conciliado con el total de la línea. |
| Precio cotizado | `DOCOMPRA.cotizac` | `RepairOrder.jLines[].quotedPrice` | Es el precio usado para calcular la línea y debe conservarse con dos decimales. |
| Total de línea | Calculado en SIS9 | `RepairOrder.jLines[].total` | `cantidad × precio cotizado`, redondeado a dos decimales, salvo ajustes documentados. |
| Precio acordado | No siempre existe separado | `RepairOrder.jLines[].agreedPrice` | Poblar solo si SIS9 tiene un valor equivalente; no inventarlo. |
| Línea atendida | `DOCOMPRA.atendida` | Estado de liquidación de la orden/línea | Mantener la condición de atendida mediante la relación con movimientos posteriores. |

## 6. Tratamiento del ITBMS

El ITBMS es una condición funcional obligatoria del mapeo:

1. En SIS9 puede estar guardado en el maestro (`porcigv`, `Igv`) y no como una línea de `DOCOMPRA`.
2. En SIS11 se registra como una línea identificable dentro de `RepairOrder.jLines`, con código `ITBMS`, categoría de impuestos, porcentaje, base imponible e importe.
3. La línea de ITBMS no debe tratarse como un artículo o repuesto ordinario ni duplicarse en el subtotal de artículos.
4. La migración debe crear la línea fiscal cuando SIS9 tenga impuesto mayor que cero, aunque no exista una línea equivalente en el detalle legacy.
5. La base imponible debe ser el subtotal de las líneas no fiscales más los ajustes que, según la orden histórica, afecten el cálculo del impuesto.
6. El total migrado debe cumplir: `total = subtotal no fiscal + ITBMS + ajustes`.
7. Si la tasa histórica no coincide con la tasa configurada en SIS11, se conserva la tasa e importe históricos y el registro queda marcado para revisión; no se debe recalcular silenciosamente.
8. Un ITBMS con importe cero no debe crear una línea fiscal con valor cero, salvo que se requiera conservar explícitamente la selección histórica.

### Condición de preservación del ITBMS

Los datos relacionados con el ITBMS deben respetarse durante toda la migración a SIS11. Esto incluye, cuando existan, la tasa, la base imponible, el importe, el indicador de aplicación y la relación con el total de la orden. No se permite reemplazar el valor histórico únicamente porque SIS11 tenga una tasa vigente diferente. Cualquier diferencia debe quedar registrada como excepción para revisión.

## 7. Datos de entrega y factura

SIS11 concentra en `RepairOrder.notes` los datos que en SIS9 pueden estar repartidos entre campos del maestro, observaciones y procesos posteriores. La migración debe conservarlos como datos separados dentro de esa estructura:

```text
{
  "aNombreDe": "...",
  "entregarEn": "...",
  "factura": "...",
  "notas": "..."
}
```

Reglas:

- Un valor vacío significa que se usa el valor automático, no que se pierde la información del proveedor.
- La factura debe conservarse separada de la nota libre.
- Las referencias a notas de crédito, órdenes relacionadas y anulaciones deben permanecer en `notas`.
- Los textos deben conservarse sin saltos de línea ni caracteres de control y con un máximo de 250 caracteres por dato de entrega.

### Condición de preservación de los datos de entrega

Los datos de la orden de entrega deben migrarse a SIS11 sin perder ni mezclar sus elementos. Se deben respetar `aNombreDe`, `entregarEn`, `factura` y `notas`, conservando el valor digitado originalmente. Los valores automáticos de proveedor y reclamo solo deben utilizarse cuando el dato de origen esté realmente vacío; no deben sobrescribir información histórica.

## 8. Estados y transiciones

| SIS9 | SIS11 | Condición |
|---|---|---|
| `PE` | `DRAFT` | Orden creada o editable, aún no confirmada. |
| `PE` confirmada / procesable | `ACTIVE` | Orden autorizada y con importe aprobado. |
| `PA` | `LIQUIDATED` | Orden liquidada total o financieramente procesada. |
| `AN` | `CANCELLED` | Orden anulada o cerrada sin continuar. Conservar motivo y fecha. |
| Nota de crédito | `CANCELLED` o estado histórico equivalente | No asumir que toda orden negativa es anulada; conservar su relación con la orden original. |

La migración debe conservar las fechas de cambio de estado, el motivo de cierre/anulación y la relación entre una orden cancelada y la orden de reemplazo, cuando exista.

## 9. Liquidaciones, pagos y gastos

| SIS9 | SIS11 | Regla |
|---|---|---|
| Pago asociado a `NSiniestro` + `oc` | Liquidación/pago de `RepairOrder` | Relacionar por la equivalencia de reclamo y orden, no solo por el importe. |
| Gasto asociado a `NSiniestro` + `oc` | Movimiento de gasto del reclamo | Conservar monto, fecha, proveedor, factura y estado. |
| `atendida` del detalle | Estado de la liquidación | Reconstruir desde los movimientos confirmados cuando sea posible. |
| Deducible aplicado | Liquidación del reclamo | Validar que no se duplique entre la orden y el pago. |

No debe migrarse una orden como liquidada si sus movimientos relacionados no están confirmados. Los pagos y gastos deben quedar trazables al reclamo, la orden y la cobertura.

## 10. Reglas que deben quedar como condiciones de la migración

- Una orden requiere reclamo, cobertura, proveedor y al menos una línea válida.
- La cobertura debe corresponder al reclamo y conservar la reserva utilizada.
- No se deben crear órdenes duplicadas para el mismo reclamo, cobertura, proveedor y conjunto de artículos cuando representen la misma solicitud histórica.
- Una orden cancelada no se elimina; si tiene reemplazo, se conserva la relación entre ambas.
- Las líneas con precio cotizado negativo se consideran ajustes y no artículos ordinarios. Deben conservar posición, cantidad, precio y efecto sobre el total.
- El total de la orden debe conciliar con el detalle, el ITBMS, los ajustes y el deducible.
- Las notas de crédito deben conservar signo, referencia de la orden original y texto explicativo.
- Los datos de entrega (`aNombreDe`, `entregarEn`, `factura` y `notas`) y los datos del ITBMS deben preservarse como información migrada, no reconstruirse únicamente desde valores actuales de catálogos o configuraciones.
- Los proveedores, artículos, categorías, reclamos, pólizas y coberturas deben tener equivalencias antes de cargar las órdenes.
- Las órdenes con referencias faltantes no deben descartarse: deben cargarse a una bandeja de excepciones con el motivo.
- La migración debe ser repetible sin duplicar órdenes ni líneas ya cargadas.

## 11. Orden recomendada de carga

1. Proveedores y contactos.
2. Catálogo de categorías y artículos/servicios.
3. Pólizas, reclamos, coberturas, reservas y objetos afectados.
4. Maestro de órdenes.
5. Líneas de órdenes, incluyendo las líneas fiscales de ITBMS y los ajustes.
6. Datos de entrega, factura y observaciones.
7. Liquidaciones, pagos y gastos.
8. Relaciones de reemplazo, notas de crédito y equivalencias históricas.

## 12. Controles de conciliación

Por cada orden migrada se debe comprobar:

- Existe un reclamo, cobertura y proveedor válidos.
- La cantidad de líneas SIS11 coincide con las líneas SIS9 más las líneas fiscales generadas y los ajustes reconstruidos.
- El subtotal coincide con la suma de líneas no fiscales.
- El ITBMS coincide en tasa, base e importe.
- Los datos de entrega y factura coinciden con el origen y permanecen separados dentro de la información de la orden.
- El total SIS11 coincide con el total histórico, con una tolerancia máxima de 0.01 por redondeo.
- El deducible y el importe a cargo de la aseguradora coinciden.
- El estado, las fechas, las notas, la factura y las relaciones financieras fueron migrados.
- Las órdenes canceladas, notas de crédito y órdenes reemplazadas conservan su trazabilidad.

## 13. Pendientes de validación

- Confirmar la equivalencia final de códigos de moneda, estados, proveedores, categorías y artículos.
- Confirmar la tasa histórica de ITBMS por orden y el tratamiento de tasas distintas a la vigente en SIS11.
- Confirmar si el deducible debe vivir en la liquidación, en el reclamo o en ambos con una única fuente de cálculo.
- Confirmar el modelo definitivo de gastos y pagos relacionado con `RepairOrder`.
- Confirmar las reglas de numeración visible de la orden y la tabla de equivalencias que conservará los identificadores SIS9.
