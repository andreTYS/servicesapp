import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserRoundCheck } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { getCurrentUser, getRememberedUser } from "@/lib/auth";
import { formatPhone } from "@/lib/phone";
import { deviceLoginAction, forgetDeviceAction } from "./actions";
import { isDemoMode } from "@/lib/mode";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default async function IngresarPage(props: PageProps<"/ingresar">) {
  const sp = await props.searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);

  const user = await getCurrentUser();
  if (isDemoMode || user) redirect(user?.needsProfile ? `/ingresar/perfil?next=${encodeURIComponent(next)}` : next);

  const remembered = await getRememberedUser();
  if (remembered) {
    return (
      <div className="mx-auto max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-orange-700">
            <UserRoundCheck className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold">Hola{remembered.name ? `, ${remembered.name.split(" ")[0]}` : ""}</h1>
            <p className="text-sm text-slate-600">Este celular está recordado · <span className="whitespace-nowrap">{formatPhone(remembered.phone)}</span></p>
          </div>
        </div>
        <form action={deviceLoginAction}>
          <input type="hidden" name="next" value={next} />
          <SubmitButton className="btn-primary w-full">Entrar sin código</SubmitButton>
        </form>
        <form action={forgetDeviceAction} className="text-center">
          <input type="hidden" name="next" value={next} />
          <button className="text-sm text-slate-500 underline">No soy yo · usar otro número</button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">Ingresar</h1>
      <p className="text-sm text-slate-600">
        Te enviamos un código por WhatsApp para confirmar que el número es tuyo. Así evitamos
        pedidos falsos y estrellas truchas.
      </p>
      {sp.vencido && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Pasaron 30 días: confirma tu número con un código nuevo.
        </p>
      )}
      <LoginForm next={next} />
    </div>
  );
}
