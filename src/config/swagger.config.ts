import { DocumentBuilder } from '@nestjs/swagger';
import { readFileSync } from 'fs';
import { join } from 'path';

export const swaggerUri = '/swagger';

// Read from the file: `npm_package_version` only exists when started via npm, which the
// container does not do. The relative path is the same from `src` and `dist`.
const { version } = JSON.parse(
  readFileSync(join(__dirname, '../../package.json'), 'utf8'),
) as { version: string };

export const swaggerConfig = new DocumentBuilder()
  .setTitle('potber-api')
  .setVersion(version)
  .setDescription(
    `potber-api is a web server that connects to https://forum.mods.de. Its purpose is to provide a functional, modern and RESTful JSON API for clients. Routes marked with 🔒 require signing in via 'POST /auth/login', routes marked with 🔓 do not.`,
  )
  .setContact('Zensiert', 'https://kristofdreier.de', 'mail@kristofdreier.de')
  .setLicense(
    'GPL-3.0-only',
    'https://github.com/potber/potber-api/blob/main/LICENSE',
  )
  .setExternalDoc('README', 'https://github.com/potber/potber-api#readme')
  .addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      in: 'header',
      description: 'The `access_token` returned by `POST /auth/login`.',
    },
    'access-token',
  )
  .build();

export const swaggerOptions = {
  persistAuthorization: true,
};
