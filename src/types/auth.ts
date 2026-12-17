export const userRoles = ["customer", "provider", "admin"] as const;

export type UserRole = (typeof userRoles)[number];

export function isUserRole(value: unknown): value is UserRole {
  return userRoles.some((role) => role === value);
}
