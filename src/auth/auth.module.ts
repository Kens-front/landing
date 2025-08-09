import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { LoginUserHandler } from './handlers/login-user.handler';
import { RegisterUserHandler } from './handlers/register-user.handler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/user/entities/user.entity';
import { UserPort } from 'src/user/ports/user.port';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtPort } from 'src/jwt/jwt.service';



const handlers = [
  LoginUserHandler,
  RegisterUserHandler,
];

@Module({
  imports: [
    JwtModule.register({secret: 'secret-key', signOptions: {expiresIn: '7days'}}),
    TypeOrmModule.forFeature([User]),
  ],
  controllers: [AuthController],
  providers: [AuthService, UserPort, JwtPort, ...handlers],
})
export class AuthModule {}
