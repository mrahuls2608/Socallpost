import { badRequest } from '../lib/errors.js';

// Parses req[source] with a zod schema and replaces it with the parsed value.
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return next(badRequest(details[0] ? `${details[0].path ? `${details[0].path}: ` : ''}${details[0].message}` : 'Invalid request', details));
  }
  if (source === 'query') req.validQuery = result.data;
  else req[source] = result.data;
  next();
};
