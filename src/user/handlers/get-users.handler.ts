import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetUsersQuery } from "../queries/get-users.query";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "../entities/user.entity";
import { Repository } from "typeorm";


@QueryHandler(GetUsersQuery) 
export class GetUsersHandler implements IQueryHandler<GetUsersQuery> {
    constructor(@InjectRepository(User) private readonly users: Repository<User>) {}
    async execute(query: GetUsersQuery): Promise<User[]> {
        // С eager: true связанные данные загрузятся автоматически
        return this.users.find();
    }
}