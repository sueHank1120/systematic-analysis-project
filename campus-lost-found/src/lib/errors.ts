export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string, fields?: Record<string, string>) =>
  new HttpError(400, msg, fields);
export const notFound = (msg = "找不到資料") => new HttpError(404, msg);
export const conflict = (msg: string) => new HttpError(409, msg);
export const forbidden = (msg = "你沒有權限執行這個操作") => new HttpError(403, msg);
