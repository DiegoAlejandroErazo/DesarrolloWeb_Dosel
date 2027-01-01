import { NavLink } from 'react-router-dom';

const SECCIONES = [
  ['/estudio/portada', 'Estudio'],
  ['/catalogo', 'Catálogo'],
  ['/categorias', 'Categorías'],
  ['/panel', 'Panel'],
];

/** Barra superior. Cada página aporta sus propias acciones a la derecha. */
export default function Barra({ enEstudio = false, children }) {
  return (
    <header className="barra">
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <NavLink to="/estudio/portada" className="marca">
        <img src="/icono.svg" alt="" width="28" height="28" />
        Dosel
      </NavLink>
      <nav aria-label="Principal">
        {SECCIONES.map(([ruta, nombre]) => (
          <NavLink key={ruta} to={ruta} className={({ isActive }) => (isActive || (enEstudio && nombre === 'Estudio') ? 'activa' : '')}>
            {nombre}
          </NavLink>
        ))}
      </nav>
      <div className="barra-acciones">{children}</div>
    </header>
  );
}
