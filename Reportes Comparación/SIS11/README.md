# Reportes SQL — diciembre 2025

Los 22 scripts de esta carpeta son para Microsoft SQL Server. Los 18 reportes de detalle leen la consulta vigente desde dbo.[Table] / cfgReportesUsuarioConfig y la ejecutan con sys.sp_executesql, manteniendo los filtros y parámetros de la configuración.

Los rangos son 2025-12-01 a 2025-12-31; las fechas de corte son 2025-12-31. Los reportes con ramo obligatorio dejan @ramo = NULL para no inventar un filtro: asígnelo antes de ejecutar si la configuración lo exige.

Los scripts de reaseguro usan los procedimientos SISNET existentes. El Borderó nuevo se implementa como cadena SISOS y no tiene un procedimiento SQL equivalente en el proyecto; su script lo informa explícitamente.

