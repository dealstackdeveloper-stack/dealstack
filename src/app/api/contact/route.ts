import { NextResponse } from "next/server";
import { Resend } from "resend";

export const runtime = "nodejs";

const allowedSubjects = [
  "Product Enquiry",
  "Order Status",
  "Shipping and Delivery",
  "Return or Replacement",
  "Payment Enquiry",
  "Business Enquiry",
  "Other",
];

export async function POST(request: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    const adminEmail = process.env.ADMIN_EMAIL || "developer.dealstack@gmail.com";

    // Check configuration at request time (not module/build time).
    if (!apiKey || !from) {
      console.error("Contact email configuration is missing.");
      return NextResponse.json(
        { error: "Email service is not configured. Please try again later." },
        { status: 503 }
      );
    }

    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const subject = String(body.subject ?? "").trim();
    const message = String(body.message ?? "").trim();

    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: "Please complete all required fields." },
        { status: 400 }
      );
    }

    if (
      name.length > 100 ||
      email.length > 254 ||
      phone.length > 20 ||
      message.length > 5000
    ) {
      return NextResponse.json(
        { error: "One or more fields exceed the allowed length." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!allowedSubjects.includes(subject)) {
      return NextResponse.json(
        { error: "Invalid enquiry type." },
        { status: 400 }
      );
    }

    if (message.length < 10) {
      return NextResponse.json(
        { error: "Message must contain at least 10 characters." },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKey);

    const { error } = await resend.emails.send({
      from,
      to: [adminEmail],
      replyTo: email,
      subject: `Dealstack Contact - ${subject}`,
      text: `New enquiry received from Dealstack website.

Name: ${name}
Email: ${email}
Phone: ${phone || "Not provided"}
Enquiry type: ${subject}

Message:
${message}`,
    });

    if (error) {
      console.error("Resend admin notification error:", error);
      return NextResponse.json(
        { error: "Email could not be sent. Please try again later." },
        { status: 502 }
      );
    }

    // Send a courtesy acknowledgement to the customer.
    // Failure here does not invalidate the successfully delivered admin enquiry.
    const customerEmail = await resend.emails.send({
      from,
      to: [email],
      subject: "We received your enquiry | Dealstack",
      text: `Hi ${name},

Thank you for contacting Dealstack. We have received your enquiry regarding "${subject}" and our team will get back to you.

For reference, your message was:
${message}

Regards,
Dealstack Support`,
    });

    if (customerEmail.error) {
      console.error("Resend customer acknowledgement error:", customerEmail.error);
    }

    return NextResponse.json({
      success: true,
      acknowledgementSent: !customerEmail.error,
    });
  } catch (error) {
    console.error("Contact API error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
