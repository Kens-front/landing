import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { LoginUserCommand } from "../commands/login-user.command";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "src/user/entities/user.entity";
import { Repository } from "typeorm";
import { ILoginResponse } from "../types";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "../constants";
import { HttpException } from "@nestjs/common";
import * as bcrypt from 'bcrypt';
import { UserPort } from "src/user/ports/user.port";
import { JwtPort } from "src/jwt/jwt.service";


@CommandHandler(LoginUserCommand)
export class LoginUserHandler implements ICommandHandler<LoginUserCommand> {
    constructor(
        private userPort: UserPort,
        private jwt: JwtPort
    ) {}

    async execute(command: LoginUserCommand): Promise<ILoginResponse> {
        const candidate = await this.userPort.findBy(USER_PARAMS.EMAIL, command.user.login);
        

        if (!candidate) {
            throw new HttpException('no found', 404);
        }

        const isComparePassword = await bcrypt.compare(command.user.password, candidate.password)

        if (!isComparePassword) {
            throw new HttpException('no found password', 404);
        }

        const tokenData = {id: candidate.id, role: candidate.role, last_name: candidate.last_name, email: candidate.email}

        const token = this.jwt.generateToken(tokenData)
        return {
            user: candidate,
            token
        }
    }
} 