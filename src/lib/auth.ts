import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../generated/prisma/client";
import { JWT_SECRET } from "./constants";
import prisma from "./prisma";
import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { UserRole } from "./types";

const JWT_EXPIRES_IN = "7d";

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const verifyPassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

export const generateToken = (user: Omit<User, "password">): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const verifyToken = (token: string): any => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

export const excludePassword = (user: User): Omit<User, "password"> => {
  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

export async function getAuthenticatedUser(request: NextRequest, requiredRole?: UserRole) {
  const authHeader = request.headers.get("authorization");
  const cookieToken = cookies().get("token")?.value;

  let token: string | null = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  } else if (cookieToken) {
    token = cookieToken;
  }

  if (!token) {
    return { error: "Not authenticated", status: 401 };
  }

  const decoded = verifyToken(token);

  if (!decoded) {
    return { error: "Invalid or expired token", status: 401 };
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
  });

  if (!user) {
    return { error: "User not found", status: 404 };
  }

  if (requiredRole && user.role !== requiredRole) {
    return { error: "Forbidden: insufficient permissions", status: 403 };
  }

  return { user, status: 200 };
}
