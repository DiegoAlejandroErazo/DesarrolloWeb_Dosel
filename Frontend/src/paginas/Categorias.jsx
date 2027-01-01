import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAviso } from '../componentes/Avisos.jsx';
import Barra from '../componentes/Barra.jsx';
import Campo from '../componentes/Campo.jsx';
import Dialogo from '../componentes/Dialogo.jsx';
import { Cargando, ErrorCarga } from '../componentes/Estados.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { useTitulo } from '../hooks/useTitulo.js';
import { actualizarCategoria, crearCategoria, eliminarCategoria, listarCategorias } from '../servicios/categorias.js';
import { contar } from '../utilidades/formato.js';
import { validarCategoria } from '../utilidades/validaciones.js';

const NUEVA = { nombre: '', descripcion: '', color: '#8fc04a' };

export default function Categorias() {
  useTitulo('Categorías');
  const avisar = useAviso();
  const { datos: categorias, error, recargar } = useConsulta(listarCategorias);
  const [enEdicion, setEnEdicion] = useState(null); // null, 'nueva' o el id de la categoría
  const [porEliminar, setPorEliminar] = useState(null);

  if (error) return <div className="pagina"><Barra /><ErrorCarga error={error} alReintentar={recargar} /></div>;
  if (!categorias) return <div className="pagina"><Barra /><Cargando texto="Cargando categorías" /></div>;

  async function eliminar() {
    try {
      const { mensaje } = await eliminarCategoria(porEliminar.id);
      avisar(mensaje);
      recargar();
    } catch (fallo) {
      avisar(fallo.message, 'error');
    }
    setPorEliminar(null);
  }

  const alGuardar = (mensaje) => { avisar(mensaje); setEnEdicion(null); recargar(); };

  return (
    <div className="pagina">
      <Barra>
        <button type="button" className="boton boton-principal" onClick={() => setEnEdicion('nueva')} disabled={enEdicion === 'nueva'}>
          <Plus size={16} aria-hidden="true" />Crear categoría
        </button>
      </Barra>
      <main id="contenido">
        <div className="pagina-titulo">
          <h1>Categorías</h1>
          <p>El color identifica a cada categoría en la biblioteca, el catálogo y el panel.</p>
        </div>

        <ul className="categorias">
          {enEdicion === 'nueva' && (
            <li><FormularioCategoria inicial={NUEVA} alGuardar={alGuardar} alCancelar={() => setEnEdicion(null)} /></li>
          )}
          {categorias.map((c) => (
            <li key={c.id}>
              {enEdicion === c.id ? (
                <FormularioCategoria inicial={c} alGuardar={alGuardar} alCancelar={() => setEnEdicion(null)} />
              ) : (
                <div className="categoria">
                  <span className="categoria-color" style={{ '--fondo': c.color }} aria-hidden="true" />
                  <div className="categoria-texto">
                    <h2>{c.nombre}</h2>
                    <p>{c.descripcion}</p>
                  </div>
                  <Link to={`/catalogo?categoria=${c.id}`}>{contar(c.total_arboles, 'árbol', 'árboles')}</Link>
                  <div className="acciones">
                    <button type="button" className="icono" title="Editar" aria-label={`Editar ${c.nombre}`} onClick={() => setEnEdicion(c.id)}><Pencil size={16} /></button>
                    <button type="button" className="icono icono-peligro" title="Eliminar" aria-label={`Eliminar ${c.nombre}`} onClick={() => setPorEliminar(c)}><Trash2 size={16} /></button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </main>

      {porEliminar && (
        <Dialogo titulo={`¿Eliminar ${porEliminar.nombre}?`} accion="Eliminar categoría" alConfirmar={eliminar} alCerrar={() => setPorEliminar(null)}>
          <p>
            {porEliminar.total_arboles > 0
              ? `Tiene ${contar(porEliminar.total_arboles, 'árbol', 'árboles')}. Muévelos a otra categoría antes de eliminarla.`
              : 'No tiene árboles. Esta acción no se puede deshacer.'}
          </p>
        </Dialogo>
      )}
    </div>
  );
}

function FormularioCategoria({ inicial, alGuardar, alCancelar }) {
  const [campos, setCampos] = useState({ nombre: inicial.nombre, descripcion: inicial.descripcion, color: inicial.color });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const enlazar = (nombre) => ({
    value: campos[nombre],
    error: errores[nombre],
    onChange: (e) => { setCampos({ ...campos, [nombre]: e.target.value }); setErrores({ ...errores, [nombre]: undefined }); },
  });

  async function guardar(evento) {
    evento.preventDefault();
    const encontrados = validarCategoria(campos);
    if (Object.keys(encontrados).length > 0) { setErrores(encontrados); return; }
    setGuardando(true);
    try {
      const guardada = inicial.id ? await actualizarCategoria(inicial.id, campos) : await crearCategoria(campos);
      alGuardar(inicial.id ? 'Cambios guardados.' : `Se creó la categoría "${guardada.nombre}".`);
    } catch (fallo) {
      setErrores(fallo.detalles?.length ? fallo.porCampo : { nombre: fallo.message });
      setGuardando(false);
    }
  }

  return (
    <form className="categoria-formulario" onSubmit={guardar} noValidate>
      <Campo etiqueta="Color" type="color" {...enlazar('color')} />
      <Campo etiqueta="Nombre" maxLength={60} autoFocus {...enlazar('nombre')} />
      <Campo etiqueta="Descripción" maxLength={255} {...enlazar('descripcion')} />
      <div className="acciones">
        <button type="submit" className="boton boton-principal" disabled={guardando}>{inicial.id ? 'Guardar cambios' : 'Crear categoría'}</button>
        <button type="button" className="boton" onClick={alCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
