import * as arboles from '../repositorios/arbol.repositorio.js';
import { borrarMiniatura, comprobarMiniatura } from '../utilidades/archivos.js';
import { noEncontrado } from '../utilidades/error-http.js';

async function exigir(id) {
  const arbol = await arboles.buscarPorId(id);
  if (!arbol) throw noEncontrado(`el árbol ${id}`);
  return arbol;
}

/** Borra la imagen del disco si ningún árbol la usa ya. */
async function limpiarMiniatura(nombre) {
  if (nombre && !(await arboles.miniaturaEnUso(nombre))) await borrarMiniatura(nombre);
}

export async function listar(req, res) {
  const { pagina, limite } = req.valido.query;
  const { arboles: datos, total } = await arboles.listar(req.valido.query);
  res.json({
    datos,
    paginacion: { pagina, limite, total, paginas: Math.max(1, Math.ceil(total / limite)) },
  });
}

export async function obtener(req, res) {
  res.json({ datos: await exigir(req.valido.params.id) });
}

export async function crear(req, res) {
  await comprobarMiniatura(req.valido.body.miniatura);
  const arbol = await arboles.crear(req.valido.body);
  res.status(201).location(`/api/arboles/${arbol.id}`).json({ datos: arbol });
}

/** Atiende PUT (todos los campos) y PATCH (solo algunos). */
export async function actualizar(req, res) {
  const anterior = await exigir(req.valido.params.id);
  const cambios = req.valido.body;
  await comprobarMiniatura(cambios.miniatura);
  const arbol = await arboles.actualizar(anterior.id, cambios);
  if (arbol.miniatura !== anterior.miniatura) await limpiarMiniatura(anterior.miniatura);
  res.json({ datos: arbol });
}

export async function eliminar(req, res) {
  const arbol = await exigir(req.valido.params.id);
  await arboles.eliminar(arbol.id);
  await limpiarMiniatura(arbol.miniatura);
  res.json({ mensaje: `Se eliminó el árbol "${arbol.nombre}".` });
}

/** El .glb se genera en el navegador; aquí solo se cuenta la descarga. */
export async function registrarDescarga(req, res) {
  const { id } = await exigir(req.valido.params.id);
  await arboles.sumarDescarga(id);
  const { descargas } = await arboles.buscarPorId(id);
  res.status(201).json({ datos: { id, descargas } });
}

export async function estadisticas(_req, res) {
  res.json({ datos: await arboles.resumir() });
}
