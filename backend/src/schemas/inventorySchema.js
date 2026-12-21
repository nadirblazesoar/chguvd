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

const createInventorySchema = z.object({
  boothId: z.string({ message: 'Booth ID is required' }).min(1, 'Booth ID is required'),
  equipmentName: z.string({ message: 'Equipment Name is required' }).min(1, 'Equipment Name is required'),
  category: z.enum(['Electronics', 'Furniture', 'Networking', 'Electrical', 'Displays', 'Other'], {
    message: 'Category is required'
  }),
  quantity: z.number().min(1, 'Quantity must be at least 1').optional(),
  powerConsumption: z.number().optional(),
  status: z.enum(['Pending', 'In Use', 'Delivered', 'Returned', 'Damaged']).optional(),
  serialNumber: z.string().nullable().optional(),
  description: z.string().optional()
});

const updateInventorySchema = createInventorySchema.partial();

module.exports = {
  createInventorySchema,
  updateInventorySchema
};
