USE SisGlobal_AG01;
GO

-- Indicador 51. Fecha de corte: 31/12/2025.
EXEC dbo.Proc_GestionSiniestro
     @p_estatus = -1,
     @p_fdesde  = '01/12/2025',
     @p_fhasta  = '31/12/2025',
     @p_ini     = 0,
     @p_fin     = 10000000,
     @p_Export  = 1;
GO
