export type FieldErrors = Record<string, string>;

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: FieldErrors;
  };
}

export interface MessageResponse {
  message: string;
}
