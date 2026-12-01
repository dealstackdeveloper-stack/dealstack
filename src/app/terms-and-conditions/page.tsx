import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Terms & Conditions"
      intro="These terms govern your access to and use of the Dealstack website. By using the website, you agree to these terms. Please review them before placing an order."
      sections={[
        { heading: 'Website use', body: "Use the website lawfully and do not attempt to disrupt its operation, access restricted systems or misuse another person's information." },
        { heading: 'Product information and pricing', body: 'Product descriptions, availability and prices may change. We make reasonable efforts to keep information accurate; errors may be corrected before an order is accepted or fulfilled.' },
        { heading: 'Orders and payment', body: 'An order is subject to availability, successful payment where applicable, and confirmation by Dealstack. We may contact you to verify order details.' },
        { heading: 'Delivery, returns and cancellations', body: 'Shipping, return, replacement and cancellation requests are governed by the applicable Shipping Policy and Refund & Return policy.' },
        { heading: 'Limitation and changes', body: 'To the extent permitted by applicable law, Dealstack is not responsible for indirect losses arising from website use. We may update these terms by publishing a revised version here.' },
        { heading: 'Contact', body: 'Questions about these terms can be sent through our Contact page.' },
      ]}
    />
  );
}
