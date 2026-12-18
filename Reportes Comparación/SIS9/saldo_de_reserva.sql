USE SisGlobal_AG01;
GO

-- Indicador 87. El SP usa únicamente fecha de corte.
EXEC dbo.SaldoReserva
     @cramo   = -1,
     @p_fhasta = '31/12/2025',
     @p_nsini = -1,
     @p_ini   = 0,
     @p_fin   = 10000000,
     @p_Export = 1;
GO
