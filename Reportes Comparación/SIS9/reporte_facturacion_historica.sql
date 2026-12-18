USE GlobalSIS_AG01;
GO

-- Corte solicitado: 01/12/2025 al 31/12/2025.
-- Origen: Gestor_Reportes.aspx / marepteccia.xformula_sel.
DECLARE @FechaInicio datetime = CONVERT(datetime,'20251201',112),
        @FechaFinal  datetime = CONVERT(datetime,'20251231',112);

EXEC dbo.sp_Reporte_Factorizacion_Historica
     @FechaInicio = @FechaInicio,
     @FechaFinal  = @FechaFinal,
     @Ramos       = 0,
     @Sucursal    = 0;
GO
