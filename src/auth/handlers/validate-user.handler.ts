import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { ValidateUserQuery } from "../query/validate-user.query";
import { JwtPort } from "src/jwt/jwt.service";


@QueryHandler(ValidateUserQuery)
export class ValidateUserHandler implements IQueryHandler<ValidateUserQuery> {
    constructor(private jwtService: JwtPort) {}

    async execute(query: ValidateUserQuery): Promise<any> {
        return this.jwtService.verifayToken(query.token)
    }
}