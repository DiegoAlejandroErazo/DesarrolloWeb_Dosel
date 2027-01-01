import * as THREE from 'three';
import { generarArbol } from './generador.js';
import { texturaHoja, texturasCorteza } from './texturas.js';

/** Reloj y fuerza del viento, compartidos por todos los materiales en pantalla. */
export const viento = { tiempo: { value: 0 }, fuerza: { value: 0 }, altura: { value: 10 } };

const MECER = /* glsl */ `
  #include <begin_vertex>
  float altoRel = clamp(position.y / uAltura, 0.0, 1.0);
  float vaiven = sin(uTiempo * 1.1 + position.x * 0.12) + 0.5 * sin(uTiempo * 2.3 + position.z * 0.2);
  transformed.xz += vec2(vaiven, vaiven * 0.6) * altoRel * altoRel * uFuerza * uAltura * 0.006;
`;
const ALETEAR = /* glsl */ `
  transformed += normal * sin(uTiempo * 5.0 + position.x * 3.1 + position.y * 2.3 + position.z * 2.7) * uv.y * uFuerza * uAltura * 0.0028;
`;

function conViento(material, esHoja) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTiempo = viento.tiempo;
    shader.uniforms.uFuerza = viento.fuerza;
    shader.uniforms.uAltura = viento.altura;
    shader.vertexShader = `uniform float uTiempo, uFuerza, uAltura;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', MECER + (esHoja ? ALETEAR : ''));
    if (esHoja) {
      // Las normales apuntan hacia afuera de la copa: no se invierten en la cara posterior.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
      );
    }
  };
  material.customProgramCacheKey = () => (esHoja ? 'hoja' : 'madera');
  return material;
}

/** Construye el árbol completo: geometría más materiales. */
export function construirArbol(forma) {
  const { madera, hojas, limites, datos } = generarArbol(forma);
  const { mapa, mapaNormal } = texturasCorteza(forma.corteza);

  const materialMadera = conViento(new THREE.MeshStandardMaterial({
    name: 'Corteza', color: forma.color_corteza, map: mapa, normalMap: mapaNormal, roughness: 0.95,
  }), false);
  const materialHojas = conViento(new THREE.MeshStandardMaterial({
    name: 'Hojas', map: texturaHoja(forma.hoja), vertexColors: true, roughness: 0.72,
    alphaTest: 0.48, side: THREE.DoubleSide,
  }), true);

  const grupo = new THREE.Group();
  grupo.name = 'Arbol';
  const mallaMadera = new THREE.Mesh(madera, materialMadera);
  mallaMadera.name = 'Madera';
  const mallaHojas = new THREE.Mesh(hojas, materialHojas);
  mallaHojas.name = 'Hojas';
  for (const m of [mallaMadera, mallaHojas]) { m.castShadow = true; m.receiveShadow = true; }
  grupo.add(mallaMadera, mallaHojas);
  return { grupo, limites, datos };
}

export function liberarArbol(grupo) {
  grupo.traverse((h) => {
    if (h.isMesh) { h.geometry.dispose(); h.material.dispose(); }
  });
}
