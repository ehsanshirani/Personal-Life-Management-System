import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
} from '@nestjs/common';
import { OwnerId, SessionHash } from '../shared/owner.js';
import { PushKeys } from './push-keys.js';
import { subscribeSchema, type Subscribe } from './push.schemas.js';
import { PushService } from './push.service.js';

@Controller('push')
export class PushController {
  constructor(
    private readonly push: PushService,
    private readonly keys: PushKeys,
  ) {}

  @Get('key')
  async findKey() {
    const { publicKey } = await this.keys.find();
    return { publicKey };
  }

  @Put('subscription')
  @HttpCode(204)
  subscribe(
    @OwnerId() ownerId: string,
    @SessionHash() sessionHash: string,
    @Body({ schema: subscribeSchema }) input: Subscribe,
  ) {
    return this.push.subscribe(ownerId, sessionHash, input);
  }

  @Delete('subscription')
  @HttpCode(204)
  unsubscribe(@SessionHash() sessionHash: string) {
    return this.push.unsubscribe(sessionHash);
  }

  @Post('test')
  @HttpCode(204)
  sendTest(@SessionHash() sessionHash: string) {
    return this.push.sendTest(sessionHash);
  }
}
