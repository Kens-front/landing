import { Injectable } from '@nestjs/common';
import { CreateAchieveDto } from './dto/create-achieve.dto';
import { UpdateAchieveDto } from './dto/update-achieve.dto';

@Injectable()
export class AchieveService {
  create(createAchieveDto: CreateAchieveDto) {
    return 'This action adds a new achieve';
  }

  findAll() {
    return `This action returns all achieve`;
  }

  findOne(id: number) {
    return `This action returns a #${id} achieve`;
  }

  update(id: number, updateAchieveDto: UpdateAchieveDto) {
    return `This action updates a #${id} achieve`;
  }

  remove(id: number) {
    return `This action removes a #${id} achieve`;
  }
}
