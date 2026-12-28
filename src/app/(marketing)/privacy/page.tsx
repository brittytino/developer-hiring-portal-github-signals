import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Crew",
  description: "What Crew collects, how it is used, and who can see it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="28 December 2026"
      intro="What we collect when you use Crew, what we use it for, and who can see it."
      sections={[
        {
          title: "Information we collect",
          body: (
            <>
              <p>When you use Crew, we collect the following information to provide and improve our services:</p>
              <ul>
                <li><strong>GitHub profile data.</strong> Your repositories, languages, stars, followers, merged pull requests, commit counts and contribution graph. This is public data unless you add a personal token, which also lets us count private repositories you own.</li>
                <li><strong>Account information.</strong> Your name, photo and email address from your GitHub account.</li>
                <li><strong>What you add.</strong> Your profile details, resume, applications and task submissions, job alerts, and a GitHub token if you choose to save one.</li>
                <li><strong>Conversations.</strong> Messages between you and hiring teams, interview times, and your answers to interviews and offers.</li>
                <li><strong>Hiring notes.</strong> Notes and ratings that a hiring team writes about an application. Only that team and Crew admins can see them. They are not part of the data download in Settings; email us to ask about them.</li>
                <li><strong>Usage data.</strong> Page visits, measured with Vercel Analytics, and the status of your applications.</li>
              </ul>
            </>
          ),
        },
        {
          title: "How we use your information",
          body: (
            <ul>
              <li>To create and maintain your Crew profile.</li>
              <li>To connect you with verified hiring teams based on your code and skills.</li>
              <li>To communicate with you about platform updates, opportunities and support.</li>
              <li>To ensure the security and integrity of our platform.</li>
            </ul>
          ),
        },
        {
          title: "Who can see your data",
          body: (
            <ul>
              <li><strong>Hiring teams</strong> see your profile, resume and contact email when you apply to a role they own or help manage. Everyone managing that role shares the same conversation with you.</li>
              <li><strong>Crew admins</strong> can see all candidate profiles, and the applications, conversations and notes on every role.</li>
              <li><strong>Other signed-in developers</strong> can open your Crew profile page if they have its link. It does not show your email address.</li>
            </ul>
          ),
        },
        {
          title: "Data protection and security",
          body: <p>We implement industry-standard security measures to protect your personal information from unauthorized access, disclosure, or destruction.</p>,
        },
        {
          title: "Contact us",
          body: <p>If you have questions or concerns about this policy or our data practices, email <a href="mailto:privacy@crew.tinobritty.in">privacy@crew.tinobritty.in</a>.</p>,
        },
      ]}
    />
  );
}
