import React from "react";
import { Link } from "react-router-dom";
import { CONTACT_EMAIL, PRIVACY_UPDATED } from "../config/site";

const Section = ({ title, children }) => (
  <section className="mt-8">
    <h2 className="text-xl font-semibold mb-3 heading">{title}</h2>
    <div className="space-y-3 body-text">{children}</div>
  </section>
);

const List = ({ items }) => (
  <ul className="list-disc pl-5 space-y-2">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const Privacy = () => (
  <div className="page max-w-3xl">
    <h1 className="page-title">
      <span className="title-main">Privacy</span> <span className="title-accent">notice</span>
    </h1>
    <div className="card p-6 sm:p-8">
      <p className="body-text">
        This notice covers the CarFirstAid website and app: what we collect, why, who else sees it and how to
        delete it. Last updated {PRIVACY_UPDATED}.
      </p>

      <Section title="What we collect">
        <List
          items={[
            "Your account: name, email address and password. The password is stored only as a one-way hash, so nobody can read it.",
            "Your diagnoses, if you're logged in: the car's make, model and year, the problem you picked, what you typed and the result. Diagnoses made without an account are not saved.",
            "A login cookie that keeps you signed in for up to 30 days. We store only a hashed copy of it.",
            "Counts of failed logins and password reset requests, stored under a one-way hash of your email (for logins, together with your IP address) and deleted automatically within an hour. They stop people guessing passwords.",
            "Your location, only when you press \"Use my location\" or type coordinates on the Mechanics page. It is used to sort mechanics by distance and is not saved to your account or written to our request logs.",
            "Request logs kept by our hosting provider: IP address, browser type, the page asked for and the time.",
            "Your light or dark theme choice, saved in your own browser."
          ]}
        />
        <p>We don't show ads, we don't sell data and we don't use analytics or tracking tools.</p>
      </Section>

      <Section title="Who else sees it">
        <List
          items={[
            "Our hosting and database providers, which store the site and its data for us.",
            "An AI service, when AI diagnosis is switched on. It receives the car's make, model and year and the problem text you type, never your name or email.",
            "An email provider, which sends password reset emails to your address.",
            "OpenStreetMap, which serves the map on the Mechanics page and sees your IP address, as any website you load does.",
            "The mechanics and towing services you choose to call. Calls go from your phone; we don't pass them your details."
          ]}
        />
      </Section>

      <Section title="How long we keep it">
        <p>
          Your account and saved diagnoses stay until you delete them. Login cookies expire after 30 days, password
          reset links and the failed-login counts within an hour.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can delete your account at any time from My account. That removes your account, every saved diagnosis,
          your login sessions and any open password reset links straight away.{" "}
          <Link to="/delete-account" className="link">How to delete your account</Link>
        </p>
        <p>CarFirstAid is for people aged 18 and over.</p>
      </Section>

      {CONTACT_EMAIL && (
        <Section title="Contact">
          <p>
            For questions about your data, or to ask for a copy or a correction, email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="link">{CONTACT_EMAIL}</a>.
          </p>
        </Section>
      )}
    </div>
  </div>
);

export default Privacy;
