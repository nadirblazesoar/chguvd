const { z } = require('zod');

// Ensure ZodError compatibility with existing validate middleware (which expects .errors)
try {
  z.string().parse(1);
} catch (e) {
  const proto = Object.getPrototypeOf(e);
  if (proto && !Object.prototype.hasOwnProperty.call(proto, 'errors')) {
    Object.defineProperty(proto, 'errors', {
      get() {
        return this.issues || [];
      },
      configurable: true
    });
  }
}

const createSessionSchema = z.object({
  expoId: z.string().min(1, 'Expo ID is required'),
  title: z.string().min(1, 'Title is required'),
  speaker: z.string().min(1, 'Speaker is required'),
  location: z.string().min(1, 'Location is required'),
  description: z.string().optional(),
  capacity: z.coerce.number().int().positive().optional(),
  startTime: z.union([
    z.string({ required_error: 'Start time is required' })
      .min(1, 'Start time is required')
      .refine((val) => !isNaN(Date.parse(val)), 'Invalid date format'),
    z.date()
  ]),
  endTime: z.union([
    z.string({ required_error: 'End time is required' })
      .min(1, 'End time is required')
      .refine((val) => !isNaN(Date.parse(val)), 'Invalid date format'),
    z.date()
  ])
});

const updateSessionSchema = createSessionSchema.partial();
const registerSessionSchema = z.object({}).passthrough().optional();

module.exports = {
  createSessionSchema,
  updateSessionSchema,
  registerSessionSchema
};
