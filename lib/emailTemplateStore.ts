import { query } from '@/lib/db'
import { mergeContent, type TemplateContent, type TemplateKey } from '@/lib/emailTemplates'

/**
 * The wording for one email: what the admin saved in the admin panel, over
 * the built-in defaults. Never throws: if the table is missing or the database
 * is unreachable, the defaults are used so the email still goes out.
 */
export async function loadTemplateContent(key: TemplateKey): Promise<TemplateContent> {
  try {
    const result = await query<{ content: unknown }>(
      'SELECT content FROM email_templates WHERE key = $1 LIMIT 1',
      [key]
    )
    return mergeContent(key, result.rows[0]?.content)
  } catch (err) {
    console.error(`email template "${key}" could not be loaded; using the default`, err)
    return mergeContent(key, null)
  }
}
