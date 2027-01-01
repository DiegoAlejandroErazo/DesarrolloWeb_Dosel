import { ChevronRight } from 'lucide-react';
import { useEffect, useId, useState } from 'react';

const aTexto = (n) => String(n).replace('.', ',');
const redondear = (n, paso) => Number((Math.round(n / paso) * paso).toFixed(2));

/** Deslizador con cifra editable. */
export function ControlNumero({ nombre, valor, min, max, paso, unidad, alCambiar }) {
  const id = useId();
  const [texto, setTexto] = useState(aTexto(valor));
  useEffect(() => setTexto(aTexto(valor)), [valor]);

  const confirmar = () => {
    const n = Number(texto.replace(',', '.'));
    if (texto.trim() === '' || Number.isNaN(n)) { setTexto(aTexto(valor)); return; }
    const limpio = redondear(Math.min(max, Math.max(min, n)), paso);
    setTexto(aTexto(limpio));
    if (limpio !== valor) alCambiar(limpio);
  };

  return (
    <div className="control">
      <label htmlFor={id}>{nombre}</label>
      <input
        id={id} type="range" min={min} max={max} step={paso} value={valor}
        style={{ '--avance': `${((valor - min) / (max - min)) * 100}%` }}
        onChange={(e) => alCambiar(Number(e.target.value))}
      />
      <span className="cifra">
        <input
          type="text" inputMode="decimal" value={texto} aria-label={`${nombre}, valor exacto`}
          onChange={(e) => setTexto(e.target.value)} onBlur={confirmar}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        {unidad && <span aria-hidden="true">{unidad}</span>}
      </span>
    </div>
  );
}

export function ControlColor({ nombre, valor, alCambiar }) {
  const id = useId();
  return (
    <div className="control control-color">
      <label htmlFor={id}>{nombre}</label>
      <span className="codigo">{valor.toUpperCase()}</span>
      <input id={id} type="color" value={valor} onChange={(e) => alCambiar(e.target.value.toUpperCase())} />
    </div>
  );
}

export function Interruptor({ nombre, activo, alCambiar }) {
  return (
    <label className="control interruptor">
      <span>{nombre}</span>
      <input type="checkbox" role="switch" checked={activo} onChange={(e) => alCambiar(e.target.checked)} />
    </label>
  );
}

/** Sección plegable: cerrada muestra un resumen de sus valores. */
export function Seccion({ icono: Icono, titulo, resumen, abierta = false, children }) {
  return (
    <details className="plegable" open={abierta}>
      <summary>
        <Icono size={16} aria-hidden="true" />
        <span className="plegable-titulo">{titulo}</span>
        <span className="plegable-resumen">{resumen}</span>
        <ChevronRight size={16} className="flecha" aria-hidden="true" />
      </summary>
      <div className="plegable-cuerpo">{children}</div>
    </details>
  );
}
