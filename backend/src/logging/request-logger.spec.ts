import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { requestLogger } from './request-logger.js';

describe('requestLogger', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [200, 'log'],
    [409, 'warn'],
    [503, 'error'],
  ] as const)('logs status %i as %s', (statusCode, level) => {
    const spy = vi
      .spyOn(Logger.prototype, level)
      .mockImplementation(() => undefined);
    const req = { method: 'GET', originalUrl: '/api/x?token=secret' };
    const res = Object.assign(new EventEmitter(), { statusCode });
    const next = vi.fn();

    requestLogger(req as Request, res as unknown as Response, next);
    expect(next).toHaveBeenCalledOnce();
    expect(spy).not.toHaveBeenCalled();

    res.emit('finish');
    expect(spy).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(new RegExp(`^GET /api/x ${statusCode} \\d+ms$`)),
    );
  });
});
