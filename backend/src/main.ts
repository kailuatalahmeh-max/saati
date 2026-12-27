import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { requestLogger } from './logging/request-logger.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(requestLogger);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
