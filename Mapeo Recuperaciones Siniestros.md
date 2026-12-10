# Mapeo de Recuperaciones de Siniestros

## Objetivo

Definir la migración de las recuperaciones de SIS9 a SIS11 únicamente a nivel de base de datos, con sus relaciones, catálogos, reglas de transformación y controles de trazabilidad.

## Modelo principal SIS11

La recuperación se almacena en `Salvage`.

| Información | Tabla y campo SIS11 |
| --- | --- |
| Siniestro | `Salvage.claimId` → `Claim.id` |
| Cobertura | `Salvage.coverageId` → `LifeCoverage.id` |
| Concepto | `Salvage.type` → `SalvageType.id` |
| Pagador | `Salvage.buyerId` → `Contact.id` |
| Fecha | `Salvage.start` |
| Moneda | `Salvage.currency` |
| Monto bruto | `Salvage.income` |
| Gastos | `Salvage.expenses` |
| Ingreso neto | `Salvage.netIncome` |
| Estado | `Salvage.entityState` |
| Proceso relacionado | `Salvage.processId` |

## Mapeo de campos de captura

| Campo SIS9 | Campo SIS11 o tratamiento | Catálogo / relación |
| --- | --- | --- |
| **T. Solicitud – Cobro / Devolución** (`DRecuperaciones.ifuente`: `C` o `D`) | No tiene campo equivalente en `Salvage`. Debe conservarse en una tabla de control de migración. Los cobros y devoluciones se registran en los movimientos financieros de SIS11, relacionados con la recuperación cuando sea posible. | `Transfer`, `IncomeExpense` y tabla de control SIS9 → SIS11. |
| **Fecha** (`DRecuperaciones.Fecha`) | `Salvage.start`. | Conservar el día calendario del origen. |
| **Cobertura** (`DRecuperaciones.ccobertura`) | `Salvage.coverageId`. | Buscar por `LifeCoverage.code` dentro de la póliza del `Claim` y guardar `LifeCoverage.id`. |
| **Concepto** (`DRecuperaciones.tiporecup`) | `Salvage.type`. | Equivalencia SIS9 → `SalvageType.id`; descripción en `SalvageType.name`. |
| **Pagador** (`DRecuperaciones.quien`) | `Salvage.buyerId`. | Convertir `MAENTES.cci_rif` al `Contact.id` SIS11. Usar identificación, `migrationCode`, `nationalId`, `nif` o `cnp`, según la llave disponible. |
| **Asegurado / Pagador / Otros** | Guardar el contacto correspondiente en `Salvage.buyerId`. El tipo de tercero no tiene una columna nativa en `Salvage`. | Asegurado: contacto relacionado con `Claim`; pagador: contacto relacionado con `LifePolicy`; otros: contacto de `Contact`. Los valores SIS9 provienen de `msiniestros.numecedu_ase` y `msiniestros.numecedu`. |
| **Monto** (`DRecuperaciones.Recuperacion`) | `Salvage.income`. | Migrar como monto bruto y conservar `Salvage.currency`. |
| **Gastos**, si existen en SIS9 | `Salvage.expenses`. | Si no existe, usar cero. |
| **Ingreso neto** | `Salvage.netIncome = income - expenses`. | Redondear a dos decimales. |
| **Comentarios** (`DRecuperaciones.Comentario`) | No hay una columna de comentarios en la estructura base de `Salvage`. | Guardar en una tabla de extensión/control relacionada con `Salvage.id`, o en el campo JSON aprobado por el diseño de datos SIS11. No descartar el valor. |

## Mapeo del resumen

| Campo SIS9 | Campo SIS11 o tratamiento | Regla |
| --- | --- | --- |
| **Código** (`IDRecuperacion`) | `Salvage.id`. | Mantener una tabla de correspondencia entre el ID SIS9 y el ID SIS11 generado. |
| **Fecha** (`Fecha`) | `Salvage.start`. | Mantener la fecha original. |
| **Descripción** (`MAUTOCAJA_NET.Descripcion`) | `SalvageType.name`. | Relación por `Salvage.type = SalvageType.id`. |
| **Monto** (`Recuperacion`) | `Salvage.income`. | Monto bruto de la recuperación. |
| **Cobrado** (`mcaja`) | No se almacena como valor fijo en `Salvage`. | Calcular desde los movimientos de caja SIS11 asociados a la recuperación. |
| **Cobertura** (`ccobertura`) | `Salvage.coverageId` → `LifeCoverage.id`. | Código desde `LifeCoverage.code`; descripción desde `LifeCoverage.name`. |
| **Comentario** (`Comentario`) | Tabla de extensión/control o campo JSON aprobado. | Relacionar por `Salvage.id`. |
| **Pagador** (`quien`) | `Salvage.buyerId` → `Contact.id`. | Nombre e identificación desde `Contact`. |
| **Cobrado por Caja** (`StatMayor`) | No tiene equivalente directo como columna. | Derivar de los movimientos financieros y guardar el valor SIS9 en la tabla de control. |
| **Tipo** (`ifuente`) | No tiene equivalente directo en `Salvage`. | `C` y `D` deben conservarse en la tabla de control; no convertirlos en `Salvage.type`. |
| **Estatus** (`cerror`) | No es equivalente directo de `Salvage.entityState`. | Conservar `cerror` en la tabla de control. Mapear a `entityState` sólo si existe una regla funcional aprobada. |
| **Est. Solicitud** (`iestadosol`) | `Salvage.processId` puede relacionarse con el proceso SIS11. | No asumir que el valor SIS9 y el estado SIS11 son iguales; conservar el valor original. |
| **No. Solicitud** (`csolicitud`) | No tiene columna directa en `Salvage`. | Relacionar con el proceso SIS11 sólo si existe correspondencia; guardar siempre el número SIS9 en la tabla de control. |
| **Tipo de registro** (`cRec`: manual o automático) | No tiene columna directa en `Salvage`. | Conservarlo en la tabla de control. `Transaction.manual` sólo debe usarse para transacciones financieras cuando exista una correspondencia comprobada. |

## Catálogos y relaciones

### Coberturas

1. Relacionar el siniestro SIS9 con `Claim.id` SIS11.
2. Buscar la cobertura SIS11 correspondiente en `LifeCoverage`.
3. Usar `LifeCoverage.code` como llave funcional contra `ccobertura`.
4. Guardar `LifeCoverage.id` en `Salvage.coverageId`.
5. Si no existe coincidencia, enviar el registro a errores de migración.

### Conceptos

1. Crear una tabla de equivalencias entre `DRecuperaciones.tiporecup` y `SalvageType.id`.
2. Validar que cada concepto SIS9 tenga un `SalvageType.id` válido.
3. Usar `SalvageType.name` para conservar la descripción funcional.

### Pagadores y contactos

1. Resolver `DRecuperaciones.quien` contra `MAENTES.cci_rif`.
2. Buscar el contacto equivalente en `Contact`.
3. Guardar el `Contact.id` en `Salvage.buyerId`.
4. Determinar el tipo de tercero con los datos de `numecedu_ase` y `numecedu`.
5. Si el contacto no se puede resolver de forma segura, no asignar un contacto aproximado; registrar el caso para revisión.

### Monedas

Validar que `Salvage.currency` corresponda a una moneda válida de SIS11 y normalizar el código a tres letras mayúsculas, por ejemplo `USD`.

## Cobros, devoluciones y saldos

El valor cobrado no debe cargarse manualmente como parte del registro de `Salvage`. Debe obtenerse de los movimientos financieros relacionados con la recuperación.

Regla general:

```text
pendiente = Salvage.netIncome - total_cobrado
```

- Un cobro suma al total cobrado.
- Una devolución o reversa resta al total cobrado.
- Un cobro parcial deja saldo pendiente.
- Los movimientos en otra moneda deben quedar identificados y no sumarse sin conversión autorizada.

## Datos SIS9 sin equivalente directo

Los siguientes campos no tienen una columna nativa equivalente en `Salvage` y deben conservarse en una tabla de control de migración, por ejemplo `MigracionRecuperacionSIS9`:

| Campo de control recomendado | Valor SIS9 |
| --- | --- |
| `salvageIdSIS11` | ID generado en SIS11 |
| `idRecuperacionSIS9` | `IDRecuperacion` |
| `tipoSolicitudSIS9` | `ifuente` |
| `errorSIS9` | `cerror` |
| `estadoSolicitudSIS9` | `iestadosol` |
| `numeroSolicitudSIS9` | `csolicitud` |
| `tipoRegistroSIS9` | `cRec` |
| `cobradoCajaSIS9` | `StatMayor` / `mcaja` |
| `comentarioSIS9` | `Comentario` |
| `tipoPagadorSIS9` | Asegurado / Pagador / Otros |
| `fechaMigracion` | Fecha de ejecución de la migración |
| `estadoMigracion` | Migrado, pendiente o error |
| `detalleError` | Motivo del error, si aplica |

Esta tabla permite mantener la trazabilidad sin forzar valores SIS9 en columnas SIS11 que tienen otro significado.

## Proceso recomendado

1. Crear las tablas de equivalencia de siniestros, coberturas, conceptos y contactos.
2. Resolver cada recuperación SIS9 contra un `Claim.id` SIS11 válido.
3. Resolver `ccobertura` contra `LifeCoverage.id`.
4. Resolver `tiporecup` contra `SalvageType.id`.
5. Resolver `quien` contra `Contact.id`.
6. Insertar `Salvage` con `claimId`, `coverageId`, `type`, `buyerId`, `start`, `currency`, `income`, `expenses` y `netIncome`.
7. Migrar los movimientos de cobro, devolución o reversa con su relación a la recuperación.
8. Insertar los campos sin equivalente directo en `MigracionRecuperacionSIS9`.
9. Marcar como error cualquier recuperación sin siniestro, cobertura, concepto o pagador resoluble.

## Validaciones

- Cada `Salvage.claimId` existe en `Claim`.
- Cada `Salvage.coverageId` existe en `LifeCoverage` y pertenece a la póliza del siniestro.
- Cada `Salvage.type` existe en `SalvageType`.
- Cada `Salvage.buyerId`, cuando aplique, existe en `Contact`.
- `netIncome = income - expenses`.
- La moneda es válida y consistente con los movimientos financieros.
- La suma de cobros, devoluciones y reversas coincide con el saldo esperado.
- Todos los registros SIS9 tienen correspondencia SIS11 o un motivo documentado de error.
- Los comentarios, tipo de pagador y campos históricos no se pierden.

## Tablas SIS11 involucradas

- `Claim`
- `LifePolicy`
- `LifeCoverage`
- `Contact`
- `SalvageType`
- `Salvage`
- `IncomeExpense`
- `Transfer`
- `Transaction`, sólo cuando se requiera trazabilidad contable comprobada
