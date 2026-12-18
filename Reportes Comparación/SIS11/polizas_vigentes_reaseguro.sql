/* Pólizas vigentes de reaseguro | fecha de corte: 2025-12-31 */
SET NOCOUNT ON;
DECLARE @FechaCorte date = '2025-12-31';
DECLARE @TipoRamo int = NULL; -- obligatorio: 4=Incendio, 6=Riesgos Generales, 7=Fianzas.
DECLARE @Ramos nvarchar(max) = NULL; -- obligatorio: lista separada por coma.
DECLARE @Total int = 0;
IF @TipoRamo IS NULL OR NULLIF(LTRIM(RTRIM(@Ramos)), N'') IS NULL THROW 50000, 'Defina @TipoRamo y @Ramos; no se inventa un filtro.', 1;
-- El procedimiento histórico usa la fecha vigente de su esquema SISNET.
EXEC dbo.spRea_Polizas_Vigentes @ctiporamo=@TipoRamo, @cramo=@Ramos, @ctipo=1, @p_export=1, @p_ini=0, @p_fin=500000, @p_total=@Total OUTPUT;
SELECT @FechaCorte AS FechaCorte, @Total AS TotalRegistros;

