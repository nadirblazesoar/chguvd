// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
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

const bookBoothSchema = z.object({
  expoId: z.string().min(1, 'Expo ID is required'),
  boothNumber: z.union([z.number(), z.string().min(1)]).optional(),
  companyName: z.string().optional(),
  description: z.string().optional()
});

const assignBoothSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  boothId: z.string().min(1, 'Booth ID is required')
});

const updateBoothStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'available', 'reserved', 'occupied'], {
    required_error: 'Status is required'
  })
});

const addStaffSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  designation: z.string().min(1, 'Designation is required')
});

const updateStaffSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  designation: z.string().min(1, 'Designation is required')
});

module.exports = {
  bookBoothSchema,
  assignBoothSchema,
  updateBoothStatusSchema,
  addStaffSchema,
  updateStaffSchema
};
