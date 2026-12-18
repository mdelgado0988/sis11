USE GlobalSIS_AG01;
GO

-- Corte solicitado: 01/12/2025 al 31/12/2025.
EXEC dbo.sp_rpt_ListaClientesVigentes
     @FechaInicio = '01/12/2025',
     @FechaFinal  = '31/12/2025',
     @Ramos       = '0',
     @Sucursal    = '0';
GO
