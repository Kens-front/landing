import { User } from "src/user/entities/user.entity";



export class GetPaymentsQuery {
    constructor(public user: User) {}
}