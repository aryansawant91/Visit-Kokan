import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { adminDb } from "@/lib/firebaseAdmin";
import { isAuthorizedAdmin } from "@/lib/apiAuth";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

interface BroadcastRecipient {
  name?: string;
  email?: string;
  phone?: string;
  bookingId?: string;
  pickupLocation?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br/>");
}

function personalizeText(
  template: string,
  recipient: BroadcastRecipient,
  batchName: string,
  trekName: string,
  trekDate: string
): string {
  return template
    .replace(/\{name\}/gi, recipient.name || "Trekker")
    .replace(/\{pickup\}/gi, recipient.pickupLocation || "Basepoint")
    .replace(/\{batch\}/gi, batchName || "Trip Batch")
    .replace(/\{trek\}/gi, trekName || "Trek")
    .replace(/\{date\}/gi, trekDate || "Upcoming");
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      batchKey,
      batchName,
      trekName,
      trekDate,
      subject,
      message,
      recipients,
    } = body as {
      batchKey?: string;
      batchName?: string;
      trekName?: string;
      trekDate?: string;
      subject?: string;
      message?: string;
      recipients?: BroadcastRecipient[];
    };

    if (!subject?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: "Subject and message are required." },
        { status: 400 }
      );
    }

    const list = Array.isArray(recipients) ? recipients : [];
    if (list.length === 0) {
      return NextResponse.json(
        { error: "No participants found in this batch." },
        { status: 400 }
      );
    }

    const emailRecipients = list.filter(
      (r) => r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())
    );
    const skippedNoEmail = list.length - emailRecipients.length;

    let sentCount = 0;
    let failedCount = 0;

    if (resend && emailRecipients.length > 0) {
      const results = await Promise.allSettled(
        emailRecipients.map((r) => {
          const personalizedSubject = personalizeText(
            subject.trim(),
            r,
            batchName || "",
            trekName || "",
            trekDate || ""
          );
          const personalizedBody = personalizeText(
            message.trim(),
            r,
            batchName || "",
            trekName || "",
            trekDate || ""
          );

          return resend.emails.send({
            from: "Visit Kokan <noreply@visitkokan.in>",
            replyTo: "konkanvisit@gmail.com",
            to: r.email!.trim(),
            subject: personalizedSubject,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #faf7f2; border-radius: 16px; overflow: hidden; border: 1px solid #e5dccb;">
                <div style="background: linear-gradient(135deg, #0d2a19, #1a4d2e); padding: 24px; color: #ffffff;">
                  <div style="font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #b8dc26; font-weight: 700;">
                    Visit Kokan · Batch Update
                  </div>
                  <h1 style="margin: 6px 0 0; font-size: 20px; color: #ffffff;">
                    ${escapeHtml(trekName || "Trek Expedition")} — ${escapeHtml(batchName || "")}
                  </h1>
                  ${
                    trekDate
                      ? `<p style="margin: 4px 0 0; font-size: 12px; color: rgba(255,255,255,0.75);">Departure: ${escapeHtml(trekDate)}</p>`
                      : ""
                  }
                </div>
                <div style="padding: 24px; background: #ffffff; color: #2b2118; font-size: 14px; line-height: 1.65;">
                  ${escapeHtml(personalizedBody)}
                </div>
                <div style="padding: 16px 24px; background: #faf7f2; font-size: 12px; color: #6b5344; border-top: 1px solid #e5dccb;">
                  Need help? Reply to this email or contact us at <strong>konkanvisit@gmail.com</strong> / WhatsApp <strong>+91 84325 87706</strong>.
                </div>
              </div>
            `,
          });
        })
      );

      results.forEach((res) => {
        if (res.status === "fulfilled" && !res.value.error) {
          sentCount++;
        } else {
          failedCount++;
        }
      });
    } else if (!resend && emailRecipients.length > 0) {
      failedCount = emailRecipients.length;
    }

    await adminDb.collection("batch_broadcasts").add({
      batchKey: batchKey || "",
      batchName: batchName || "",
      trekName: trekName || "",
      trekDate: trekDate || "",
      subject: subject.trim(),
      message: message.trim(),
      totalRecipients: list.length,
      emailRecipientsCount: emailRecipients.length,
      sentCount,
      failedCount,
      skippedNoEmail,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      totalRecipients: list.length,
      emailRecipientsCount: emailRecipients.length,
      sentCount,
      failedCount,
      skippedNoEmail,
      emailConfigured: Boolean(resend),
    });
  } catch (err: any) {
    console.error("Batch broadcast error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to send batch broadcast" },
      { status: 500 }
    );
  }
}
