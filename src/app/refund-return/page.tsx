import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Refund & Return Policy"
      intro="Please review this policy before requesting a return, replacement or refund. Eligibility may depend on the product, its condition and the reason for the request."
      sections={[
        { heading: 'Request window and eligibility', body: 'Contact Dealstack promptly after delivery with your order number and a clear description of the issue. Product-specific conditions may apply.' },
        { heading: 'Damaged, defective or incorrect items', body: 'Report the issue with photographs of the product and packaging where possible. Our team will review the request and advise the next steps.' },
        { heading: 'Return condition', body: 'Do not send an item back before receiving return instructions. Items may need to be unused, complete and in original packaging, except where defective or damaged.' },
        { heading: 'Refund processing', body: 'Approved refunds are processed through the original payment method where possible. Processing time may depend on the payment provider or bank.' },
        { heading: 'Non-returnable items', body: 'Certain products may be non-returnable for hygiene, safety, customization or other lawful reasons. Any applicable exclusions should be confirmed on the product page.' },
        { heading: 'How to request', body: 'Use the Contact page and include your order number, registered email and reason for the request.' },
      ]}
    />
  );
}
