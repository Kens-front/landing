import { UpdateStudentProfileDto } from "../dto/update-student_profile.dto";


export class UpdateStudentProfileCommand {
    constructor(public updateStudentProfileDto: UpdateStudentProfileDto) {}
}