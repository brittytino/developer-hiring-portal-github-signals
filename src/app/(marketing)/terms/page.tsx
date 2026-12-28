import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service | Crew",
  description: "The rules for using Crew.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated="24 May 2026"
      intro="By accessing or using Crew, you agree to be bound by these Terms of Service. Please read them carefully before using our platform."
      sections={[
        {
          title: "Acceptance of terms",
          body: <p>By registering for an account or using the Crew platform, you acknowledge that you have read, understood, and agree to be bound by these Terms. If you do not agree, you may not access or use the service.</p>,
        },
        {
          title: "User responsibilities",
          body: (
            <>
              <p>As a user of Crew, you agree to the following:</p>
              <ul>
                <li>You will provide accurate, current, and complete information during registration.</li>
                <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
                <li>You will not use the platform for any illegal or unauthorized purpose.</li>
                <li>You will not scrape, harvest, or inappropriately collect data from our platform.</li>
              </ul>
            </>
          ),
        },
        {
          title: "Platform usage for hiring",
          body: (
            <>
              <p><strong>For candidates:</strong> Crew provides a platform to showcase your GitHub profile and connect with employers. We do not guarantee employment or specific outcomes from using our service.</p>
              <p><strong>For employers:</strong> Hiring teams must undergo verification. Information obtained through Crew must only be used for recruitment purposes and handled in accordance with applicable data protection laws.</p>
            </>
          ),
        },
        {
          title: "Limitation of liability",
          body: <p>Crew and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the platform. The service is provided on an &quot;as is&quot; and &quot;as available&quot; basis.</p>,
        },
      ]}
    />
  );
}
