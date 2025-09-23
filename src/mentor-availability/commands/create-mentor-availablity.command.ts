import { CreateMentorAvailabilityDto } from "../dto/create-mentor-availability.dto";



export class CreateMentorAvailabilityCommand {
    constructor(public dto: {slots: CreateMentorAvailabilityDto []}) {}
}