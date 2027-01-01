import { useCallback, useReducer } from 'react';

const VENTANA = 700; // ms: mover un deslizador cuenta como un solo paso
const LIMITE = 60;

function reducir(estado, accion) {
  const { pasado, actual, futuro } = estado;
  switch (accion.tipo) {
    case 'cambiar': {
      const siguiente = { ...actual, ...accion.cambios };
      const clave = Object.keys(accion.cambios).join();
      const mismoGesto = clave === estado.clave && accion.momento - estado.momento < VENTANA;
      return {
        pasado: mismoGesto ? pasado : [...pasado, actual].slice(-LIMITE),
        actual: siguiente, futuro: [], clave, momento: accion.momento,
      };
    }
    case 'deshacer':
      if (pasado.length === 0) return estado;
      return { pasado: pasado.slice(0, -1), actual: pasado.at(-1), futuro: [actual, ...futuro] };
    case 'rehacer':
      if (futuro.length === 0) return estado;
      return { pasado: [...pasado, actual], actual: futuro[0], futuro: futuro.slice(1) };
    case 'reiniciar':
      return { pasado: [], actual: accion.valor, futuro: [] };
    default:
      return estado;
  }
}

/** Estado con deshacer y rehacer para los parámetros del árbol. */
export function useHistorial(inicial) {
  const [{ pasado, actual, futuro }, despachar] = useReducer(reducir, { pasado: [], actual: inicial, futuro: [] });
  return {
    actual,
    puedeDeshacer: pasado.length > 0,
    puedeRehacer: futuro.length > 0,
    cambiar: useCallback((cambios) => despachar({ tipo: 'cambiar', cambios, momento: Date.now() }), []),
    deshacer: useCallback(() => despachar({ tipo: 'deshacer' }), []),
    rehacer: useCallback(() => despachar({ tipo: 'rehacer' }), []),
    reiniciar: useCallback((valor) => despachar({ tipo: 'reiniciar', valor }), []),
  };
}
