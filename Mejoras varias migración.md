# Mejoras varias migración

## Error identificado en endosos

Se presenta un error en ciertos endosos debido a que, durante la migración, se cargó en el campo **Plan** de SIS11 un dato proveniente de SIS9.

El campo **Plan** no debe contener esta información cuando el producto migrado no define planes. Por lo tanto, se requiere que la migración de pólizas se realice sin cargar el valor de `cplan` de SIS9 en el campo **Plan** de SIS11.

## Detalle del error reportado por AIDEN

**Handover**  
**Pending**

- Decide cause 1 (plan): clear the Plan of migrated policies whose product defines no plans (recommended), or add a Plans section to 102 products.
- Fix the SIS9 policy migration so it leaves Plan empty (otherwise a reload brings the error back).
- Decide cause 2 (312/314 at premium 0): keep the current sum and base premium in chain 755 for Recargo/Descuento (recommended), or accept the re-rating to the tariff minimum of 100.00.

## Requerimiento de migración

Modificar la migración de pólizas para que:

1. No cargue el campo `cplan` de SIS9 en el campo **Plan** de SIS11.
2. Mantenga vacío el campo **Plan** en las pólizas cuyos productos no definan planes.
3. Evite que una recarga de la póliza vuelva a introducir el dato y reproduzca el error en los endosos.

## Consideración adicional

Para la causa relacionada con los códigos 312/314 con prima 0, se recomienda mantener la suma actual y la prima base en la cadena 755 para **Recargo/Descuento**, evitando el recálculo a la tarifa mínima de 100.00.

## Cuenta asociada para cobros

Al migrar cada póliza, es necesario crear una cuenta asociada a dicha póliza. Esta cuenta será utilizada para gestionar y aplicar los cobros correspondientes.
