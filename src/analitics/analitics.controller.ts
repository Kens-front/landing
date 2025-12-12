import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { AnalyticsService } from './analitics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('mentor/:userId')
  getMentorAnalytics(@Param('userId', ParseIntPipe) userId: number) {
    return this.analyticsService.getMentorAnalytics(userId);
  }

  @Get('student/:userId')
  getStudentAnalytics(@Param('userId', ParseIntPipe) userId: number) {
    return this.analyticsService.getStudentAnalytics(userId);
  }
}
