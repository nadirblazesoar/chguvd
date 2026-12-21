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

const registerSchema = z.object({
  name: z.string().min(2, "Name too short"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password min 6 chars"),
  role: z.enum(['exhibitor', 'attendee']).optional()
});

const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required")
});

const forgotPasswordSchema = z.object({
  email: z.string({ message: 'Email is required' }).email('Invalid email')
});

const resetPasswordSchema = z.object({
  password: z.string({ message: 'Password is required' }).min(6, 'Password min 6 chars'),
  confirmPassword: z.string().optional()
});

const updateProfileSchema = z.object({
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  companyName: z.string().optional(),
  description: z.string().optional(),
  logoUrl: z.string().optional(),
  website: z.string().optional(),
  companyDetails: z.object({
    companyName: z.string().optional(),
    description: z.string().optional(),
    logoUrl: z.string().optional(),
    website: z.string().optional(),
    address: z.string().optional()
  }).passthrough().optional(),
  contactInfo: z.object({
    phone: z.string().optional(),
    website: z.string().optional()
  }).passthrough().optional()
}).passthrough();

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema
};
