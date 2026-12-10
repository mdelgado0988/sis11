# Mapeo Reaseguro Siniestro

## Objetivo

Documentar cómo migrar el reaseguro aplicado a los movimientos de siniestros desde SIS9 hacia SIS11.

La migración debe conservar los importes calculados en SIS9 y guardarlos en las entidades de reaseguro de movimientos que ya existen en SIS11.

No se debe recalcular el histórico usando únicamente la configuración vigente de SIS11.

## Vista SIS11 que consulta el reaseguro

La vista es:

```text
InformaciónResumenDelReclamo
```

Cuando el analista selecciona **Ver Reaseguro**, SIS11 consulta:

```text
RepoLossCession
```

con el filtro:

```text
lifeCoveragePayoutId = id del movimiento
```

La vista recibe:

```text
LossCession
LossCessionPart
```

## Entidades SIS11

### LossCession

Representa el reaseguro aplicado a una línea de un movimiento.

Campos principales:

```text
contractId
cessionId
lifeCoveragePayoutId
reserve
retainedReserve
cededReserve
loss
retainedLoss
cededLoss
claimOccurrence
currency
reinstatementPremium
exGratia
```

### LossCessionPart

Representa la participación de cada reasegurador en una línea.

Campos principales:

```text
lossCessionId
contactId
name
lineId
split
loss
paid
brokerId
currency
```

## Clave principal de migración

El movimiento SIS9 debe localizarse primero en `LifeCoveragePayout`.

| SIS9 | SIS11 |
|---|---|
| `DReservasrea.IDReserva` | `LifeCoveragePayout.id` |
| `DPagosSinrea.IDPago` | `LifeCoveragePayout.id` |
| `DGastoSinrea.IDGasto` | `LifeCoveragePayout.id` |
| `csinies` | `LifeCoveragePayout.claimId` |

La clave lógica del reaseguro SIS11 es:

```text
lifeCoveragePayoutId + contractId + lineId
```

No se debe relacionar el reaseguro solamente por el número de siniestro.

## Tipo de movimiento

SIS11 utiliza `LifeCoveragePayout.reserveType`:

| Valor | Significado |
|---|---|
| `IN` | Reserva o pago indemnizable |
| `EX` | Gasto |

El tipo se debe conservar al migrar el movimiento base a `LifeCoveragePayout`.

## Mapeo de reservas

Fuente SIS9:

```text
DReservasrea
DReservas
```

Mapeo a `LossCession`:

```text
reserve         = DReservasrea.msumabruta
retainedReserve = msret + msret1 + msretadic + msretPR
cededReserve    = reserve - retainedReserve
loss            = 0
retainedLoss    = 0
cededLoss       = 0
```

El monto bruto debe coincidir con:

```text
DReservas.Reserva
```

## Mapeo de pagos

Fuente SIS9:

```text
DPagosSinrea
DPagosSin
```

Mapeo a `LossCession`:

```text
reserve         = 0
retainedReserve = 0
cededReserve    = 0
loss            = DPagosSinrea.msumabruta
retainedLoss    = msret + msret1 + msretadic + msretPR
cededLoss       = loss - retainedLoss
```

El monto bruto debe coincidir con el pago original de `DPagosSin`.

## Mapeo de gastos

Fuente SIS9:

```text
DGastoSinrea
DGastoSin
```

En SIS11 el gasto corresponde a un `LifeCoveragePayout` con:

```text
reserveType = 'EX'
```

Mapeo a `LossCession`:

```text
reserve         = 0
retainedReserve = 0
cededReserve    = 0
loss            = DGastoSinrea.msumabruta
retainedLoss    = msret + msret1 + msretadic + msretPR
cededLoss       = loss - retainedLoss
```

El monto bruto debe coincidir con el gasto original de `DGastoSin`.

## Retención y cesión

La regla SIS9 que debe conservarse es:

```text
retención = msret + msret1 + msretadic + msretPR
cesión    = msumabruta - retención
```

Para reservas se utilizan los campos `*Reserve`.

Para pagos y gastos se utilizan los campos `*Loss`.

Los importes deben conservar el signo del movimiento. Una disminución o reversión debe migrarse con sus valores negativos cuando así exista en SIS9.

## Contrato de reaseguro

`ccontrea` no se copia directamente en `LossCession.contractId`.

Primero se convierte al código de contrato SIS11:

| `ccontrea` SIS9 | `Contract.code` SIS11 |
|---:|---|
| 1 | `CP1` |
| 2 | `CPCAR` |
| 3 | `CPMQ` |
| 4 | `CPF` |
| 5 | `CPF` |
| 6 | `RET` |
| 7 | `CPAP` |
| 8 | `RDFAC` |
| 9 | `RDFAC` |
| 10 | `CPAP` |
| 11 | `CPEXCV` |
| 12 | `CPEXCV` |

Después se busca el identificador interno:

```text
ccontrea
  → Contract.code
  → Contract.id
  → LossCession.contractId
```

Los contratos SIS9 4 y 5 usan el código SIS11 `CPF`, pero deben conservar sus respectivas vigencias y configuraciones.

## Línea de reaseguro

`cramorea` representa la línea o ramo de reaseguro.

Debe mapearse a:

```text
LossCession.lineId
LossCessionPart.lineId
```

No se debe utilizar `cramorea` como `contractId` ni como `contactId`.

La línea debe relacionarse con la cesión de póliza SIS11:

```text
Cession.lifePolicyId
Cession.coverageId
Cession.contractId
Cession.lineId
Cession.start / Cession.end
```

El `cessionId` que se guarde debe corresponder a la cesión vigente para la fecha del siniestro, preferiblemente con `overwritten = 0`.

## Póliza, cobertura y siniestro

Estos datos se obtienen desde las relaciones SIS11:

```text
LossCession.lifeCoveragePayoutId
  → LifeCoveragePayout.claimId
  → Claim

LossCession.lifeCoveragePayoutId
  → LifeCoveragePayout.lifePolicyId
  → LifePolicy

LossCession.lifeCoveragePayoutId
  → LifeCoveragePayout.lifeCoverageId
  → LifeCoverage
```

Por esta razón, `cpoliza`, `fanopol`, `fmespol` y `crecibo` de SIS9 funcionan principalmente como datos de validación y búsqueda. No deben duplicarse innecesariamente en `LossCession`.

La fecha de ocurrencia se guarda en:

```text
LossCession.claimOccurrence = Claim.occurrence
```

La moneda se guarda en:

```text
LossCession.currency
LossCessionPart.currency
```

## Participantes del reaseguro

Los participantes SIS11 se guardan en `LossCessionPart`.

La fuente preferida es la participación vigente de la póliza:

```text
CessionPart
```

También puede utilizarse `Participant` cuando la lógica SIS11 lo requiera.

Mapeo:

```text
CessionPart.contactId → LossCessionPart.contactId
CessionPart.split     → LossCessionPart.split
CessionPart.lineId    → LossCessionPart.lineId
```

El importe cedido por participante se calcula así:

```text
LossCessionPart.loss = LossCession.cededLoss × split / 100
```

El porcentaje de participantes debe sumar 100% para cada línea cedida.

No se debe copiar `cramorea` como `contactId`. `cramorea` es una línea/ramo, no necesariamente el código del reasegurador.

Si SIS9 tiene una tabla histórica de aceptantes, debe utilizarse para resolver:

```text
código legacy del aceptante → Contact.id SIS11
```

Si no existe esa información, la migración debe reportar el caso para homologación; no debe inventar un participante.

## Componentes detallados de SIS9

`LossCession` no tiene una columna independiente para cada componente SIS9, por ejemplo:

```text
mscp1
mscp2
msret1
ms1e
ms2e
ms3e
ms4e
msfo
msforet
msfp
msPR
msretPR
mscesPR
```

Estos campos deben utilizarse para calcular y validar los totales retenidos y cedidos. La línea funcional se conserva en `lineId` y el detalle de aceptantes en `LossCessionPart`.

No se debe eliminar esa información antes de calcular los totales.

## Secuencia de migración

Para cada fila de reaseguro SIS9:

1. Identificar si es reserva, pago o gasto.
2. Encontrar el `LifeCoveragePayout` equivalente.
3. Validar que el `claimId`, póliza y cobertura correspondan.
4. Convertir `ccontrea` al `Contract.id` SIS11.
5. Convertir `cramorea` a `lineId`.
6. Encontrar el `Cession.id` correspondiente a póliza, cobertura, contrato, línea y vigencia.
7. Calcular retención y cesión usando los importes SIS9.
8. Crear o validar una fila de `LossCession`.
9. Crear las filas de `LossCessionPart` para los participantes.
10. Validar los totales y la suma de porcentajes.

## Clave de destino recomendada

Para evitar duplicados, la migración debe tratar como única la combinación:

```text
lifeCoveragePayoutId
contractId
lineId
```

Si ya existe una fila con esa combinación, debe compararse contra SIS9 antes de actualizarla o marcarla como diferencia.

## Validaciones obligatorias

Por cada movimiento:

```text
LossCession.lifeCoveragePayoutId existe
LossCession.contractId existe
LossCession.cessionId corresponde a la póliza y cobertura
reserve = retenido + cedido
loss = retenido + cedido
```

Por cada línea con participantes:

```text
sum(LossCessionPart.split) = 100
sum(LossCessionPart.loss) = LossCession.cededLoss
```

También se debe validar:

```text
SIS9 reserva bruta = SIS11 reserve
SIS9 pago/gasto bruto = SIS11 loss
SIS9 retención = SIS11 retainedReserve o retainedLoss
SIS9 cesión = SIS11 cededReserve o cededLoss
```

## Regla final

La migración debe conservar el resultado histórico de SIS9, pero expresarlo en el modelo SIS11:

```text
SIS9 D...rea
    → LossCession
    → LossCessionPart
```

`Cession` y `CessionPart` representan la configuración de reaseguro de la póliza y sirven para relacionar la línea y los participantes. El resultado aplicado al movimiento debe quedar en `LossCession` y `LossCessionPart`, porque esa es la información que consulta `InformaciónResumenDelReclamo`.
