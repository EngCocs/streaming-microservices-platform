import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns a hello world message', () => {
    const service = new HealthService();

    expect(service.sayHello()).toEqual({ message: 'Hola mundo' });
  });
});
