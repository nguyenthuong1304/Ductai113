import { Injectable } from '@nestjs/common';
import to from 'await-to-js';

@Injectable()
export class ValidateInputService {
  async validateInput(input, properties, excepts): Promise<any> {
    return new Promise(async (resolve, reject) => {
      if (excepts == undefined) {
        excepts = [];
      }
      let error: any, data: any;
      const validator = Promise.all(
        properties.map((property) => {
          return new Promise((resolve, reject) => {
            if (input[property] === undefined && !excepts.includes(property)) {
              reject(property + ' được yêu cầu !!!');
            } else {
              resolve(null);
            }
          });
        }),
      );
      [error, data] = await to(validator);
      if (error) {
        reject(error);
      } else {
        resolve(true);
      }
    });
  }
  async validatePassword(password: string) {
    return new Promise(async (resolve, reject) => {
      const regex = new RegExp(/^(?=.*\d)(?=.*[a-z]).{6,}$/); //^.{6,}$/);
      const check = regex.test(password);
      if (check) {
        resolve(true);
      } else {
        reject('Mật khẩu phải chứa ít nhất 6 ký tự bao gồm chữ số, chữ in thường');
      }
    });
  }
  async validatePhone(phone: string) {
    return new Promise(async (resolve, reject) => {
      let regex = new RegExp(/^0?(2|[35789])[0-9]{8}$|^02[48][0-9]{8}$/);
      let check = regex.test(phone);
      if (check) {
        resolve(true);
      } else {
        reject('Số điện thoại không đúng');
      }
    });
  }
  async validateUserName(username: string) {
    return new Promise(async (resolve, reject) => {
      let regex = new RegExp(/^[a-z0-9]{4,}$/);
      let check = regex.test(username);
      if (check) {
        resolve(true);
      } else {
        reject('Tên đăng nhập phải có ít nhất 4 ký tự bao gồm chữ cái thường, chữ số và không có khoảng cách');
      }
    });
  }
  buildObjectUpdate(input, properties, excepts) {
    const object = {};

    if (excepts == undefined) {
      excepts = [];
    }

    properties.forEach((property) => {
      if (input[property] != null && !excepts.includes(property)) {
        object[property] = input[property];
      }
    });
    return object;
  }
}
