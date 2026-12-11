# Mapeo Primas En Deposito

## Objetivo

Trasladar la información de primas en depósito de SIS9 a SIS11 sin volver a mostrar como disponible un depósito que ya fue aplicado o pagado.

## Moneda única

SIS11 manejará exclusivamente la moneda **USD** para esta migración.

- Todas las cuentas nuevas deben crearse con moneda `USD`.
- Todos los depósitos migrados deben registrarse con moneda `USD`.
- Todos los saldos pendientes deben calcularse y mostrarse en `USD`.
- El valor de `cmoneda` de SIS9 debe validarse; no se crearán cuentas en otra moneda.
- Si `cmoneda` está vacío o contiene una moneda distinta de USD, el registro debe quedar en el reporte de incidencias para revisión.

## Regla principal

El campo que determina el saldo pendiente es `msaldodep`:

- `msaldodep > 0`: el depósito todavía tiene saldo pendiente y debe aparecer en **Montos en tránsito**.
- `msaldodep <= 0`: el depósito está pagado o totalmente aplicado. Debe conservarse como histórico y mostrarse como **Pagado**, pero no debe aumentar el saldo disponible.

El campo `iestado` no debe utilizarse para ocultar un depósito con saldo. Un depósito con `msaldodep > 0` se considera pendiente aunque su estado no sea `V`.

## Mapeo de campos de SIS9

| Campo SIS9 | Significado | Uso en SIS11 |
|---|---|---|
| `ntranpdp` | Identificador del depósito | Referencia principal del depósito |
| `u_version` | Versión u origen | Usar solo si existe un campo equivalente |
| `ftransaccion` | Fecha del depósito | Fecha del movimiento |
| `cestcta` | Estado de cuenta relacionado | Usar para localizar la relación si existe |
| `ipersona` | Persona asociada | Usar si contiene un valor válido |
| `ctenedor` | Código del tenedor o cliente | Buscar al cliente |
| `cid` | Identificador adicional | Omitir si SIS11 no tiene equivalente |
| `cmoneda` | Moneda del depósito | Validar que sea USD; la cuenta y el movimiento se registran en USD |
| `mprimadep` | Importe depositado | Importe original para validación e histórico |
| `mprimadepext` | Importe externo depositado | Omitir si no existe equivalente |
| `maplicado` | Importe aplicado | Importe aplicado para validación e histórico |
| `maplicadoext` | Importe externo aplicado | Omitir si no existe equivalente |
| `msaldodep` | Saldo pendiente | Saldo operativo que se muestra en SIS11 |
| `msaldodepext` | Saldo externo pendiente | Omitir si no existe equivalente |
| `iaplica` | Estado de aplicación | Mapear solo si existe campo equivalente |
| `igenerado` | Origen de generación | Mapear solo si existe campo equivalente |
| `iestado` | Estado del depósito | Conservar solo si existe campo equivalente; no usarlo para excluir saldos |
| `xobserva` | Concepto u observación | Concepto del movimiento, si existe el campo |
| `iestcont` | Estado contable | Omitir si no existe equivalente |
| `fanomescont` | Año y mes contable | Omitir si no existe equivalente |
| `nlote` | Número de lote | Omitir si no existe equivalente |
| `nsemana` | Semana | Omitir si no existe equivalente |
| `nano` | Año | Usar solo si existe equivalente |
| `culntranpdp` | Referencia relacionada | Usar solo si existe equivalente |
| `csolicid` | Solicitud relacionada | Usar solo si existe equivalente |
| `cprog` | Programa que generó el registro | Usar solo si existe equivalente |
| `ifuente` | Fuente | Usar solo si existe equivalente |
| `bok` | Indicador lógico | Usar solo si existe equivalente |
| `fingreso` | Fecha de ingreso | Fecha de creación o ingreso |
| `cusuario` | Usuario creador | Usar solo si existe equivalente |
| `cusuariomod` | Usuario modificador | Usar solo si existe equivalente |
| `cusuarioauto` | Usuario automático | Usar solo si existe equivalente |
| `ccategoriamod` | Categoría de modificación | Usar solo si existe equivalente |
| `ccategoria` | Categoría del registro | Usar solo si existe equivalente |
| `ccategoriaauto` | Categoría automática | Usar solo si existe equivalente |
| `fultmod` | Fecha de última modificación | Fecha de actualización, si existe |

## Relación con SIS11

Para cada depósito:

1. Buscar el cliente usando `ctenedor` y las referencias disponibles.
2. Buscar la póliza relacionada usando `cestcta`, `ntranpdp` u otra referencia válida.
3. Si existe una póliza, relacionar el depósito con la cuenta de tránsito de esa póliza.
4. Si no existe una póliza, relacionarlo con una cuenta de tránsito del cliente.
5. Si no existe la cuenta necesaria, crearla como cuenta `TRANSIT` con moneda `USD`.
6. Documentar toda cuenta creada, indicando si pertenece a una póliza o directamente al cliente.

## Tabla destino del detalle de primas

El detalle de las primas en depósito debe apuntar a las entidades existentes de SIS11. No se debe crear una tabla nueva para replicar `pdprimas`.

| Entidad SIS11 | Uso |
|---|---|
| `Account` | Cuenta maestra de tránsito. Contiene la relación con el cliente, la póliza, la moneda y los datos de la cuenta. |
| `AccountMov` | Detalle operativo de cada depósito, aplicación, pago, devolución o transferencia que afecta el saldo. |
| `LifePolicy` | Póliza relacionada, cuando el depósito puede asociarse a una póliza. |
| `Contact` | Cliente o tenedor relacionado, cuando el depósito no tiene una póliza identificable o requiere relación directa con la persona. |
| `Transfer` | Referencia de la operación de caja, cuando exista una transferencia SIS11 asociada al movimiento. |

La relación principal debe ser:

```text
Contact / LifePolicy
        ↓
     Account (type = TRANSIT, currency = USD)
        ↓
     AccountMov
```

Por tanto, el detalle que el analista consulte para una prima en depósito debe salir de `AccountMov`, relacionado con su `Account`. `AccountMov.amount` participa en el cálculo del saldo; no debe utilizarse `AccountMov` para guardar nuevamente el importe total original si ese importe ya fue aplicado.

Para depósitos pagados, el detalle histórico debe conservarse mediante el movimiento o la operación SIS11 que documente la aplicación. Si no existe una operación equivalente en SIS11, el registro debe quedar en un reporte de migración histórica o incidencia, pero no debe crearse un saldo positivo artificial.

## Tratamiento del saldo

No se debe usar `mprimadep` como saldo actual, porque incluye importes que ya fueron aplicados.

La validación debe ser:

```text
saldoPendiente = msaldodep
estado = saldoPendiente > 0 ? "Pendiente" : "Pagado"
```

El depósito solo debe incrementar el saldo disponible de SIS11 cuando `msaldodep > 0`.

## Cómo maneja SIS11 el saldo

En SIS11 el saldo operativo de una cuenta de tránsito se calcula a partir de sus movimientos en `AccountMov`:

```text
saldoMovimientos = suma de AccountMov.amount
saldoDisponible = saldoMovimientos - solicitudes pendientes de devolución
```

Si el resultado es menor que cero, SIS11 lo presenta como cero. Por eso:

- Un depósito pendiente debe crear o alimentar un movimiento positivo en la cuenta de tránsito.
- Una aplicación, pago, devolución o transferencia debe registrar el movimiento que descuenta el importe correspondiente.
- Un depósito ya pagado no debe registrarse como un movimiento positivo pendiente si esa aplicación ya está representada en SIS11; de hacerlo, el saldo quedaría inflado.
- La pantalla **Montos en tránsito** muestra por defecto solo las cuentas cuyo saldo calculado es diferente de cero.
- El detalle de una cuenta muestra los movimientos que forman el saldo.

Para esta migración, el saldo esperado debe validarse contra `msaldodep`:

```text
saldoEsperadoSIS11 = max(msaldodep, 0)
saldoCalculadoSIS11 = suma(AccountMov.amount) - devoluciones pendientes
```

La migración debe marcar como incidencia cualquier diferencia entre ambos valores, considerando una tolerancia de redondeo de `0.01 USD`.

## Validaciones obligatorias

- No excluir registros pendientes únicamente por `iestado`.
- No mostrar como pendiente un registro cuyo `msaldodep` sea cero o negativo.
- Verificar que `mprimadep - maplicado` sea consistente con `msaldodep`.
- Validar que la moneda del depósito sea `USD` y coincida con la moneda de la cuenta.
- Evitar duplicados usando `ntranpdp` como referencia de origen.
- Reportar depósitos sin cliente, sin póliza o sin cuenta relacionada.
- Reportar diferencias entre el saldo calculado y `msaldodep`.
- No crear campos nuevos en SIS11 para copiar datos que no tengan equivalente.

## Resultado esperado

En SIS11:

- Los depósitos pendientes aparecen en **Montos en tránsito**.
- Los depósitos pagados se conservan como históricos y se identifican como **Pagados**.
- Los depósitos pagados no inflan el saldo disponible.
- Las cuentas nuevas quedan documentadas y relacionadas correctamente.
- Los registros no migrables quedan en un reporte de incidencias para revisión del analista.
