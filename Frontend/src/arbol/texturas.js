import * as THREE from 'three';
import { crearAzar } from './generador.js';

/**
 * Texturas dibujadas por código: no se descarga ninguna imagen.
 * Van en grises claros porque el color lo aporta cada árbol (color por vértice
 * en las hojas y color del material en la corteza).
 */
const LADO = 512;
const cache = new Map();

const recordar = (clave, crear) => {
  if (!cache.has(clave)) cache.set(clave, crear());
  return cache.get(clave);
};

/* ---------- Siluetas de hoja: contorno en coordenadas (0,0) base, (0,1) punta ---------- */

/** Contorno simétrico a partir de una función de ancho. */
const simetrica = (ancho, pasos = 40) => {
  const lado = Array.from({ length: pasos + 1 }, (_, i) => [ancho(i / pasos), i / pasos]);
  return [...lado, ...lado.slice().reverse().map(([x, y]) => [-x, y])];
};
/** Contorno palmeado: lista de [ángulo en grados, radio] para medio limbo. */
const palmeada = (puntas) => {
  const medio = puntas.map(([g, r]) => [Math.sin((g * Math.PI) / 180) * r, 0.42 + Math.cos((g * Math.PI) / 180) * r]);
  return [...medio, ...medio.slice().reverse().map(([x, y]) => [-x, y])];
};

const CONTORNOS = {
  ovalada: simetrica((t) => 0.27 * Math.sin(Math.PI * t ** 0.8) ** 0.8),
  redonda: simetrica((t) => 0.4 * Math.sin(Math.PI * t ** 0.55) ** 0.9 * (1 - t * 0.25)),
  lanceolada: simetrica((t) => 0.085 * Math.sin(Math.PI * t ** 0.75) ** 0.8),
  roble: simetrica((t) => (0.05 + 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.92) ** 1.35)) * (0.72 + 0.28 * Math.cos(t * Math.PI * 8.6 + 2.6)), 90),
  arce: palmeada([[0, 0.58], [9, 0.36], [16, 0.4], [22, 0.24], [38, 0.36], [48, 0.56], [58, 0.34], [68, 0.34], [84, 0.24], [104, 0.4], [122, 0.24], [150, 0.24], [176, 0.36]]),
  foliolo: simetrica((t) => 0.2 * Math.sin(Math.PI * t ** 0.9) ** 0.7),
};

function trazarHoja(ctx, contorno, { x, y, angulo, largo, tono, nervios = 5 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angulo);
  ctx.scale(largo, -largo);
  ctx.beginPath();
  contorno.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  const degradado = ctx.createLinearGradient(-0.35, 0, 0.35, 0.2);
  degradado.addColorStop(0, `hsl(0 0% ${tono - 9}%)`);
  degradado.addColorStop(0.5, `hsl(0 0% ${tono}%)`);
  degradado.addColorStop(0.52, `hsl(0 0% ${tono - 14}%)`);
  degradado.addColorStop(1, `hsl(0 0% ${tono - 3}%)`);
  ctx.fillStyle = degradado;
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = `hsl(0 0% ${Math.min(100, tono + 10)}% / 0.75)`;
  ctx.lineWidth = 0.014;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 0.96);
  for (let i = 1; i <= nervios; i++) {
    const b = (i / (nervios + 1)) * 0.85;
    for (const s of [-1, 1]) { ctx.moveTo(0, b); ctx.lineTo(s * 0.34, b + 0.2); }
  }
  ctx.stroke();
  ctx.restore();
}

function trazarTallo(ctx, desde, hasta, grosor, tono = 34) {
  ctx.strokeStyle = `hsl(0 0% ${tono}%)`;
  ctx.lineWidth = grosor;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...desde);
  ctx.lineTo(...hasta);
  ctx.stroke();
}

/** Ramillete: un tallo con hojas alternas y una en la punta. */
const ramillete = (contorno, { hojas, largo, abertura = 0.9, desorden = 0.35 }) => (ctx, azar) => {
  trazarTallo(ctx, [256, 512], [256, 150], 5);
  for (let i = 0; i < hojas; i++) {
    const t = i / hojas;
    const lado = i % 2 ? 1 : -1;
    trazarHoja(ctx, contorno, {
      x: 256, y: 470 - t * 320,
      angulo: lado * (abertura - t * 0.45) + (azar() - 0.5) * desorden,
      largo: largo * (0.82 + azar() * 0.3), tono: 72 + azar() * 20,
    });
  }
  trazarHoja(ctx, contorno, { x: 256, y: 175, angulo: (azar() - 0.5) * 0.3, largo: largo * 0.98, tono: 88 });
};

/** Hoja compuesta: pares de folíolos sobre un raquis. */
const compuesta = ({ pares, foliolo, brazos }) => (ctx, azar) => {
  for (const [x0, y0, giro, escala] of brazos) {
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(giro);
    trazarTallo(ctx, [0, 0], [0, -330 * escala], 4);
    for (let i = 0; i < pares; i++) {
      const y = -(40 + (i / pares) * 290) * escala;
      const l = foliolo * escala * Math.sin(Math.PI * (0.2 + 0.72 * (i / pares)));
      for (const s of [-1, 1]) {
        trazarHoja(ctx, CONTORNOS.foliolo, { x: 0, y, angulo: s * (1.25 - (i / pares) * 0.4) + (azar() - 0.5) * 0.12, largo: l, tono: 74 + azar() * 20, nervios: 2 });
      }
    }
    trazarHoja(ctx, CONTORNOS.foliolo, { x: 0, y: -325 * escala, angulo: 0, largo: foliolo * 0.62 * escala, tono: 88, nervios: 2 });
    ctx.restore();
  }
};

const agujas = ({ largo, paso, abertura, grosor }) => (ctx, azar) => {
  const ramita = (x, y, giro, alto, l) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(giro);
    trazarTallo(ctx, [0, 0], [0, -alto], 7, 40);
    for (let d = 0; d < alto; d += paso) {
      for (const s of [-1, 1]) {
        const a = s * (abertura - (d / alto) * 0.45) + (azar() - 0.5) * 0.3;
        const n = l * (0.75 + azar() * 0.4) * (1 - 0.35 * (d / alto));
        trazarTallo(ctx, [0, -d], [Math.sin(a) * n, -d - Math.cos(a) * n], grosor, 58 + azar() * 38);
      }
    }
    ctx.restore();
  };
  ramita(256, 505, -0.75, 235, largo * 0.8);
  ramita(256, 505, 0.75, 235, largo * 0.8);
  ramita(256, 370, -0.62, 200, largo * 0.72);
  ramita(256, 370, 0.62, 200, largo * 0.72);
  ramita(256, 512, 0, 440, largo);
};

/** Penacho de acículas largas, como el de los pinos. */
const penacho = (ctx, azar) => {
  for (const [x, y, giro, n] of [[256, 470, 0, 110], [205, 330, -0.35, 70], [310, 320, 0.35, 70], [256, 230, 0, 70]]) {
    trazarTallo(ctx, [256, 512], [x, y], 8, 40);
    for (let i = 0; i < n; i++) {
      const a = giro + (azar() - 0.5) * 2.7;
      const l = 120 + azar() * 90;
      trazarTallo(ctx, [x, y], [x + Math.sin(a) * l, y - Math.cos(a) * l], 3.6, 56 + azar() * 40);
    }
  }
};

/** Ramillas de escamas, como las del ciprés. */
const escamas = (ctx, azar) => {
  const brote = (x, y, giro, l, nivel) => {
    const x2 = x + Math.sin(giro) * l, y2 = y - Math.cos(giro) * l;
    trazarTallo(ctx, [x, y], [x2, y2], 13 - nivel * 2.5, 58 + azar() * 36);
    if (nivel >= 3) return;
    for (let i = 1; i <= 6; i++) {
      const t = i / 6.5;
      brote(x + (x2 - x) * t, y + (y2 - y) * t, giro + (i % 2 ? 1 : -1) * (0.5 + azar() * 0.25), l * 0.42 * (1.15 - t * 0.5), nivel + 1);
    }
  };
  for (const giro of [-0.5, -0.15, 0.2, 0.5]) brote(256, 510, giro, 330 + azar() * 60, 0);
};

const flores = ({ cantidad, radio, petalos, hojas = 0 }) => (ctx, azar) => {
  trazarTallo(ctx, [256, 512], [256, 130], 7);
  for (let i = 0; i < hojas; i++) {
    trazarHoja(ctx, CONTORNOS.ovalada, { x: 256, y: 440 - i * 70, angulo: (i % 2 ? 1 : -1) * 1.1, largo: 150, tono: 40 });
  }
  for (let i = 0; i < cantidad; i++) {
    const a = azar() * Math.PI * 2, d = Math.sqrt(azar()) * 185;
    const x = 256 + Math.cos(a) * d, y = 250 + Math.sin(a) * d;
    const r = radio * (0.75 + azar() * 0.45), giro = azar() * 6, tono = 76 + azar() * 22;
    trazarTallo(ctx, [256, 330], [x, y], 2.5, 40);
    for (let k = 0; k < petalos; k++) {
      const b = giro + (k / petalos) * Math.PI * 2;
      ctx.fillStyle = `hsl(0 0% ${tono - (k % 2) * 7}%)`;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(b) * r * 0.55, y + Math.sin(b) * r * 0.55, r * 0.58, r * 0.4, b, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'hsl(0 0% 52%)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.2, 0, 7);
    ctx.fill();
  }
};

/** Penca de palma: folíolos largos a los dos lados del raquis. */
const penca = (ctx, azar) => {
  trazarTallo(ctx, [256, 512], [256, 14], 9, 62);
  for (let i = 0; i < 64; i++) {
    const t = i / 64;
    const y = 490 - t * 474;
    const l = 250 * Math.min(1, 0.25 + Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92)) ** 0.6);
    for (const s of [-1, 1]) {
      const a = s * (1.28 - t * 0.75) + (azar() - 0.5) * 0.1;
      const x2 = 256 + Math.sin(a) * l, y2 = y - Math.cos(a) * l;
      ctx.fillStyle = `hsl(0 0% ${64 + azar() * 32}%)`;
      ctx.beginPath();
      ctx.moveTo(256, y + 5);
      ctx.quadraticCurveTo((256 + x2) / 2, (y + y2) / 2 + 7, x2, y2 + 10);
      ctx.quadraticCurveTo((256 + x2) / 2, (y + y2) / 2 - 7, 256, y - 5);
      ctx.fill();
    }
  }
};

/** Hojas grandes de lóbulos radiales (ceiba, yarumo). */
const digitada = (ctx, azar) => {
  for (const [x, y, giro, e] of [[256, 330, 0, 1], [140, 400, -0.8, 0.72], [372, 400, 0.8, 0.72], [180, 190, -0.4, 0.66], [340, 180, 0.4, 0.66]]) {
    trazarTallo(ctx, [256, 512], [x, y], 5);
    for (let k = -3; k <= 3; k++) {
      trazarHoja(ctx, CONTORNOS.foliolo, { x, y, angulo: giro + k * 0.62, largo: 165 * e * (1 - Math.abs(k) * 0.11), tono: 74 + azar() * 20 });
    }
  }
};

const HOJAS = {
  roble: ramillete(CONTORNOS.roble, { hojas: 9, largo: 176, abertura: 1.1 }),
  ovalada: ramillete(CONTORNOS.ovalada, { hojas: 11, largo: 160, abertura: 1.05 }),
  redonda: ramillete(CONTORNOS.redonda, { hojas: 10, largo: 122, abertura: 1.2 }),
  arce: ramillete(CONTORNOS.arce, { hojas: 7, largo: 190, abertura: 1.2 }),
  lanceolada: ramillete(CONTORNOS.lanceolada, { hojas: 17, largo: 215, abertura: 0.8 }),
  compuesta: compuesta({ pares: 7, foliolo: 105, brazos: [[256, 510, 0, 1.2], [256, 480, -0.85, 0.85], [256, 480, 0.85, 0.85]] }),
  plumosa: compuesta({ pares: 15, foliolo: 62, brazos: [[256, 510, 0, 1.25], [256, 470, -0.7, 0.95], [256, 470, 0.7, 0.95], [256, 330, -0.95, 0.68], [256, 330, 0.95, 0.68]] }),
  digitada,
  aguja: agujas({ largo: 78, paso: 6, abertura: 1.05, grosor: 5 }),
  acicula: penacho,
  escama: escamas,
  flor: flores({ cantidad: 30, radio: 33, petalos: 5 }),
  racimo: flores({ cantidad: 46, radio: 27, petalos: 4 }),
  palma: penca,
};
export const TIPOS_DE_HOJA = Object.keys(HOJAS);

export const texturaHoja = (tipo) => recordar(`hoja-${tipo}`, () => {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = LADO;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  HOJAS[tipo](ctx, crearAzar(7));
  const origen = ctx.getImageData(0, 0, LADO, LADO).data;
  const datos = new Uint8Array(LADO * LADO * 4);
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const i = (y * LADO + x) * 4, j = ((LADO - 1 - y) * LADO + x) * 4;
      const a = origen[i + 3];
      // Fuera de la hoja se deja un gris medio para que el borde no se vea blanco ni negro.
      const g = a > 8 ? origen[i] : 178;
      datos[j] = datos[j + 1] = datos[j + 2] = g;
      datos[j + 3] = a;
    }
  }
  return configurar(new THREE.DataTexture(datos, LADO, LADO, THREE.RGBAFormat), true);
});

function configurar(textura, color) {
  textura.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 8;
  textura.flipY = false;
  textura.needsUpdate = true;
  return textura;
}

/* ---------- Corteza ---------- */

/** Ruido suave que se repite sin costuras cada (px, py) celdas. */
function crearRuido(semilla) {
  const azar = crearAzar(semilla);
  const tabla = Array.from({ length: 4096 }, azar);
  const valor = (x, y, px, py) => tabla[((((y % py) + py) % py) * 61 + (((x % px) + px) % px)) % 4096];
  return (x, y, px, py) => {
    const i = Math.floor(x), j = Math.floor(y);
    const f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    const a = valor(i, j, px, py), b = valor(i + 1, j, px, py), c = valor(i, j + 1, px, py), d = valor(i + 1, j + 1, px, py);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** Cada corteza devuelve [relieve 0-1, claridad 0-1] para un punto (u, v). */
const CORTEZAS = {
  surcada: (u, v, r) => {
    const desvio = r(u * 6, v * 5, 6, 5) * 1.5 + r(u * 18, v * 14, 18, 14) * 0.45;
    const surco = Math.abs(Math.sin(Math.PI * (u * 7 + desvio)));
    const h = surco ** 0.55 * (0.7 + 0.3 * r(u * 24, v * 40, 24, 40));
    return [h, 0.42 + 0.58 * h];
  },
  lisa: (u, v, r) => {
    const h = 0.6 + 0.25 * r(u * 8, v * 5, 8, 5) + 0.15 * r(u * 40, v * 12, 40, 12);
    return [h * 0.45, 0.62 + 0.38 * h];
  },
  abedul: (u, v, r) => {
    const marca = r(u * 7, v * 38, 7, 38) * 0.72 + r(u * 24, v * 60, 24, 60) * 0.28;
    const parche = r(u * 4, v * 6, 4, 6);
    const oscura = marca > 0.72 || parche > 0.88;
    return [oscura ? 0.2 : 0.65, oscura ? 0.22 : 0.86 + 0.14 * r(u * 30, v * 20, 30, 20)];
  },
  escamosa: (u, v, r) => {
    const x = u * 6 + r(u * 9, v * 9, 9, 9) * 0.8, y = v * 7 + r(u * 7, v * 7, 7, 7) * 0.9;
    const borde = Math.min(Math.abs(Math.sin(Math.PI * (x + Math.floor(y) * 0.5))), Math.abs(Math.sin(Math.PI * y)) * 1.4);
    const h = Math.min(1, borde * 1.9) * (0.75 + 0.25 * r(u * 30, v * 30, 30, 30));
    return [h, 0.38 + 0.62 * h];
  },
  anillada: (u, v, r) => {
    const aro = Math.abs(Math.sin(Math.PI * (v * 7 + r(u * 5, v * 7, 5, 7) * 0.16)));
    const h = Math.min(1, aro * 3.2) * (0.86 + 0.14 * r(u * 26, v * 40, 26, 40));
    return [h, 0.42 + 0.58 * h];
  },
};
export const TIPOS_DE_CORTEZA = Object.keys(CORTEZAS);

export const texturasCorteza = (tipo) => recordar(`corteza-${tipo}`, () => {
  const ancho = 256, alto = 512, ruido = crearRuido(19);
  const relieve = new Float32Array(ancho * alto);
  const color = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      const [h, c] = CORTEZAS[tipo](x / ancho, y / alto, ruido);
      relieve[i] = h;
      color[i * 4] = color[i * 4 + 1] = color[i * 4 + 2] = Math.round(c * 255);
      color[i * 4 + 3] = 255;
    }
  }
  const normales = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const en = (a, b) => relieve[((b + alto) % alto) * ancho + ((a + ancho) % ancho)];
      const dx = (en(x - 1, y) - en(x + 1, y)) * 2.6, dy = (en(x, y - 1) - en(x, y + 1)) * 2.6;
      const m = 1 / Math.hypot(dx, dy, 1), i = (y * ancho + x) * 4;
      normales[i] = (dx * m * 0.5 + 0.5) * 255;
      normales[i + 1] = (dy * m * 0.5 + 0.5) * 255;
      normales[i + 2] = (m * 0.5 + 0.5) * 255;
      normales[i + 3] = 255;
    }
  }
  const [mapa, mapaNormal] = [color, normales].map((datos, i) => {
    // En lienzo y no como arreglo de datos: así GLTFExporter puede exportarlas.
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(datos), ancho, alto), 0, 0);
    const textura = configurar(new THREE.CanvasTexture(lienzo), i === 0);
    textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
    return textura;
  });
  return { mapa, mapaNormal };
});

/** Dirección de imagen de una textura, para mostrarla en los selectores. */
export const vistaTextura = (clase, tipo) => recordar(`vista-${clase}-${tipo}`, () => {
  const chico = document.createElement('canvas');
  chico.width = chico.height = 96;
  const ctx = chico.getContext('2d');
  // Las texturas se guardan con la primera fila abajo; aquí se voltean.
  ctx.translate(0, 96);
  ctx.scale(1, -1);
  if (clase === 'corteza') {
    const { image } = texturasCorteza(tipo).mapa;
    ctx.drawImage(image, 0, 0, image.width, image.width, 0, 0, 96, 96);
  } else {
    const { data, width, height } = texturaHoja(tipo).image;
    const lienzo = document.createElement('canvas');
    lienzo.width = width;
    lienzo.height = height;
    lienzo.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
    ctx.drawImage(lienzo, 0, 0, 96, 96);
  }
  return chico.toDataURL();
});
