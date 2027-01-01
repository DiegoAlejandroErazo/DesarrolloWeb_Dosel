import { useCallback, useEffect, useState } from 'react';

/**
 * Pide datos a la API y expone el estado de la petición. Si las dependencias
 * cambian antes de recibir respuesta, cancela la petición anterior.
 */
export function useConsulta(consultar, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setEstado((previo) => ({ ...previo, error: null, cargando: true }));
    consultar(control.signal)
      .then((datos) => setEstado({ datos, error: null, cargando: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setEstado({ datos: null, error, cargando: false });
      });
    return () => control.abort();
  }, [...dependencias, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  return { ...estado, recargar };
}
