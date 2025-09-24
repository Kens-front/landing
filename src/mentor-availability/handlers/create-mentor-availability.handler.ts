// src/mentor/commands/handlers/create-availability-slots.handler.ts
import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { CreateMentorAvailabilityCommand } from '../commands/create-mentor-availablity.command';
import { MentorAvailability } from '../entities/mentor-availability.entity';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';
 

@CommandHandler(CreateMentorAvailabilityCommand)
export class CreateAvailabilitySlotsHandler implements ICommandHandler<CreateMentorAvailabilityCommand, MentorAvailability []> {
  constructor(
    @InjectRepository(MentorAvailability) private readonly availabilityRepo: Repository<MentorAvailability>,
    @InjectRepository(MentorProfile) private readonly mentorDetailsRepo: Repository<MentorProfile>,
    private readonly entityManager: EntityManager,
  ) {}

  async execute(command: CreateMentorAvailabilityCommand): Promise<MentorAvailability []> {
    return this.entityManager.transaction(async (manager) => {
      await manager.deleteAll(MentorAvailability);
      
      console.log(command.dto )
      // Преобразуем ISO строки в Date объекты
      const slotsWithDates = command.dto.slots.map(slot => ({
        ...slot,
        start: new Date(slot.start),
        end: new Date(slot.end)
      }));
      
      return manager.save(MentorAvailability, slotsWithDates);
    });
  }
}