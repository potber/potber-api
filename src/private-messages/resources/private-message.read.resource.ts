import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { privateMessageProperties } from './private-message.properties';
import { UserResource } from 'src/users/resources/user.resource';
import { PrivateMessageFolder } from '../types';

export class PrivateMessageReadResource {
  @ApiProperty(privateMessageProperties.id)
  id: string;

  @ApiProperty(privateMessageProperties.title)
  title: string;

  @ApiProperty(privateMessageProperties.date)
  date: string;

  @ApiProperty({
    ...privateMessageProperties.folder,
    enum: PrivateMessageFolder,
    enumName: 'PrivateMessageFolder',
  })
  folder: PrivateMessageFolder;

  @ApiProperty(privateMessageProperties.unread)
  unread: boolean;

  @ApiProperty(privateMessageProperties.important)
  important: boolean;

  @ApiPropertyOptional(privateMessageProperties.recipient)
  recipient?: UserResource;

  @ApiPropertyOptional(privateMessageProperties.sender)
  sender?: UserResource;

  @ApiPropertyOptional(privateMessageProperties.content)
  content?: string;
}
