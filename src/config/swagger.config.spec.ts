import { OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from 'src/app.module';
import { createTestContainer } from 'test/container';
import { readFileSync } from 'fs';
import { swaggerConfig } from './swagger.config';

const METHODS = ['get', 'post', 'put', 'delete'] as const;

describe('Config | Swagger', () => {
  let document: OpenAPIObject;

  beforeEach(async () => {
    const { app } = await createTestContainer({
      imports: [AppModule],
      enableEndToEnd: true,
    });
    document = SwaggerModule.createDocument(app, swaggerConfig);
    await app.close();
  });

  const getRoutes = () =>
    Object.entries(document.paths).flatMap(([path, item]) =>
      METHODS.filter((method) => item[method]).map((method) => ({
        name: `${method.toUpperCase()} ${path}`,
        operation: item[method],
        statusCodes: Object.keys(item[method].responses),
      })),
    );

  const namesOf = (routes: ReturnType<typeof getRoutes>) =>
    routes.map(({ name }) => name);

  it('should show the package version', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(document.info.version).toBe(version);
  });

  it('should label every route as protected or open', () => {
    const mislabelled = getRoutes().filter(({ operation }) => {
      const label = operation.security ? '🔒 Protected' : '🔓 Open Access';
      return !operation.description?.includes(label);
    });
    expect(namesOf(mislabelled)).toEqual([]);
  });

  it('should document 401 for every protected route', () => {
    const missing = getRoutes().filter(
      ({ operation, statusCodes }) =>
        operation.security && !statusCodes.includes('401'),
    );
    expect(namesOf(missing)).toEqual([]);
  });

  it('should document 201 for routes that create something', () => {
    const wrong = getRoutes().filter(
      ({ name, statusCodes }) =>
        name.startsWith('POST') &&
        name !== 'POST /auth/login' &&
        (!statusCodes.includes('201') || statusCodes.includes('200')),
    );
    expect(namesOf(wrong)).toEqual([]);
  });

  it('should document 400 for routes that validate a forum id', () => {
    // Bookmark ids are looked up in the user's bookmarks instead of being validated.
    const missing = getRoutes().filter(
      ({ name, statusCodes }) =>
        name.includes('{id}') &&
        !name.includes('/bookmarks/') &&
        !statusCodes.includes('400'),
    );
    expect(namesOf(missing)).toEqual([]);
  });
});
