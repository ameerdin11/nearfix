import "server-only";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/db";
import ProviderModel from "@/models/Provider";
import UserModel from "@/models/User";
import { loginSchema, type RegisterInput } from "@/validators/auth";
import type { UserRole } from "@/types/auth";

const BCRYPT_ROUNDS = 12;

export class AuthServiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function registerUser(input: RegisterInput): Promise<AuthenticatedUser> {
  await connectToDatabase();

  const existingUser = await UserModel.findOne({ email: input.email }).select("_id").lean();
  if (existingUser) {
    throw new AuthServiceError(
      "An account with this email already exists.",
      "EMAIL_TAKEN",
      409,
    );
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  let user;
  try {
    user = await UserModel.create({
      name: input.name,
      email: input.email,
      phone: input.phone,
      city: input.city,
      passwordHash,
      role: input.role,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AuthServiceError(
        "An account with this email already exists.",
        "EMAIL_TAKEN",
        409,
      );
    }

    throw error;
  }

  if (input.role === "provider") {
    try {
      await ProviderModel.create({ userId: user._id });
    } catch (error) {
      await UserModel.deleteOne({ _id: user._id });
      throw error;
    }
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function authenticateCredentials(
  credentials: unknown,
): Promise<AuthenticatedUser | null> {
  const parsed = loginSchema.safeParse(credentials);
  if (!parsed.success) {
    return null;
  }

  await connectToDatabase();

  const user = await UserModel.findOne({ email: parsed.data.email }).select(
    "+passwordHash",
  );
  if (!user || user.status !== "active") {
    return null;
  }

  const passwordMatches = await bcrypt.compare(
    parsed.data.password,
    user.passwordHash,
  );
  if (!passwordMatches) {
    return null;
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
