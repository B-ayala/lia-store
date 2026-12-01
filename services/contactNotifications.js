const mailer = require('./mailer');

const storeAddress = () => process.env.MAIL_NOTIFY_TO || process.env.MAIL_USER;

const storeBody = ({ name, email, subject, message }) => [
  'Nuevo mensaje desde el formulario de contacto del sitio.',
  '',
  `Nombre: ${name}`,
  `Email: ${email}`,
  `Asunto: ${subject}`,
  '',
  message,
  '',
  'Podés responder este mail para contestarle a la persona, o verlo en el panel (Mensajes).',
].join('\n');

/**
 * Aviso a la casilla de la tienda. Nunca se le manda nada a quien escribió: así el
 * formulario no sirve para enviar correo a terceros. Se llama sin `await`: ver `sendMail`.
 */
const notifyContactMessage = (contact) => {
  const store = storeAddress();
  if (!store) return Promise.resolve(false);
  return mailer.sendMail({
    to: store, subject: 'Nuevo mensaje de contacto', text: storeBody(contact), replyTo: contact.email,
  });
};

module.exports = { notifyContactMessage };
