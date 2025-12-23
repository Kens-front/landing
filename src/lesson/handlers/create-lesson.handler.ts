import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateLessonCommand } from "../commands/create-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS, LESSON_TYPES } from "../entities/lesson.entity";
import { Equal, In, LessThanOrEqual, MoreThanOrEqual, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { MentorAvailability } from "src/mentor-availability/entities/mentor-availability.entity";
import { BadRequestException, NotFoundException, ConflictException, HttpException } from "@nestjs/common";
import { addMinutesToTime, formatDateToISO } from "src/common";
import { LESSON_DURATION } from "src/payment/types";
import { User } from "src/user/entities/user.entity";
import { LessonCredit } from "src/lesson-credits/entities/lesson-credit.entity";
import { LessonSlotStatus } from "src/lesson-credits/types";
import { LessonParticipant } from "src/lesson-participant/entities/lesson-participant.entity";

@CommandHandler(CreateLessonCommand)
export class CreateLessonHandler
  implements ICommandHandler<CreateLessonCommand>
{
  constructor(
    @InjectRepository(Lesson)
    private readonly lessonRepo: Repository<Lesson>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(MentorProfile)
    private readonly mentorProfileRepo: Repository<MentorProfile>,

    @InjectRepository(MentorAvailability)
    private readonly availabilityRepo: Repository<MentorAvailability>,

    @InjectRepository(LessonCredit)
    private readonly lessonCredit: Repository<LessonCredit>,

    @InjectRepository(LessonParticipant)
    private readonly lessonParticipant: Repository<LessonParticipant>,
  ) {}

  async execute(command: CreateLessonCommand): Promise<Lesson> {
    const {
      kind,
      mentorId,
      studentIds,
      date,
      start_time,
      duration,
      notes,
    } = command.createLessonDto;

    // ------------------------------------------------
    // 1. Найти пользователей
    // ------------------------------------------------
    const mentor = await this.userRepo.findOne({
      where: { id: mentorId },
    });

    if (!mentor) {
      throw new NotFoundException('Mentor not found');
    }

    const students = await this.userRepo.find({
      where: { id: In(studentIds) },
    });

    if (students.length !== studentIds.length) {
      throw new NotFoundException('Some students not found');
    }


    const lessonSlot = await this.lessonCredit.findOne({where: {status: LessonSlotStatus.AVAILABLE}, relations: ['payment']});

    if (!lessonSlot){
      throw new HttpException('Нет доступного', 404)
    }

    // ------------------------------------------------
    // 2. Профиль ментора (для availability)
    // ------------------------------------------------
    const mentorProfile = await this.mentorProfileRepo.findOne({
      where: { user: { id: mentor.id } },
    });

    if (!mentorProfile) {
      throw new NotFoundException('Mentor profile not found');
    }

    const users = [mentor, ...students]

 
    console.log(lessonSlot)
    // ------------------------------------------------
    // 3. Время занятия
    // ------------------------------------------------
    const lessonDuration =
      kind === 'trial' ? LESSON_DURATION.MIN : lessonSlot.payment.lesson_duration;

    const end_time = addMinutesToTime(start_time, lessonDuration);

    console.log('end_time', duration)
    const startDateTime = formatDateToISO(date, start_time);
    const endDateTime = formatDateToISO(date, end_time);

    // ------------------------------------------------
    // 4. Пересечения у МЕНТОРА
    // ------------------------------------------------
    const mentorOverlaps = await this.lessonRepo
      .createQueryBuilder('lesson')
      .leftJoin('lesson.users', 'user')
      .where('user.id = :mentorId', { mentorId })
      .andWhere('lesson.date = :date', { date })
      .andWhere(
        ':start < lesson.end_time AND :end > lesson.start_time',
        {
          start: start_time,
          end: end_time,
        },
      )
      .getCount();

    if (mentorOverlaps > 0) {
      throw new ConflictException(
        'Mentor has conflicting lessons',
      );
    }

    // ------------------------------------------------
    // 5. Пересечения у СТУДЕНТОВ
    // ------------------------------------------------
    const studentOverlaps = await this.lessonRepo
      .createQueryBuilder('lesson')
      .leftJoin('lesson.users', 'user')
      .where('user.id IN (:...ids)', { ids: studentIds })
      .andWhere('lesson.date = :date', { date })
      .andWhere(
        ':start < lesson.end_time AND :end > lesson.start_time',
        {
          start: start_time,
          end: end_time,
        },
      )
      .getCount();

    if (studentOverlaps > 0) {
      throw new ConflictException(
        'Student has conflicting lessons',
      );
    }

    // ------------------------------------------------
    // 6. Проверка availability ментора
    // ------------------------------------------------
    const availability = await this.availabilityRepo.find({
      where: {
        mentorProfileId: mentorProfile.id,
        date,
      },
    });
 
    const fitsAvailability = availability.some((slot) => {
      const slotStart = new Date(`${slot.date}T${slot.start}`);
      const slotEnd = new Date(`${slot.date}T${slot.end}`);

      return (
        slotStart.getTime() <= startDateTime.getTime() &&
        slotEnd.getTime() >= endDateTime.getTime()
      );
    });


    console.log(fitsAvailability)
    if (!fitsAvailability) {
      throw new ConflictException(
        'Lesson is outside mentor availability',
      );
    }

    // ------------------------------------------------
    // 7. Транзакция: разрез availability + создание занятия
    // ------------------------------------------------
    return this.lessonRepo.manager.transaction(async (em) => {
      const slot = await em.findOne(MentorAvailability, {
        where: {
          mentorProfileId: mentorProfile.id,
          date,
          start: LessThanOrEqual(start_time),
          end: MoreThanOrEqual(end_time),
        },
      });

      if (!slot) {
        throw new NotFoundException(
          'Availability slot not found',
        );
      }

      if (slot.start !== start_time) {
        await em.save(
          MentorAvailability,
          em.create(MentorAvailability, {
            mentorProfileId: mentorProfile.id,
            date,
            start: slot.start,
            end: start_time,
          }),
        );
      }

      if (slot.end !== end_time) {
        await em.save(
          MentorAvailability,
          em.create(MentorAvailability, {
            mentorProfileId: mentorProfile.id,
            date,
            start: end_time,
            end: slot.end,
          }),
        );
      }

      await em.delete(MentorAvailability, { id: slot.id });

      const lesson = em.create(Lesson, {
        date,
        start_time,
        end_time,
        duration: lessonDuration,
        lessonType:
          kind === 'trial'
            ? LESSON_TYPES.TRIAL
            : LESSON_TYPES.BASE,
        status: LESSON_STATUS.PLANNED,
        users: [mentor, ...students],
        notes,
        lessonCredit: lessonSlot
      });

      lessonSlot.status = LessonSlotStatus.BOOKED;

      const participants = users.map(user => {
        return this.lessonParticipant.create({role: user.role, user, lesson, lessonCredit: lessonSlot })
      })

      lesson.participants = participants;
      await em.save(LessonCredit, lessonSlot)
      return em.save(Lesson, lesson);
    });
  }
}