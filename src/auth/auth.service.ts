import { Injectable } from '@nestjs/common';
import { CreateAuthDto } from './dto/create-auth.dto';
import { UpdateAuthDto } from './dto/update-auth.dto';
import { UserPort } from 'src/user/ports/user.port';
import { AnyUserDto } from './commands/register-user.command';
import { ILoginData } from './types';

@Injectable()
export class AuthService {
  constructor(private userPort: UserPort) {}

  register(anyUserDto: AnyUserDto) {
    return this.userPort.register(anyUserDto);
  }

  login(loginData: ILoginData) {
    return this.userPort.login(loginData);
  }

  findAll() {
    return `This action returns all auth`;
  }

  findOne(id: number) {
    return `This action returns a #${id} auth`;
  }

  update(id: number, updateAuthDto: UpdateAuthDto) {
    return `This action updates a #${id} auth`;
  }

  remove(id: number) {
    return `This action removes a #${id} auth`;
  }
}
