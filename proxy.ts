import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { isUserRole } from "@/types/auth";

export async function proxy(request: NextRequest) {
  const requestedRole = request.nextUrl.pathname.split("/")[2];
  const loginPath = requestedRole === "admin" ? "/admin/login" : "/login";
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (!token) {
    const loginUrl = new URL(loginPath, request.url);
    if (requestedRole !== "admin") {
      loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (!isUserRole(token.role)) {
    return NextResponse.redirect(new URL(loginPath, request.url));
  }

  if (isUserRole(requestedRole) && requestedRole !== token.role) {
    return NextResponse.redirect(
      new URL(`/dashboard/${token.role}`, request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
