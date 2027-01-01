import { Link } from 'react-router-dom';

export function Cargando({ texto = 'Cargando' }) {
  return <p className="estado" role="status">{texto}…</p>;
}

export function ErrorCarga({ error, alReintentar }) {
  return (
    <div className="estado" role="alert">
      <p>{error.message}</p>
      {error.estado === 404 ? (
        <Link to="/catalogo" className="boton">Ir al catálogo</Link>
      ) : (
        <button type="button" className="boton" onClick={alReintentar}>Reintentar</button>
      )}
    </div>
  );
}
