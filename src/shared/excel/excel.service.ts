import { Injectable } from '@nestjs/common';
@Injectable()
export class ExcelService {
    async exportExcel(res,workbook){

        res.setHeader("Content-Type","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition",`attachment; filename=${Date.now()}.xlsx`);
        
        return workbook.xlsx.write(res).then(function () {
          res.status(200).end();
        });
    }
}
