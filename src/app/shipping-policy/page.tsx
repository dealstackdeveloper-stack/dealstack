import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Shipping Policy"
      intro="This policy explains how Dealstack handles order processing, dispatch and delivery. Delivery availability and timelines may vary by product and destination."
      sections={[
        { heading: 'Order processing', body: 'Orders are processed after order confirmation and payment verification, where applicable. Processing time may vary based on stock and product requirements.' },
        { heading: 'Delivery address', body: 'Please provide a complete and accurate address, PIN code and reachable phone number. Address changes may not be possible after dispatch.' },
        { heading: 'Delivery timelines', body: 'Estimated delivery dates are indicative and may be affected by courier operations, weather, holidays or other circumstances beyond our control.' },
        { heading: 'Shipping charges and tracking', body: 'Applicable shipping charges and tracking details, where available, will be communicated during checkout or after dispatch.' },
        { heading: 'Delivery issues', body: 'If a shipment is delayed, damaged or marked delivered but not received, contact us with your order number.' },
        { heading: 'Contact', body: 'For shipping assistance, use the Contact page.' },
      ]}
    />
  );
}
