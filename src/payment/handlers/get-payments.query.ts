import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetPaymentsQuery } from "../queries/get-payments.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Payment } from "../entities/payment.entity";
import { Repository } from "typeorm";
import { HttpException } from "@nestjs/common";
import { RoleList } from "src/user/types";




@QueryHandler(GetPaymentsQuery) 
export class GetPaymentsHandler implements IQueryHandler<GetPaymentsQuery> {
    constructor(@InjectRepository(Payment) private readonly payment: Repository<Payment>) {}

    async execute(query: GetPaymentsQuery): Promise<Payment []> {
        const user = query.user;

        if (!user) {
            throw new HttpException('Нет доступа', 403)
        }

        if (user.role === RoleList.ADMIN) {
            return this.payment.find({relations: ['user']})
        }

        if (user.role === RoleList.STUDENT) {
            return this.payment.find({where: {user: {id: user.id}}, relations: {lessonPackage: true} });
        }
 
    }
}