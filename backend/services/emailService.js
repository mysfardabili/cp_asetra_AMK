// Kirim email notifikasi
import dotenv from 'dotenv';
dotenv.config();

/**
 * Kirim email notifikasi via SMTP atau mock console jika SMTP tidak dikonfigurasi.
 * @param {Object} options
 * @param {string} options.to       Alamat email tujuan
 * @param {string} options.subject  Subjek email
 * @param {string} options.text     Isi email (plain text)
 * @param {string} [options.html]   Isi email (HTML, opsional)
 * @returns {Promise<boolean>}
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  const smtpConfigured = 
    process.env.SMTP_HOST && 
    process.env.SMTP_USER && 
    process.env.SMTP_PASS;

  if (smtpConfigured) {
    try {
      const { default: nodemailer } = await import('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 588,
        secure: process.env.SMTP_SECURE === 'true', // true untuk 465, false untuk port lainnya
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const mailOptions = {
        from: process.env.SMTP_FROM || '"ASETRA Hospital Notifications" <noreply@asetra.com>',
        to,
        subject,
        text,
        html: html || text,
      };

      const info = await transporter.sendMail(mailOptions);
      console.log(`[Email Service] Email terkirim ke ${to}. MessageID: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error(`[Email Service] Gagal mengirim email ke ${to}:`, error.message);
      return false;
    }
  } else {
    // Mode pengembangan/demo: logging ke console
    console.log('================================================================');
    console.log(`[SMTP MOCK] Simulasi Pengiriman Email`);
    console.log(`Ke       : ${to}`);
    console.log(`Subjek   : ${subject}`);
    console.log(`Pesan    : ${text}`);
    console.log('----------------------------------------------------------------');
    console.log(`[Info] Untuk mengaktifkan email riil, silakan isi SMTP_* di .env`);
    console.log('================================================================');
    return true;
  }
};
