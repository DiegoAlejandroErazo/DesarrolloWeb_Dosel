import { z } from 'zod';
import { texto } from './comunes.js';

export const esquemaCategoria = z.object({
  nombre: texto('El nombre', 3, 60),
  descripcion: z.string().trim().max(255, 'La descripción admite máximo 255 caracteres.').default(''),
  color: z
    .string({ error: 'El color es obligatorio.' })
    .regex(/^#[0-9a-f]{6}$/i, 'El color debe tener el formato #RRGGBB.'),
});
