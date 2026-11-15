import { HttpStatus, Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  healthCheck(): {
    service: string;
    status: HttpStatus;
    message: string;
    timestamp: string;
  } {
    return {
      service: 'Electronics API',
      status: HttpStatus.OK,
      message: 'Server is healthy',
      timestamp: new Date().toLocaleString(),
    };
  }
}
