"use server";

import { redirect } from "next/navigation";
import { loginSchema } from "@/src/shared/validation/auth";
import { attemptLogin } from "@/src/security/auth";
import { getSession } from "@/src/security/session";

export interface LoginFormState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const parsed = loginSchema.safeParse({
    login: formData.get("login"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Podaj login i haslo." };
  }

  const result = await attemptLogin(parsed.data.login, parsed.data.password);

  if (!result.success) {
    if (result.reason === "account_locked") {
      return { error: "Konto tymczasowo zablokowane po wielu nieudanych logowaniach. Sprobuj pozniej." };
    }
    return { error: "Nieprawidlowy login lub haslo." };
  }

  const session = await getSession();
  session.userId = result.userId;
  session.login = result.login;
  session.lastActivityAt = Date.now();
  await session.save();

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  session.destroy();
  redirect("/admin/login");
}
