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

const createExpoSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  date: z.union([
    z.string().min(1, 'Date is required').refine((val) => !isNaN(Date.parse(val)), 'Invalid date format'),
    z.date()
  ]),
  location: z.string().min(1, 'Location is required'),
  category: z.string().optional(),
  theme: z.string().optional(),
  bannerUrl: z.string().optional(),
  totalBooths: z.number().optional(),
  boothLayout: z.array(z.any()).optional()
});

const updateExpoSchema = createExpoSchema.partial();

module.exports = {
  createExpoSchema,
  updateExpoSchema
};
