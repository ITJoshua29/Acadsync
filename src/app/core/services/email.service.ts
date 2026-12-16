import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Sends the system-generated Student ID to the student's Gmail using the
 * EmailJS REST API. EmailJS runs entirely from the browser, which keeps the
 * project on the free Firebase plan (Cloud Functions require the Blaze plan).
 *
 * Setup (one time, in the EmailJS dashboard):
 * 1. Add a Gmail service and copy its Service ID.
 * 2. Create a template and copy its Template ID. Use {{to_email}} in the
 *    "To Email" field. The body may use:
 *    {{to_name}}, {{student_id}}, {{course}}, {{year_level}}, {{section}},
 *    {{login_url}}, {{app_name}}.
 * 3. Copy the Public Key from Account > General.
 * 4. Paste all three values into the `emailjs` block of the environment file.
 */
@Injectable({ providedIn: 'root' })
export class EmailService {
  private get config() {
    return environment.emailjs ?? { serviceId: '', templateId: '', publicKey: '' };
  }

  /** True when all three EmailJS values have been filled in. */
  get isConfigured(): boolean {
    const { serviceId, templateId, publicKey } = this.config;
    return !!(serviceId && templateId && publicKey);
  }

  /**
   * Best-effort delivery. A failure never blocks registration; the caller
   * tells the student to contact the administrator.
   */
  async sendStudentIdEmail(data: {
    toEmail: string;
    toName: string;
    studentId: string;
    course?: string;
    yearLevel?: string;
    section?: string;
  }): Promise<{ sent: boolean; reason?: string }> {
    return this.send({
      subject: 'Your AcadSync Student ID',
      to_email: data.toEmail,
      to_name: data.toName,
      student_name: data.toName,
      student_id: data.studentId,
      id_label: 'Student ID',
      account_type: 'Student',
      course: data.course || '',
      year_level: data.yearLevel || '',
      section: data.section || '',
      app_name: 'AcadSync',
      login_url: `${location.origin}/`,
    });
  }

  /**
   * Emails the administrator's numeric Admin ID. It uses the same EmailJS
   * template as the Student ID email; `student_id` is filled with the Admin ID
   * so templates that only reference that variable still work.
   */
  async sendAdminIdEmail(data: {
    toEmail: string;
    toName: string;
    adminId: string;
  }): Promise<{ sent: boolean; reason?: string }> {
    return this.send({
      subject: 'Your AcadSync Admin ID',
      to_email: data.toEmail,
      to_name: data.toName,
      admin_name: data.toName,
      admin_id: data.adminId,
      student_id: data.adminId,
      id_label: 'Admin ID',
      account_type: 'Administrator',
      course: '',
      year_level: '',
      section: '',
      app_name: 'AcadSync',
      login_url: `${location.origin}/`,
    });
  }

  private async send(templateParams: Record<string, string>): Promise<{ sent: boolean; reason?: string }> {
    if (!this.isConfigured) {
      return { sent: false, reason: 'email-not-configured' };
    }
    const { serviceId, templateId, publicKey } = this.config;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          template_params: templateParams,
        }),
      });
      if (!response.ok) {
        return { sent: false, reason: (await response.text()) || `HTTP ${response.status}` };
      }
      return { sent: true };
    } catch (e: any) {
      return { sent: false, reason: e?.name === 'AbortError' ? 'timeout' : (e?.message || 'network-error') };
    } finally {
      clearTimeout(timer);
    }
  }
}
