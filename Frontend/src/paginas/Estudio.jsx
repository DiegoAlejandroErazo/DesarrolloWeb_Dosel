import {
  Box, Download, Grid3x3, Maximize, PersonStanding, Redo2, RefreshCw, Save, ScanLine, Undo2, Wind,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { capturarMiniatura } from '../arbol/escena.js';
import { descargarArchivo, exportarGlb } from '../arbol/exportar.js';
import { formaInicial } from '../arbol/parametros.js';
import { useAviso } from '../componentes/Avisos.jsx';
import Barra from '../componentes/Barra.jsx';
import Biblioteca from '../componentes/Biblioteca.jsx';
import Dialogo from '../componentes/Dialogo.jsx';
import { Cargando, ErrorCarga } from '../componentes/Estados.jsx';
import Inspector from '../componentes/Inspector.jsx';
import VisorArbol from '../componentes/VisorArbol.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { useHistorial } from '../hooks/useHistorial.js';
import { useTitulo } from '../hooks/useTitulo.js';
import {
  crearArbol, eliminarArbol, listarArboles, modificarArbol, obtenerArbol, reemplazarArbol, registrarDescarga, subirMiniatura,
} from '../servicios/arboles.js';
import { listarCategorias } from '../servicios/categorias.js';
import { aNombreDeArchivo, formatoEntero, formatoMetros } from '../utilidades/formato.js';
import { separarEtiquetas, validarFicha } from '../utilidades/validaciones.js';

const FICHA_VACIA = {
  nombre: '', nombre_cientifico: '', categoria_id: '', origen: '', descripcion: '', autor: '', licencia: 'CC BY', etiquetas: '',
};
const aFicha = (a) => ({
  nombre: a.nombre, nombre_cientifico: a.nombre_cientifico, categoria_id: String(a.categoria.id), origen: a.origen,
  descripcion: a.descripcion, autor: a.autor, licencia: a.licencia, etiquetas: a.etiquetas.join(', '),
});

/** Decide qué abrir según la dirección: un árbol, uno nuevo o el destacado. */
async function cargar(id, desde, senal) {
  if (id === 'nuevo') {
    const base = desde ? await obtenerArbol(desde, senal) : null;
    return { arbol: null, ficha: base ? { ...aFicha(base), nombre: '' } : FICHA_VACIA, forma: base?.forma ?? formaInicial() };
  }
  let arbol;
  if (id === 'portada') {
    const { datos } = await listarArboles({ limite: 60 }, senal);
    arbol = datos.find((a) => a.destacado) ?? datos[0];
    if (!arbol) return cargar('nuevo', null, senal);
  } else {
    arbol = await obtenerArbol(id, senal);
  }
  return { arbol, ficha: aFicha(arbol), forma: arbol.forma };
}

export default function Estudio() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const avisar = useAviso();

  const [version, setVersion] = useState(0); // al aumentar, la biblioteca se vuelve a pedir
  const carga = useConsulta((senal) => cargar(id, parametros.get('desde'), senal), [id, parametros.get('desde')]);
  const categorias = useConsulta(listarCategorias);

  const [arbol, setArbol] = useState(null);
  const [ficha, setFicha] = useState(FICHA_VACIA);
  const [original, setOriginal] = useState(null); // lo último guardado, para saber si hay cambios
  const [errores, setErrores] = useState({});
  const historial = useHistorial(null);
  const forma = historial.actual;

  const [pestana, setPestana] = useState('forma');
  const [lado, setLado] = useState('biblioteca'); // en móvil solo se ve un panel a la vez
  const [escena, setEscena] = useState({ hora: 10.5, viento: 0, cuadricula: true, escala: false, malla: false, giro: false, fondo: 'estudio' });
  const [vista, setVista] = useState({ nombre: 'perspectiva', version: 0 });
  const [medidas, setMedidas] = useState(null);
  const [llamadas, setLlamadas] = useState(0);
  const [ocupado, setOcupado] = useState(null); // 'guardar' | 'exportar' | 'eliminar'
  const [eliminando, setEliminando] = useState(false);
  const lienzo = useRef();

  const { reiniciar } = historial;
  const abrir = useCallback((nuevo) => {
    setArbol(nuevo.arbol);
    setFicha(nuevo.ficha);
    setOriginal({ ficha: nuevo.ficha, forma: nuevo.forma });
    setErrores({});
    reiniciar(nuevo.forma);
  }, [reiniciar]);

  useEffect(() => {
    if (!carga.datos) return;
    abrir(carga.datos);
    setVista((v) => ({ ...v, version: v.version + 1 }));
    if (!carga.datos.arbol) setPestana((p) => (p === 'escena' ? 'forma' : p));
  }, [carga.datos, abrir]);

  useTitulo(ficha.nombre || 'Árbol nuevo');

  /* ---------- Cambios sin guardar ---------- */
  const formaCambio = useMemo(() => original && JSON.stringify(forma) !== JSON.stringify(original.forma), [forma, original]);
  const sucio = Boolean(formaCambio || (original && JSON.stringify(ficha) !== JSON.stringify(original.ficha)));
  const sucioRef = useRef(false);
  sucioRef.current = sucio;
  const bloqueo = useBlocker(({ currentLocation: a, nextLocation: b }) => sucioRef.current && a.pathname + a.search !== b.pathname + b.search);

  useEffect(() => {
    if (!sucio) return undefined;
    const advertir = (e) => e.preventDefault();
    window.addEventListener('beforeunload', advertir);
    return () => window.removeEventListener('beforeunload', advertir);
  }, [sucio]);

  /* ---------- Acciones ---------- */
  async function guardar({ copia = false } = {}) {
    if (ocupado) return;
    const encontrados = validarFicha(ficha);
    if (Object.keys(encontrados).length > 0) {
      setErrores(encontrados);
      setPestana('ficha');
      setLado('inspector');
      avisar('Completa la ficha del árbol para guardarlo.', 'error');
      setTimeout(() => document.querySelector('.ficha [aria-invalid="true"]')?.focus(), 60);
      return;
    }
    setOcupado('guardar');
    try {
      const crear = copia || !arbol;
      let datosModelo = arbol && { miniatura: arbol.miniatura, triangulos: arbol.triangulos, ramilletes: arbol.ramilletes };
      if (crear || formaCambio) {
        const { imagen, datos } = await capturarMiniatura(forma);
        datosModelo = { miniatura: await subirMiniatura(imagen), triangulos: datos.triangulos, ramilletes: datos.hojas };
      }
      const cuerpo = {
        ...ficha,
        nombre: copia ? `${ficha.nombre.trim().slice(0, 70)} (copia)` : ficha.nombre,
        categoria_id: Number(ficha.categoria_id),
        etiquetas: separarEtiquetas(ficha.etiquetas),
        destacado: !crear && arbol.destacado,
        ...datosModelo,
        forma,
      };
      const guardado = crear ? await crearArbol(cuerpo) : await reemplazarArbol(arbol.id, cuerpo);
      abrir({ arbol: guardado, ficha: aFicha(guardado), forma: guardado.forma });
      setVersion((v) => v + 1);
      avisar(crear ? `"${guardado.nombre}" ya está en la biblioteca.` : 'Cambios guardados.');
      sucioRef.current = false;
      if (crear) navegar(`/estudio/${guardado.id}`);
    } catch (fallo) {
      avisar(fallo.message, 'error');
      if (fallo.porCampo) setErrores(fallo.porCampo);
    } finally {
      setOcupado(null);
    }
  }

  async function exportar() {
    setOcupado('exportar');
    try {
      const nombre = aNombreDeArchivo(ficha.nombre || 'arbol');
      const glb = await exportarGlb(forma, nombre);
      descargarArchivo(glb, `${nombre}.glb`);
      if (arbol) await registrarDescarga(arbol.id);
      avisar(`Se exportó ${nombre}.glb.`);
    } catch (fallo) {
      avisar(`No se pudo exportar: ${fallo.message}`, 'error');
    } finally {
      setOcupado(null);
    }
  }

  async function eliminar() {
    setOcupado('eliminar');
    try {
      const { mensaje } = await eliminarArbol(arbol.id);
      avisar(mensaje);
      setVersion((v) => v + 1);
      sucioRef.current = false;
      navegar('/estudio/portada');
    } catch (fallo) {
      avisar(fallo.message, 'error');
    } finally {
      setEliminando(false);
      setOcupado(null);
    }
  }

  async function destacar() {
    try {
      const { destacado } = await modificarArbol(arbol.id, { destacado: !arbol.destacado });
      setArbol({ ...arbol, destacado });
      avisar(destacado ? 'Este árbol se abrirá al entrar.' : 'Ya no es la portada.');
    } catch (fallo) {
      avisar(fallo.message, 'error');
    }
  }

  // Ctrl+Z, Ctrl+Mayús+Z y Ctrl+S
  const atajos = useRef();
  atajos.current = (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const tecla = e.key.toLowerCase();
    const escribiendo = e.target.matches('textarea, input:not([type="range"])');
    if (tecla === 's') { e.preventDefault(); guardar(); }
    if (tecla === 'z' && !escribiendo) { e.preventDefault(); if (e.shiftKey) historial.rehacer(); else historial.deshacer(); }
  };
  useEffect(() => {
    const escuchar = (e) => atajos.current(e);
    window.addEventListener('keydown', escuchar);
    return () => window.removeEventListener('keydown', escuchar);
  }, []);

  if (carga.error) return <><Barra enEstudio /><ErrorCarga error={carga.error} alReintentar={carga.recargar} /></>;
  if (!forma) return <><Barra enEstudio /><Cargando texto="Cargando el árbol" /></>;

  const alternar = (campo) => () => setEscena({ ...escena, [campo]: !escena[campo] });
  const verDesde = (nombre) => setVista((v) => ({ nombre, version: v.version + 1 }));

  return (
    <div className="estudio">
      <Barra enEstudio>
        <button type="button" className="icono" title="Deshacer (Ctrl+Z)" aria-label="Deshacer" onClick={historial.deshacer} disabled={!historial.puedeDeshacer}><Undo2 size={18} /></button>
        <button type="button" className="icono" title="Rehacer (Ctrl+Mayús+Z)" aria-label="Rehacer" onClick={historial.rehacer} disabled={!historial.puedeRehacer}><Redo2 size={18} /></button>
        <button type="button" className="boton" onClick={() => guardar()} disabled={Boolean(ocupado) || !(sucio || !arbol)}>
          <Save size={16} aria-hidden="true" />{ocupado === 'guardar' ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="boton boton-principal" onClick={exportar} disabled={Boolean(ocupado)}>
          <Download size={16} aria-hidden="true" />{ocupado === 'exportar' ? 'Exportando…' : 'Exportar .glb'}
        </button>
      </Barra>

      <main id="contenido" className={`espacio ver-${lado}`}>
        <div className="cambiar-panel segmentos" role="group" aria-label="Panel visible">
          <button type="button" aria-pressed={lado === 'biblioteca'} onClick={() => setLado('biblioteca')}>Biblioteca</button>
          <button type="button" aria-pressed={lado === 'inspector'} onClick={() => setLado('inspector')}>Inspector</button>
        </div>

        <Biblioteca activo={arbol?.id} categorias={categorias.datos ?? []} version={version} />

        <section className={`lienzo fondo-${escena.fondo}`} ref={lienzo} aria-label="Vista del árbol">
          <VisorArbol forma={forma} nombre={ficha.nombre} escena={escena} vista={vista} alGenerar={setMedidas} alDibujar={setLlamadas} />
          <label className="vista">
            <Box size={16} aria-hidden="true" />
            <select value={vista.nombre} aria-label="Punto de vista" onChange={(e) => verDesde(e.target.value)}>
              <option value="perspectiva">Perspectiva</option>
              <option value="frente">Frente</option>
              <option value="lado">Lado</option>
              <option value="arriba">Arriba</option>
            </select>
          </label>
          <div className="herramientas" role="toolbar" aria-label="Herramientas de la vista">
            <button type="button" onClick={() => verDesde(vista.nombre)}><ScanLine size={17} aria-hidden="true" /><span>Centrar</span></button>
            <button type="button" aria-pressed={escena.cuadricula} onClick={alternar('cuadricula')}><Grid3x3 size={17} aria-hidden="true" /><span>Cuadrícula</span></button>
            <button type="button" aria-pressed={escena.escala} onClick={alternar('escala')}><PersonStanding size={17} aria-hidden="true" /><span>Escala</span></button>
            <button type="button" aria-pressed={escena.malla} onClick={alternar('malla')}><Box size={17} aria-hidden="true" /><span>Malla</span></button>
            <button type="button" aria-pressed={escena.viento > 0} onClick={() => setEscena({ ...escena, viento: escena.viento > 0 ? 0 : 1 })}><Wind size={17} aria-hidden="true" /><span>Viento</span></button>
            <button type="button" aria-pressed={escena.giro} onClick={alternar('giro')}><RefreshCw size={17} aria-hidden="true" /><span>Girar</span></button>
            <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : lienzo.current.requestFullscreen())}><Maximize size={17} aria-hidden="true" /><span>Ampliar</span></button>
          </div>
        </section>

        <Inspector
          pestana={pestana} alCambiarPestana={setPestana}
          ficha={ficha} errores={errores}
          alCambiarFicha={(cambios) => {
            setFicha({ ...ficha, ...cambios });
            setErrores((previos) => ({ ...previos, ...Object.fromEntries(Object.keys(cambios).map((k) => [k, undefined])) }));
          }}
          forma={forma} alCambiarForma={historial.cambiar}
          escena={escena} alCambiarEscena={(cambios) => setEscena({ ...escena, ...cambios })}
          categorias={categorias.datos ?? []} arbol={arbol} alDestacar={destacar}
          sucio={sucio} alRestablecer={() => abrir({ arbol, ...original })}
          alCopiar={() => guardar({ copia: true })} alEliminar={() => setEliminando(true)} ocupado={Boolean(ocupado)}
        />
      </main>

      <footer className="medidor">
        <span className={sucio ? 'medidor-estado sin-guardar' : 'medidor-estado'}>{sucio ? 'Cambios sin guardar' : arbol ? 'Guardado' : 'Árbol nuevo'}</span>
        {medidas && (
          <>
            <span><b>{formatoEntero(medidas.triangulos)}</b> triángulos</span>
            <span><b>{formatoEntero(medidas.hojas)}</b> {forma.silueta === 'palma' ? 'pencas' : 'ramilletes'}</span>
            <span><b>{formatoEntero(medidas.ramas)}</b> ramas</span>
            <span className="medidor-derecha"><b>{formatoMetros(medidas.altura)}</b> de alto, <b>{formatoMetros(medidas.ancho)}</b> de ancho</span>
            <span><b>{llamadas}</b> llamadas de dibujo</span>
            <span>Generado en <b>{medidas.milisegundos} ms</b></span>
          </>
        )}
      </footer>

      {eliminando && (
        <Dialogo titulo={`¿Eliminar ${arbol.nombre}?`} accion="Eliminar árbol" ocupado={ocupado === 'eliminar'} alConfirmar={eliminar} alCerrar={() => setEliminando(false)}>
          <p>Se borrarán su ficha, sus parámetros y su miniatura. No se puede deshacer.</p>
        </Dialogo>
      )}
      {bloqueo.state === 'blocked' && (
        <Dialogo titulo="Hay cambios sin guardar" accion="Descartar cambios" cancelar="Seguir editando" alConfirmar={bloqueo.proceed} alCerrar={bloqueo.reset}>
          <p>Si continúas, se pierde lo que cambiaste en {ficha.nombre || 'este árbol'}.</p>
        </Dialogo>
      )}
    </div>
  );
}
