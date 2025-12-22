import { EventBus, IQueryHandler, QueryBus, QueryHandler } from "@nestjs/cqrs";
import { GetUsersQuery } from "../queries/get-users.query";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "../entities/user.entity";
import { In, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { GetUserBy } from "../queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { RoleList } from "../types";
import { HttpException } from "@nestjs/common";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { LessonCompleteEvent } from "src/lesson/events/lesson-completed.event";


@QueryHandler(GetUsersQuery)
export class GetUsersHandler implements IQueryHandler<GetUsersQuery> {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly queryBus: QueryBus,
  ) {}

  async execute(query: GetUsersQuery): Promise<User[]> {
    const { requester, params } = query;
    const { userId, role, status, mentorId } = params || {};

    // Базовый query builder
    const qb = this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.student_profile', 'student_profile')
      .leftJoinAndSelect('user.mentor_profile', 'mentor_profile')
      .leftJoinAndSelect('user.chats', 'chats')
      .loadRelationCountAndMap(
        'mentor_profile.students_count', // как будет называться поле в результирующем объекте
        'mentor_profile.students',       // какую связь считаем
      );
      ;

    // ---------- Ролевое ограничение доступа ----------
    switch (requester.role) {
      case RoleList.ADMIN:
        // Админ видит всех, без доп. ограничений
        break;

      case RoleList.MENTOR: {
        // Ментор видит только своих студентов

        // Получаем профиль ментора по userId
        const mentorProfile = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile>(
          new GetMentorProfileQuery(requester.id),
        );

        if (!mentorProfile) {
          // На всякий случай – если роль MENTOR есть, а профиля ещё нет
          return [];
        }

        qb.innerJoin('user.student_profile', 'sp_for_scope')
          .andWhere('sp_for_scope.mentorId = :mentorIdScope', {
            mentorIdScope: mentorProfile.id,
          });

        break;
      }

      case RoleList.STUDENT:
        // Студент видит только себя, игнорируем внешние фильтры по id
        qb.andWhere('user.id = :currentUserId', { currentUserId: requester.id });
        break;

      default:
        // На всякий пожарный – никакого доступа
        return [];
    }

    // ---------- Фильтры из query-параметров (если есть) ----------

    // Фильтр по конкретному пользователю (для админа/ментора)
    if (userId) {
      qb.andWhere('user.id = :filterUserId', { filterUserId: userId });
    }

    if (role) {
      qb.andWhere('user.role = :filterRole', { filterRole: role });
    }

    if (status) {
      qb.andWhere('user.status = :filterStatus', { filterStatus: status });
    }

    // mentorId как внешний фильтр (например, админ хочет увидеть студентов конкретного ментора)
    // Для АДМИНА: можно использовать mentorId из query
    // Для МЕНТОРА: игнорируем чужой mentorId, оставляем только его scope
    if (mentorId && requester.role === RoleList.ADMIN) {
      qb.innerJoin('user.student_profile', 'sp_for_filter', 'sp_for_filter.mentorId = :filterMentorId', {
        filterMentorId: mentorId,
      });
    }

    // Здесь можно добавить пагинацию:
    // if (params.limit) qb.take(params.limit);
    // if (params.offset) qb.skip(params.offset);

    const users = await qb.getMany();
    return users;
  }
}
