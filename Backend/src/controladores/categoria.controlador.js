import * as categorias from '../repositorios/categoria.repositorio.js';
import { noEncontrado } from '../utilidades/error-http.js';

async function exigir(id) {
  const categoria = await categorias.buscarPorId(id);
  if (!categoria) throw noEncontrado(`la categoría ${id}`);
  return categoria;
}

export async function listar(_req, res) {
  res.json({ datos: await categorias.listar() });
}

export async function obtener(req, res) {
  res.json({ datos: await exigir(req.valido.params.id) });
}

export async function crear(req, res) {
  const categoria = await categorias.crear(req.valido.body);
  res.status(201).location(`/api/categorias/${categoria.id}`).json({ datos: categoria });
}

export async function actualizar(req, res) {
  const { id } = req.valido.params;
  await exigir(id);
  res.json({ datos: await categorias.actualizar(id, req.valido.body) });
}

export async function eliminar(req, res) {
  const categoria = await exigir(req.valido.params.id);
  await categorias.eliminar(categoria.id);
  res.json({ mensaje: `Se eliminó la categoría "${categoria.nombre}".` });
}
