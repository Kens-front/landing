import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { UpdateLessonCreditCommand } from "../commands/update-lesson-credit.command";
import { InjectRepository } from "@nestjs/typeorm";
import { LessonCredit } from "../entities/lesson-credit.entity";
import { Repository } from "typeorm";
import { LessonSlotStatus } from "../types";
import { HttpException } from "@nestjs/common";




@CommandHandler(UpdateLessonCreditCommand)
export class UpdateLessonCreditHandler implements ICommandHandler<UpdateLessonCreditCommand> {
    constructor(@InjectRepository(LessonCredit) private readonly lessonCredit: Repository<LessonCredit>) {}

    async execute(command: UpdateLessonCreditCommand): Promise<any> {
        const lessonCredit = await this.lessonCredit.findOne({where: {status: LessonSlotStatus.AVAILABLE}});

        if (!lessonCredit) {
            throw new HttpException('Нет доступных занятий', 404);
        }

        Object.assign(lessonCredit, command.dto);

        
    }
}