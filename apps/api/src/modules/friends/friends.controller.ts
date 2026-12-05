import type {
  Friend,
  FriendParam,
  FriendRanking,
  FriendsOverview,
  IdParam,
  SendFriendRequestInput,
  SharingSettings,
  UpdateSharingSettingsInput,
} from '@gym/shared';
import {
  friendParamSchema,
  idParamSchema,
  sendFriendRequestSchema,
  updateSharingSettingsSchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { FriendsService } from './friends.service.js';

/** The answer tells whether an email is registered, so nobody should try many. */
const REQUEST_LIMIT = { default: { ttl: 60_000, limit: 10 } };

/** Managing relationships and one's own settings. Reading friends' data is in FriendDataController. */
@ApiTags('friends')
@ApiBearerAuth()
@Controller('friends')
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}

  @Get()
  @ApiOperation({ summary: 'Friends, open requests and blocked people' })
  getOverview(@CurrentUser() user: AuthUser): Promise<FriendsOverview> {
    return this.friends.getOverview(user.id);
  }

  @Get('ranking')
  @ApiOperation({ summary: 'Workouts this week, of you and the friends who share theirs' })
  getRanking(@CurrentUser() user: AuthUser): Promise<FriendRanking> {
    return this.friends.getRanking(user.id);
  }

  @Get('sharing')
  @ApiOperation({ summary: 'What your friends may see' })
  getSharing(@CurrentUser() user: AuthUser): Promise<SharingSettings> {
    return this.friends.getSharing(user.id);
  }

  @Patch('sharing')
  @ApiOperation({ summary: 'Change what your friends may see' })
  updateSharing(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateSharingSettingsSchema)) input: UpdateSharingSettingsInput,
  ): Promise<SharingSettings> {
    return this.friends.updateSharing(user.id, input);
  }

  @Post('requests')
  @HttpCode(204)
  @Throttle(REQUEST_LIMIT)
  @ApiOperation({ summary: 'Ask someone to be friends, or accept if they asked first' })
  sendRequest(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(sendFriendRequestSchema)) input: SendFriendRequestInput,
  ): Promise<void> {
    return this.friends.sendRequest(user.id, input);
  }

  @Post('requests/:id/accept')
  @HttpCode(204)
  @ApiOperation({ summary: 'Accept a request' })
  acceptRequest(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.friends.acceptRequest(user.id, id);
  }

  @Delete('requests/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Decline a request, or withdraw your own' })
  deleteRequest(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.friends.deleteRequest(user.id, id);
  }

  @Get(':friendId')
  @ApiOperation({ summary: 'A friend, and what they share with you' })
  getFriend(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
  ): Promise<Friend> {
    return this.friends.getFriend(user.id, friendId);
  }

  @Delete(':friendId')
  @HttpCode(204)
  @ApiOperation({ summary: 'End a friendship' })
  unfriend(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
  ): Promise<void> {
    return this.friends.unfriend(user.id, friendId);
  }

  @Post(':friendId/block')
  @HttpCode(204)
  @ApiOperation({ summary: 'Block a friend or someone who asked to be one' })
  block(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
  ): Promise<void> {
    return this.friends.block(user.id, friendId);
  }

  @Delete(':friendId/block')
  @HttpCode(204)
  @ApiOperation({ summary: 'Unblock someone' })
  unblock(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
  ): Promise<void> {
    return this.friends.unblock(user.id, friendId);
  }
}
