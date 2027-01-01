import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Barra from '../componentes/Barra.jsx';
import { Cargando, ErrorCarga } from '../componentes/Estados.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { useTitulo } from '../hooks/useTitulo.js';
import { urlArchivo } from '../servicios/api.js';
import { listarArboles, obtenerEstadisticas } from '../servicios/arboles.js';
import { listarCategorias } from '../servicios/categorias.js';
import { contar, formatoEntero, formatoMetros } from '../utilidades/formato.js';

/** Resumen del catálogo. Todos los árboles se comparan a la misma escala. */
export default function Panel() {
  useTitulo('Panel');
  const { datos, error, recargar } = useConsulta(async (senal) => {
    const [lista, categorias, resumen] = await Promise.all([
      listarArboles({ limite: 60, orden: 'altos' }, senal), listarCategorias(senal), obtenerEstadisticas(senal),
    ]);
    return { arboles: lista.datos, categorias, resumen };
  });

  return (
    <div className="pagina">
      <Barra>
        <Link to="/estudio/nuevo" className="boton boton-principal"><Plus size={16} aria-hidden="true" />Nuevo árbol</Link>
      </Barra>
      <main id="contenido">
        <div className="pagina-titulo"><h1>Panel</h1></div>
        {error && <ErrorCarga error={error} alReintentar={recargar} />}
        {!datos && !error && <Cargando texto="Cargando el resumen" />}
        {datos && (
          <>
            <dl className="cifras">
              <div><dt>Árboles</dt><dd>{formatoEntero(datos.resumen.arboles)}</dd></div>
              <div><dt>Categorías</dt><dd>{formatoEntero(datos.resumen.categorias)}</dd></div>
              <div><dt>Triángulos en total</dt><dd>{formatoEntero(datos.resumen.triangulos)}</dd></div>
              <div><dt>Exportaciones</dt><dd>{formatoEntero(datos.resumen.descargas)}</dd></div>
            </dl>
            {datos.arboles.length > 0 && <Alineacion arboles={datos.arboles} maxima={datos.resumen.altura_maxima} />}
            <section>
              <h2>Árboles por categoría</h2>
              <ul className="barras">
                {datos.categorias.map((c) => (
                  <li key={c.id}>
                    <Link to={`/catalogo?categoria=${c.id}`}>{c.nombre}</Link>
                    <span className="barra-dato"><i style={{ width: `${(c.total_arboles / Math.max(1, ...datos.categorias.map((x) => x.total_arboles))) * 100}%`, background: c.color }} /></span>
                    <span>{contar(c.total_arboles, 'árbol', 'árboles')}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

/**
 * Coloca los árboles sobre una misma línea de suelo. Cada miniatura está
 * recortada al contorno del árbol, así que su alto en pantalla es proporcional
 * a su altura real.
 */
function Alineacion({ arboles, maxima }) {
  const marco = useRef();
  const [ancho, setAncho] = useState(0);
  const [proporciones, setProporciones] = useState({});
  useEffect(() => {
    const observador = new ResizeObserver(([e]) => setAncho(e.contentRect.width));
    observador.observe(marco.current);
    return () => observador.disconnect();
  }, []);

  const conImagen = arboles.filter((a) => a.miniatura_url);
  const listas = conImagen.every((a) => proporciones[a.id]);
  const metros = conImagen.reduce((suma, a) => suma + a.forma.altura * (proporciones[a.id] ?? 1), 0) + conImagen.length * 0.8;
  const escala = Math.max(5.2, Math.min(330 / maxima, (ancho - 46) / metros)); // píxeles por metro
  const alto = maxima * escala;
  const paso = maxima > 25 ? 10 : 5;

  return (
    <section>
      <h2>A la misma escala</h2>
      <p className="entrada">La figura de la izquierda mide 1,70 m. Elige un árbol para abrirlo en el estudio.</p>
      <div className="alineacion" ref={marco} style={{ '--alto': `${alto + 24}px` }}>
        <div className="alineacion-reglas" aria-hidden="true">
          {Array.from({ length: Math.floor(maxima / paso) }, (_, i) => (i + 1) * paso).map((m) => (
            <span key={m} style={{ bottom: m * escala }}>{m} m</span>
          ))}
        </div>
        <ul style={{ opacity: listas ? 1 : 0 }}>
          <li aria-hidden="true" className="persona" style={{ height: 1.7 * escala, width: 0.55 * escala }} />
          {conImagen.map((a) => (
            <li key={a.id}>
              <Link to={`/estudio/${a.id}`} title={`${a.nombre}, ${formatoMetros(a.forma.altura)}`}>
                <img
                  src={urlArchivo(a.miniatura_url)} alt={`${a.nombre}, ${formatoMetros(a.forma.altura)}`}
                  style={{ height: a.forma.altura * escala, width: a.forma.altura * escala * (proporciones[a.id] ?? 1) }}
                  onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; setProporciones((p) => ({ ...p, [a.id]: w / h })); }}
                />
                <span className="alineacion-nombre">{a.nombre}<br />{formatoMetros(a.forma.altura)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
