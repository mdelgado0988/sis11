USE GlobalSIS_AG01;
GO

-- reaInformesEXT.aspx / spRea_Polizas_Vigentes.
-- El SP no recibe fecha: el corte 31/12/2025 debe estar previamente calculado
-- por la pantalla mediante Calcular_PolVig; aquí se deja solo la consulta del reporte.
DECLARE @FechaCorte date = CONVERT(date,'20251231',112),
        @Ramos nvarchar(max) = N'1,6,20,31,52,71,81,82,83,84,96',
        @Total int = 0;

EXEC dbo.spRea_Polizas_Vigentes
     @ctiporamo = 1, @cramo = @Ramos, @ctipo = 1,
     @p_export = 1, @p_ini = 0, @p_fin = 10000000,
     @p_total = @Total OUTPUT;
SELECT @Total AS p_total;
GO
