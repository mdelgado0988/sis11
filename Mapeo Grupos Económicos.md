# Mapeo de Migración: Grupos Económicos

## Tabla destino

`cfgGrupoEconomico`

## Tabla origen SIS9

`maentes`

`maentes` es el maestro SIS9 de grupos económicos. El identificador del grupo se obtiene de `maentes.cci_rif` y el nombre de `maentes.xcliente`. La referencia desde los registros de negocio utiliza `cgrupoecono`.

## Estructura de datos

| Posición | Columna | Tipo lógico | Obligatorio | Descripción |
|---:|---|---|---|---|
| 0 | `Id` | Entero | Sí | Identificador único del grupo económico. |
| 1 | `Nombre` | Texto | Sí | Nombre del grupo económico. Máximo 200 caracteres. |
| 2 | `Vigente` | Indicador | Sí | `1` = vigente; `0` = no vigente. |

## Mapeo SIS9 a SIS11

| SIS9 | SIS11 | Transformación |
|---|---|---|
| `maentes.cci_rif` | `Id` | Convertir a entero. Debe ser único. |
| `maentes.xcliente` | `Nombre` | Usar cuando no sea nulo ni esté vacío después de quitar espacios. |
| `maentes.xnombre` + `maentes.xapellido` | `Nombre` | Usar como respaldo cuando `xcliente` sea nulo o vacío. Concatenar en el orden `xnombre + ' ' + xapellido` y quitar espacios sobrantes. |
| Estado del grupo en SIS9 | `Vigente` | Homologar a `1` o `0` según el estado del registro maestro. |

## Relación con los contactos y pólizas

| SIS9 | Uso |
|---|---|
| `maentes.cgrupoecono` | Código de referencia del grupo económico asociado al ente/contacto. |
| `adpoliza.cgrupoecono` | Código de referencia del grupo económico asociado a la póliza. |

La migración debe cargar primero los grupos desde `maentes` y después resolver las referencias `cgrupoecono` hacia el `Id` correspondiente en `cfgGrupoEconomico`.

## Reglas de migración

1. No migrar registros sin `Id`.
2. No migrar registros sin `Nombre`.
3. Si `xcliente` está vacío, construir `Nombre` con `xnombre` y `xapellido`.
4. No truncar nombres que superen 200 caracteres; deben corregirse antes de cargar.
5. Los `Id` no pueden repetirse.
6. Los grupos inactivos deben conservarse con `Vigente = 0`; no deben eliminarse.
7. Los valores distintos de `0` y `1` en `Vigente` deben homologarse antes de la carga.

## Regla de nombre

```sql
CASE
    WHEN NULLIF(LTRIM(RTRIM(xcliente)), '') IS NOT NULL
        THEN LTRIM(RTRIM(xcliente))
    ELSE LTRIM(RTRIM(CONCAT(
        LTRIM(RTRIM(ISNULL(xnombre, ''))),
        CASE
            WHEN NULLIF(LTRIM(RTRIM(xnombre)), '') IS NOT NULL
             AND NULLIF(LTRIM(RTRIM(xapellido)), '') IS NOT NULL THEN ' '
            ELSE ''
        END,
        LTRIM(RTRIM(ISNULL(xapellido, '')))
    )))
END
```

## Ejemplo de registro

| Id | Nombre | Vigente |
|---:|---|---:|
| 1 | Grupo Económico Ejemplo | 1 |

## Validaciones posteriores

- Confirmar que todos los `Id` sean únicos.
- Confirmar que `Nombre` no sea nulo ni vacío.
- Confirmar que ningún `Nombre` supere 200 caracteres.
- Confirmar que `Vigente` solo contenga `0` o `1`.
- Comparar el total de registros de origen contra el total cargado.
