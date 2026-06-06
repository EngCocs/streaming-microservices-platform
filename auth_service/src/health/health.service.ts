import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  sayHello() {
    return { message: 'Hola mundo' };
  }
}
