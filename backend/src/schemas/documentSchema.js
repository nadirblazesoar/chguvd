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

const updateDocumentStatusSchema = z.object({
  status: z.enum(['pending', 'under-review', 'verified', 'approved', 'rejected'], {
    required_error: 'Status is required'
  }),
  rejectionReason: z.string().optional()
});

module.exports = {
  updateDocumentStatusSchema
};
