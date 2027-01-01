import * as THREE from 'three';
import { construirArbol, liberarArbol, viento } from './modelo.js';

export const CAMPO_DE_VISION = 30;

/** Posición del sol y color de la luz según la hora (6 = amanecer, 18 = atardecer). */
export function calcularSol(hora) {
  const t = (hora - 6) / 12;
  const altura = Math.max(0.16, Math.sin(Math.PI * t)) * 1.2;
  const calidez = 1 - Math.min(1, Math.sin(Math.PI * t) * 1.5);
  return {
    direccion: new THREE.Vector3(Math.cos(Math.PI * t) * 1.15, altura, 0.75).normalize(),
    color: new THREE.Color('#fff4e0').lerp(new THREE.Color('#ff9a52'), calidez),
    intensidad: 3.6 - calidez * 1.1,
    cielo: new THREE.Color('#dcebf5').lerp(new THREE.Color('#b9a6c9'), calidez),
    calidez,
  };
}

/** Coloca sol y cielo, y ajusta la zona con sombras al tamaño del árbol. */
export function crearLuces() {
  const sol = new THREE.DirectionalLight();
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.radius = 3;
  const cielo = new THREE.HemisphereLight('#dcebf5', '#8a8f68', 2.1);
  return { sol, cielo };
}

export function orientarLuces({ sol, cielo }, hora, limites) {
  const datos = calcularSol(hora);
  const centro = limites.getCenter(new THREE.Vector3());
  const radio = limites.getSize(new THREE.Vector3()).length() / 2;
  sol.position.copy(centro).addScaledVector(datos.direccion, radio * 3);
  sol.target.position.copy(centro);
  sol.target.updateMatrixWorld();
  sol.color.copy(datos.color);
  sol.intensity = datos.intensidad;
  cielo.color.copy(datos.cielo);
  const c = sol.shadow.camera;
  const r = radio * 1.25;
  Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: radio * 0.5, far: radio * 6 });
  c.updateProjectionMatrix();
  sol.shadow.normalBias = radio * 0.004;
  sol.shadow.bias = -0.0004;
  sol.shadow.needsUpdate = true;
  return datos;
}

/** Punto de vista desde el que se ve el árbol completo. */
export function encuadrar(limites, aspecto = 1, margen = 1.1) {
  const medidas = limites.getSize(new THREE.Vector3());
  const centro = limites.getCenter(new THREE.Vector3());
  const tangente = Math.tan(THREE.MathUtils.degToRad(CAMPO_DE_VISION / 2));
  const ancho = Math.hypot(medidas.x, medidas.z) * 0.86;
  const distancia = Math.max(medidas.y / 2 / tangente, ancho / 2 / (tangente * aspecto)) * margen + ancho * 0.4;
  const objetivo = new THREE.Vector3(0, centro.y, 0);
  const posicion = objetivo.clone().add(new THREE.Vector3(0.42, 0.13, 1).normalize().multiplyScalar(distancia));
  return { objetivo, posicion, distancia };
}

/**
 * Dibuja el árbol fuera de pantalla y devuelve una imagen PNG transparente
 * recortada a su contorno: el alto de la imagen equivale a la altura del árbol.
 */
export async function capturarMiniatura(forma, lado = 560) {
  const { grupo, limites, datos } = construirArbol(forma);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(lado, lado, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const escena = new THREE.Scene();
  const luces = crearLuces();
  escena.add(grupo, luces.sol, luces.sol.target, luces.cielo);
  orientarLuces(luces, 14, limites);
  const camara = new THREE.PerspectiveCamera(CAMPO_DE_VISION, 1, 0.1, 2000);
  const { objetivo, posicion } = encuadrar(limites, 1, 1.04);
  camara.position.copy(posicion);
  camara.lookAt(objetivo);
  const fuerza = viento.fuerza.value;
  viento.fuerza.value = 0;
  renderer.render(escena, camara);
  viento.fuerza.value = fuerza;

  const recorte = recortar(renderer.domElement);
  const imagen = await new Promise((listo) => recorte.toBlob(listo, 'image/png'));
  liberarArbol(grupo);
  luces.sol.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return { imagen, datos };
}

function recortar(origen) {
  const { width: w, height: h } = origen;
  const copia = document.createElement('canvas');
  copia.width = w;
  copia.height = h;
  const ctx = copia.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(origen, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  if (x1 <= x0) return origen;
  const recorte = document.createElement('canvas');
  recorte.width = x1 - x0 + 1;
  recorte.height = y1 - y0 + 1;
  recorte.getContext('2d').drawImage(copia, -x0, -y0);
  return recorte;
}
