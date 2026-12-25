import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserResource {
  @ApiProperty({
    description: "The user's unique id.",
    example: '1268185',
  })
  id: string;

  @ApiPropertyOptional({
    description:
      "The user's name. Can be undefined if the user has been deleted.",
    example: 'Ameisenfutter',
  })
  name?: string;

  @ApiPropertyOptional({
    description:
      "The user's avatar url. Can be undefined if the user has been deleted.",
    example: './avatare/upload/U1268185--small.png',
  })
  avatarUrl?: string;

  @ApiPropertyOptional({
    description: "The user's rank.",
    example: 'Spamkönig',
  })
  rank?: string;

  @ApiPropertyOptional({
    description:
      "When the user has logged in last. Information might be private depending on user's settings. Schema is 'dd.mm.yyyy hh:mm' without timezone information. Timezone is always 'Europe/Berlin' (CET or CEST).",
    example: '02.04.2023 13:55',
  })
  lastLogin?: string;

  @ApiPropertyOptional({
    description:
      "The user's activity. Information might be private depending on user's settings.",
    example: 'online',
  })
  activity?: string;

  @ApiPropertyOptional({
    description: "The user's status.",
    example: 'aktiv',
  })
  status?: string;

  @ApiPropertyOptional({
    description: "The age of the user's account.",
    example: '15.10.2007 19:44 (5755 Tage)',
  })
  age?: string;

  @ApiPropertyOptional({
    description:
      "The group id. This probably encodes the user's role, but that's not certain.",
  })
  groupId?: string;

  @ApiPropertyOptional({
    description:
      'Whether the user account has been locked (temporarily or permanently).',
  })
  locked?: boolean;
}
