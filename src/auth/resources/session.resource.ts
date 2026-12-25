import { ApiProperty } from '@nestjs/swagger';

export class SessionResource {
  @ApiProperty({
    description: 'Your user id.',
  })
  userId: string;

  @ApiProperty({
    description: 'Your username.',
  })
  username: string;

  @ApiProperty({
    description: "Your active avatar's URL.",
  })
  avatarUrl: string;

  @ApiProperty({
    description: 'Your board session cookie.',
  })
  cookie: string;

  @ApiProperty({
    description: 'When the JWT has been issued (Unix timestamp in seconds).',
  })
  iat: number;

  @ApiProperty({
    description: 'When the JWT will expire (Unix timestamp in seconds).',
  })
  exp: number;
}
