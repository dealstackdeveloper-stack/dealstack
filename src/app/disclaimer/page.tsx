import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Disclaimer"
      intro="The information on the Dealstack website is provided for general shopping and informational purposes. Please read product details and applicable policies before purchasing."
      sections={[
        { heading: 'Product information', body: 'Images, specifications, descriptions and availability are provided as accurately as reasonably possible but may vary by manufacturer, model or batch.' },
        { heading: 'Third-party services', body: 'The website may rely on third-party payment, delivery, hosting or other services. Their services may be subject to separate terms and policies.' },
        { heading: 'External links', body: 'Links to external websites are provided for convenience. Dealstack does not control or necessarily endorse their content.' },
        { heading: 'No guarantee', body: 'Website availability and information are provided without a guarantee that access will always be uninterrupted or error-free, subject to applicable law.' },
        { heading: 'Contact', body: 'For clarification about any website information, contact Dealstack.' },
      ]}
    />
  );
}
