USE GlobalSIS_AG01;
GO

-- Corte solicitado: 01/12/2025 al 31/12/2025.
-- La pantalla usa esta variante cuando el ramo seleccionado es Automóvil (6).
DECLARE @FechaInicio datetime = CONVERT(datetime,'20251201',112),
        @FechaFinal  datetime = CONVERT(datetime,'20251231',112);

EXEC dbo.sp_facturacion_auto
     @FechaInicio = @FechaInicio,
     @FechaFinal  = @FechaFinal,
     @Ramos       = 6,
     @Sucursal    = '0';
GO
