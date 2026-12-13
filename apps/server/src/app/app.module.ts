import { Module } from '@nestjs/common';
import { deskEngineProvider } from './desk-engine.provider';
import { DeskGateway } from './desk.gateway';

@Module({
  imports: [],
  controllers: [],
  providers: [deskEngineProvider, DeskGateway],
})
export class AppModule {}
