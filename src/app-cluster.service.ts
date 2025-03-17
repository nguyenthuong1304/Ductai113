import { Injectable } from '@nestjs/common';
const cluster =  require('cluster');
const numCPUs = require('os').cpus().length;

@Injectable()
export class AppClusterService {
    static clusterize(callback: Function): void {

        if (cluster.isMaster) {
            // Fork workers equal to the number of CPU cores
            for (let i = 0; i < 2; i++) {
                cluster.fork();
            }

            cluster.on('exit', (worker, code, signal) => {
                cluster.fork();
            });
        } else {
                callback();
            }
        }
}