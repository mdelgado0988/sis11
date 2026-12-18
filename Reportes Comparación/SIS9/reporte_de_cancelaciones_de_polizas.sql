USE GlobalSIS_AG01;
GO

-- Corte solicitado: 01/12/2025 al 31/12/2025.
EXEC dbo.sp_rpt_Cancelacion_polizas
     @FechaInicio = CONVERT(datetime,'20251201',112),
     @FechaFinal  = CONVERT(datetime,'20251231',112),
     @Ramos       = 0,
     @Sucursal    = '0';
GO
