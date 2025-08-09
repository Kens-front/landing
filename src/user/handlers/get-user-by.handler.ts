import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetUserBy } from "../queries/get-user-by.query";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "../entities/user.entity";
import { Repository } from "typeorm";
import { IUser } from "../types";



@QueryHandler(GetUserBy)
export class GetUserByHandler implements IQueryHandler<GetUserBy> {
    constructor(@InjectRepository(User) private readonly users: Repository<User>) {}
    
    async execute(query: GetUserBy): Promise<User | null> {
       return this.users.findOne({where: {[query.key]: query.params}});
    }
}