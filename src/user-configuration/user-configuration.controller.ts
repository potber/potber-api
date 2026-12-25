import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Put,
  Request,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiException } from '@nanogiants/nestjs-swagger-api-exception-decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { SessionResource } from 'src/auth/resources/session.resource';
import {
  UserConfigurationResource,
  UserConfigurationWriteResource,
} from './resources/user-configuration.resource';
import { userConfigurationExceptions } from './config/user-configuration.exceptions';
import { UserConfigurationService } from './user-configuration.service';
import { UserConfigurationRateLimitGuard } from './user-configuration-rate-limit.guard';

interface AuthenticatedRequest {
  user: SessionResource;
}

@Controller('user-configuration')
@ApiTags('User configuration')
@UseGuards(JwtAuthGuard, UserConfigurationRateLimitGuard)
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
@ApiBearerAuth('access-token')
export class UserConfigurationController {
  constructor(private readonly service: UserConfigurationService) {}

  @Get()
  @ApiOperation({
    summary: 'Returns the current user’s opaque encrypted configuration.',
    description: `Returns the current user’s opaque encrypted configuration.
    
    🔒 Protected`,
  })
  @ApiOkResponse({
    description: 'The encrypted configuration.',
    type: UserConfigurationResource,
  })
  @ApiException(() => Object.values(userConfigurationExceptions.find))
  find(@Request() request: AuthenticatedRequest) {
    return this.service.find(request.user.userId);
  }

  @Put()
  @ApiOperation({
    summary: 'Creates or replaces the current user’s encrypted configuration.',
    description: `Creates or replaces the current user’s encrypted configuration. Send the last known revision as 'expectedRevision' when replacing it.
    
    🔒 Protected`,
  })
  @ApiOkResponse({
    description: 'The encrypted configuration.',
    type: UserConfigurationResource,
  })
  @ApiException(() => Object.values(userConfigurationExceptions.write))
  write(
    @Body() body: UserConfigurationWriteResource,
    @Request() request: AuthenticatedRequest,
  ) {
    return this.service.write(request.user.userId, body);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({
    summary: 'Deletes the current user’s encrypted configuration.',
    description: `Deletes the current user’s encrypted configuration.
    
    🔒 Protected`,
  })
  @ApiNoContentResponse({
    description: 'The configuration was deleted or did not exist.',
  })
  @ApiException(() => Object.values(userConfigurationExceptions.delete))
  delete(@Request() request: AuthenticatedRequest) {
    return this.service.delete(request.user.userId);
  }
}
