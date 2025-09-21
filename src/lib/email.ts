import nodemailer from 'nodemailer'
import { SES } from 'aws-sdk'

// Configure SES
const ses = new SES({
  region: process.env.SES_REGION || 'ca-central-1',
  accessKeyId: process.env.SES_ACCESS_KEY_ID,
  secretAccessKey: process.env.SES_SECRET_ACCESS_KEY,
})

// Create Nodemailer transporter with SES
export const transporter = nodemailer.createTransport({
  SES: { ses, aws: SES } as any,
} as any)

export interface EmailTemplate {
  subject: string
  html: string
  text: string
}

export interface EmailData {
  to: string
  from: string
  subject: string
  html: string
  text: string
  unsubscribeUrl?: string
}

export function renderTemplate(
  template: EmailTemplate,
  variables: Record<string, string>
): EmailTemplate {
  let subject = template.subject
  let html = template.html
  let text = template.text

  // Replace variables in template
  Object.entries(variables).forEach(([key, value]) => {
    const placeholder = `{{${key}}}`
    subject = subject.replace(new RegExp(placeholder, 'g'), value)
    html = html.replace(new RegExp(placeholder, 'g'), value)
    text = text.replace(new RegExp(placeholder, 'g'), value)
  })

  return { subject, html, text }
}

export async function sendEmail(emailData: EmailData): Promise<string> {
  try {
    const result = await transporter.sendMail({
      from: emailData.from,
      to: emailData.to,
      subject: emailData.subject,
      html: emailData.html,
      text: emailData.text,
    })

    return result.messageId || ''
  } catch (error) {
    console.error('Error sending email:', error)
    throw new Error('Failed to send email')
  }
}

export function generateUnsubscribeUrl(subscriptionId: string): string {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  const token = require('jsonwebtoken').sign(
    { subscriptionId },
    process.env.NEXTAUTH_SECRET!,
    { expiresIn: '1y' }
  )
  return `${baseUrl}/u/${token}`
}

export function addLegalFooter(html: string, unsubscribeUrl?: string): string {
  const legalFooter = `
    <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
    <div style="font-size: 12px; color: #666; text-align: center;">
      <p>CompTeq Solutions - CRM conforme CASL et Loi 25</p>
      <p>Vous recevez cet email car vous êtes abonné à nos communications.</p>
      ${unsubscribeUrl ? `<p><a href="${unsubscribeUrl}" style="color: #0066cc;">Se désabonner</a></p>` : ''}
    </div>
  `
  
  return html.replace('</body>', `${legalFooter}</body>`)
}
