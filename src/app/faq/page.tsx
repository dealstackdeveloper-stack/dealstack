"use client";

import { useState } from "react";
import Link from "next/link";

const categories = [
  {
    title: "Orders & Checkout",
    questions: [
      {
        q: "How do I place an order?",
        a: "Browse the products, open a product page to review its details, add the item to your cart, and follow the checkout steps shown on the website.",
      },
      {
        q: "Can I change or cancel an order?",
        a: "Order changes or cancellation may depend on the order's processing or dispatch status. Contact Dealstack as soon as possible with your order number. The final cancellation rules will be confirmed in our policy.",
      },
      {
        q: "Where can I find my order details?",
        a: "Keep your order confirmation and order number for reference. If you cannot find your order details, contact our support team using the registered email address.",
      },
    ],
  },
  {
    title: "Payments",
    questions: [
      {
        q: "Which payment methods are accepted?",
        a: "Available payment methods are displayed during checkout. Please check the checkout page for the options currently enabled.",
      },
      {
        q: "What should I do if payment succeeds but my order is not confirmed?",
        a: "Please do not place repeated orders immediately. Keep the payment reference or transaction ID and contact Dealstack with the registered email address and order details.",
      },
      {
        q: "Is it safe to make payments on Dealstack?",
        a: "Use only the payment options presented on the official Dealstack checkout. Do not share your password, OTP or card PIN with anyone.",
      },
    ],
  },
  {
    title: "Shipping & Delivery",
    questions: [
      {
        q: "How can I check my order status?",
        a: "Use the Order Status option on the website, if available, or contact support with your order number and registered email address.",
      },
      {
        q: "How long will delivery take?",
        a: "Delivery estimates can vary by product, destination and courier. Check the estimate shown during checkout or in your order communication. Confirmed delivery timelines will be published once finalized by Dealstack.",
      },
      {
        q: "Can I change my delivery address after placing an order?",
        a: "Contact Dealstack as soon as possible. Address changes may not be possible after an order has been dispatched.",
      },
      {
        q: "What should I do if my order is delayed or marked delivered but not received?",
        a: "Contact our support team with your order number and tracking details, if available, so the delivery status can be checked.",
      },
    ],
  },
  {
    title: "Returns, Refunds & Replacements",
    questions: [
      {
        q: "How do I request a return or replacement?",
        a: "Contact Dealstack with your order number, registered email address and reason for the request. Please wait for instructions before sending an item back.",
      },
      {
        q: "What if I receive a damaged, defective or incorrect product?",
        a: "Contact support promptly and share clear photos of the product and packaging, along with your order number. Our team will review the issue and advise you on the next steps.",
      },
      {
        q: "How long does a refund take?",
        a: "Refund timelines depend on approval and the payment provider or bank. The exact refund process and timelines will be specified in Dealstack's finalized Refund & Return policy.",
      },
    ],
  },
  {
    title: "Products & Availability",
    questions: [
      {
        q: "How do I know if a product is available?",
        a: "Check the product page and its availability information. Availability can change before an order is confirmed.",
      },
      {
        q: "Where can I get more information about a product?",
        a: "Review the product description and specifications on its product page. If information is missing, contact us and mention the product name or link.",
      },
      {
        q: "Can I enquire about bulk or business purchases?",
        a: "Yes. Use the Contact page and select Business Enquiry, or visit the Business with us page to share your requirements.",
      },
    ],
  },
  {
    title: "Account & Login",
    questions: [
      {
        q: "How do I log in to my Dealstack account?",
        a: "Use the Log in option in the website navigation and follow the prompts shown there.",
      },
      {
        q: "I cannot log in. What should I do?",
        a: "Check that you are using the correct account details and follow any recovery option shown on the login page. If the issue continues, contact support.",
      },
    ],
  },
  {
    title: "Contact & Support",
    questions: [
      {
        q: "How can I contact Dealstack?",
        a: "Visit the Contact page and submit the enquiry form. Include relevant order or product details so our team can assist.",
      },
      {
        q: "What information should I include in a support request?",
        a: "Include your name, registered email address, order number (if applicable), a clear description of the issue and any relevant screenshots or photos.",
      },
    ],
  },
];

export default function FAQPage() {
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [openAll, setOpenAll] = useState(false);

  function toggleQuestion(id: string) {
    setOpenItems((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  return (
    <main className="min-h-[60vh] bg-[#080b12] px-4 py-12 text-white sm:px-8 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <p className="mb-3 text-sm font-bold uppercase tracking-widest text-yellow-400">Help Centre</p>
        <h1 className="text-3xl font-extrabold sm:text-5xl">Frequently Asked Questions</h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-gray-300">
          Find answers about orders, payments, delivery, products and more. If you need additional help, our team is ready to assist.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-400">Browse by topic</p>
          <button
            type="button"
            onClick={() => {
              setOpenAll((value) => !value);
              setOpenItems(openAll ? [] : categories.flatMap((category, ci) => category.questions.map((_, qi) => `${ci}-${qi}`)));
            }}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-gray-200 transition hover:border-yellow-400 hover:text-yellow-400"
          >
            {openAll ? "Collapse all" : "Expand all"}
          </button>
        </div>

        <nav aria-label="FAQ categories" className="mt-4 flex flex-wrap gap-2">
          {categories.map((category, index) => (
            <a
              key={category.title}
              href={`#faq-category-${index}`}
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-gray-200 transition hover:border-yellow-400 hover:text-yellow-400"
            >
              {category.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-10">
          {categories.map((category, ci) => (
            <section key={category.title} id={`faq-category-${ci}`} className="scroll-mt-24">
              <h2 className="mb-4 text-xl font-bold text-yellow-400 sm:text-2xl">{category.title}</h2>
              <div className="overflow-hidden rounded-xl border border-white/10 divide-y divide-white/10">
                {category.questions.map((item, qi) => {
                  const id = `${ci}-${qi}`;
                  const isOpen = openItems.includes(id);
                  return (
                    <div key={id} className="bg-white/[0.03]">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleQuestion(id)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-white transition hover:bg-white/[0.04] sm:px-6"
                      >
                        <span>{item.q}</span>
                        <span className="shrink-0 text-xl text-yellow-400" aria-hidden="true">{isOpen ? "−" : "+"}</span>
                      </button>
                      {isOpen && <div className="px-5 pb-5 text-sm leading-7 text-gray-300 sm:px-6">{item.a}</div>}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-14 rounded-2xl border border-yellow-400/25 bg-yellow-400/[0.06] p-6 sm:p-8">
          <h2 className="text-xl font-bold">Still have a question?</h2>
          <p className="mt-2 text-gray-300">Send us your question and our team will help you.</p>
          <Link href="/contact" className="mt-5 inline-flex rounded-lg bg-yellow-400 px-5 py-3 font-bold text-black transition hover:bg-yellow-300">
            Contact Dealstack
          </Link>
        </section>
        <p className="mt-8 text-xs leading-5 text-gray-500">
          Note: Delivery, payment, cancellation and return details may be updated as Dealstack finalizes its operating policies.
        </p>
      </div>
    </main>
  );
}
