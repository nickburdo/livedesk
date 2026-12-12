import { Module } from '@nestjs/common';
import { deskEngineProvider } from './desk-engine.provider';

@Module({
  imports: [],
  controllers: [],
  providers: [deskEngineProvider],
})
export class AppModule {}
