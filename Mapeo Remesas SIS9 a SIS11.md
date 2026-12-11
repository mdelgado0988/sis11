# Mapeo de remesas SIS9 a SIS11

## 1. Objetivo

Definir el mapeo exclusivamente a nivel de base de datos para migrar remesas y detalles desde SIS9 hacia la estructura existente de SIS11.

No se crearán tablas nuevas, no se modificará la estructura de SIS11 y no se utilizarán tablas de homologación. Las equivalencias deben resolverse durante la preparación de los datos o mediante consultas contra los registros existentes.

## 2. Supuestos

1. `Mremesas` y `Dremesa` son las tablas de origen SIS9.
2. En la estructura SIS11 revisada no existen `Mremesas` ni `Dremesa` como tablas destino.
3. La remesa SIS11 se representa en `Batch` y sus movimientos relacionados.
4. `Batch.id`, `Transfer.id`, `Allocation.id` y demás campos `IDENTITY` son generados por SIS11; no se deben forzar con valores SIS9.
5. Cada detalle debe resolverse a una póliza única de SIS11 (`LifePolicy.id`) y a su contratante (`LifePolicy.holderId`).
6. Los registros que no puedan relacionarse inequívocamente deben quedar como excepciones y no cargarse parcialmente.
7. Los importes se manejarán con dos decimales.

## 3. Modelo destino

| Función | Tabla SIS11 | Relación |
| --- | --- | --- |
| Encabezado de remesa | `Batch` | Contiene la remesa y sus detalles en `jData`. |
| Caja | `TransferWorkspace` | `Transfer.transferWorkspaceId = TransferWorkspace.id`. |
| Movimiento de pago | `Transfer` | Movimiento monetario asociado a la caja. |
| Aplicación | `Allocation` | Agrupa la aplicación del movimiento. |
| Detalle aplicado | `AllocationInstallment` | Relaciona `allocationId`, `lifePolicyId` y `payPlanId`. |
| Cuota | `PayPlan` | Contiene saldo, moneda y estado de la cuota. |
| Póliza | `LifePolicy` | Relaciona código de póliza y contratante. |
| Contacto | `Contact` | Catálogo de personas o empresas. |

Relación:

```text
Batch
  -> Transfer
      -> Allocation
          -> AllocationInstallment
              -> LifePolicy
              -> PayPlan
```

## 4. Mapeo de `Mremesas`

| SIS9 | SIS11 | Regla |
| --- | --- | --- |
| `nremesa` | `Batch.id` | No se copia; registrar la relación de ambos identificadores en el resultado de migración. |
| `u_version` | Sin destino directo | Conservar como dato histórico si es necesario. |
| `csucur_caja` | `TransferWorkspace.branchCode` | Debe corresponder a la sucursal de la caja SIS11. |
| `ccajero` | `TransferWorkspace.user` | Resolver el usuario SIS11; no convertir códigos sin una equivalencia comprobada. |
| `fcaja` | `TransferWorkspace.date` | Debe corresponder a la fecha de la caja origen. |
| `ccaja` | `TransferWorkspace.id` | No asumir que el número legacy es igual al ID SIS11. |
| `cpago` | `Transfer.id` | Se registra después de crear el movimiento. |
| `cempresa` | Sin destino directo identificado | Validar el contexto de empresa y reportar diferencias. |
| `cmoneda` | `Transfer.currency`, `PayPlan.currency` | Debe coincidir con la moneda de la póliza y sus cuotas. |
| `mpago` | Suma de `Transfer.amount` | Debe corresponder a la suma de detalles válidos. |
| `mpagoext` | Sin destino directo | Conservar como excepción o dato histórico. |
| `xdescripcion` | `Batch.name` o concepto equivalente | Copiar solo si la semántica es equivalente. |
| `xdondeesta` | Estado de `Batch` | Transformar únicamente con equivalencia documentada. |
| `Ipendiente`, `bok` | Estados reales de SIS11 | No fijarlos manualmente antes de completar la carga. |
| `fcajasal` | Sin destino directo | Conservar en el resultado de migración. |
| `creferencia` | Referencia del movimiento, si aplica | No usarla como sustituto de IDs SIS11. |
| `ctipo` | Sin destino directo garantizado | No forzar el valor legacy en otro campo. |
| `comidesc`, `mcomidesc`, `mcomidescext` | Sin destino directo en este flujo | No mezclarlos con el importe cobrado. |
| `cdisprod` | Sin destino directo identificado | Resolver solo contra un catálogo SIS11 equivalente. |
| `ifuente` | Control de migración | Conservar, por ejemplo `SIS_NET`, en el resultado de migración. |
| `cerror` y auditoría | Resultado de excepciones | No copiar mensajes legacy a campos operativos con otra semántica. |

## 5. Mapeo de `Dremesa`

| SIS9 | SIS11 | Regla |
| --- | --- | --- |
| `nremesa` | `Batch.id` | Todos los detalles deben pertenecer al mismo encabezado. |
| `nlinea` | Posición en `Batch.jData` | Conservar para trazabilidad; no usar como ID SIS11. |
| `u_version` | Sin destino directo | Conservar como dato histórico si aplica. |
| `ccedularepor` | Sin destino directo | No convertirlo automáticamente en `Contact.id`. |
| `cempleadorepor` | Usuario SIS11, solo si coincide la semántica | Resolver y validar; no sustituirlo automáticamente. |
| `cid` | Control de migración | Conservar como identificador de origen. |
| `cci_rif` | `LifePolicy.holderId` / `Contact.id` | Debe ser el contratante real de la póliza. |
| `cnpoliza` | `LifePolicy.code` | Debe coincidir con la póliza resuelta. |
| `cpoliza` | `LifePolicy.id` | Es obligatorio para relacionar el detalle con SIS11. |
| `cramo` | `LifePolicy.lob` | Copiar o validar solo si existe equivalencia exacta. |
| `cforcob` | `LifePolicy.paymentMethod` o equivalente | No transformar códigos sin validar el catálogo. |
| `crecibo` | Sin destino directo identificado | Conservar en el control de migración; no usarlo como ID de póliza, cuota o pago. |
| `mpago` | `Transfer.amount` y `AllocationInstallment.dueAmount` | Debe ser positivo y aplicable a cuotas pendientes. |
| `mcomision` | Sin destino directo | No sumarlo ni restarlo automáticamente del pago. |
| `cestctaE`, `cestcta` | Sin destino directo | No convertirlos directamente en estados de `PayPlan`. |
| `cestado` | Resultado de validación | `O` solo si el detalle cumple todas las reglas; `E` debe quedar como excepción. |
| `ifuente` | Control de migración | Conservar el origen SIS9. |
| `bok`, `icobrada` | Resultado real del movimiento y aplicación | No precargar como cobrado. |
| `cmoneda` | `Transfer.currency`, `AllocationInstallment.currency`, `PayPlan.currency` | Debe ser consistente en las tres relaciones. |
| `cpago` | `Transfer.id` | Se registra después de crear el movimiento. |
| `imovcaja` | Tipo de movimiento, si existe equivalencia | Validar catálogo antes de transformar. |
| `xotros` | Sin destino directo | Conservar en el control de migración. |

## 6. Ejemplo de `Batch.jData`

`Batch.jData` se almacena como texto JSON y contiene un arreglo con una entrada por detalle. El formato de cada entrada es:

```text
[workspaceId, policyCode, holderId, policyId, monto, metadata]
```

Ejemplo de una remesa con dos detalles:

```json
[
  [
    1205,
    "POL-000145",
    5012,
    84521,
    125.50,
    {
      "type": "REMITTANCE_METADATA",
      "branchCode": "02",
      "branchName": "Sucursal Centro",
      "payerId": 5012,
      "payerName": "Empresa ABC, S.A."
    }
  ],
  [
    1205,
    "POL-000146",
    5013,
    84522,
    87.25,
    {
      "type": "REMITTANCE_METADATA",
      "branchCode": "02",
      "branchName": "Sucursal Centro",
      "payerId": 5012,
      "payerName": "Empresa ABC, S.A."
    }
  ]
]
```

| Posición | Campo lógico | Validación |
| --- | --- | --- |
| `0` | `workspaceId` | Debe existir en `TransferWorkspace`. |
| `1` | `policyCode` | Debe coincidir con `LifePolicy.code`. |
| `2` | `holderId` | Debe coincidir con `LifePolicy.holderId`. |
| `3` | `policyId` | Debe ser el `LifePolicy.id` del mismo código. |
| `4` | `monto` | Debe ser positivo y tener máximo dos decimales. |
| `5` | `metadata` | Debe ser consistente dentro de toda la remesa. |

Ejemplo conceptual de creación del encabezado:

```sql
DECLARE @JData nvarchar(max) = N'[
  [1205,"POL-000145",5012,84521,125.50,
    {"type":"REMITTANCE_METADATA","branchCode":"02",
     "branchName":"Sucursal Centro","payerId":5012,
     "payerName":"Empresa ABC, S.A."}],
  [1205,"POL-000146",5013,84522,87.25,
    {"type":"REMITTANCE_METADATA","branchCode":"02",
     "branchName":"Sucursal Centro","payerId":5012,
     "payerName":"Empresa ABC, S.A."}]
]';

INSERT INTO Batch
(
    name,
    jData,
    created,
    records,
    priority,
    importConfigId,
    processingType,
    dataCols,
    error,
    success,
    restricted
)
VALUES
(
    N'Remesa SIS9 2026-000145',
    @JData,
    SYSUTCDATETIME(),
    2,
    0,
    @ImportConfigId,
    0,
    5,
    0,
    0,
    0
);
```

El ejemplo es únicamente la carga del encabezado y su detalle JSON. `@ImportConfigId` debe corresponder a una configuración existente. No se deben fijar manualmente `Batch.id`, estados finales, `Transfer.id`, `Allocation.id`, `PayPlan.payed` ni indicadores de cobro.

## 7. Secuencia de migración

1. Leer `Mremesas` y `Dremesa`.
2. Resolver caja, póliza, contratante, moneda y cuotas en SIS11.
3. Separar detalles válidos y excepciones.
4. Construir `Batch.jData` con los detalles válidos.
5. Crear un `Batch` por remesa SIS9, dejando que SIS11 genere su ID.
6. Crear los movimientos `Transfer` asociados a `TransferWorkspace`.
7. Crear `Allocation` y `AllocationInstallment` para las cuotas aplicadas.
8. Actualizar `PayPlan` únicamente por los importes realmente aplicados.
9. Registrar la relación `nremesa → Batch.id → Transfer.id` y las excepciones.

La carga debe ejecutarse dentro de una transacción por remesa o unidad de carga. Si falla una relación obligatoria, no debe quedar un encabezado parcialmente contabilizado.

## 8. Restricciones

- No crear tablas de homologación.
- No modificar la estructura de SIS11.
- No forzar IDs identity de SIS11.
- No cargar `cnpoliza` sin resolver `LifePolicy.id`.
- No usar `cci_rif` como `Contact.id` sin validar `LifePolicy.holderId`.
- No copiar `crecibo`, comisiones o estados legacy a campos SIS11 con otra semántica.
- No marcar cuotas como cobradas sin su `Transfer`, `Allocation` y `AllocationInstallment` correspondientes.
- No asumir que la existencia de un `Batch` significa que el pago ya fue aplicado.

## 9. Criterios de aceptación

La remesa se considera migrada cuando:

1. existe la relación entre `nremesa` SIS9 y `Batch.id` SIS11;
2. cada detalle válido tiene póliza, contratante, caja, importe y moneda congruentes;
3. `Batch.jData` conserva una entrada por detalle válido;
4. los movimientos y aplicaciones apuntan a las pólizas y cuotas correctas;
5. los importes y relaciones de SIS11 corresponden a los detalles migrados;
6. `PayPlan` refleja únicamente importes realmente aplicados;
7. las excepciones están documentadas;
8. la ejecución puede repetirse de forma controlada.

## 10. Fuente estructural

La definición estructural utilizada corresponde a `scripts/BD SIS11.sql`.
