import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus } from '@nestjs/common';

type HttpErrorResponse = {
  statusCode?: number;
  message?: string | string[];
  error?: string;
};

type ErrorResponseBody = {
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
};

type ResponseLike = {
  status: (statusCode: number) => {
    json: (body: ErrorResponseBody) => void;
  };
};

type RequestLike = {
  url: string;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<ResponseLike>();
    const request = context.getRequest<RequestLike>();

    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const normalizedResponse = this.normalizeExceptionResponse(exceptionResponse);

    response.status(statusCode).json({
      statusCode,
      message: normalizedResponse.message ?? this.getDefaultMessage(statusCode),
      error: normalizedResponse.error ?? this.getDefaultError(statusCode),
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private normalizeExceptionResponse(response: unknown): HttpErrorResponse {
    if (typeof response === 'string') {
      return {
        message: response,
      };
    }

    if (this.isHttpErrorResponse(response)) {
      return response;
    }

    return {
      message: 'Internal server error',
    };
  }

  private isHttpErrorResponse(response: unknown): response is HttpErrorResponse {
    return typeof response === 'object' && response !== null;
  }

  private getDefaultError(statusCode: number): string {
    if (statusCode >= 500) {
      return 'Internal Server Error';
    }

    return 'Bad Request';
  }

  private getDefaultMessage(statusCode: number): string {
    if (statusCode >= 500) {
      return 'Internal server error';
    }

    return 'Bad request';
  }
}
