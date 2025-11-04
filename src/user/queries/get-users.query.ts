import { RoleList } from "../types";

export class GetUsersQuery {
    constructor(public params: {role: RoleList, userId: number, mentorId: number}) {}
}