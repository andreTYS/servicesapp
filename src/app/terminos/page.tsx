import { FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, TERMS_VERSION } from "@/lib/config";

export const metadata: Metadata = { title: "Términos y condiciones" };

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Qué es " + APP_NAME,
    body: [
      `${APP_NAME} es una plataforma gratuita que pone en contacto a vecinos que necesitan un servicio con maestros independientes de Moquegua (gasfiteros, electricistas, albañiles y otros).`,
      `${APP_NAME} no es empleador de los maestros ni presta los servicios. El precio, el trabajo, la garantía y el pago se acuerdan directamente entre el vecino y el maestro.`,
    ],
  },
  {
    title: "2. Tu cuenta",
    body: [
      "Ingresas con tu celular y un código que te enviamos por WhatsApp. Debes ser mayor de 18 años y usar un número que sea tuyo.",
      "Si marcas «Recordar este celular», podrás volver a entrar sin código durante 30 días en ese equipo. No lo marques en un celular prestado.",
      "Eliges si usas la app para pedir servicios o como maestro, y puedes cambiarlo cuando quieras.",
    ],
  },
  {
    title: "3. Reglas para todos",
    body: [
      "Publica información verdadera: pedidos reales, perfiles con tus datos y precios que sí vas a respetar.",
      "Las calificaciones deben basarse en un trabajo real. Está prohibido calificarse a uno mismo, ofrecer algo a cambio de estrellas o dejar reseñas falsas.",
      "Trata a los demás con respeto. No se permiten insultos, acoso, discriminación ni contenido ilegal.",
      "Podemos ocultar publicaciones o suspender cuentas que incumplan estas reglas.",
    ],
  },
  {
    title: "4. Para los maestros",
    body: [
      "Eres responsable de la calidad de tu trabajo, de los materiales y de cumplir lo que ofreces. Cuando tu oficio lo exija, debes contar con los permisos correspondientes.",
      "Tu perfil (nombre, rubros, zonas, descripción y celular) es público para que los vecinos puedan contactarte.",
    ],
  },
  {
    title: "5. Seguridad",
    body: [
      "Antes de contratar, revisa las estrellas y comentarios, y conversa por WhatsApp. Acuerda el precio antes de empezar el trabajo.",
      "En una emergencia llama a la Policía (105), a los Bomberos (116) o al SAMU (106).",
    ],
  },
  {
    title: "6. Privacidad y ubicación",
    body: [
      "Guardamos tu celular, tu nombre, tus pedidos, ofertas y calificaciones para que la app funcione. No vendemos tus datos.",
      "Tu celular solo se comparte con el maestro que elijas (o con el vecino que te elija, si eres maestro).",
      "Si usas «Cerca de mí», tu ubicación se usa solo en ese momento para ordenar a los maestros por distancia: no la guardamos.",
      "Si eres maestro y compartes tu ubicación, guardamos un punto aproximado (unos 100 metros) y solo mostramos la distancia, nunca tu dirección.",
      "Puedes pedir que borremos tu cuenta y tus datos escribiéndonos por WhatsApp.",
    ],
  },
  {
    title: "7. Responsabilidad",
    body: [
      `${APP_NAME} se ofrece «tal cual». No garantizamos los trabajos de los maestros ni respondemos por daños, pagos o incumplimientos entre usuarios, aunque te ayudaremos a reportar los casos graves.`,
      "Podemos actualizar estos términos. Si lo hacemos, te pediremos aceptarlos de nuevo al entrar.",
    ],
  },
];

export default function TerminosPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-5 rounded-3xl bg-white p-6 shadow-sm">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          <FileText className="h-6 w-6 text-orange-600" aria-hidden /> Términos y condiciones
        </h1>
        <p className="text-sm text-slate-500">Versión {TERMS_VERSION} · Moquegua, Perú</p>
      </header>
      {SECTIONS.map((s) => (
        <section key={s.title} className="space-y-2">
          <h2 className="font-bold text-slate-900">{s.title}</h2>
          {s.body.map((b) => (
            <p key={b} className="text-sm leading-relaxed text-slate-700">{b}</p>
          ))}
        </section>
      ))}
      <p className="border-t border-slate-200 pt-4 text-sm text-slate-500">
        ¿Dudas? Escríbenos desde la web de Moqueguasoft. <Link href="/" className="font-medium text-orange-700 underline">Volver al inicio</Link>
      </p>
    </article>
  );
}
