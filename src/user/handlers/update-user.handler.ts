// src/user/commands/handlers/update-user.handler.ts
import { CommandHandler, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { UpdateUserCommand } from '../commands/update-user.command';
import { User } from '../entities/user.entity';
 
import { LearnDirection } from 'src/learn_direction/entities/learn_direction.entity';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RoleList } from '../types';
 

const USER_TYPES = {
    Mentor: {
        value: 'mentors',
        relations: ['learn_directions']
    },
    Student: {
        value: 'students',
        relations: ['learn_direction']
    },
}
@CommandHandler(UpdateUserCommand)
export class UpdateUserHandler implements ICommandHandler<UpdateUserCommand> {
    constructor(
        @InjectRepository(User) private readonly userRepository: Repository<User>,
        @InjectRepository(LearnDirection) private readonly learnDirectionRepository: Repository<LearnDirection>
 
    ) {}

    async execute(command: UpdateUserCommand): Promise<any> {
        const user = await this.userRepository.update({id: command.userId}, command.updateData);


        return {isOk: true}
    }
}