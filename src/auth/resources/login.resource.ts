import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class LoginResource {
  @ApiProperty({
    description: 'Your username.',
    example: 'username',
  })
  @IsString()
  @MaxLength(50)
  username: string;

  @ApiProperty({
    description: 'Your password.',
    example: 'password',
  })
  @IsString()
  @MaxLength(100)
  password: string;

  @ApiProperty({
    description:
      'The session lifetime in seconds. Must be between 60 (one minute) and 31536000 (one year). Other examples are 3600 (one hour), 86400 (one day) and 604800 (one week).',
    example: 86400,
    minimum: 60,
    maximum: 31_536_000,
    type: 'integer',
  })
  @Type(() => Number)
  @IsInt()
  @Min(60)
  @Max(31_536_000)
  lifetime: number;
}
