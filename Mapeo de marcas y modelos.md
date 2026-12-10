# Mapeo de marcas y modelos

## Objetivo

Documentar la migración de los catálogos legacy de vehículos hacia los catálogos utilizados por SIS11:

- Legacy de marcas: `mamarcas`.
- Legacy de modelos: `mamodelo`.
- SIS11 de marcas: `tbMarcas`.
- SIS11 de modelos: `tbModelos`.

El mapeo aplica únicamente a los datos necesarios para cargar los selectores de marca y modelo del formulario de automóvil.

## Estructura que consume SIS11

SIS11 maneja los catálogos como matrices cuyo primer registro es el encabezado.

### `tbMarcas`

```text
cramo | cmarca | xmarca | iestado | qranking
```

La clave funcional de una marca es `(cramo, cmarca)`. El nombre mostrado por el formulario es `xmarca`.

### `tbModelos`

```text
cramo | cmarca | cmodelo | xmodelo | iestado | ccategoria
```

La clave funcional de un modelo es `(cramo, cmarca, cmodelo)`. El modelo se relaciona con su marca mediante `cmarca` y se muestra mediante `xmodelo`.

## Mapeo de marcas: `mamarcas` → `tbMarcas`

| Campo legacy `mamarcas` | Campo SIS11 `tbMarcas` | Regla |
|---|---|---|
| `cramo` | `cramo` | Copiar el código del ramo. Para Automóvil corresponde normalmente a `6`. |
| `cmarca` | `cmarca` | Copiar el código numérico de la marca. No renumerar ni convertir a texto descriptivo. |
| `xmarca` | `xmarca` | Copiar el nombre visible, conservando la descripción legacy normalizada con trim. |
| `iestado` | `iestado` | Copiar como `0` o `1`. `1` significa vigente/activa y `0` inactiva. |
| `qranking` | `qranking` | Copiar el ranking numérico. Si el valor es nulo, usar `0` según la regla de carga definida para SIS11. |

### Campos de `mamarcas` sin destino en `tbMarcas`

No deben agregarse como columnas nuevas al catálogo SIS11:

```text
u_version
precargo
fingreso
cusuario
ccategoria
cusuarioauto
ccategoriaauto
cusuariomod
ccategoriamod
fultmod
```

Son datos de auditoría, versionamiento o configuración legacy que no intervienen en la carga de `cmbMarca`.

## Mapeo de modelos: `mamodelo` → `tbModelos`

| Campo legacy `mamodelo` | Campo SIS11 `tbModelos` | Regla |
|---|---|---|
| `cramo` | `cramo` | Copiar el código del ramo. Para Automóvil corresponde normalmente a `6`. |
| `cmarca` | `cmarca` | Copiar el código de la marca padre. Debe existir la combinación `(cramo, cmarca)` en `tbMarcas`. |
| `cmodelo` | `cmodelo` | Copiar el código numérico del modelo. No generar un código nuevo si el legacy ya tiene uno. |
| `xmodelo` | `xmodelo` | Copiar el nombre visible del modelo, normalizado con trim. |
| `iestado` | `iestado` | Copiar como `0` o `1`. `1` significa vigente/activo y `0` inactivo. |
| `ccategotr` | `ccategoria` | No copiar automáticamente sin validar la semántica. Para los modelos habilitados para Auto, SIS11 debe recibir `1`. |

### Regla de `ccategoria`

En SIS11, el cálculo de primas de Auto filtra `tbModelos` por:

```text
cramo = 6
ccategoria = 1
```

Por lo tanto, para una migración de modelos de Automóvil:

```text
ccategoria = 1  si el registro debe estar disponible para Auto
ccategoria = 0  si el registro se conserva, pero no debe participar en Auto
```

No se recomienda mapear el campo legacy `ccategoria` de auditoría directamente, porque en `mamodelo` aparece dentro del bloque de campos de usuario/categoría administrativa y no necesariamente representa la categoría funcional que SIS11 utiliza para tarificar.

Si `ccategotr` contiene valores funcionales confiables y documentados, puede utilizarse como fuente; de lo contrario, la regla debe determinarse por ramo y estado de migración.

### Campos de `mamodelo` sin destino en `tbModelos`

No deben agregarse como columnas nuevas al catálogo SIS11:

```text
u_version
ctipo
qpuestos
qtoneladas
xmotor
xtransmision
itipo
xcov
fingreso
cusuario
ccategoria (administrativa legacy)
cusuarioauto
ccategoriaauto
cusuariomod
ccategoriamod
fultmod
```

Estos valores no son utilizados por la carga actual de `cmbModelo`. Si alguno se necesita para tarificación o validaciones futuras, debe diseñarse un catálogo separado en SIS11; no se debe sobrecargar `tbModelos` con columnas legacy no consumidas.

## Reglas de integridad

Antes de insertar o actualizar la información:

1. Eliminar la fila de encabezados solo si el proceso de importación ya la maneja separadamente.
2. Normalizar códigos y textos con `trim`.
3. Validar que `cramo`, `cmarca` y `cmodelo` sean enteros no negativos.
4. Validar que `iestado` sea únicamente `0` o `1`.
5. Validar unicidad de `(cramo, cmarca)` en marcas.
6. Validar unicidad de `(cramo, cmarca, cmodelo)` en modelos.
7. Validar que cada modelo tenga una marca padre existente para el mismo `cramo`.
8. No mezclar marcas o modelos de ramos distintos aunque compartan el mismo código.
9. Conservar los códigos legacy para que los valores guardados en pólizas existentes sigan resolviendo correctamente.
10. Mantener las filas inactivas si existen referencias históricas; no eliminarlas físicamente.

## Resultado esperado para Automóvil

Ejemplo conceptual de una marca:

```text
tbMarcas
cramo | cmarca | xmarca | iestado | qranking
6     | 1      | TOYOTA | 1       | 812
```

Ejemplo conceptual de un modelo relacionado:

```text
tbModelos
cramo | cmarca | cmodelo | xmodelo | iestado | ccategoria
6     | 1      | 100     | YARIS   | 1       | 1
```

Con esta relación, el formulario puede cargar la marca desde `tbMarcas` y, al seleccionarla, cargar únicamente sus modelos desde `tbModelos` filtrando por `cramo` y `cmarca`.

## Referencia de carga en el formulario

El formulario de automóvil consume las columnas por posición:

```javascript
// tbMarcas: código en la columna 1 y descripción en la columna 2
loadDataTable({
    reference: '#cmbMarca',
    tableName: 'tbMarcas',
    indexCode: 1,
    indexDisplay: 2
});

// tbModelos: código en la columna 2 y descripción en la columna 3
loadDataTableModelo({
    reference: '#cmbModelo',
    tableName: 'tbModelos',
    indexCode: 2,
    indexDisplay: 3,
    indexMarca: 1,
    indexRamo: 0
});
```

Por esto, el orden de las columnas y los encabezados de `tbMarcas` y `tbModelos` deben mantenerse exactamente como se documentan arriba.
