import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UpdateAuthDto } from './dto/update-auth.dto';
import { AnyUserDto } from './commands/register-user.command';
import { ILoginData } from './types';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/register')
  register(@Body() createAuthDto: AnyUserDto) {
    return this.authService.register(createAuthDto);
  }

  @Post('/login')
  login(@Body() loginData: ILoginData) {
    return this.authService.login(loginData)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.authService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAuthDto: UpdateAuthDto) {
    return this.authService.update(+id, updateAuthDto);
  }

  @Delete(':id') 
  remove(@Param('id') id: string) {
    return this.authService.remove(+id);
  }
}
