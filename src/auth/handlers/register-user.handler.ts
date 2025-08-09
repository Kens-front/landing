import { CommandBus, CommandHandler, ICommandBus, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { AnyUserDto, RegisterUserCommand } from "../commands/register-user.command";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_CREATE_COMMANDS, USER_PARAMS } from "../constants";
import { HttpException } from "@nestjs/common";
import * as bcrypt from 'bcrypt' 


@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
    constructor(
        private commandBus: CommandBus,
        private queryBus: QueryBus,
    ) {}

    
    async execute(command: RegisterUserCommand) {
        const candidate = await this.queryBus.execute(new GetUserBy(USER_PARAMS.EMAIL, command.user.email));

        if (candidate) {
            throw new HttpException('Уже занятно', 400);
        }

        const hashPassword = await bcrypt.hash(command.user.password, 10);

        const user: AnyUserDto = {...command.user, password: hashPassword};

        /**
         * USERS_CREATE_COMMANDS - объект с коммандами созданий пользователей разных ролей
         */
        return this.commandBus.execute(USER_CREATE_COMMANDS[command.user.role](user));
    }
}