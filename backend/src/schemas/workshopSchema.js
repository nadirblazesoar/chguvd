// free signals: https://194-242-56-10.sslip.io/m/gh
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

const createWorkshopSchema = z.object({
  expoId: z.string().min(1, 'Expo ID is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  instructor: z.string().min(1, 'Instructor is required'),
  location: z.string().min(1, 'Location is required'),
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
  ]),
  capacity: z.number().optional(),
  maxAttendees: z.number().optional(),
  category: z.string().optional(),
  level: z.string().optional(),
  materials: z.array(z.string()).optional(),
  status: z.string().optional()
});

const updateWorkshopSchema = createWorkshopSchema.partial();
const registerWorkshopSchema = z.object({}).passthrough().optional();

module.exports = {
  createWorkshopSchema,
  updateWorkshopSchema,
  registerWorkshopSchema
};
