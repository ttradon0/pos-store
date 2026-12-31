/**
 * สร้างค่า APP_PASSWORD_HASH
 * รัน: npm run hash-password   แล้วพิมพ์รหัสผ่าน (ตัวหนังสือจะไม่แสดงบนจอ)
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "../lib/password";

let muted = false;
const output = new Writable({
  write(chunk, _enc, cb) {
    if (!muted) process.stdout.write(chunk);
    cb();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });

function ask(question: string): Promise<string> {
  process.stdout.write(question);
  muted = true;
  return new Promise((resolve) => {
    rl.question("", (answer) => {
      muted = false;
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

// ถ้า pipe รหัสผ่านเข้ามา (ไม่ใช่ terminal) ให้อ่านบรรทัดทั้งหมดไว้ก่อน
const piped: string[] = [];
if (!process.stdin.isTTY) rl.on("line", (line) => piped.push(line));
const pipedDone = new Promise<void>((resolve) => rl.once("close", () => resolve()));

async function main() {
  if (!process.stdin.isTTY) {
    await pipedDone;
    const [first = "", second = ""] = piped;
    return finish(first, second);
  }
  const pw = await ask("รหัสผ่านใหม่: ");
  const again = await ask("พิมพ์รหัสผ่านอีกครั้ง: ");
  rl.close();
  return finish(pw, again);
}

async function finish(pw: string, again: string) {
  if (pw.length < 8) {
    console.error("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");
    process.exit(1);
  }
  if (pw !== again) {
    console.error("รหัสผ่านสองครั้งไม่ตรงกัน");
    process.exit(1);
  }
  console.log("\nคัดลอกบรรทัดนี้ไปใส่ใน .env.local (และ Environment Variables บน Vercel):\n");
  console.log(`APP_PASSWORD_HASH=${await hashPassword(pw)}`);
}

main();
