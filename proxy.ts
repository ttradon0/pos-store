import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

// กันทุกหน้า ยกเว้น /login (proxy ของ Next 16 รันบน Node.js เป็นค่าเริ่มต้น)
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const loggedIn = verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const isLoginPage = pathname === "/login";

  if (!loggedIn && !isLoginPage) {
    const res = NextResponse.redirect(new URL("/login", request.url));
    // ลบ cookie ที่หมดอายุ/ไม่ถูกต้องทิ้ง
    if (request.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  if (loggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/sell", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:png|jpg|jpeg|webp|svg|ico)$).*)",
  ],
};
