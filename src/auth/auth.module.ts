import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { EncodingModule } from 'src/encoding/encoding.module';
import { HttpModule } from 'src/http/http.module';
import { XmlApiModule } from 'src/xml-api/xml-api.module';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from 'src/users/users.module';
import { appConfig } from 'src/config/app.config';
import { corsConfig } from 'src/config/cors.config';
import { MonitoringModule } from 'src/monitoring/monitoring.module';
import { resolveJwtSecret } from './auth.utils';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, corsConfig],
    }),

    EncodingModule,
    HttpModule,
    MonitoringModule,
    XmlApiModule,
    JwtModule.registerAsync({
      useFactory: async (configService: ConfigService) => ({
        // Fail fast at boot when the signing secret is missing or too short;
        // a weak secret would allow forging session JWTs.
        secret: resolveJwtSecret(configService.get<string>('AUTH_JWT_SECRET')),
      }),
      inject: [ConfigService],
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
