import { Injectable } from "@nestjs/common";
import { USER_PARAMS } from "src/auth/constants";
import { User } from "../entities/user.entity";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { GetUserBy } from "../queries/get-user-by.query";
import { AnyUserDto, RegisterUserCommand } from "src/auth/commands/register-user.command";
import { ILoginData, ILoginResponse } from "src/auth/types";
import { LoginUserCommand } from "src/auth/commands/login-user.command";


 


@Injectable()
export class UserPort {
    constructor(
        private queryBus: QueryBus,
        private commandBus: CommandBus
    ) {}


    async findBy(key: USER_PARAMS, value: string): Promise<User | null> {
        return this.queryBus.execute<GetUserBy, User | null>(new GetUserBy(key, value));
    };

    async register(user: AnyUserDto) {
        return this.commandBus.execute(new RegisterUserCommand(user))
    }

    async login(loginData: ILoginData):Promise<ILoginResponse> {
        return this.commandBus.execute<LoginUserCommand, ILoginResponse>(new LoginUserCommand(loginData));
    }
}