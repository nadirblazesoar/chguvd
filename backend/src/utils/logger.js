/**
 * Lightweight, dependency-free application logger.
 * - error: always writes to stderr via console.error
 * - warn: always writes via console.warn
 * - info: writes only when process.env.NODE_ENV !== 'production'
 * - debug: writes only when process.env.NODE_ENV !== 'production'
 */
const isProduction = () => process.env.NODE_ENV === 'production';

const logger = {
  error: (...args) => {
    console.error(...args);
  },
  warn: (...args) => {
    console.warn(...args);
  },
  info: (...args) => {
    if (!isProduction()) {
      console.log(...args);
    }
  },
  debug: (...args) => {
    if (!isProduction()) {
      console.log(...args);
    }
  }
};

module.exports = logger;
