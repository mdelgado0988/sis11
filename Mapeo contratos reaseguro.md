# Mapeo de contratos de reaseguro SIS9 → SIS11

## 1. Objetivo

Definir cómo migrar la configuración de contratos de reaseguro desde SIS9 hacia SIS11, indicando:

- qué contrato SIS11 corresponde a cada contrato SIS9;
- de qué tabla y campo sale cada dato;
- dónde se registra en SIS11;
- qué reglas especiales aplican a CPF, el contrato de fianzas.

## 2. Mapeo de contratos

| SIS9 (`ccontrea`) | SIS11 (`CodigoContrato`) |
| ---------------- | ------------------------ |
| 1                | `CP1`                    |
| 2                | `CPCAR`                  |
| 3                | `CPMQ`                   |
| 4                | `CPF`                    |
| 5                | `CPF`                    |
| 6                | `RET`                    |
| 7                | `CPAP`                   |
| 8                | `RDFAC`                  |
| 9                | `RDFAC`                  |
| 10               | `CPAP`                   |
| 11               | `CPEXCV`                 |
| 12               | `CPEXCV`                 |

Los contratos SIS9 `4` y `5` convergen en `CPF`, pero conservan sus propias vigencias y configuraciones.

## 3. Regla principal de vigencias

Toda configuración debe registrarse para cada vigencia del contrato.

En SIS11:

- `effectiveDate` y `endDate` identifican la vigencia del contrato.
- `IdContrato` identifica la generación/vigencia en `cfgLimiteContratoReaseguro`.
- Las filas de parámetros deben usar el `IdContrato` real de esa vigencia.
- No se debe reutilizar la configuración de otra vigencia sin validarla.

La tabla `cfgLimiteContratoReaseguro` no contiene `fdesde` ni `fhasta`; esas fechas pertenecen al contrato SIS11.

## 4. Base funcional: comportamiento existente en SIS11

La migración debe tomar como base los contratos que ya existen en SIS11 para definir el comportamiento de cada contrato destino.

En este documento, **comportamiento** significa la lógica YAML que ejecuta cada contrato para realizar la distribución de reaseguro: retención, cuota parte, facultativo, límites, cálculo de prima, comisión e impuesto.

Reglas obligatorias:

- No reemplazar la lógica YAML existente por la fórmula legacy.
- No crear un comportamiento nuevo si ya existe uno para el `CodigoContrato` SIS11.
- Usar la configuración legacy para alimentar parámetros, vigencias, porcentajes, capacidades y rangos; la lógica de cálculo debe seguir siendo la de SIS11.
- Revisar primero el YAML del contrato destino y confirmar qué campos consume de `cfgLimiteContratoReaseguro`.
- Si el comportamiento SIS11 no contempla un campo legacy, conservarlo como referencia y solicitar una definición funcional antes de incorporarlo.
- Toda diferencia entre el comportamiento legacy y el comportamiento actual SIS11 debe documentarse como una brecha; no resolverla implícitamente durante la carga.

Flujo recomendado:

```text
Contrato SIS11 existente
        ↓
Revisar comportamiento YAML y campos que consume
        ↓
Mapear datos legacy a esos campos
        ↓
Cargar configuración por IdContrato, producto y moneda
        ↓
Probar la distribución contra SIS9
```

Los archivos YAML son la fuente de la lógica de ejecución. `cfgLimiteContratoReaseguro` es la fuente de parámetros para esa lógica; no sustituye al YAML.

## 5. Fuentes legacy y destino SIS11

### 4.1. Tabla base de distribución

Fuente: tabla legacy con los campos `cramorea`, `ccontrea`, `cmoneda`, `fdesde`, `fhasta`, `cserie`, `itipocont`, `msuma`, `mcapacidad`, `norden`, `pcomision` y `pimpuesto`.

| Campo legacy | Destino SIS11 | Regla |
| ------------ | ------------- | ----- |
| `cramorea` | Participante/reasegurador del contrato | Usar para localizar o validar el participante SIS11. No se guarda en `cfgLimiteContratoReaseguro`. |
| `ccontrea` | `CodigoContrato` | Convertir con la tabla de mapeo de la sección 2. |
| `cmoneda` | `Moneda` | Copiar la moneda. |
| `fdesde` | `effectiveDate` | Usar para crear o localizar la vigencia SIS11. |
| `fhasta` | `endDate` | Usar para crear o localizar la vigencia SIS11. |
| `cserie` | Resolución de `IdContrato` | Identifica la serie legacy. Se usa para encontrar la vigencia SIS11, pero no se copia como `IdContrato`. |
| `itipocont = RET` | `PorcentajeRet` | La participación de `msuma` se convierte a porcentaje retenido. |
| `itipocont = CP` | `PorcentajeCP` | La participación de `msuma` se convierte a porcentaje cuota parte. |
| `itipocont = EX` | `PorcentajeFAC` | El excedente se convierte a facultativo. |
| `msuma` | `PorcentajeRet`, `PorcentajeCP`, `PorcentajeFAC` | No copiar la fórmula. Extraer su porcentaje: `{SA}*0.30` = 30 %. |
| `mcapacidad` | `Limite` | Copiar como capacidad cuando el contrato use límite simple. Para CPF, usar las reglas de la sección 6. |
| `norden` | Orden de aplicación | Conservar para ordenar la transformación. No tiene columna equivalente en `cfgLimiteContratoReaseguro`. |
| `pcomision` | `PorcentajeComision` | Copiar en escala 0–100: `40.00` = 40 %. |
| `pimpuesto` | `PorcentajeImpuesto` | Copiar en escala 0–100: `2.00` = 2 %. |

### 4.2. Tabla `contratos_tratado`

Esta tabla contiene los datos generales del contrato y el origen de la tasa de reaseguro.

| Campo `contratos_tratado` | Destino SIS11 | Regla |
| ------------------------- | ------------- | ----- |
| `ccontrato` | Relación con el contrato SIS11 | Usar para relacionar el contrato legacy; aplicar el código SIS11 de la sección 2. |
| `cramorea` | Participante/reasegurador | Validar contra el participante SIS11. |
| `itipocont` | Tipo/comportamiento | `CP` = cuota parte; `MIX` = tratamiento combinado. Validar contra los porcentajes destino. |
| `xnombre` | `name` | Copiar como nombre del contrato. |
| `iperiodo` | Periodicidad | Convertir al catálogo SIS11; no copiar sin validar el catálogo. |
| `xobserva` | `description` | Copiar como descripción. |
| `cmoneda` | Moneda del contrato y/o `Moneda` | Copiar según el alcance de la regla. |
| `finicio` | `effectiveDate` | Usar para localizar o crear la vigencia. |
| `itipoliq` | Configuración de liquidación | Convertir al comportamiento SIS11. No es campo de `cfgLimiteContratoReaseguro`. |
| `cond1`–`cond5` | Condiciones del contrato | Conservar en la configuración funcional correspondiente. |
| `istar` | Indicador funcional | Validar su significado legacy antes de asignarlo. No mapearlo automáticamente. |
| `tasareaseguro` | `TasaRiesgo` | Es el origen de la tasa técnica de reaseguro. Ver sección 5. |
| `edadreaseguro` | Sin equivalencia identificada | Conservar como dato legacy hasta confirmar su uso. |
| `prioridad` | Sin equivalencia general | No convertir automáticamente en `Limite`; confirmar primero su regla funcional. |

### 4.3. Tabla legacy `contratos`

La tabla `contratos` contiene los datos económicos generales del contrato, como capacidad, comisión e impuesto. Estos datos deben complementar la configuración detallada por vigencia y banda.

## 6. Tasa de reaseguro

El origen es:

```text
contratos_tratado.tasareaseguro
        ↓
cfgLimiteContratoReaseguro.TasaRiesgo
```

SIS11 interpreta `TasaRiesgo` como tasa por mil y la utiliza así:

```text
Prima de reaseguro = suma expuesta × TasaRiesgo / 1000
```

No se debe mapear `tasareaseguro` a `PorcentajeComision`, `PorcentajeCP` ni `Limite`.

Antes de cargarla se debe confirmar la unidad legacy:

| Unidad legacy | Conversión a `TasaRiesgo` |
| ------------- | ------------------------- |
| Por mil | Copiar el valor. |
| Fracción decimal (`0.1576` = 15.76 %) | Multiplicar por 1000: `0.1576` → `157.6`. |
| Porcentaje (`15.76` = 15.76 %) | Multiplicar por 10: `15.76` → `157.6`. |

Los valores `0.1576` y `0.1765` observados en `contratos_tratado` no deben copiarse sin confirmar su unidad.

## 7. Caso especial: CPF y rangos de fianzas

CPF es el único contrato que usa rangos de suma asegurada. La fuente de los rangos y capacidades es `ReaCondiTar`.

### 7.1. Mapeo de `ReaCondiTar`

| Dato `ReaCondiTar` | Destino `cfgLimiteContratoReaseguro` | Regla |
| ------------------ | ------------------------------------ | ----- |
| `CapacidadRET` | `PorcentajeRet` y parte retenida | Validar contra `RET`. |
| `CapacidadCP` | `PorcentajeCP` y parte cedida | Validar contra `CP`. |
| `CapacidadRET + CapacidadCP` | `Limite` | Es la capacidad total de la banda. |
| `Rango1` | `RangoSumaInicial` | Copiar como inicio de la banda. |
| `Rango2` | `RangoSumaFinal` | Copiar como fin de la banda. |
| `RET` | `PorcentajeRet` | Convertir de fracción a porcentaje: `0.25` → `25`. |
| `CP` | `PorcentajeCP` | Convertir de fracción a porcentaje: `0.75` → `75`. |
| `ComiCP` | `PorcentajeComision` | Usar cuando la comisión corresponde a la cuota parte cedida. |
| `ImpuCP` | `PorcentajeImpuesto` | Usar cuando el impuesto corresponde a la cuota parte cedida. |
| `norden` | Orden de la banda | Usar para ordenar las filas antes de cargarlas. |
| `ccontrea` | `CodigoContrato` | Solo `4` y `5` se convierten en `CPF`. |
| `cserie` | `IdContrato` | Usar para localizar la vigencia SIS11; guardar el identificador SIS11 real. |
| `cramorea` | Participante | Validar el reasegurador de la vigencia. |

### 7.2. Regla de capacidades CPF

```text
Limite = CapacidadRET + CapacidadCP
PorcentajeRet = CapacidadRET / Limite × 100
PorcentajeCP  = CapacidadCP  / Limite × 100
PorcentajeFAC = 0, salvo que la banda contemple excedente facultativo
```

Ejemplo de la primera banda de la tabla adjunta:

```text
CapacidadRET = 1,300,000
CapacidadCP  = 3,900,000
Limite       = 5,200,000
PorcentajeRet = 25
PorcentajeCP  = 75
Rango1       = 0
Rango2       = 5,200,000
```

La fila SIS11 debe incluir, como mínimo:

```text
CodigoContrato
IdContrato
productCode
Moneda
RangoSumaInicial
RangoSumaFinal
Limite
PorcentajeRet
PorcentajeCP
PorcentajeFAC
PorcentajeComision
PorcentajeImpuesto
```

### 7.3. Continuidad de bandas

La tabla legacy puede tener una banda que termina en el mismo valor en que inicia la siguiente, por ejemplo:

```text
Banda 1: Rango2 = 5,200,000
Banda 2: Rango1 = 5,200,000
```

El validador SIS11 considera que ese caso se traslapa. Para migrar:

1. Si los rangos SIS11 son inclusivos, iniciar la siguiente banda en `Rango2 + 0.01`.
2. Si el motor debe aceptar bandas contiguas, ajustar la validación para tratar el límite superior como exclusivo.

La decisión debe confirmarse funcionalmente y quedar documentada; no se deben modificar los rangos de forma silenciosa.

## 8. Contratos que no son CPF

Para `CP1`, `CPCAR`, `CPMQ`, `RET`, `CPAP`, `RDFAC` y `CPEXCV`:

- no crear `RangoSumaInicial` ni `RangoSumaFinal`, salvo que el comportamiento del contrato indique explícitamente bandas;
- usar una fila por combinación de `IdContrato`, `productCode` y `Moneda` cuando la configuración sea simple;
- conservar capacidad, porcentajes, comisión, impuesto y tasa según las tablas fuente;
- no convertir `prioridad`, `edadreaseguro` ni `istar` sin una regla funcional confirmada.

## 9. Validaciones de carga

Antes de cerrar la migración, validar:

- Cada vigencia tiene su propio `IdContrato`.
- `CodigoContrato` corresponde al mapeo SIS9 → SIS11.
- El contrato SIS11 destino conserva el comportamiento YAML existente.
- Los campos cargados son compatibles con los parámetros que consume ese YAML.
- `PorcentajeRet + PorcentajeCP + PorcentajeFAC = 100`.
- Los porcentajes están en escala 0–100.
- `Limite` es positivo cuando aplica.
- CPF tiene una fila por banda, producto, moneda y vigencia.
- En CPF, `RangoSumaInicial <= RangoSumaFinal`.
- Las bandas CPF no se traslapan y no dejan huecos no autorizados.
- `Limite = CapacidadRET + CapacidadCP` en CPF, salvo excepción documentada.
- `TasaRiesgo` usa la unidad correcta por mil.
- Comisión e impuesto corresponden a la parte cedida y a la vigencia correcta.
- Las filas no duplican la combinación de producto y moneda en configuraciones simples.

## 10. Resumen de destino

| Dato final SIS11 | Fuente principal |
| ---------------- | ---------------- |
| `CodigoContrato` | Mapeo de `ccontrea` |
| `IdContrato` | Vigencia SIS11 localizada por serie y fechas legacy |
| `Moneda` | `cmoneda` |
| `Limite` | `mcapacidad` o `CapacidadRET + CapacidadCP` para CPF |
| `RangoSumaInicial` | `ReaCondiTar.Rango1` para CPF |
| `RangoSumaFinal` | `ReaCondiTar.Rango2` para CPF |
| `PorcentajeRet` | `msuma`/`RET` o capacidad RET |
| `PorcentajeCP` | `msuma`/`CP` o capacidad CP |
| `PorcentajeFAC` | `EX` o excedente facultativo |
| `PorcentajeComision` | `pcomision` o `ReaCondiTar.ComiCP` |
| `PorcentajeImpuesto` | `pimpuesto` o `ReaCondiTar.ImpuCP` |
| `TasaRiesgo` | `contratos_tratado.tasareaseguro` |

## Fuentes revisadas

- Configuración base de distribución de reaseguro SIS9.
- Tabla `contratos_tratado`.
- Tabla `ReaCondiTar` y la tabla adjunta de capacidades y rangos CPF.
- Tabla legacy `contratos`.
- `cfgLimiteContratoReaseguro` y sus validaciones SIS11.
- `cmdConfiguracionContratoReaseguro.js` y `cmdGetReinsuranceDataVC.js`.
