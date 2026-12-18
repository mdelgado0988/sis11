USE SisGlobal_AG01;
GO

-- Indicador 85. El SP interpreta las fechas como dd/mm/yyyy.
EXEC dbo.movimientoReserva2
     @p_cramo   = -1,
     @p_fdesde  = '01/12/2025',
     @p_fhasta  = '31/12/2025',
     @p_nsini   = -1,
     @p_ini     = 0,
     @p_fin     = 10000000,
     @p_Export  = 1;
GO
