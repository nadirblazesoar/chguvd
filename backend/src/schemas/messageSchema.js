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

const sendMessageSchema = z.object({
  content: z.string().optional(),
  text: z.string().optional(),
  subject: z.string().optional(),
  receiverId: z.string().nullable().optional(),
  receiver: z.string().nullable().optional()
}).refine(data => {
  const finalContent = data.content || data.text;
  return !!(finalContent && String(finalContent).trim().length > 0);
}, {
  message: 'Message content is required'
});

module.exports = {
  sendMessageSchema
};
