const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (/password|authorization|cookie|connectionString|token|secret/i.test(key)) return [key, '[REDACTED]'];
    return [key, redact(item)];
  }));
}

export function createLogger({ level = 'info', sink = console.log, service = 'tip-practice-14', version = '1.0.0' } = {}) {
  if (!(level in LEVELS)) throw new Error('Неизвестный LOG_LEVEL.');
  return (severity, message, fields = {}) => {
    if (!(severity in LEVELS)) throw new Error('Неизвестный уровень логирования.');
    if (LEVELS[severity] < LEVELS[level]) return;
    sink(JSON.stringify({ timestamp: new Date().toISOString(), level: severity, service, version, message, ...redact(fields) }));
  };
}

export function requestLogger({ logger = createLogger(), idFactory = () => crypto.randomUUID() } = {}) {
  return (req, res, next) => {
    const requestId = req.get('X-Request-Id')?.trim() || idFactory();
    res.set('X-Request-Id', requestId);
    const started = process.hrtime.bigint();
    res.once('finish', () => logger('info', 'http_request', {
      requestId, method: req.method, path: req.path, status: res.statusCode,
      durationMs: Number(process.hrtime.bigint() - started) / 1e6,
    }));
    next();
  };
}
