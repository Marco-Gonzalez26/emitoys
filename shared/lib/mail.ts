import nodemailer from 'nodemailer'

export const isMailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)

export async function sendMail(message: {
  to: string
  subject: string
  text: string
  html: string
  attachments?: { filename: string; content: Buffer }[]
}) {
  const port = Number(process.env.SMTP_PORT || 465)
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // 465 uses TLS from the start; 587 upgrades with STARTTLS
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000
  })

  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    // Where answers go when the sending address has no mailbox
    replyTo: process.env.SMTP_REPLY_TO || undefined,
    ...message
  })
}
