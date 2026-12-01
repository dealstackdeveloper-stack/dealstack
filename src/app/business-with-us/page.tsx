import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Business with Dealstack"
      intro="Interested in supplying products, selling through Dealstack or exploring a business opportunity? Share your company and product details with our team."
      sections={[
        { heading: 'Business enquiries', body: 'Please include your company name, contact person, product category, catalogue or website, and the type of collaboration you are proposing.' },
        { heading: 'Next steps', body: 'Our team will review the information and contact you if the opportunity fits our requirements.' },
      ]}
    />
  );
}
