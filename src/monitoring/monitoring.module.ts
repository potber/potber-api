import { Module } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import {
  AuthLoginAttemptsMetric,
  HttpTotalRequestsMetric,
} from './monitoring.metrics';

@Module({
  imports: [
    PrometheusModule.register({
      defaultMetrics: {
        enabled: true,
      },
    }),
  ],
  providers: [HttpTotalRequestsMetric, AuthLoginAttemptsMetric],
  exports: [HttpTotalRequestsMetric, AuthLoginAttemptsMetric],
})
export class MonitoringModule {}
