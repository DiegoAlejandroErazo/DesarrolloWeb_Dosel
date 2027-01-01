import { useId } from 'react';

/** Etiqueta, control, ayuda y error de un campo, enlazados para accesibilidad. */
export default function Campo({ etiqueta, ayuda, error, como: Control = 'input', children, ...resto }) {
  const id = useId();
  const idNota = `${id}-nota`;
  const nota = error ?? ayuda;
  return (
    <div className={error ? 'campo campo-error' : 'campo'}>
      <label htmlFor={id}>{etiqueta}</label>
      <Control id={id} aria-invalid={error ? true : undefined} aria-describedby={nota ? idNota : undefined} {...resto}>
        {children}
      </Control>
      {nota && <p id={idNota} className="nota">{nota}</p>}
    </div>
  );
}
