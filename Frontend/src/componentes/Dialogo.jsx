import { useEffect, useRef } from 'react';

/** Ventana de confirmación para acciones que no se pueden deshacer. */
export default function Dialogo({ titulo, children, accion, cancelar = 'Cancelar', ocupado, alConfirmar, alCerrar }) {
  const ref = useRef();
  useEffect(() => {
    const dialogo = ref.current;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog ref={ref} className="dialogo" onCancel={alCerrar} aria-labelledby="titulo-dialogo">
      <h2 id="titulo-dialogo">{titulo}</h2>
      {children}
      <div className="acciones">
        <button type="button" className="boton" onClick={alCerrar} disabled={ocupado}>{cancelar}</button>
        <button type="button" className="boton boton-peligro" onClick={alConfirmar} disabled={ocupado}>{accion}</button>
      </div>
    </dialog>
  );
}
