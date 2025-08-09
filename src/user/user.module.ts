import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { GetUsersHandler } from './handlers/get-users.handler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { CqrsModule } from '@nestjs/cqrs';
import { GetUserByHandler } from './handlers/get-user-by.handler';

const handlers = [
  GetUsersHandler,
  GetUserByHandler,
]
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [UserService, ...handlers],
})
export class UserModule {}
 