import React from "react";
import { Link } from "react-router-dom";
import { CONTACT_EMAIL } from "../config/site";

// Public page that explains how to delete an account. Google Play asks apps
// with accounts to link one from the store listing.
const DeleteAccountInfo = () => (
  <div className="page max-w-3xl">
    <h1 className="page-title">
      <span className="title-main">Delete your</span> <span className="title-accent">account</span>
    </h1>
    <div className="card p-6 sm:p-8 space-y-8 body-text">
      <section>
        <h2 className="text-xl font-semibold mb-3 heading">From the app or website</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            <Link to="/login" className="link">Log in</Link> to CarFirstAid.
          </li>
          <li>Open My account from the menu.</li>
          <li>Under Delete account, press Delete account, enter your password and press Delete permanently.</li>
        </ol>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3 heading">What gets deleted</h2>
        <p>
          Your name, email address and password, every saved diagnosis, your login sessions and any open password
          reset links. They are removed straight away and can't be recovered.
        </p>
        <p className="mt-3">
          Request logs kept by our hosting provider (IP address, browser, page and time) aren't linked to your
          account and expire on the provider's schedule.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3 heading">If you can't log in</h2>
        <p>
          <Link to="/forgot-password" className="link">Reset your password</Link> first, then follow the steps above.
          {CONTACT_EMAIL && (
            <>
              {" "}Or email <a href={`mailto:${CONTACT_EMAIL}`} className="link">{CONTACT_EMAIL}</a> from the address
              on your account and ask us to delete it.
            </>
          )}
        </p>
      </section>

      <p>
        More about what we keep is in the <Link to="/privacy" className="link">privacy notice</Link>.
      </p>
    </div>
  </div>
);

export default DeleteAccountInfo;
