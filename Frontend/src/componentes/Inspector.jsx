import { Dices, GitFork, Leaf, Palmtree, RotateCcw, Star, TreeDeciduous } from 'lucide-react';
import { useState } from 'react';
import {
  CORTEZAS, ESTACIONES, FOLLAJE, HOJAS, PENCAS, RAMAS, SILUETAS, TRONCO, cambiarSilueta, nuevaSemilla,
} from '../arbol/parametros.js';
import { vistaTextura } from '../arbol/texturas.js';
import { formatoMetros } from '../utilidades/formato.js';
import { LICENCIAS } from '../utilidades/validaciones.js';
import Campo from './Campo.jsx';
import { ControlColor, ControlNumero, Interruptor, Seccion } from './Controles.jsx';

export const PESTANAS = { forma: 'Forma', color: 'Color', escena: 'Escena', ficha: 'Ficha' };

/** Panel derecho: todos los parámetros del árbol abierto. */
export default function Inspector({
  pestana, alCambiarPestana, ficha, errores, alCambiarFicha, forma, alCambiarForma, escena, alCambiarEscena,
  categorias, arbol, alDestacar, sucio, alRestablecer, alCopiar, alEliminar, ocupado,
}) {
  const etiquetas = ficha.etiquetas.split(',').map((e) => e.trim()).filter(Boolean);
  return (
    <aside className="panel inspector" aria-label="Inspector">
      <div className="inspector-cabeza">
        <div>
          <h1>{ficha.nombre || 'Árbol nuevo'}</h1>
          <p className="cientifico">{ficha.nombre_cientifico || 'Sin nombre científico'}</p>
        </div>
        {arbol && (
          <button type="button" className="icono" aria-pressed={arbol.destacado} title={arbol.destacado ? 'Quitar de la portada' : 'Usar como portada'} aria-label="Usar como portada" onClick={alDestacar}>
            <Star size={18} fill={arbol.destacado ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>
      {etiquetas.length > 0 && <ul className="etiquetas">{etiquetas.map((e) => <li key={e}>{e}</li>)}</ul>}

      <div className="pestanas" role="tablist" aria-label="Parámetros">
        {Object.entries(PESTANAS).map(([valor, nombre]) => (
          <button key={valor} type="button" role="tab" id={`tab-${valor}`} aria-selected={pestana === valor} aria-controls="panel-parametros" onClick={() => alCambiarPestana(valor)}>
            {nombre}
            {valor === 'ficha' && Object.values(errores).some(Boolean) && <span className="punto-error" aria-label="con errores" />}
          </button>
        ))}
      </div>

      <div className="inspector-cuerpo" id="panel-parametros" role="tabpanel" aria-labelledby={`tab-${pestana}`}>
        {pestana === 'forma' && <Forma forma={forma} alCambiar={alCambiarForma} />}
        {pestana === 'color' && <Color forma={forma} alCambiar={alCambiarForma} />}
        {pestana === 'escena' && <Escena escena={escena} alCambiar={alCambiarEscena} />}
        {pestana === 'ficha' && (
          <Ficha ficha={ficha} errores={errores} alCambiar={alCambiarFicha} categorias={categorias}>
            {arbol && (
              <div className="ficha-acciones">
                <button type="button" className="boton" onClick={alCopiar} disabled={ocupado}>Guardar como copia</button>
                <button type="button" className="enlace enlace-peligro" onClick={alEliminar} disabled={ocupado}>Eliminar árbol</button>
              </div>
            )}
          </Ficha>
        )}
      </div>

      <div className="inspector-pie">
        <button type="button" className="boton" onClick={alRestablecer} disabled={!sucio}>
          <RotateCcw size={15} aria-hidden="true" />{arbol ? 'Descartar cambios' : 'Empezar de nuevo'}
        </button>
      </div>
    </aside>
  );
}

const Controles = ({ lista, forma, alCambiar }) => lista.map(({ campo, ...c }) => (
  <ControlNumero key={campo} {...c} valor={forma[campo]} alCambiar={(valor) => alCambiar({ [campo]: valor })} />
));

function Forma({ forma, alCambiar }) {
  const palma = forma.silueta === 'palma';
  const [texto, setTexto] = useState(null);
  const confirmarSemilla = () => {
    const n = Number.parseInt(texto, 10);
    if (n >= 0 && n <= 999999 && n !== forma.semilla) alCambiar({ semilla: n });
    setTexto(null);
  };
  return (
    <>
      <div className="semilla">
        <label>Semilla
          <input inputMode="numeric" value={texto ?? forma.semilla} maxLength={6} onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))} onBlur={confirmarSemilla} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <button type="button" className="boton boton-tenue" onClick={() => alCambiar({ semilla: nuevaSemilla() })}>
          <Dices size={16} aria-hidden="true" />Variar
        </button>
      </div>
      <label className="control control-lista">Silueta
        <select value={forma.silueta} onChange={(e) => alCambiar(cambiarSilueta(forma, e.target.value))}>
          {Object.entries(SILUETAS).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
        </select>
      </label>
      <Seccion icono={TreeDeciduous} titulo={palma ? 'Estípite' : 'Tronco'} resumen={formatoMetros(forma.altura)} abierta>
        <Controles lista={TRONCO} forma={forma} alCambiar={alCambiar} />
      </Seccion>
      {palma ? (
        <Seccion icono={Palmtree} titulo="Pencas" resumen={String(forma.ramas)} abierta>
          <Controles lista={PENCAS} forma={forma} alCambiar={alCambiar} />
        </Seccion>
      ) : (
        <>
          <Seccion icono={GitFork} titulo="Ramas" resumen={`${forma.ramas} en ${forma.niveles} ${forma.niveles === 1 ? 'nivel' : 'niveles'}`} abierta>
            <Controles lista={RAMAS} forma={forma} alCambiar={alCambiar} />
          </Seccion>
          <Seccion icono={Leaf} titulo="Follaje" resumen={`Densidad ${String(forma.densidad).replace('.', ',')}`} abierta>
            <Controles lista={FOLLAJE} forma={forma} alCambiar={alCambiar} />
          </Seccion>
        </>
      )}
    </>
  );
}

function Color({ forma, alCambiar }) {
  const palma = forma.silueta === 'palma';
  return (
    <>
      {!palma && (
        <fieldset className="grupo">
          <legend>Estación</legend>
          <div className="estaciones">
            {Object.entries(ESTACIONES).map(([nombre, cambios]) => (
              <button key={nombre} type="button" onClick={() => alCambiar(cambios)}>
                <span aria-hidden="true" style={{ background: cambios.color_hoja ? `linear-gradient(135deg, ${cambios.color_hoja} 50%, ${cambios.color_hoja_2} 50%)` : '#8a7a68' }} />
                {nombre}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset className="grupo">
        <legend>Hojas</legend>
        {!palma && (
          <div className="muestrario" role="radiogroup" aria-label="Tipo de hoja">
            {Object.entries(HOJAS).filter(([valor]) => valor !== 'palma').map(([valor, nombre]) => (
              <button key={valor} type="button" role="radio" aria-checked={forma.hoja === valor} title={nombre} onClick={() => alCambiar({ hoja: valor })}>
                <span className="muestra-hoja" style={{ background: forma.color_hoja, maskImage: `url(${vistaTextura('hoja', valor)})` }} />
                {nombre}
              </button>
            ))}
          </div>
        )}
        <ControlColor nombre="Color principal" valor={forma.color_hoja} alCambiar={(v) => alCambiar({ color_hoja: v })} />
        <ControlColor nombre="Color secundario" valor={forma.color_hoja_2} alCambiar={(v) => alCambiar({ color_hoja_2: v })} />
      </fieldset>
      <fieldset className="grupo">
        <legend>Corteza</legend>
        <div className="muestrario" role="radiogroup" aria-label="Tipo de corteza">
          {Object.entries(CORTEZAS).map(([valor, nombre]) => (
            <button key={valor} type="button" role="radio" aria-checked={forma.corteza === valor} title={nombre} onClick={() => alCambiar({ corteza: valor })}>
              <span className="muestra-corteza" style={{ backgroundColor: forma.color_corteza, backgroundImage: `url(${vistaTextura('corteza', valor)})` }} />
              {nombre}
            </button>
          ))}
        </div>
        <ControlColor nombre="Color" valor={forma.color_corteza} alCambiar={(v) => alCambiar({ color_corteza: v })} />
      </fieldset>
    </>
  );
}

const formatoHora = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

function Escena({ escena, alCambiar }) {
  return (
    <>
      <fieldset className="grupo">
        <legend>Luz y viento</legend>
        <ControlNumero nombre="Hora del día" min={6} max={18} paso={0.25} valor={escena.hora} alCambiar={(hora) => alCambiar({ hora })} />
        <ControlNumero nombre="Viento" min={0} max={3} paso={0.1} valor={escena.viento} alCambiar={(viento) => alCambiar({ viento })} />
        <p className="nota">El sol está en la posición de las {formatoHora(escena.hora)}.</p>
      </fieldset>
      <fieldset className="grupo">
        <legend>Entorno</legend>
        <label className="control control-lista">Fondo
          <select value={escena.fondo} onChange={(e) => alCambiar({ fondo: e.target.value })}>
            <option value="estudio">Estudio</option>
            <option value="dia">Cielo</option>
          </select>
        </label>
        <Interruptor nombre="Cuadrícula de 1 m" activo={escena.cuadricula} alCambiar={(cuadricula) => alCambiar({ cuadricula })} />
        <Interruptor nombre="Persona de 1,70 m" activo={escena.escala} alCambiar={(escala) => alCambiar({ escala })} />
        <Interruptor nombre="Ver la malla" activo={escena.malla} alCambiar={(malla) => alCambiar({ malla })} />
        <Interruptor nombre="Girar solo" activo={escena.giro} alCambiar={(giro) => alCambiar({ giro })} />
      </fieldset>
      <p className="nota">La escena solo cambia lo que ves. No se guarda con el árbol.</p>
    </>
  );
}

function Ficha({ ficha, errores, alCambiar, categorias, children }) {
  const enlazar = (nombre) => ({
    name: nombre, value: ficha[nombre], error: errores[nombre],
    onChange: (e) => alCambiar({ [nombre]: e.target.value }),
  });
  return (
    <div className="ficha">
      <Campo etiqueta="Nombre" maxLength={80} autoComplete="off" {...enlazar('nombre')} />
      <Campo etiqueta="Nombre científico" maxLength={80} autoComplete="off" {...enlazar('nombre_cientifico')} />
      <Campo etiqueta="Categoría" como="select" {...enlazar('categoria_id')}>
        <option value="">Elige una categoría</option>
        {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
      </Campo>
      <Campo etiqueta="Origen" maxLength={60} {...enlazar('origen')} />
      <Campo etiqueta="Descripción" como="textarea" rows={4} maxLength={400} ayuda={`${ficha.descripcion.length} de 400 caracteres.`} {...enlazar('descripcion')} />
      <Campo etiqueta="Autor" maxLength={80} {...enlazar('autor')} />
      <Campo etiqueta="Licencia" como="select" {...enlazar('licencia')}>
        {LICENCIAS.map((l) => <option key={l}>{l}</option>)}
      </Campo>
      <Campo etiqueta="Etiquetas" ayuda="Hasta 6, separadas por comas." autoComplete="off" {...enlazar('etiquetas')} />
      {children}
    </div>
  );
}
