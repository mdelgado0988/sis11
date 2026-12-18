USE GlobalSIS_AG01;
GO

-- reaInformesEXT.aspx / spRea_Cumulos.
-- ctipo=1 corresponde a Provincia, valor por defecto de la pantalla.
-- El SP no recibe fecha; depende del cálculo vigente al 31/12/2025.
DECLARE @FechaCorte date = CONVERT(date,'20251231',112),
        @Ramos nvarchar(max) = N'1,6,20,31,52,71,81,82,83,84,96',
        @Total int = 0;

EXEC dbo.spRea_Cumulos
     @cramo = @Ramos, @ctipo = 1, @bAgrupaRamo = 1,
     @p_export = 1, @p_ini = 0, @p_fin = 10000000,
     @p_total = @Total OUTPUT;
SELECT @Total AS p_total;
GO
