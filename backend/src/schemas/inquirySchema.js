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

const sendInquirySchema = z.object({
  type: z.enum(['admin-inquiry', 'attendee-inquiry', 'exhibitor-to-exhibitor', 'exhibitor-reply', 'support']).optional(),
  senderName: z.string().optional(),
  senderEmail: z.string().optional(),
  message: z.string().optional(),
  exhibitorId: z.string().optional(),
  boothId: z.string().optional(),
  messageType: z.enum(['collaboration', 'networking', 'partnership', 'general']).optional(),
  recipient: z.string().optional(),
  to: z.string().optional(),
  inquiryId: z.string().optional()
}).refine(data => {
  const type = data.type || 'admin-inquiry';
  if (type === 'exhibitor-reply') {
    return !!data.inquiryId;
  }
  if (type === 'attendee-inquiry') {
    return !!data.exhibitorId;
  }
  if (type === 'exhibitor-to-exhibitor') {
    return !!(data.to || data.recipient);
  }
  if (type === 'support') {
    return !!(data.message && String(data.message).trim().length > 0);
  }
  // admin-inquiry: requires senderName, senderEmail, message, exhibitorId
  return !!(data.senderName && data.senderEmail && data.message && data.exhibitorId);
}, {
  message: 'Missing required inquiry fields for the specified inquiry type'
});

const updateInquiryStatusSchema = z.object({
  status: z.enum(['open', 'resolved'], { required_error: 'Status is required' })
});

module.exports = {
  sendInquirySchema,
  updateInquiryStatusSchema
};
