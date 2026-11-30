import jwt from 'jsonwebtoken';

import { AuthService } from '../../src/auth/authService';
import { HttpError } from '../../src/middleware/errorHandler';

const SECRET = 'test-secret';

describe('AuthService.verifySessionToken', () => {
  // Input: a token signed with the right secret whose payload is a plain string, not a session
  // Expected behavior: it names no user, so it is refused like any invalid token
  // Expected output: an HttpError 401 "Invalid or expired session token"
  test('A signed token that names no user', () => {
    const service = new AuthService(() => Promise.reject(new Error('not used')), SECRET);
    const token = jwt.sign('not a session', SECRET);

    expect(() => service.verifySessionToken(token)).toThrow(new HttpError(401, 'Invalid or expired session token'));
  });
});
