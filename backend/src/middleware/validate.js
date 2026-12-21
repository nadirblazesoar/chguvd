// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const validate = (schema) => (req, res, next) => {
    try {
        schema.parse(req.body);
        next();
    } catch (err) {
        return res.status(400).json({ errors: err.errors.map(e => e.message) });
    }
};

module.exports = validate;