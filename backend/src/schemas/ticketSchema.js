// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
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

const registerTicketSchema = z.object({
  expoId: z.string().min(1, 'Expo ID is required'),
  ticketType: z.enum(['General', 'VIP', 'Student']).optional()
});

module.exports = {
  registerTicketSchema
};
