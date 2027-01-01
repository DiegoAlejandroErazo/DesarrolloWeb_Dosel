import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { construirArbol, liberarArbol } from './modelo.js';

/** Genera el árbol y lo convierte en un .glb con geometría, texturas y materiales. */
export async function exportarGlb(forma, nombre) {
  const { grupo } = construirArbol(forma);
  grupo.name = nombre;
  try {
    const contenido = await new GLTFExporter().parseAsync(grupo, { binary: true });
    return new Blob([contenido], { type: 'model/gltf-binary' });
  } finally {
    liberarArbol(grupo);
  }
}

export function descargarArchivo(blob, nombre) {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}
