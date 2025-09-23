import { BadRequestException } from "@nestjs/common";

export function mergeIntervals(intervals: { start: Date; end: Date }[]): { start: Date; end: Date }[] {
    if (intervals.length === 0) return [];
  
    intervals.sort((a, b) => a.start.getTime() - b.start.getTime());
  
    const merged: { start: Date; end: Date }[] = [intervals[0]];
  
    for (let i = 1; i < intervals.length; i++) {
      const current = intervals[i];
      const last = merged[merged.length - 1];
  
      if (current.start.getTime() <= last.end.getTime()) {
        last.end = new Date(Math.max(last.end.getTime(), current.end.getTime()));
      } else {
        merged.push(current);
      }
    }
  
    return merged;
  }

  export function formatDateToISO(date: string, time: string): Date {
    // Проверка на null/undefined/пустую строку
    if (!date || !time || typeof date !== 'string' || typeof time !== 'string') {
      throw new BadRequestException('Date and time must be non-empty strings');
    }
  
    // Проверка формата YYYY.MM.DD
    if (!/^\d{4}\.\d{2}\.\d{2}$/.test(date)) {
      throw new BadRequestException('Invalid date format. Expected YYYY.MM.DD');
    }
  
    // Проверка формата HH:MM и валидности времени
    if (!/^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
      throw new BadRequestException('Invalid time format. Expected HH:MM (00:00-23:59)');
    }
  
    // Проверка валидности даты
    const [year, month, day] = date.split('.').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    const testDate = new Date(year, month - 1, day, hours, minutes);
    if (
      isNaN(testDate.getTime()) ||
      testDate.getFullYear() !== year ||
      testDate.getMonth() + 1 !== month ||
      testDate.getDate() !== day
    ) {
      throw new BadRequestException('Invalid date or time values');
    }
  
    // Форматируем в ISO 8601
    const formattedDate = date.replace(/\./g, '-');
    const dateTimeStr = `${formattedDate}T${time}:00`;
    const result = new Date(dateTimeStr);
  
    if (isNaN(result.getTime())) {
      throw new BadRequestException('Failed to parse date or time');
    }
  
    return result;
  }