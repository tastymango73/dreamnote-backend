import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import * as cookieParser from 'cookie-parser'
import { ConfigService } from '@nestjs/config'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'
import { ValidationPipe } from '@nestjs/common'
import { getCorsConfig } from './common/configs/cors.config'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  const configService = app.get(ConfigService)

  app.use(cookieParser())

  app.useGlobalInterceptors(new LoggingInterceptor())

  app.useGlobalPipes(new ValidationPipe({ transform: true }))

  app.enableCors(getCorsConfig(configService))

  await app.listen(configService.getOrThrow<number>('APPLICATION_PORT'))
}
bootstrap()
