import { ApiProperty } from '@nestjs/swagger';
import { PostReadResource } from 'src/posts/resources/post.read.resource';

export class ThreadPageResource {
  @ApiProperty({ description: "The thread's current page." })
  number: number;

  @ApiProperty({ description: 'The total number of posts on this page.' })
  postCount: number;

  @ApiProperty({
    description: 'The offset of the page as reported by the forum.',
  })
  offset: number;

  @ApiProperty({
    description: 'The posts on this page.',
    type: [PostReadResource],
  })
  posts: PostReadResource[];
}
