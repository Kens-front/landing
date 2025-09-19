import { UpdateMentorProfileDto } from "../dto/update-mentor_profile.dto";


export class UpdateMentorCommand {
    constructor(public updateMentorDto: UpdateMentorProfileDto) {}
}