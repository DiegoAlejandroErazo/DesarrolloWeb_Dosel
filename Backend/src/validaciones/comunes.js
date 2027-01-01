import { z } from 'zod';

export const texto = (campo, minimo, maximo) =>
  z
    .string({ error: `Falta ${campo.toLowerCase()}.` })
    .trim()
    .min(minimo, `${campo} debe tener al menos ${minimo} caracteres.`)
    .max(maximo, `${campo} admite máximo ${maximo} caracteres.`);

export const esquemaId = z.object({
  id: z.coerce
    .number({ error: 'El id debe ser un número.' })
    .int('El id debe ser un número entero.')
    .positive('El id debe ser mayor que cero.'),
});
