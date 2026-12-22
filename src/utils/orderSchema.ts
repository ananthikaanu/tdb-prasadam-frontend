import { z } from 'zod'
import { todayInKolkata } from './date'

export const orderSchema = z.object({
  devoteeName: z.string().trim().min(1, 'Enter the devotee’s name.'),
  phone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''))
    .pipe(
      z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.'),
    ),
  counterId: z.string().min(1, 'Choose a collection counter.'),
  collectionDate: z.iso
    .date({ error: 'Choose a collection date.', abort: true })
    .refine((date) => date >= todayInKolkata(), 'The collection date can’t be in the past.'),
})

export type OrderFormInput = z.input<typeof orderSchema>
export type OrderFormValues = z.output<typeof orderSchema>
