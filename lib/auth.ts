import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { findAdminByEmail, findTenantById } from "@/lib/database/store";

declare module "next-auth" {
  interface User {
    negocioId?: string;
    negocioSlug?: string;
    negocioNombre?: string;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      negocioId: string;
      negocioSlug: string;
      negocioNombre: string;
    };
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.AUTH_SECRET || "dev-secret-cambia-esto-en-produccion-32chars",
  trustHost: true,
  providers: [
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim() : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        const usuario = await findAdminByEmail(email);
        if (!usuario) return null;

        const isHashed = usuario.password.startsWith("$2");
        const valid = isHashed
          ? await bcrypt.compare(password, usuario.password)
          : password === usuario.password;

        if (!valid) return null;

        const tenant = await findTenantById(usuario.negocioId);
        if (!tenant) return null;

        return {
          id: usuario.id,
          name: usuario.nombre,
          email: usuario.email,
          negocioId: tenant.id,
          negocioSlug: tenant.slug,
          negocioNombre: tenant.nombre,
        };
      },
    }),
  ],
  pages: {
    signIn: "/admin/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.negocioId = user.negocioId;
        token.negocioSlug = user.negocioSlug;
        token.negocioNombre = user.negocioNombre;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = {
        ...session.user,
        id: String(token.id ?? ""),
        name: String(token.name ?? ""),
        email: String(token.email ?? ""),
        negocioId: String(token.negocioId ?? ""),
        negocioSlug: String(token.negocioSlug ?? ""),
        negocioNombre: String(token.negocioNombre ?? ""),
      };
      return session;
    },
  },
  session: { strategy: "jwt" },
});

export async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.negocioId) {
    return null;
  }
  return session.user;
}
