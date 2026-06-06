import { readFileSync } from 'fs';
import { join } from 'path';

describe('Auth service contract (e2e)', () => {
  it('exposes required grpc services in the proto contract', () => {
    const proto = readFileSync(
      join(__dirname, '..', 'proto', 'auth_service.proto'),
      'utf8',
    );

    expect(proto).toContain('service AuthService');
    expect(proto).toContain('service HealthService');
    expect(proto).toContain('rpc SayHello');
    expect(proto).toContain('rpc Register');
    expect(proto).toContain('rpc Login');
    expect(proto).toContain('rpc RefreshToken');
    expect(proto).toContain('service ProfileService');
    expect(proto).toContain('rpc CreateProfile');
    expect(proto).toContain('rpc DeleteProfile');
  });
});
