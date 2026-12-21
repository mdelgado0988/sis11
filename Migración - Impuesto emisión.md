# Migración - Impuesto emisión

El impuesto histórico se toma de `adrecibos.mimpuesto` en SIS9. El primer movimiento de cada vigencia aporta el impuesto de emisión de la póliza en SIS11. Cada endoso posterior se migra a un `Change` de esa misma vigencia y conserva el impuesto del recibo de su propio movimiento.

## Identificación del movimiento

- **Vigencia.** Agrupar los recibos por `adrecibos.cpoliza`, `fanopol` y `fmespol`. Resolver el `LifePolicy.id` mediante la vigencia SIS9, `adpoliza.cproces` → `LifePolicy.extPolicy`. Una renovación tiene su propio primer movimiento.
- **Emisión.** Usar el primer recibo de la vigencia según la regla del mapeo existente para `LifePolicy.fiscalNumber`, que toma el menor `crecibo` de los recibos válidos. Si ese recibo está vinculado a un endoso o la emisión es ambigua, dejar el caso para revisión.
- **Endoso.** Resolver el movimiento con `adendoso.cproces` y `qNumEndoso`. Ubicar su vigencia con `adendoso.cproces_poliza` y su recibo propio por `crecibo` y el mismo `cendoso`. Reutilizar el `Change` si ya se migró y aplicar `mig9.HomEndoso` para identificar el tipo de cambio.

## Emisión en SIS11

| Campo de destino | Regla de carga |
|---|---|
| `LifePolicy.fiscalNumber` | `adrecibos.crecibo` del recibo de emisión. |
| `LifePolicy.activeDate` | `adrecibos.femision` del recibo de emisión, convertido a UTC. |
| `TaxGenerated.lifePolicyId` | ID de la póliza SIS11 de esa vigencia. |
| `TaxGenerated.action` / `changeId` | `QUOTE` / `NULL`. |
| `TaxGenerated.amount` | `adrecibos.mimpuesto` del recibo de emisión, con su signo y dos decimales. Si el recibo incluye varios conceptos, usar el desglose de SIS9 para asignar el importe de cada uno. |
| `TaxGenerated.taxSchemeId` / `taxName` | Para el Impuesto de Seguros, usar el esquema `tax_inc` (ID 3 en UAT) y el nombre `Impuesto de Seguros` del catálogo de SIS11. |
| `TaxGenerated.currency`, `created`, `disabled` | Moneda homologada de la vigencia, `femision` del recibo en UTC y `0`. |

El mapeo existente carga en `LifePolicy.tax` la suma del impuesto de los recibos de la vigencia. `TaxGenerated.amount` con acción `QUOTE` conserva el impuesto del primer movimiento.

## Endosos en SIS11

| Campo de destino | Regla de carga |
|---|---|
| `Change.lifePolicyId` | ID de la póliza SIS11 de la vigencia del endoso. |
| `Change.fiscalNumber` / `executionDate` | `crecibo` y `femision` en UTC del recibo del endoso. |
| `Change.jDetail.taxCost` | `mimpuesto` del recibo del endoso. Conservar el signo de SIS9, incluido el de una devolución. |
| `Change.jDetail.oldTax`, `newTax`, `taxDif` | Impuesto acumulado de la vigencia antes y después del movimiento, y diferencia entre ambos. |
| `BillDiff.tax` / `jTaxes` | Impuesto del recibo y sus conceptos fiscales cuando el endoso tiene recibo propio, siguiendo el formato de `BillDiff` de SIS11. |
| `TaxGenerated` del endoso, cuando corresponda | Si el flujo nativo del tipo de endoso persiste el impuesto en esta tabla, generar el registro vinculado al `lifePolicyId` y al `changeId` del movimiento. Usar la acción fiscal de ese flujo, por ejemplo `ChangeCancellation` para una cancelación. Verificar la acción y el estado `disabled` con un endoso nativo del mismo tipo antes de cargar los registros históricos. |

Un endoso sin recibo propio conserva su `Change` con el acumulado anterior y posterior iguales. Los recibos sin correspondencia inequívoca con un endoso se dejan para revisión.

## Conciliación de la carga

- Por vigencia, conciliar el impuesto de emisión más el de los recibos de endoso con la suma de `adrecibos.mimpuesto` de los movimientos incluidos. Por endoso, cotejar `taxCost` y `BillDiff.tax` con el recibo de origen. Distinguir un importe cero de un dato ausente.
- Conservar la referencia a la vigencia, al `crecibo` y, cuando corresponda, a `cproces` y `qNumEndoso`. Al repetir la carga, reutilizar el movimiento y sus registros fiscales por concepto.
- Si `mimpuesto` agrupa Impuesto de Seguros, Impuesto de Auto u otros conceptos, confirmar primero el desglose disponible en SIS9. Dejar para revisión los recibos cuyo total no pueda atribuirse por concepto.
- Los reportes **NIIF17 REPORTE DE PRIMAS** y **PRIMAS NIIF17 VERSION2** leen el impuesto de emisión de `TaxGenerated` con acción `QUOTE`. Sus consultas actuales prorratean ese valor en los movimientos. Para mostrar el importe real migrado de cada endoso, la consulta deberá leer el impuesto de ese `Change`. El 2 % solicitado en los reportes es un cálculo sobre la prima y queda fuera de la carga del impuesto histórico.

