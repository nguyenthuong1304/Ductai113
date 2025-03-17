import { Injectable } from '@nestjs/common';
import { Seeder } from 'nestjs-seeder';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';
import { ROLE } from './constants/role';
import { UsersService } from './api/home/users/users.service';

@Injectable()
export class ProjectSeeder implements Seeder {
  constructor(
    private readonly userService: UsersService,
  ) {}

  async seed(): Promise<any> {

    let password = await bcrypt.hash('Abcd1234', 10);
    await Promise.all([
      this.userService.insert({
        username:"admin",
        fullname:"Đức Tài",
        phone: '0987122597',
        group: ROLE.SUPER_ADMIN,
        password,
        token_verify: uuid(),
      }),
    ]);

    return true;
  }

  async drop(): Promise<any> {
    return false;
  }
}
