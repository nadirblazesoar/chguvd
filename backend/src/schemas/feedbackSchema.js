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

const feedbackSchema = z.object({
  subject: z.string().optional(),
  message: z.string().optional(),
  comment: z.string().optional(),
  rating: z.number().optional()
}).refine(data => {
  const finalMessage = data.message || data.comment;
  const finalSubject = data.subject || (data.comment ? 'System Feedback' : undefined);
  return !!(finalSubject && finalMessage && String(finalMessage).trim().length > 0);
}, {
  message: 'Subject and message (or comment) are required'
});

module.exports = {
  feedbackSchema
};
