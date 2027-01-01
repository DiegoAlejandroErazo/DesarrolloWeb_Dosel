import { useEffect } from 'react';

export function useTitulo(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | Dosel` : 'Dosel, árboles 3D';
  }, [titulo]);
}
