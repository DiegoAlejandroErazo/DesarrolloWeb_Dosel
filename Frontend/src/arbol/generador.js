import * as THREE from 'three';

/**
 * Generador procedural de árboles.
 *
 * Recibe los parámetros guardados en MySQL (la "forma" del árbol) y devuelve
 * dos geometrías: madera (tronco y ramas) y hojas. La semilla fija todos los
 * números aleatorios, así que los mismos parámetros dan siempre el mismo árbol.
 */
const ANGULO_AUREO = Math.PI * (3 - Math.sqrt(5));
const ARRIBA = new THREE.Vector3(0, 1, 0);
const MAXIMO_HOJAS = 30000;

const mezclar = (a, b, t) => a + (b - a) * t;
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suavizar = (a, b, x) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const radianes = THREE.MathUtils.degToRad;

/** Generador de números aleatorios con semilla (mulberry32). */
export function crearAzar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Largo relativo de una rama según su altura en la copa (u: 0 abajo, 1 arriba). */
const PERFILES = {
  redonda: (u) => Math.sqrt(Math.max(0.05, 1 - ((u - 0.32) / 0.82) ** 2)),
  conica: (u) => (1 - u) ** 0.9 + 0.035,
  columnar: (u) => 0.5 + 0.5 * Math.sin(Math.PI * (0.25 + u * 0.6)),
  extendida: (u) => 1 - 0.55 * u ** 1.6,
  llorona: (u) => 0.72 + 0.28 * Math.sin(Math.PI * (0.2 + u * 0.7)),
};

class Malla {
  posiciones = []; normales = []; uvs = []; colores = []; indices = [];

  vertice(p, n, u, v, c) {
    this.posiciones.push(p.x, p.y, p.z);
    this.normales.push(n.x, n.y, n.z);
    this.uvs.push(u, v);
    this.colores.push(c, c, c);
    return this.posiciones.length / 3 - 1;
  }

  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.posiciones, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normales, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colores, 3));
    g.setIndex(this.indices);
    return g;
  }
}

/** Convierte una lista de puntos y radios en un tubo que se va afinando. */
function agregarTubo(malla, puntos, radios, lados, { raices = 0, azar, oscuro = 1 } = {}) {
  const tangente = new THREE.Vector3().subVectors(puntos[1], puntos[0]).normalize();
  const lado = new THREE.Vector3(1, 0, 0).cross(tangente);
  if (lado.lengthSq() < 0.01) lado.set(0, 0, 1).cross(tangente);
  lado.normalize();
  const otro = new THREE.Vector3();
  const nuevaTangente = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();

  const lobulos = raices > 0 ? 4 + Math.floor(azar() * 3) : 0;
  const fase = raices > 0 ? azar() * 6 : 0;
  const vueltas = Math.max(1, Math.round(radios[0] * 5));
  let recorrido = 0;
  let base = 0;

  for (let i = 0; i < puntos.length; i++) {
    if (i > 0) {
      nuevaTangente.subVectors(puntos[Math.min(i + 1, puntos.length - 1)], puntos[i - 1]).normalize();
      giro.setFromUnitVectors(tangente, nuevaTangente);
      lado.applyQuaternion(giro);
      tangente.copy(nuevaTangente);
      recorrido += puntos[i].distanceTo(puntos[i - 1]);
    }
    otro.crossVectors(tangente, lado);
    const fila = malla.posiciones.length / 3;
    for (let k = 0; k <= lados; k++) {
      const a = (k / lados) * Math.PI * 2;
      n.set(0, 0, 0).addScaledVector(lado, Math.cos(a)).addScaledVector(otro, Math.sin(a));
      let r = radios[i];
      if (raices > 0) {
        // Raíces: la base se ensancha en lóbulos y se une al suelo.
        const cerca = Math.exp(-recorrido / (radios[0] * 1.5));
        r *= 1 + raices * cerca * (0.55 + 0.65 * Math.max(0, Math.cos(a * lobulos + fase)));
      }
      p.copy(puntos[i]).addScaledVector(n, r);
      malla.vertice(p, n, (k / lados) * vueltas, recorrido / 1.6, oscuro);
    }
    if (i > 0) {
      for (let k = 0; k < lados; k++) {
        const a = base + k, b = fila + k;
        malla.indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    base = fila;
  }
}

export function generarArbol(forma) {
  const inicio = performance.now();
  const azar = crearAzar(forma.semilla);
  const madera = new Malla();
  const hojas = []; // { p, d, lado, tam, brillo }
  const contador = { ramas: 0 };

  if (forma.silueta === 'palma') crecerPalma(forma, azar, madera, hojas, contador);
  else crecerArbol(forma, azar, madera, hojas, contador);

  const follaje = new Malla();
  if (forma.silueta === 'palma') hojas.forEach((h) => agregarPenca(follaje, h));
  else agregarHojas(follaje, hojas, azar);

  const geoMadera = madera.geometria();
  const geoHojas = follaje.geometria();
  colorear(geoHojas, forma);

  // La altura que se pide es la altura final: se escala el conjunto para cumplirla.
  geoMadera.computeBoundingBox();
  geoHojas.computeBoundingBox();
  const limites = geoMadera.boundingBox.clone();
  if (hojas.length) limites.union(geoHojas.boundingBox);
  const escala = forma.altura / limites.max.y;
  geoMadera.scale(escala, escala, escala);
  geoHojas.scale(escala, escala, escala);
  limites.min.multiplyScalar(escala);
  limites.max.multiplyScalar(escala);

  return {
    madera: geoMadera,
    hojas: geoHojas,
    limites,
    datos: {
      triangulos: (madera.indices.length + follaje.indices.length) / 3,
      hojas: hojas.length,
      ramas: contador.ramas,
      ancho: Math.max(limites.max.x - limites.min.x, limites.max.z - limites.min.z),
      milisegundos: Math.round(performance.now() - inicio),
    },
  };
}

/* ---------- Árboles con ramas ---------- */

function crecerArbol(forma, azar, madera, hojas, contador) {
  const { altura, silueta, niveles } = forma;
  const guia = silueta === 'conica' || silueta === 'columnar'; // el tronco llega hasta la punta
  const largoTronco = altura * (guia ? 0.97 : 0.76);
  const perfil = PERFILES[silueta];

  const tronco = trazar({
    origen: new THREE.Vector3(0, -altura * 0.004, 0),
    direccion: ARRIBA.clone(),
    largo: largoTronco,
    radio: forma.grosor / 2,
    pasos: 22,
    ruido: forma.curvatura * 0.16,
    tropismo: (d) => { d.y += 0.08; },
    afinar: (t) => (guia ? (1 - t) ** 0.85 + 0.02 : mezclar(1, 0.62, limitar(t / Math.max(0.05, forma.inicio_copa))) * (1 - suavizar(forma.inicio_copa, 1.05, t) * 0.86)),
  }, azar);
  agregarTubo(madera, tronco.puntos, tronco.radios, 18, { raices: forma.raices, azar });

  const rumbo = azar() * Math.PI * 2;
  for (let i = 0; i < forma.ramas; i++) {
    const u = limitar((i + azar() * 0.7) / forma.ramas);
    const t = mezclar(forma.inicio_copa, guia ? 0.985 : 0.97, u ** (guia ? 1 : 0.8));
    const { punto, radio } = muestrear(tronco, t);
    const giro = rumbo + i * ANGULO_AUREO + (azar() - 0.5) * 0.7;
    const cierre = silueta === 'conica' ? 0.7 : silueta === 'columnar' ? 0.8 : silueta === 'extendida' ? 0.55 : 0.3;
    const abertura = radianes(mezclar(forma.angulo, forma.angulo * cierre, u) * mezclar(0.88, 1.12, azar()));
    const direccion = new THREE.Vector3(
      Math.cos(giro) * Math.sin(abertura), Math.cos(abertura), Math.sin(giro) * Math.sin(abertura),
    );
    const largo = altura * forma.largo_ramas * perfil(u) * mezclar(0.82, 1.14, azar());
    ramificar({ nivel: 1, origen: punto, direccion, largo, radio: Math.min(radio * 0.72, largo * 0.045 + forma.grosor * 0.05) });
  }
  // Remate: ramilletes en la punta del tronco para cerrar la copa.
  brotar({ puntos: tronco.puntos.slice(-4), radios: tronco.radios.slice(-4) }, altura * (guia ? 0.1 : 0.06), 0, 1);

  function ramificar({ nivel, origen, direccion, largo, radio }) {
    contador.ramas++;
    const ultima = nivel >= niveles;
    const caida = forma.gravedad * (nivel === 1 ? 0.1 : 0.2 + 0.08 * nivel) * (silueta === 'llorona' && nivel > 1 ? 1.9 : 1);
    const rama = trazar({
      origen, direccion, largo, radio,
      pasos: nivel === 1 ? 9 : silueta === 'llorona' ? 9 : 5,
      ruido: (0.08 + forma.curvatura * 0.2) * (nivel === 1 ? 1 : 1.25) * (silueta === 'conica' ? 0.45 : 1),
      tropismo: (d, t) => {
        d.y -= caida * (0.35 + t);
        if (silueta === 'extendida') d.y += (0.1 - d.y) * 0.16;
      },
      afinar: (t) => (1 - t) ** 0.8 * 0.92 + 0.08,
    }, azar);
    agregarTubo(madera, rama.puntos, rama.radios, nivel === 1 ? 8 : nivel === 2 ? 5 : 4);

    if (!ultima) {
      const hijas = Math.max(2, Math.round(forma.bifurcaciones * (nivel === 1 ? 1 : 0.62)));
      for (let k = 0; k < hijas; k++) {
        const t = mezclar(nivel === 1 ? 0.22 : 0.18, 0.98, (k + azar() * 0.8) / hijas);
        const { punto, radio: r, tangente } = muestrear(rama, t);
        const plana = silueta === 'conica'; // en las coníferas las ramillas salen en un plano
        const eje = new THREE.Vector3().crossVectors(tangente, ARRIBA);
        if (eje.lengthSq() < 0.001) eje.set(1, 0, 0);
        eje.normalize();
        const rodar = plana ? (k % 2 ? 1 : -1) * (Math.PI / 2 + (azar() - 0.5) * 0.7) : k * ANGULO_AUREO + azar() * 1.4;
        const d = tangente.clone()
          .applyAxisAngle(eje, radianes(mezclar(34, 62, azar())))
          .applyAxisAngle(tangente, rodar);
        const factor = silueta === 'llorona' && nivel + 1 >= niveles ? mezclar(1.05, 0.8, t) : mezclar(0.58, 0.26, t);
        ramificar({
          nivel: nivel + 1, origen: punto, direccion: d,
          largo: largo * factor * mezclar(0.78, 1.2, azar()), radio: Math.min(r * 0.62, radio * 0.5),
        });
      }
      brotar(rama, largo, nivel === 1 ? 0.55 : 0.3, 0.8);
    } else {
      brotar(rama, largo, 0.08, 1);
    }
  }

  /** Reparte ramilletes de hojas a lo largo de una rama, desde t0 hasta la punta. */
  function brotar(rama, largo, t0, peso) {
    const cantidad = Math.round((forma.densidad * peso * largo * (1 - t0)) / (forma.tamano_hoja * 0.2) + azar());
    for (let i = 0; i < cantidad && hojas.length < MAXIMO_HOJAS; i++) {
      const t = mezclar(t0, 1, Math.sqrt((i + azar()) / cantidad));
      const { punto, tangente } = muestrear(rama, Math.min(t, 1));
      const eje = new THREE.Vector3(azar() - 0.5, azar() - 0.5, azar() - 0.5).cross(tangente).normalize();
      const conifera = silueta === 'conica';
      const pegadas = conifera || silueta === 'llorona'; // siguen la dirección de la ramilla
      const d = tangente.clone().applyAxisAngle(eje, radianes(mezclar(pegadas ? 10 : 25, pegadas ? 48 : 82, azar())));
      if (forma.gravedad > 0) d.y -= forma.gravedad * (silueta === 'llorona' ? 0.9 : 0.35);
      hojas.push({ p: punto, d: d.normalize(), tam: forma.tamano_hoja * mezclar(0.72, 1.28, azar()), plana: conifera });
    }
  }
}

/** Avanza paso a paso desviando la dirección: así se forman tronco y ramas. */
function trazar({ origen, direccion, largo, radio, pasos, ruido, tropismo, afinar }, azar) {
  const puntos = [origen.clone()];
  const radios = [radio * afinar(0)];
  const d = direccion.clone();
  const p = origen.clone();
  const deriva = new THREE.Vector3(azar() - 0.5, (azar() - 0.5) * 0.4, azar() - 0.5).multiplyScalar(ruido);
  for (let i = 1; i <= pasos; i++) {
    const t = i / pasos;
    d.x += (azar() - 0.5) * ruido * 1.6 + deriva.x;
    d.y += (azar() - 0.5) * ruido * 0.9 + deriva.y;
    d.z += (azar() - 0.5) * ruido * 1.6 + deriva.z;
    if (i % 4 === 0) deriva.multiplyScalar(-0.9);
    tropismo(d, t);
    d.normalize();
    p.addScaledVector(d, largo / pasos);
    puntos.push(p.clone());
    radios.push(Math.max(0.004, radio * afinar(t)));
  }
  return { puntos, radios };
}

function muestrear({ puntos, radios }, t) {
  const x = limitar(t) * (puntos.length - 1);
  const i = Math.min(Math.floor(x), puntos.length - 2);
  const f = x - i;
  return {
    punto: puntos[i].clone().lerp(puntos[i + 1], f),
    radio: mezclar(radios[i], radios[i + 1], f),
    tangente: puntos[i + 1].clone().sub(puntos[i]).normalize(),
  };
}

/** Cada ramillete es una lámina curva con la textura de varias hojas. */
function agregarHojas(malla, hojas, azar) {
  const lado = new THREE.Vector3(), normal = new THREE.Vector3(), p = new THREE.Vector3();
  for (const { p: base, d, tam, plana } of hojas) {
    lado.set(azar() - 0.5, plana ? 0 : azar() - 0.5, azar() - 0.5).cross(d);
    if (plana) lado.set(-d.z, (azar() - 0.5) * 0.5, d.x);
    if (lado.lengthSq() < 1e-4) lado.set(1, 0, 0);
    lado.normalize();
    normal.crossVectors(lado, d).normalize();
    if (normal.y < 0) { normal.negate(); lado.negate(); }
    const brillo = azar();
    const ancho = tam * 0.5;
    const curva = tam * 0.14;
    const fila = malla.posiciones.length / 3;
    for (let j = 0; j < 3; j++) {
      const v = j / 2;
      const alza = j === 1 ? curva : 0;
      for (const s of [-1, 1]) {
        p.copy(base).addScaledVector(d, tam * v).addScaledVector(normal, alza).addScaledVector(lado, s * ancho);
        malla.vertice(p, normal, s < 0 ? 0 : 1, v, brillo);
      }
    }
    for (const a of [fila, fila + 2]) malla.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}

/* ---------- Palmas ---------- */

function crecerPalma(forma, azar, madera, hojas, contador) {
  const { altura } = forma;
  const inclinacion = forma.curvatura * 0.5;
  const rumbo = azar() * Math.PI * 2;
  const estipe = trazar({
    origen: new THREE.Vector3(0, -altura * 0.004, 0),
    direccion: new THREE.Vector3(Math.cos(rumbo) * inclinacion, 1, Math.sin(rumbo) * inclinacion).normalize(),
    largo: altura * 0.9,
    radio: forma.grosor / 2,
    pasos: 26,
    ruido: 0.006 + forma.curvatura * 0.02,
    tropismo: (d) => { d.y += forma.curvatura * 0.05; },
    afinar: (t) => mezclar(1, 0.74, t),
  }, azar);
  agregarTubo(madera, estipe.puntos, estipe.radios, 14, { raices: forma.raices * 0.5, azar });
  const { punto, radio } = muestrear(estipe, 1);

  for (let i = 0; i < forma.ramas; i++) {
    contador.ramas++;
    const u = (i + azar() * 0.5) / forma.ramas; // 0 = penca vieja y caída, 1 = penca nueva
    const giro = i * ANGULO_AUREO;
    const elevacion = radianes(mezclar(-18 - forma.gravedad * 30, 84, u ** 0.85));
    const direccion = new THREE.Vector3(Math.cos(giro) * Math.cos(elevacion), Math.sin(elevacion), Math.sin(giro) * Math.cos(elevacion));
    const largo = altura * forma.largo_ramas * mezclar(1, 0.78, u) * mezclar(0.9, 1.08, azar());
    const penca = trazar({
      origen: punto.clone().addScaledVector(direccion, radio * 0.6),
      direccion, largo, radio: Math.max(0.02, largo * 0.012), pasos: 10, ruido: 0.03,
      tropismo: (d, t) => { d.y -= (0.1 + 0.2 * Math.max(0, forma.gravedad)) * (0.3 + t); },
      afinar: (t) => 1 - t * 0.85,
    }, azar);
    agregarTubo(madera, penca.puntos, penca.radios, 4);
    hojas.push({ puntos: penca.puntos, ancho: largo * forma.tamano_hoja, brillo: azar() });
  }
}

/** Penca: cinta en forma de V con la textura de una hoja de palma. */
function agregarPenca(malla, { puntos, ancho, brillo }) {
  const t = new THREE.Vector3(), lado = new THREE.Vector3(), arriba = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  const fila = malla.posiciones.length / 3;
  puntos.forEach((punto, i) => {
    t.subVectors(puntos[Math.min(i + 1, puntos.length - 1)], puntos[Math.max(i - 1, 0)]).normalize();
    lado.crossVectors(t, ARRIBA);
    if (lado.lengthSq() < 1e-3) lado.set(1, 0, 0);
    lado.normalize();
    arriba.crossVectors(lado, t).normalize();
    [-1, 0, 1].forEach((s) => {
      p.copy(punto).addScaledVector(lado, s * ancho * 0.5).addScaledVector(arriba, s ? -ancho * 0.17 : 0);
      n.copy(arriba).addScaledVector(lado, s * 0.5).normalize();
      malla.vertice(p, n, (s + 1) / 2, i / (puntos.length - 1), brillo);
    });
  });
  for (let i = 0; i < puntos.length - 1; i++) {
    for (const k of [0, 1]) {
      const a = fila + i * 3 + k, b = a + 3;
      malla.indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
}

/* ---------- Color y volumen del follaje ---------- */

/**
 * Tiñe cada ramillete entre los dos colores de la especie, oscurece el interior
 * de la copa y orienta las normales hacia afuera para que se lea como un volumen.
 */
function colorear(geo, { color_hoja, color_hoja_2, silueta }) {
  const { position, normal, color } = geo.attributes;
  if (position.count === 0) return;
  geo.computeBoundingBox();
  const centro = geo.boundingBox.getCenter(new THREE.Vector3());
  const medio = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const [claro, oscuro] = [new THREE.Color(color_hoja), new THREE.Color(color_hoja_2)];
  const c = new THREE.Color(), radial = new THREE.Vector3(), n = new THREE.Vector3();
  const palma = silueta === 'palma';
  for (let i = 0; i < position.count; i++) {
    radial.fromBufferAttribute(position, i).sub(centro).divide(medio);
    const afuera = radial.length();
    const alto = limitar(radial.y * 0.5 + 0.5);
    c.lerpColors(claro, oscuro, color.getX(i));
    const luz = palma ? mezclar(0.7, 1, alto) : mezclar(0.42, 1, suavizar(0.2, 0.95, afuera)) * mezclar(0.8, 1.05, alto);
    color.setXYZ(i, c.r * luz, c.g * luz, c.b * luz);
    if (!palma) {
      n.fromBufferAttribute(normal, i).multiplyScalar(0.45).addScaledVector(radial.normalize(), 1);
      n.y += 0.25;
      n.normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
  }
}
