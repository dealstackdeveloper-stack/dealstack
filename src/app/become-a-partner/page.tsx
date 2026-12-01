import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Become a Dealstack Partner"
      intro="We welcome partnership enquiries from businesses interested in building a long-term relationship with Dealstack."
      sections={[
        { heading: 'Who can apply', body: 'Manufacturers, distributors, service providers and other relevant businesses may submit a partnership enquiry.' },
        { heading: 'How to apply', body: 'Send your business profile, partnership proposal and contact details through our Contact page. Please use “Business Enquiry” as the subject.' },
      ]}
    />
  );
}
