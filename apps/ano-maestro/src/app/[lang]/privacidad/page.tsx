import Imprint from "@/components/Imprint";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;
export const metadata = { title: "Política de privacidad y cookies · Año Maestro 2027" };

const S = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="mt-8"><h2 className="display text-2xl">{t}</h2><div className="mt-2 space-y-2 text-muted">{children}</div></section>
);

export default function Privacy() {
  return (
    <main lang="es" className="mx-auto max-w-2xl px-5 py-10 leading-relaxed">
      <h1 className="display text-4xl">Política de privacidad y cookies</h1>
      <p className="mt-2 text-sm text-muted">Última actualización: diciembre de 2026</p>
      <S t="Responsable del tratamiento">
        <p>GRUPO DESPERTAMENTE, Av. Paulista 1636, sala 1105, 01310-200 São Paulo, Brasil. Contacto: onzedigitalstrategy@gmail.com.</p>
      </S>
      <S t="Qué datos tratamos y para qué">
        <p>En el cuestionario pedimos tu nombre de pila, tu fecha de nacimiento y un área de interés. Se usan solo para calcular tu lectura en tu propio navegador y para personalizar tu Mapa tras la compra. No los vendemos ni los cedemos.</p>
        <p>Si nos dejas tu email para recibir tu resultado, guardamos tu email, tu nombre de pila y tu fecha de nacimiento para enviarte tu resultado y, como máximo, tres emails más sobre tu Mapa 2027 en los días siguientes. Cada email incluye un enlace para darte de baja con un clic. Los emails se envían a través de Resend y los datos se guardan en Supabase.</p>
        <p>El pago lo gestiona Digistore24 GmbH como revendedor. Digistore24 trata tus datos de pago y facturación según su propia política de privacidad; nosotros recibimos el resumen del pedido (nombre, email, producto) para entregarte el contenido y atender tu soporte.</p>
      </S>
      <S t="Base legal">
        <p>Ejecución del contrato (art. 6.1.b RGPD) para entregarte lo que compras; tu consentimiento (art. 6.1.a RGPD) para los emails de tu resultado y para las cookies de medición y publicidad, que puedes retirar en cualquier momento.</p>
      </S>
      <S t="Cookies">
        <p>Solo con tu consentimiento usamos cookies de Google (Google Ads, medición de conversiones) y de Meta (Píxel de Meta) para saber qué anuncios funcionan y mostrar anuncios relevantes. Sin tu consentimiento, Google funciona en modo de consentimiento denegado y Meta no establece cookies.</p>
        <p>Guardamos tu elección en el almacenamiento local de tu navegador. Para cambiarla, borra los datos de este sitio en tu navegador y volverás a ver el aviso.</p>
        <p>Google y Meta pueden transferir datos fuera del Espacio Económico Europeo con las garantías previstas en el RGPD (cláusulas contractuales tipo y/o Marco de Privacidad de Datos UE-EE. UU.).</p>
      </S>
      <S t="Conservación">
        <p>Los datos del pedido se conservan el tiempo necesario para cumplir obligaciones legales y atender garantías. Los datos de la calculadora no se almacenan en nuestros servidores, salvo que nos dejes tu email: en ese caso los borramos a los 12 meses o antes si nos lo pides.</p>
      </S>
      <S t="Tus derechos">
        <p>Puedes solicitar acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a onzedigitalstrategy@gmail.com. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
      </S>
      <S t="Garantía y desistimiento">
        <p>Al tratarse de contenido digital entregado al instante, aceptas el inicio inmediato de la entrega. Aun así, ofrecemos una garantía de 30 días: solicita el reembolso a Digistore24 desde el email de tu pedido.</p>
      </S>
      <Imprint />
    </main>
  );
}
