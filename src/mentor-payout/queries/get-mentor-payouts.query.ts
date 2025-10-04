


export interface IMentorPayoutFilter {
    userId: number
}

export class GetMentorPayoutsQuery {
    constructor(public params: IMentorPayoutFilter) {}
}