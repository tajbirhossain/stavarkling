import { Resend } from 'resend'
import { LEGAL } from '@/lib/legal'
import { loadTemplateContent } from '@/lib/emailTemplateStore'
import { renderEmail } from '@/lib/emailTemplates'

// The wording of every email here is editable in the admin panel
// (Email templates). Layout and design live in lib/emailTemplates.ts.

let resendClient: Resend | null = null

function getResend() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not set.')
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey)
  }
  return resendClient
}

function getFromEmail() {
  const from = process.env.RESEND_FROM_EMAIL
  if (!from) {
    throw new Error(
      'RESEND_FROM_EMAIL is not set. Example: Stavarkling Access <access@yourdomain.com>'
    )
  }
  return from
}

/** The collector-facing sender always reads "Stavarkling", whatever display name the env uses. */
function getStavarklingFromEmail() {
  const configured = getFromEmail()
  const address = configured.match(/<([^>]+)>/)?.[1] ?? configured.trim()
  return `Stavarkling <${address}>`
}

function throwIfFailed(result: { error: { message?: string } | null }) {
  if (result.error) {
    throw new Error(result.error.message || 'Failed to send email')
  }
}

export async function sendAccessOtpEmail(input: { to: string; code: string }) {
  const resend = getResend()
  const email = renderEmail(await loadTemplateContent('access-otp'), {
    key: 'access-otp',
    code: input.code,
    contactEmail: LEGAL.contactEmail,
  })

  throwIfFailed(
    await resend.emails.send({
      from: getFromEmail(),
      to: input.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
  )
}

/**
 * Sent once when a new access application is saved. Tells the applicant it was
 * received, that it is under personal review, and exactly what happens next.
 */
export async function sendApplicationReceivedEmail(input: {
  to: string
  fullName: string
}) {
  const resend = getResend()
  const contact = LEGAL.contactEmail
  const email = renderEmail(await loadTemplateContent('application-received'), {
    key: 'application-received',
    fullName: input.fullName,
    contactEmail: contact,
  })

  throwIfFailed(
    await resend.emails.send({
      from: getFromEmail(),
      to: input.to,
      replyTo: contact,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
  )
}

/** Sent to the artist's inbox when a collector sends a private acquisition enquiry. */
export async function sendAcquisitionEnquiryAlertEmail(input: {
  fullName: string
  email: string
  country: string | null
  message: string | null
}) {
  const resend = getResend()
  const email = renderEmail(await loadTemplateContent('acquisition-alert'), {
    key: 'acquisition-alert',
    ...input,
  })

  throwIfFailed(
    await resend.emails.send({
      from: getFromEmail(),
      to: LEGAL.contactEmail,
      replyTo: input.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
  )
}

/** Confirmation to the collector that their private enquiry was received. */
export async function sendAcquisitionConfirmationEmail(input: {
  to: string
  fullName: string
}) {
  const resend = getResend()
  const contact = LEGAL.contactEmail
  const email = renderEmail(await loadTemplateContent('acquisition-confirmation'), {
    key: 'acquisition-confirmation',
    fullName: input.fullName,
    contactEmail: contact,
  })

  throwIfFailed(
    await resend.emails.send({
      from: getStavarklingFromEmail(),
      to: input.to,
      replyTo: contact,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
  )
}
