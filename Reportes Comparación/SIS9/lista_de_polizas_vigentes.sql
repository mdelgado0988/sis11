USE GlobalSIS_AG01;
GO

-- Corte solicitado: 01/12/2025 al 31/12/2025.
-- A = activas, 0 = todos los corredores y no es fianza.
EXEC dbo.sp_rpt_ListaPolizasVigentes
     @FechaInicio       = '01/12/2025',
     @FechaFinal        = '31/12/2025',
     @Ramos             = '0',
     @Sucursal          = '0',
     @Corredor          = '0',
     @sActivaoInactiva  = 'A',
     @iesFianza         = 0;
GO
