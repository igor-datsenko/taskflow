import { Injectable } from '@nestjs/common';

type HealthResponse = {
  status: 'ok';
  service: 'taskflow-api';
  timestamp: string;
};

@Injectable()
export class HealthService {
  getHealth(): HealthResponse {
    return {
      status: 'ok',
      service: 'taskflow-api',
      timestamp: new Date().toISOString(),
    };
  }
}
