import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="About Dealstack"
      intro="Dealstack is an online destination for discovering and purchasing products. We aim to make product information, ordering and customer support clear and convenient."
      sections={[
        { heading: 'Our approach', body: 'We focus on useful product information, a straightforward shopping experience and responsive customer support.' },
        { heading: 'Customer support', body: 'For product, order or account questions, please use our Contact page. Our team will respond using the contact details you provide.' },
      ]}
    />
  );
}
