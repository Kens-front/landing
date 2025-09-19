import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetPaymentsQuery } from "../queries/get-payments.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Payment } from "../entities/payment.entity";
import { Repository } from "typeorm";




@QueryHandler(GetPaymentsQuery) 
export class GetPaymentsHandler implements IQueryHandler<GetPaymentsHandler> {
    constructor(@InjectRepository(Payment) private readonly payment: Repository<Payment>) {}

    async execute(query: GetPaymentsHandler): Promise<Payment []> {
        return this.payment.find({relations: ['lessons']});
    }
}