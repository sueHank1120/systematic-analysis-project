import bcrypt from "bcryptjs";

const ROUNDS = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// 用於帳號不存在時仍執行一次比對，避免用回應時間推測帳號是否存在
export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", ROUNDS);
