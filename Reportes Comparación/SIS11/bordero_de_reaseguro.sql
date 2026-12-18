/* Borderó de reaseguro | período: 2025-12-01 a 2025-12-31 */
SET NOCOUNT ON;
DECLARE @FechaDesde date = '2025-12-01';
DECLARE @FechaHasta date = '2025-12-31';
DECLARE @Ramos nvarchar(max) = NULL; -- obligatorio: lista separada por coma.
IF NULLIF(LTRIM(RTRIM(@Ramos)), N'') IS NULL THROW 50000, 'El Borderó nuevo requiere @Ramos.', 1;
IF OBJECT_ID(N'dbo.spBorderoMovimientosReaseguradores', N'P') IS NULL THROW 50000, 'No existe un procedimiento SQL equivalente para cmdBorderoMovimientosReaseguradores; el reporte actual es una cadena SISOS.', 1;
EXEC dbo.spBorderoMovimientosReaseguradores @fdesde=@FechaDesde, @fhasta=@FechaHasta, @ramos=@Ramos;

