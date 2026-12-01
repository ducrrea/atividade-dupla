import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";
import { UserRole } from "@/types";

const ROUTE_PERMISSIONS: Array<{ prefix: string; roles: UserRole[] }> = [
  { prefix: "/gerente", roles: ["gerente"] },
  { prefix: "/salao", roles: ["gerente", "garcom"] },
  { prefix: "/cozinha", roles: ["gerente", "garcom", "cozinha"] },
];

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case "gerente":
      return "/gerente";
    case "cozinha":
      return "/cozinha";
    case "garcom":
    default:
      return "/salao";
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const user = token ? await verifyAuthToken(token) : null;

  if (pathname === "/login") {
    if (user) {
      return NextResponse.redirect(
        new URL(getDefaultRouteForRole(user.role), request.url)
      );
    }
    return NextResponse.next();
  }

  const matchedRule = ROUTE_PERMISSIONS.find((rule) =>
    pathname.startsWith(rule.prefix)
  );

  if (matchedRule) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (!matchedRule.roles.includes(user.role)) {
      return NextResponse.redirect(
        new URL(getDefaultRouteForRole(user.role), request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/gerente/:path*", "/salao/:path*", "/cozinha/:path*"],
};
