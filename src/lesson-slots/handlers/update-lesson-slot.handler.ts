import { CommandBus, CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { UpdateLessonSlotCommand } from "../commands/update-lesson-slot.command";
import { InjectRepository } from "@nestjs/typeorm";
import { LessonSlots } from "../entities/lesson-slot.entity";
import { EntityManager, Repository } from "typeorm";
import { HttpException } from "@nestjs/common";
import { Lesson, LESSON_TYPES } from "src/lesson/entities/lesson.entity";
import { CreateMentorPayoutCommand } from "src/mentor-payout/commands/create-mentor-payout.command";
import { RoleList } from "src/user/types";
import { MENTOR_TYPES } from "src/mentor_profile/types";
import { LESSON_DURATION } from "src/payment/types";
import { User } from "src/user/entities/user.entity";
import { LessonPackage } from "src/lesson-package/entities/lesson-package.entity";
import { LessonParticipant } from "src/lesson-participant/entities/lesson-participant.entity";

export enum LESSON_STATUS_CHANGE_REASON {
    COMPLETED_SUCCESSFULLY = 'completed_successfully',
    STUDENT_NO_SHOW = 'student_no_show',
    MENTOR_NO_SHOW = 'mentor_no_show',
    MENTOR_LATE = 'mentor_late',
    SCHEDULED_RESCHEDULE = 'scheduled_reschedule'
 
 
    // ... другие причины ...
  }


  @CommandHandler(UpdateLessonSlotCommand)
  export class UpdateLessonSlotHandler implements ICommandHandler<UpdateLessonSlotCommand> {
      constructor(
          @InjectRepository(LessonSlots) private readonly lessonSlotRepo: Repository<LessonSlots>,
          // Важно: используем EntityManager напрямую для транзакции
          private entityManager: EntityManager,
          private commandBus: CommandBus,
          // Инжектим репозитории, которые будут использоваться внутри транзакции
          @InjectRepository(LessonParticipant) private readonly lessonParticipantRepo: Repository<LessonParticipant>,
          @InjectRepository(LessonPackage) private readonly lessonPackageRepo: Repository<LessonPackage>,
      ) {}
  
      async execute(command: UpdateLessonSlotCommand): Promise<LessonSlots> {
          const { lessonId, dto } = command;
          const { status, reason } = dto;
  
          // Загружаем слот и связанную информацию в рамках транзакции
          const lessonSlot = await this.entityManager.findOne(LessonSlots, {
              where: { lesson: { id: lessonId } },
              relations: {
                  lesson: {
                      participants: { user: { mentor_profile: true }, lessonPackage: true }, // Загружаем пакеты ученика
                  },
              },
          });
  
          if (!lessonSlot) {
              throw new HttpException('Lesson slot not found', 404);
          }
  
          // Находим ментора и ученика
          const mentorParticipant = lessonSlot.lesson.participants.find(p => p.role === RoleList.MENTOR);
          const studentParticipant = lessonSlot.lesson.participants.find(p => p.role === RoleList.STUDENT);
  
          if (!mentorParticipant) {
              throw new HttpException('Mentor not found for the lesson', 404);
          }
          if (!studentParticipant) {
              throw new HttpException('Student not found for the lesson', 404);
          }
  
          // Проверяем, что reason передан
          if (!reason) {
              throw new HttpException('Reason for status change is required', 400);
          }
  
          // Начинаем транзакцию
          return await this.entityManager.transaction(async transactionalEntityManager => {
              // Обновляем статус слота
              lessonSlot.status = status;
              // Обновляем статус у связанного занятия
            
              lessonSlot.expiresAt = new Date();
  
  
  
  
              // Сохраняем обновлённые сущности
              await transactionalEntityManager.save([lessonSlot.lesson, lessonSlot]);
  
              // Вызываем специфическую логику в зависимости от причины
              await this.handleStatusChangeByReason(transactionalEntityManager, lessonSlot, reason, mentorParticipant, studentParticipant);
  
              return lessonSlot;
          });
      }
  
      private async handleStatusChangeByReason(
          entityManager: EntityManager,
          lessonSlot: LessonSlots,
          reason: LESSON_STATUS_CHANGE_REASON,
          mentorParticipant: LessonParticipant,
          studentParticipant: LessonParticipant
      ) {
          // Определяем, был ли ученик, использующий абонемент
          const lessonPackage = studentParticipant.lessonPackage; // Предполагается, что связь lessonPackage есть в LessonParticipant
  
          switch (reason) {
              case LESSON_STATUS_CHANGE_REASON.COMPLETED_SUCCESSFULLY:
                  // Занятие проведено успешно
                  // 1. Если ученик использовал абонемент, увеличиваем usedCount
                  // 2. Создаём payout для ментора
                  await this.createMentorPayout(entityManager, lessonSlot.lesson, mentorParticipant.userId, 'completed_successfully');
                  break;
  
                  // TODO - изменить стоимость платежа
              case LESSON_STATUS_CHANGE_REASON.STUDENT_NO_SHOW:
                  // Ученик не пришёл
                  // 1. Увеличиваем usedCount, т.к. занятие списывается как "потерянное" для ученика
                //   if (lessonPackage) {
                //       lessonPackage.usedCount = (lessonPackage.usedCount || 0) + 1;
                //       await entityManager.save(LessonPackage, lessonPackage);
                //   }
                  // 2. Создаём payout для ментора (возможно, с пометкой или штрафом)
                  await this.createMentorPayout(entityManager, lessonSlot.lesson, mentorParticipant.userId, 'student_no_show');
                  break;
  
              case LESSON_STATUS_CHANGE_REASON.MENTOR_NO_SHOW:
                  // Ментор не пришёл
                  // 1. Не увеличиваем usedCount, т.к. вина школы
                  // 2. Создаём payout для ментора с пометкой отмены или штрафа
                  if (lessonPackage) {
                    lessonPackage.usedCount = (lessonPackage.usedCount || 0) - 1;
                    await entityManager.save(LessonPackage, lessonPackage);
                }
                  await this.createMentorPayout(entityManager, lessonSlot.lesson, mentorParticipant.userId, 'mentor_no_show');
                  break;
  
 
              case LESSON_STATUS_CHANGE_REASON.MENTOR_LATE:
                  // Отмена ментором в последнюю минуту
                  // 1. Не увеличиваем usedCount
                  // 2. Создаём payout для ментора с пометкой штрафа
                  await this.createMentorPayout(entityManager, lessonSlot.lesson, mentorParticipant.userId, 'mentor_late');
                  break;

              case LESSON_STATUS_CHANGE_REASON.SCHEDULED_RESCHEDULE:

                if (lessonPackage) {
                    lessonPackage.usedCount = (lessonPackage.usedCount || 0) - 1;
                    await entityManager.save(LessonPackage, lessonPackage);
                }
                // Отмена ментором в последнюю минуту
                // 1. Не увеличиваем usedCount
                // 2. Создаём payout для ментора с пометкой штрафа
                await this.createMentorPayout(entityManager, lessonSlot.lesson, mentorParticipant.userId, 'mentor_late');
                break;
  
              default:
                  // Можно логировать или выбросить ошибку, если причина неизвестна
                  console.warn(`Unknown reason for status change: ${reason}`);
                  break;
          }
      }
  
      // Вспомогательный метод для создания payout
      private async createMentorPayout(
          entityManager: EntityManager,
          lesson: Lesson,
          mentorUserId: number,
          scenario: 'completed_successfully' | 'student_no_show' | 'mentor_no_show' | 'mentor_late' | 'scheduled_reschedule'
      ) {
          // Здесь вы рассчитываете `amount`, `fineAmount`, `finalAmount` в зависимости от сценария
          // и типа ментора/занятия, как в вашем старом коде
  
          let finalAmount = 0;
          let fineAmount = 0;
          let payoutStatus = 'pending'; // Статус payout
  
          // Примерная логика (нужно адаптировать под ваши бизнес-правила)
          const mentor = await entityManager.findOne(User,  { // Не забудьте импортировать User
              where: { id: mentorUserId },
              relations: ['mentor_profile']
          });
  
          if (mentor && mentor.mentor_profile) {
              finalAmount = this.calculateFinalAmount(lesson, mentor.mentor_profile.level as MENTOR_TYPES, lesson.duration);
  
              switch (scenario) {
                  case 'completed_successfully':
                      // Базовая оплата
                      payoutStatus = 'pending';
                      break;
                  case 'student_no_show':
                      finalAmount = lesson.price * 0.2; // Пример: штраф = 0 оплаты
                      // Ментор получает оплату
                      payoutStatus = 'pending';
                      break;
                  case 'mentor_no_show':
                      // Штраф ментору, finalAmount может быть 0 или отрицательным
                      finalAmount = 0; // Пример: штраф = 0 оплаты
                      fineAmount = lesson.price / 2; // Пример: штраф = цена занятия
                      payoutStatus = 'pending'; // Или 'fine_applied'
                      break;
                  case 'mentor_late':
                      // Штраф ментору
                      finalAmount = 0; // Пример
                      fineAmount = lesson.price * 0.2; // Пример штрафа
                      payoutStatus = 'pending'; // Или 'fine_applied'
                      break;
                case 'scheduled_reschedule':
                    fineAmount = lesson.price; // Пример штрафа
                    payoutStatus = 'pending'; // Или 'fine_applied'
                    break;
              }
          }
  
          // Вычисляем базовую сумму (например, цену занятия)
          const amount = lesson.price;
  
          await this.commandBus.execute(
              new CreateMentorPayoutCommand({
                  userId: mentorUserId,
                  amount: amount,
                  fineAmount: fineAmount,
                  finalAmount: finalAmount,
                  lessonId: lesson.id,
              })
          );
      }
  
      // Ваши старые вспомогательные методы, возможно, с адаптацией
      private calculateFinalAmount(lesson: Lesson, mentorType: MENTOR_TYPES, duration: LESSON_DURATION) {
          const MENTOR_KOEFICIENTS = {
              [MENTOR_TYPES.BASE]: 0.5,
              [MENTOR_TYPES.PREMIUM]: 0.75,
          };


          const koef = MENTOR_KOEFICIENTS[mentorType] || 0;
  
          let calculatedAmount = koef * lesson.price;
  
          if (duration === LESSON_DURATION.MAX) {
              calculatedAmount = calculatedAmount * 0.9; // Пример скидки
          }
  
          return calculatedAmount;
      }
  }