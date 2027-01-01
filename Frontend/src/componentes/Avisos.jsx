import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ContextoAvisos = createContext(() => {});

/** useAviso()('Árbol guardado.') muestra un mensaje breve en pantalla. */
export const useAviso = () => useContext(ContextoAvisos);

export function ProveedorAvisos({ children }) {
  const [aviso, setAviso] = useState(null);
  const reloj = useRef();

  const mostrar = useCallback((mensaje, tipo = 'exito') => {
    clearTimeout(reloj.current);
    setAviso({ mensaje, tipo });
    reloj.current = setTimeout(() => setAviso(null), 5000);
  }, []);

  return (
    <ContextoAvisos.Provider value={mostrar}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {aviso && <p className={`aviso aviso-${aviso.tipo}`}>{aviso.mensaje}</p>}
      </div>
    </ContextoAvisos.Provider>
  );
}
