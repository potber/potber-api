import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserResource } from 'src/users/resources/user.resource';
import { postProperties } from './post.properties';

export class PostReadResource {
  @ApiProperty(postProperties.id)
  id: string;

  @ApiProperty(postProperties.author)
  author: UserResource;

  @ApiProperty(postProperties.date)
  date: Date;

  @ApiProperty(postProperties.threadId)
  threadId: string;

  @ApiProperty(postProperties.boardId)
  boardId: string;

  @ApiPropertyOptional(postProperties.title)
  title?: string;

  @ApiPropertyOptional(postProperties.icon)
  icon?: string;

  @ApiPropertyOptional(postProperties.message)
  message?: string;

  @ApiPropertyOptional(postProperties.contentHidden)
  contentHidden?: boolean;

  @ApiProperty(postProperties.editedCount)
  editedCount: number;

  @ApiPropertyOptional(postProperties.lastEdit)
  lastEdit?: {
    user: UserResource;
    date: Date;
  };

  @ApiPropertyOptional(postProperties.avatarUrl)
  avatarUrl?: string;
}
