# Migrar cambios entre ambientes con paquetes (Config Transfer)

Guía de diagnóstico para Aseguradora Global. Misión MSN-000055, ambiente `globaluat`, 22 de diciembre de 2026 (horas en UTC).
Para prepararla no se cambió ninguna configuración.

## 1. Respuesta corta

Sí, existe. La función se llama **Config Transfer** y está en **Config › Settings › Config Transfer**. Solo la ven los administradores.

- En el ambiente de origen se genera un **paquete**: un archivo `.sispkg` con la configuración elegida.
- En el ambiente de destino se carga ese archivo, se **compara** con lo que ya hay y se **aplica** lo que decidas.
- La última importación aplicada se puede **deshacer**.
- **AIDEN puede generar el paquete por ti.** Se lo pides en una misión, o en el chat si el ambiente lo tiene encendido.
- El paquete lleva **configuración**, no datos: no viajan pólizas, contactos ni cuentas.

Ya se usa entre tus ambientes. El 22 de diciembre `globaluat` recibió dos paquetes de `global1` (sección 8).

## 2. El recorrido completo

| Paso | Dónde | Qué pasa | ¿Cambia algo? |
|---|---|---|---|
| 1. Exportar | Origen (por ejemplo `global1`) | Se eligen los elementos y se descarga el `.sispkg` | No cambia la configuración |
| 2. Comparar | Destino (por ejemplo `globaluat`) | Se carga el archivo y se ve qué es nuevo, qué cambia y qué está igual | No |
| 3. Aplicar | Destino | Se escriben los elementos marcados: entran todos o ninguno | **Sí** |
| 4. Verificar | Destino | Se vuelve a comparar: lo aplicado debe salir como `identical` | No |
| 5. Deshacer (si hace falta) | Destino, pestaña **History** | Se quita lo insertado y se restaura lo que se actualizó | **Sí** |

No hay envío automático de un ambiente a otro. El archivo se genera en el origen y alguien lo carga en el destino.

## 3. Cómo pedirle el paquete a AIDEN

### Con una misión

1. Entra al ambiente **de origen**, donde está hecho el cambio.
2. Abre **Config › Self-Configuration › New Mission**.
3. Escribe el pedido con nombres o códigos concretos y envíalo.
4. AIDEN arma el paquete y lo deja en la misión, pestaña **Documents**, para descargarlo.
5. Llévalo al destino y sigue la sección 4.

Textos que puedes copiar:

> Genera un paquete de Config Transfer con el producto NICO1 y todo lo que usa, para llevarlo a globaluat. No cambies nada. Adjunta el .sispkg y la lista de lo que contiene, lo que no puede viajar y los pasos manuales en el destino.

> Genera un solo paquete con todo lo que crearon o modificaron las misiones MSN-0000XX a MSN-0000YY. Adjunta el inventario por tipo, con código y nombre.

En el destino también puede ayudarte, con una misión creada **allí** y el `.sispkg` adjunto:

> Compara este paquete con este ambiente y dime qué es nuevo, qué cambia y qué se perdería. No lo apliques.

### Con el chat de AIDEN

Sirve el mismo pedido. El chat puede exportar y comparar. Para aplicar o deshacer tiene que pedirte confirmación.
**En `globaluat` el chat está apagado** (las funciones de IA están desactivadas en la configuración general), así que aquí el camino es la misión.

### Qué hace cada uno

| Acción | AIDEN | Administrador |
|---|---|---|
| Elegir los elementos y generar el paquete | Sí | Sí, en la pestaña **Export** |
| Comparar con el destino | Sí, si trabaja en el destino | Sí, en la pestaña **Import** |
| Aplicar en un ambiente de pruebas | Sí, si se lo pides en ese ambiente | Sí |
| Aplicar en producción | No desde una misión: allí solo hace diagnóstico de lectura | **Sí, le corresponde a él** |

Una misión trabaja solo en el ambiente donde se creó. Una misión de `global1` no puede aplicar nada en `globaluat`.

## 4. Cómo hacerlo desde la pantalla

Los nombres de botones van en inglés; pueden verse traducidos según el idioma de tu usuario.

**Export (origen)**
1. Marca los elementos. Al buscar de nuevo dentro de un mismo tipo se pierden las marcas anteriores: revisa la lista **Selected** antes de exportar.
2. Deja activo **Include what the selection uses** para que entren las dependencias que el sistema reconoce.
3. Pulsa **Export selection**. **Export everything** lleva todo el ambiente y sirve más como respaldo.
4. Revisa la columna **Why** (por qué entró cada elemento) y los avisos.

**Import (destino)**
1. Pulsa **Load package**. Confirma los datos **From**, **To** y **Release**.
2. Revisa el estado de cada elemento (tabla siguiente) y usa **Compare** para ver las diferencias campo por campo.
3. Desmarca lo que no quieras tocar y pulsa **Apply**.
4. Lee el resultado. Los diseños de reportes y las plantillas Word se guardan al final y pueden fallar por separado.

| Estado | Significado | Qué hacer |
|---|---|---|
| `new` | No existe en el destino | Se creará |
| `changed` | Existe y es distinto | Se **reemplaza completo**. Compara antes |
| `identical` | Está igual | Nada |
| `ambiguous` | Hay varios candidatos en el destino | Elige a mano cuál corresponde |
| `edited here` / `newer here` | El destino tiene cambios propios o una versión más nueva | No viene marcado. Decide cuál versión vale |
| Con error | Le falta algo que ni viaja ni existe en el destino | Resuélvelo. Evita **Force** |

**Si el número (id) ya está ocupado en el destino**, el elemento nuevo recibe otro y el sistema corrige las referencias que reconoce. Es normal que la cadena 887 del origen sea la 956 en el destino.

## 5. Qué viaja y qué no

**Viaja (26 tipos)**
- **Producto:** ramos, subramos, tipos de objeto, productos, definiciones de objeto, reglas de campo, etiquetas de campo.
- **Lógica:** cadenas, disparadores (triggers), tareas programadas (jobs), tablas de decisión con sus filas, reglas DMN, acciones de entidades.
- **Procesos y pantallas:** procesos (workflows), formularios, vistas.
- **Documentos:** plantillas Word, plantillas HTML, diseños de reportes, definiciones de OCR.
- **Otros:** grupos de usuarios sin sus miembros, catálogo de acciones, catálogos genéricos, plantillas contables, importaciones, secciones de la configuración general.

**No viaja: hay que crearlo o revisarlo a mano en el destino**
- Pólizas, contactos, proveedores, cuentas y demás datos.
- Usuarios y su pertenencia a grupos.
- Contratos de reaseguro, contratos de comisión, esquemas de impuestos y convenios de pago.
- Catálogos específicos, como bancos.
- Idiomas (traducciones de pantalla), contadores, organizaciones, planes de inversión y listas de verificación.
- Tokens de API, llaves PGP y las secciones de seguridad y correo de la configuración general.
- Reglas y habilidades de AIDEN.

**Lo que el destino conserva**
- Una tarea programada nueva llega **apagada**: hay que encenderla.
- Un disparador que ya existía conserva su estado. Si el cambio era «encenderlo», hazlo a mano.
- Un disparador nuevo llega con el estado que trae del origen. Revísalo antes de aplicar.

## 6. Riesgos que conviene conocer

1. **Pisa los cambios hechos solo en el destino.** Un formulario corregido en UAT y no en DEV vuelve a la versión de DEV. Corrige siempre en el origen o deja ese elemento fuera.
2. **Las tablas viajan con todas sus filas** y reemplazan las del destino, incluidas las filas de prueba.
3. **Puede llevar credenciales.** Las tablas de conexión (usuarios, llaves, servidores) viajan tal cual. No compartas el archivo por correo y revisa esos valores en el destino.
4. **Las secciones de la configuración general se reemplazan enteras.** Llevar los menús, por ejemplo, borra los que solo existan en el destino.
5. **Una vista nueva no trae su entrada de menú.** Se agrega aparte.
6. **No todas las dependencias se detectan.** Se pueden escapar cadenas o tablas cuyo nombre está guardado dentro de otra tabla o se arma al ejecutar. Pide a AIDEN el inventario completo.
7. **Los números escritos dentro de los datos de una tabla no se corrigen**, por ejemplo el id de una importación. Hay que ajustarlos en el destino.
8. **El paquete envejece.** Es una foto del momento. Si el origen cambia después, genera otro justo antes de migrar.
9. **La comparación no prueba que funcione.** Dice qué cambia, no si la lógica es correcta. Después de aplicar, prueba un caso real.
10. **Deshacer tiene límites.** Solo aplica a la última importación, y se detiene si alguien modificó después esos elementos.
11. **Tamaño y nombres.** Desde la pantalla, el límite práctico es de unos 20 MB. Las plantillas Word con tildes o ñ en el nombre pueden fallar al aplicarse; súbelas a mano.

## 7. Lista de control

**Antes**
- [ ] Inventario acordado: tipo, código y nombre de cada elemento.
- [ ] Lo que no viaja ya existe en el destino.
- [ ] Respaldo del destino: **Export everything**, o al menos los elementos que van a cambiar.
- [ ] Paquete generado el mismo día.

**Durante**
- [ ] **From** y **To** son los ambientes correctos.
- [ ] Sin errores ni elementos `ambiguous`.
- [ ] Revisado cada `changed` con **Compare**.
- [ ] Desmarcado lo que el destino debe conservar.

**Después**
- [ ] Nueva comparación: lo aplicado sale `identical`.
- [ ] Conexiones y credenciales con los valores del destino.
- [ ] Tareas programadas y disparadores en el estado deseado.
- [ ] Menús y permisos revisados.
- [ ] Un caso real probado de principio a fin.

**Si la importación tarda y la pantalla no responde, no la repitas.** Mira primero la pestaña **History**: puede haberse aplicado.

## 8. Cómo está hoy en `globaluat`

| Comprobación | Resultado |
|---|---|
| Función disponible | Sí, con sus comandos de exportar, comparar, aplicar, historial y deshacer |
| Elementos que se podrían empaquetar | 3.011, en 26 tipos |
| Importaciones registradas | 3, todas aplicadas |
| Última importación | 22 de diciembre, 19:17. Origen `global1`, 66 elementos nuevos |
| Cambio de números en esa importación | 47 de 66 recibieron otro id; 19 conservaron el suyo |
| Tareas programadas que llegaron en ella | 9, todas **apagadas** y sin ejecuciones |
| Importación que se puede deshacer | Solo esa última |
| Chat de AIDEN | Apagado. Las misiones funcionan |

Las otras dos importaciones: el 22 de diciembre a las 18:03, una cadena desde `global1`; el 19 de noviembre, una plantilla Word del propio `globaluat`.

**Prueba hecha para esta guía:** se generó un paquete con un solo ramo (81) y se comparó con el mismo ambiente. Resultado: «0 of 1 items differ». No se aplicó.

**Opcional, no urgente:** el destino puede reservar un rango de números propio para que lo creado allí no choque con lo que llega del origen. En `globaluat` no está hecho. Es un cambio de configuración, así que requiere una decisión aparte.

**No se probó:** aplicar, deshacer ni generar un paquete en `global1`, porque el pedido era solo de diagnóstico. Lo que se dice de esas acciones viene del funcionamiento del producto y de migraciones anteriores.

## 9. Referencia técnica

Solo para quien trabaje por comandos. Todos requieren rol de administrador.

| Acción | Comando | Ejemplo de datos |
|---|---|---|
| Listar lo que se puede empaquetar | `GetConfigItems` | `{"types":["Product"]}` |
| Generar el paquete | `ExportConfigPackage` | `{"items":[{"type":"Product","key":"NICO1"}],"includeDependencies":true}` |
| Comparar | `PreviewConfigPackage` | `{"base64":"<paquete>"}` |
| Aplicar | `ApplyConfigPackage` | `{"base64":"<paquete>","items":[{"type":"Product","key":"NICO1"}]}` |
| Ver el historial | `GetConfigImports` | `{"size":20}` |
| Deshacer la última | `UndoConfigImport` | `{"id":3}` |
| Reservar números (opcional) | `ReserveConfigIdRange` | `{"dryRun":true}` solo simula |
