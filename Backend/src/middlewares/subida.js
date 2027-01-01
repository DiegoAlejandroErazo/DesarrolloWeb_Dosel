import multer from 'multer';

// La imagen se recibe en memoria para revisar su contenido antes de escribirla
// en disco.
export const recibirMiniatura = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
}).single('archivo');
