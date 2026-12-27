import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

/** Logs one line per request. Leaves out bodies and query strings: they may be private. */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = performance.now();
  const path = req.originalUrl.split('?')[0];

  res.on('finish', () => {
    const ms = Math.round(performance.now() - start);
    const line = `${req.method} ${path} ${res.statusCode} ${ms}ms`;
    if (res.statusCode >= 500) logger.error(line);
    else if (res.statusCode >= 400) logger.warn(line);
    else logger.log(line);
  });

  next();
}
