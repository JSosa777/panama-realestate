export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-navy">Política de privacidad</h1>
      <p className="mt-2 text-sm text-slate-500">Última actualización: diciembre de 2026</p>

      <p className="mt-6 text-slate-600">
        Esta política describe cómo el operador de esta plataforma de demostración (MVP) para la
        gestión de compraventas inmobiliarias en Panamá recopila, usa, comparte y protege tus datos
        personales, en cumplimiento de la Ley 81 de 2019 sobre Protección de Datos Personales de la
        República de Panamá y su reglamento.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">1. Responsable del tratamiento</h2>
      <p className="mt-4 text-slate-600">
        El responsable del tratamiento de tus datos personales es el operador de esta plataforma.
        Puedes contactar al administrador a través de los canales habilitados dentro de la
        aplicación para cualquier consulta relacionada con esta política.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">2. Datos que recopilamos</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-slate-600">
        <li>Datos de identificación y contacto: nombre, correo electrónico, credenciales de acceso.</li>
        <li>
          Datos de las propiedades que publicas: ubicación, descripción, número de finca,
          fotografías y documentos relacionados.
        </li>
        <li>
          Datos de las transacciones en las que participas: estado de la transacción, abonos
          declarados, tareas, documentos cargados (incluyendo promesas de compraventa, cédulas y
          demás documentación de respaldo) y comunicaciones dentro del sistema.
        </li>
        <li>
          Datos técnicos de uso: dirección IP, tipo de dispositivo y registros de actividad,
          utilizados con fines de seguridad y prevención de abuso.
        </li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-navy">3. Finalidades del tratamiento</h2>
      <p className="mt-4 text-slate-600">
        Utilizamos tus datos para: operar la plataforma y tu cuenta; permitir la comunicación y el
        seguimiento de transacciones entre comprador y vendedor; generar plantillas de documentos y
        listas de verificación documental; enviar notificaciones y correos relacionados con tus
        transacciones (por ejemplo, invitaciones a una transacción privada); prevenir fraude y uso
        indebido; y cumplir obligaciones legales aplicables.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">
        4. Base legal: tu consentimiento
      </h2>
      <p className="mt-4 text-slate-600">
        El tratamiento de tus datos se basa en el consentimiento previo, informado, específico e
        inequívoco que otorgas al registrarte y utilizar la plataforma, tal como se describe en los{" "}
        <a href="/terminos" className="text-navy underline">
          Términos y condiciones
        </a>
        . Puedes retirar tu consentimiento en cualquier momento solicitando la cancelación de tu
        cuenta, sin perjuicio de los datos que debamos conservar por obligación legal o para la
        defensa de derechos, conforme se explica en la sección 7.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">
        5. Con quién compartimos tu información
      </h2>
      <p className="mt-4 text-slate-600">No vendemos tus datos personales. Los compartimos únicamente con:</p>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-slate-600">
        <li>
          La contraparte y los administradores autorizados dentro de cada transacción específica en
          la que participas, en la medida necesaria para gestionarla.
        </li>
        <li>
          Proveedores de infraestructura tecnológica que procesan datos en nuestro nombre, bajo
          obligaciones contractuales de confidencialidad: alojamiento y cómputo de la aplicación,
          base de datos, almacenamiento de archivos y documentos, y entrega de correo electrónico
          transaccional.
        </li>
        <li>Autoridades competentes, cuando así lo exija la ley.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-navy">6. Transferencias internacionales</h2>
      <p className="mt-4 text-slate-600">
        Algunos de nuestros proveedores de infraestructura operan servidores fuera de Panamá. Al
        utilizar la plataforma, tus datos podrán ser almacenados y procesados en dichos servidores,
        bajo medidas contractuales de confidencialidad y seguridad razonables.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">7. Conservación de datos</h2>
      <p className="mt-4 text-slate-600">
        Conservamos tus datos mientras tu cuenta permanezca activa y, posteriormente, durante el
        plazo razonablemente necesario para cumplir obligaciones legales, resolver disputas y hacer
        valer nuestros acuerdos.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">
        8. Tus derechos (derechos ARCO)
      </h2>
      <p className="mt-4 text-slate-600">
        Conforme a la Ley 81 de 2019, tienes derecho a acceder, rectificar, cancelar y oponerte al
        tratamiento de tus datos personales (derechos ARCO), así como a solicitar información sobre
        su tratamiento. Estos derechos son irrenunciables: el consentimiento que otorgas en la
        sección 4 habilita el tratamiento descrito en esta política, pero no implica la renuncia a
        estos derechos. Para ejercerlos, comunícate con el administrador de la plataforma a través
        de los canales habilitados dentro de la aplicación.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">9. Seguridad de la información</h2>
      <p className="mt-4 text-slate-600">
        Los documentos que cargas son privados y solo accesibles por las partes autorizadas de cada
        transacción y por administradores. Aplicamos medidas técnicas y organizativas razonables
        (control de acceso por roles, almacenamiento privado de archivos, contraseñas cifradas)
        para proteger tus datos, sin que esto constituya garantía absoluta de seguridad frente a
        accesos no autorizados.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">10. Menores de edad</h2>
      <p className="mt-4 text-slate-600">
        La plataforma no está dirigida a menores de edad y no debe ser utilizada por personas que
        no tengan capacidad legal para celebrar los actos jurídicos que la plataforma documenta.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">
        11. Cookies y tecnologías similares
      </h2>
      <p className="mt-4 text-slate-600">
        Utilizamos una cookie de sesión estrictamente necesaria para mantener tu sesión iniciada.
        No utilizamos cookies de rastreo publicitario.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">12. Naturaleza de demostración</h2>
      <p className="mt-4 text-slate-600">
        Esta plataforma es una versión de demostración (MVP). Aunque aplicamos las medidas descritas
        en esta política, no debe utilizarse para transacciones reales que involucren datos
        personales sensibles o información confidencial sin antes validar sus controles de
        seguridad y cumplimiento con asesoría especializada.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">13. Cambios a esta política</h2>
      <p className="mt-4 text-slate-600">
        Podemos actualizar esta política en cualquier momento. Las modificaciones entrarán en vigor
        al publicarse en esta página.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-navy">14. Contacto</h2>
      <p className="mt-4 text-slate-600">
        Para ejercer tus derechos ARCO o realizar cualquier consulta sobre el tratamiento de tus
        datos, comunícate con el administrador de la plataforma a través de los canales habilitados
        dentro de la aplicación.
      </p>
    </div>
  );
}
