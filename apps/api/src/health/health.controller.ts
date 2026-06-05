import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
// HealthService must remain a runtime import so Nest can resolve constructor injection metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { HealthService } from './health.service';

class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: 'ok';

  @ApiProperty({ example: 'taskflow-api' })
  service!: 'taskflow-api';

  @ApiProperty({ example: '2026-06-05T19:45:00.000Z' })
  timestamp!: string;
}

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOkResponse({
    description: 'API health status.',
    type: HealthResponseDto,
  })
  getHealth(): HealthResponseDto {
    return this.healthService.getHealth();
  }
}
