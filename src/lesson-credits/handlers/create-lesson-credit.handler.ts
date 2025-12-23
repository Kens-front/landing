import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { CreateLessonCreditDto } from "../dto/create-lesson-credit.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { LessonCredit } from "../entities/lesson-credit.entity";
import { Repository } from "typeorm";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";




@CommandHandler(CreateLessonCreditDto) 
export class CreateLessonCreditHandler implements ICommandHandler<CreateLessonCreditDto> {
    constructor(
        @InjectRepository(LessonCredit) private readonly lessonCredit: Repository<LessonCredit>,
        private queryBus: QueryBus
    ) {}

    async execute(command: CreateLessonCreditDto): Promise<LessonCredit> {
        const user = await this.queryBus.execute(new GetUserBy(USER_PARAMS.ID, `${command.studentId}`))
        const credit = this.lessonCredit.create({user})

        return this.lessonCredit.save(credit);
    }
}