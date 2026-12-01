import InfoPage from "@/components/InfoPage";

export default function Page() {
  return (
    <InfoPage
      title="Privacy Policy"
      intro="This policy explains how Dealstack may collect, use and protect information when you visit our website, create an account, place an order or contact us."
      sections={[
        { heading: 'Information we collect', body: 'Depending on your activity, we may collect your name, email address, phone number, billing and delivery details, order information and messages you submit.' },
        { heading: 'How we use information', body: 'We use information to process orders, arrange delivery, provide support, maintain accounts, improve the website, prevent fraud and meet legal obligations.' },
        { heading: 'Sharing', body: 'Information may be shared with service providers involved in payment processing, delivery, hosting, communications or website operations, and with authorities where legally required.' },
        { heading: 'Security and retention', body: 'We use reasonable safeguards to protect information and retain it only as needed for business, legal and operational purposes. No online system can guarantee absolute security.' },
        { heading: 'Your choices', body: 'You may contact us to request access, correction or deletion of personal information, subject to applicable law and records we must retain.' },
        { heading: 'Cookies and updates', body: 'The website may use cookies or similar technologies for functionality and analytics. This policy may be updated from time to time.' },
        { heading: 'Contact', body: 'For privacy questions or requests, contact Dealstack through the Contact page.' },
      ]}
    />
  );
}
