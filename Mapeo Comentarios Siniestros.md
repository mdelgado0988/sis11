# Mapeo de Comentarios de Siniestros SIS9 a SIS11

## 1. Objetivo y alcance

Documentar la migración de los comentarios asociados a siniestros desde SIS9 hacia SIS11, únicamente a nivel de base de datos.

El texto principal ingresado por el usuario es **Comentario**. En SIS11 debe conservarse como el mensaje del comentario y quedar relacionado con la póliza del siniestro.

## 2. Modelo funcional

Cada registro representa un comentario asociado a un siniestro y a su póliza. Deben conservarse:

- El texto completo del comentario.
- El usuario que lo registró.
- La fecha de registro.
- La fecha y usuario de última modificación, cuando existan.
- La relación con el siniestro y la póliza.
- La identificación de los datos legacy que no tengan un campo equivalente en SIS11.

## 3. Mapeo principal

| Etiqueta SIS9 | SIS9 | SIS11 | Regla de migración |
|---|---|---|---|
| Comentario | `dcomentariosin.Comentario` | `Comment.message` | Migrar el texto completo, respetando contenido, espacios y saltos de línea significativos. Es el campo principal del registro. |
| Usuario | `dcomentariosin.cusuario` | `Comment.user` o usuario equivalente de auditoría | Resolver el usuario SIS11. Si no existe equivalencia, registrar el valor SIS9 en la bitácora de migración. |
| Fecha de Registro | `dcomentariosin.fingreso` | `Comment.created` | Conservar fecha y hora originales, aplicando la conversión de zona horaria definida para la migración. |
| Siniestro | `dcomentariosin.nsiniestro` | `Claim.id` → póliza del reclamo | Resolver el reclamo migrado y usar su póliza como relación del comentario. El número visible del siniestro no debe utilizarse como llave única. |
| Póliza interna | `dcomentariosin.cpoliza` | `LifePolicy.id` o equivalencia de póliza | Validar el significado de `cpoliza` antes de cargarlo. Debe coincidir con la póliza del reclamo. |

## 4. Campos sin equivalencia directa identificada

Los siguientes valores no tienen un destino directo identificado en `Comment`. No deben descartarse ni copiarse en campos SIS11 con otro significado. Se deben registrar en la bitácora o resultado de la migración como datos pendientes de destino, sin crear tablas ni modificar la estructura de SIS11.

| Campo SIS9 | Valor | Tratamiento |
|---|---|---|
| Código del Comentario | `dcomentariosin.comenta` | Registrar en la bitácora de migración. No confundirlo con `Comment.id`. |
| Fecha de Modificación | `dcomentariosin.fultmod` | Registrar como dato sin destino directo. No reemplazar `Comment.created`. |
| Usuario de Modificación | `dcomentariosin.cusuariomod` | Registrar como dato sin destino directo. No reemplazar automáticamente el usuario de registro. |
| Año de póliza | `dcomentariosin.fanopol` | Usar para validar la vigencia relacionada y registrar el resultado de la validación. |
| Mes de póliza | `dcomentariosin.fmespol` | Usar para validar la vigencia relacionada y registrar el resultado de la validación. |
| Número de póliza | `dcomentariosin.cnpoliza` | Comparar contra `LifePolicy.code`; registrar la diferencia si el código destino es diferente. |
| Póliza maestra | `dcomentariosin.cnpoliza_mae` | Relacionar solo si existe una equivalencia comprobada; de lo contrario, registrar como pendiente. |
| Código de póliza maestra | `dcomentariosin.cpoliza_mae` | No asignarlo a `LifePolicy.id` sin validar su significado; registrar el valor de origen. |

## 5. Relación del comentario con el siniestro

La relación funcional debe conservarse así:

```text
dcomentariosin.nsiniestro
    -> Claim.id SIS11
    -> Claim.lifePolicyId
    -> Comment.lifePolicyId
```

Si el modelo destino requiere una relación directa con `Claim` y esta no está disponible en la entidad `Comment`, se debe reportar la limitación en el resultado de la migración. No se debe asociar el comentario únicamente por texto o por número visible de póliza.

## 6. Datos sin destino directo

No se crearán tablas nuevas ni se modificarán las tablas existentes. Para los campos legacy que no tengan destino directo, el proceso de migración debe:

- Cargar en `Comment` únicamente los campos con equivalencia real.
- Registrar los campos sin destino en la bitácora, archivo de salida o reporte de excepciones de la migración.
- Relacionar cada excepción con el identificador de origen y, cuando exista, con el `Comment.id` generado.
- Marcar como pendiente cualquier dato que deba ser consultable dentro de SIS11 pero que no tenga una columna disponible.

La bitácora o reporte no forma parte de la estructura operativa de SIS11 y no implica crear tablas nuevas.

## 7. Reglas de migración

- El contenido de `dcomentariosin.Comentario` debe migrarse completo a `Comment.message`.
- No se deben crear comentarios duplicados para el mismo registro SIS9.
- El comentario debe quedar asociado a la póliza correspondiente al siniestro migrado.
- La fecha de registro y el usuario de registro no deben sustituirse por la fecha o usuario de ejecución de la migración.
- La fecha y el usuario de modificación deben quedar identificados como datos sin destino directo cuando SIS11 no tenga columnas disponibles para ellos.
- Los datos de póliza maestra deben quedar identificados como pendientes cuando no exista una relación directa en SIS11.
- Los comentarios cuyo siniestro, póliza o usuario no pueda resolverse deben quedar reportados como pendientes; no deben descartarse.
- No se debe utilizar el número visible del siniestro, póliza o comentario como sustituto automático de un identificador SIS11 sin una equivalencia documentada.

## 8. Orden de migración

1. Migrar o identificar usuarios y contactos.
2. Migrar pólizas y reclamos.
3. Preparar las equivalencias de siniestros y pólizas como parte de la migración.
4. Insertar los comentarios en `Comment`.
5. Registrar en la bitácora los campos históricos sin equivalencia.
6. Validar cantidades, relaciones, textos y fechas.

## 9. Controles de conciliación

Por cada comentario se debe comprobar:

- Existe un `Claim` SIS11 equivalente al `nsiniestro` SIS9.
- La póliza del comentario coincide con la póliza del siniestro.
- `Comment.message` coincide con `dcomentariosin.Comentario`.
- El usuario y la fecha de registro fueron conservados o quedaron reportados como excepción.
- La cantidad de comentarios migrados coincide con la cantidad de registros válidos de SIS9.
- Los códigos de comentario y datos de modificación quedaron registrados en la bitácora o reporte de migración.
- No existen duplicados por el identificador SIS9.
- Los registros sin equivalencia tienen un estado y motivo documentados.

## 10. Pendientes de validación

- Confirmar si `Comment.user` guarda el código SIS9, el usuario SIS11 o el nombre visible.
- Confirmar si la entidad `Comment` tendrá una relación directa con `Claim` o únicamente con `LifePolicy`.
- Confirmar el formato de la bitácora o reporte de excepciones de la migración.
- Validar la conversión de `fingreso` y `fultmod` a la zona horaria y formato de SIS11.
- Confirmar la equivalencia de `cpoliza`, `cnpoliza`, `cpoliza_mae` y `cnpoliza_mae` con las pólizas SIS11.
