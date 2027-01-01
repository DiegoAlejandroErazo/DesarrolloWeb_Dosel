import { Check, LayoutGrid, List, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useConsulta } from '../hooks/useConsulta.js';
import { urlArchivo } from '../servicios/api.js';
import { listarArboles } from '../servicios/arboles.js';
import { formatoEntero, formatoMetros } from '../utilidades/formato.js';

export const ORDENES = {
  recientes: 'Más recientes', nombre: 'Nombre (A-Z)', altos: 'Más altos', bajos: 'Más bajos',
  livianos: 'Menos triángulos', detallados: 'Más triángulos', descargados: 'Más exportados',
};

/** Panel izquierdo: busca y elige el árbol que se abre en el visor. */
export default function Biblioteca({ activo, categorias, version }) {
  const [texto, setTexto] = useState('');
  const [filtros, setFiltros] = useState({ orden: 'recientes', limite: 60 });
  const [modo, setModo] = useState('cuadricula');

  // Espera a que la persona deje de escribir antes de consultar la API.
  useEffect(() => {
    const reloj = setTimeout(() => setFiltros((f) => (f.buscar === texto.trim() ? f : { ...f, buscar: texto.trim() })), 250);
    return () => clearTimeout(reloj);
  }, [texto]);

  const { datos, error, recargar } = useConsulta(
    (senal) => listarArboles(filtros, senal),
    [JSON.stringify(filtros), version],
  );
  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });

  return (
    <aside className="panel biblioteca" aria-label="Biblioteca de árboles">
      <div className="panel-titulo">
        <h2>Biblioteca</h2>
        <span className="contador" role="status">{datos ? formatoEntero(datos.paginacion.total) : ''}</span>
      </div>
      <div className="biblioteca-filtros">
        <Link to="/estudio/nuevo" className="boton boton-tenue"><Plus size={16} aria-hidden="true" />Nuevo árbol</Link>
        <label className="buscador">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={texto} maxLength={80} placeholder="Nombre, especie u origen" aria-label="Buscar en la biblioteca" onChange={(e) => setTexto(e.target.value)} />
        </label>
        <div className="par">
          <label>Categoría
            <select value={filtros.categoria ?? ''} onChange={cambiar('categoria')}>
              <option value="">Todas</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
          <label>Orden
            <select value={filtros.orden} onChange={cambiar('orden')}>
              {Object.entries(ORDENES).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
            </select>
          </label>
        </div>
        <div className="segmentos" role="group" aria-label="Presentación">
          <button type="button" aria-pressed={modo === 'cuadricula'} onClick={() => setModo('cuadricula')}><LayoutGrid size={15} aria-hidden="true" />Cuadrícula</button>
          <button type="button" aria-pressed={modo === 'lista'} onClick={() => setModo('lista')}><List size={15} aria-hidden="true" />Lista</button>
        </div>
      </div>

      {error && (
        <div className="panel-vacio" role="alert">
          <p>{error.message}</p>
          <button type="button" className="boton" onClick={recargar}>Reintentar</button>
        </div>
      )}
      {datos?.datos.length === 0 && <p className="panel-vacio">Ningún árbol coincide. Prueba con otro nombre o quita la categoría.</p>}

      <ul className={`arboles arboles-${modo}`}>
        {datos?.datos.map((a) => (
          <li key={a.id}>
            <Link to={`/estudio/${a.id}`} aria-current={activo === a.id ? 'true' : undefined}>
              <span className="arbol-imagen">
                {a.miniatura_url && <img src={urlArchivo(a.miniatura_url)} alt="" loading="lazy" />}
              </span>
              <span className="arbol-nombre"><i style={{ background: a.categoria.color }} aria-hidden="true" />{a.nombre}</span>
              {modo === 'lista' && <span className="arbol-dato">{formatoMetros(a.forma.altura)}, {formatoEntero(a.triangulos)} triángulos</span>}
              {activo === a.id && <Check size={13} className="arbol-marca" aria-hidden="true" />}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
