import { Copy, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAviso } from '../componentes/Avisos.jsx';
import Barra from '../componentes/Barra.jsx';
import { ORDENES } from '../componentes/Biblioteca.jsx';
import Dialogo from '../componentes/Dialogo.jsx';
import { Cargando, ErrorCarga } from '../componentes/Estados.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { useTitulo } from '../hooks/useTitulo.js';
import { urlArchivo } from '../servicios/api.js';
import { eliminarArbol, listarArboles } from '../servicios/arboles.js';
import { listarCategorias } from '../servicios/categorias.js';
import { contar, formatoEntero, formatoFecha, formatoMetros } from '../utilidades/formato.js';

const POR_PAGINA = 10;

/** Tabla con todos los registros: buscar, ordenar, paginar, abrir, duplicar y eliminar. */
export default function Catalogo() {
  useTitulo('Catálogo');
  const avisar = useAviso();
  // Los filtros viven en la URL: se pueden compartir y el botón Atrás funciona.
  const [parametros, setParametros] = useSearchParams();
  const filtros = Object.fromEntries(parametros);
  const [texto, setTexto] = useState(filtros.buscar ?? '');
  const [porEliminar, setPorEliminar] = useState(null);

  const cambiar = (cambios, opciones) =>
    setParametros((previos) => {
      const nuevos = new URLSearchParams(previos);
      nuevos.delete('pagina');
      for (const [clave, valor] of Object.entries(cambios)) {
        if (valor) nuevos.set(clave, valor);
        else nuevos.delete(clave);
      }
      return nuevos;
    }, opciones);

  useEffect(() => {
    if (texto.trim() === (filtros.buscar ?? '')) return undefined;
    const reloj = setTimeout(() => cambiar({ buscar: texto.trim() }, { replace: true }), 300);
    return () => clearTimeout(reloj);
  }, [texto]);
  useEffect(() => { if (!filtros.buscar) setTexto(''); }, [filtros.buscar]);

  const categorias = useConsulta(listarCategorias);
  const { datos, error, cargando, recargar } = useConsulta(
    (senal) => listarArboles({ ...filtros, limite: POR_PAGINA }, senal),
    [parametros.toString()],
  );

  async function eliminar() {
    try {
      const { mensaje } = await eliminarArbol(porEliminar.id);
      avisar(mensaje);
      recargar();
    } catch (fallo) {
      avisar(fallo.message, 'error');
    }
    setPorEliminar(null);
  }

  const hayFiltros = Boolean(filtros.buscar || filtros.categoria || filtros.etiqueta);
  const paginacion = datos?.paginacion;

  return (
    <div className="pagina">
      <Barra>
        <Link to="/estudio/nuevo" className="boton boton-principal"><Plus size={16} aria-hidden="true" />Nuevo árbol</Link>
      </Barra>
      <main id="contenido">
        <div className="pagina-titulo">
          <h1>Catálogo</h1>
          <p role="status">{paginacion && contar(paginacion.total, 'árbol', 'árboles')}</p>
        </div>

        <div className="filtros" role="search">
          <label className="buscador">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={texto} maxLength={80} placeholder="Nombre, especie, origen o etiqueta" aria-label="Buscar en el catálogo" onChange={(e) => setTexto(e.target.value)} />
          </label>
          <label>Categoría
            <select value={filtros.categoria ?? ''} onChange={(e) => cambiar({ categoria: e.target.value })}>
              <option value="">Todas</option>
              {categorias.datos?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
          <label>Orden
            <select value={filtros.orden ?? 'recientes'} onChange={(e) => cambiar({ orden: e.target.value })}>
              {Object.entries(ORDENES).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
            </select>
          </label>
          {hayFiltros && <button type="button" className="enlace" onClick={() => setParametros({})}>Quitar filtros</button>}
        </div>

        {error && <ErrorCarga error={error} alReintentar={recargar} />}
        {cargando && !datos && <Cargando texto="Cargando el catálogo" />}
        {datos?.datos.length === 0 && (
          <p className="estado">{hayFiltros ? 'Ningún árbol coincide con estos filtros.' : 'El catálogo está vacío. Crea el primer árbol en el estudio.'}</p>
        )}

        {datos?.datos.length > 0 && (
          <div className="tabla-marco" aria-busy={cargando}>
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Árbol</th><th scope="col">Categoría</th><th scope="col" className="ancha">Etiquetas</th>
                  <th scope="col" className="num">Altura</th><th scope="col" className="num media">Triángulos</th>
                  <th scope="col" className="num media">Exportaciones</th><th scope="col" className="ancha">Actualizado</th>
                  <th scope="col"><span className="oculto">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {datos.datos.map((a) => (
                  <tr key={a.id}>
                    <th scope="row">
                      <Link to={`/estudio/${a.id}`} className="celda-arbol">
                        <span className="arbol-imagen">{a.miniatura_url && <img src={urlArchivo(a.miniatura_url)} alt="" loading="lazy" />}</span>
                        <span><b>{a.nombre}</b><i>{a.nombre_cientifico}</i></span>
                      </Link>
                    </th>
                    <td><span className="categoria-marca"><i style={{ background: a.categoria.color }} aria-hidden="true" />{a.categoria.nombre}</span></td>
                    <td className="ancha">
                      <span className="etiquetas-celda">{a.etiquetas.map((e) => (
                        <button key={e} type="button" className="enlace" onClick={() => cambiar({ etiqueta: e })}>{e}</button>
                      ))}</span>
                    </td>
                    <td className="num">{formatoMetros(a.forma.altura)}</td>
                    <td className="num media">{formatoEntero(a.triangulos)}</td>
                    <td className="num media">{formatoEntero(a.descargas)}</td>
                    <td className="ancha">{formatoFecha(a.actualizado_en)}</td>
                    <td>
                      <span className="fila-acciones">
                        <Link className="icono" to={`/estudio/${a.id}`} title="Abrir en el estudio" aria-label={`Abrir ${a.nombre}`}><Pencil size={16} /></Link>
                        <Link className="icono" to={`/estudio/nuevo?desde=${a.id}`} title="Usar como base" aria-label={`Crear un árbol a partir de ${a.nombre}`}><Copy size={16} /></Link>
                        <button type="button" className="icono icono-peligro" title="Eliminar" aria-label={`Eliminar ${a.nombre}`} onClick={() => setPorEliminar(a)}><Trash2 size={16} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {paginacion?.paginas > 1 && (
          <nav className="paginas" aria-label="Páginas">
            <button type="button" className="boton" disabled={paginacion.pagina <= 1} onClick={() => cambiar({ pagina: paginacion.pagina - 1 })}>Anterior</button>
            <span>Página {paginacion.pagina} de {paginacion.paginas}</span>
            <button type="button" className="boton" disabled={paginacion.pagina >= paginacion.paginas} onClick={() => cambiar({ pagina: paginacion.pagina + 1 })}>Siguiente</button>
          </nav>
        )}
      </main>

      {porEliminar && (
        <Dialogo titulo={`¿Eliminar ${porEliminar.nombre}?`} accion="Eliminar árbol" alConfirmar={eliminar} alCerrar={() => setPorEliminar(null)}>
          <p>Se borrarán su ficha, sus parámetros y su miniatura. No se puede deshacer.</p>
        </Dialogo>
      )}
    </div>
  );
}
