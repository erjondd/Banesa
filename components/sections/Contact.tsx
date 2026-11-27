"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { property } from "@/data/property";

export function Contact() {
  const [status, setStatus] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    if (!name || !email || !message) {
      setStatus("Please complete each field before sending.");
      return;
    }
    if (!property.contact.email) {
      setStatus("Thank you for your interest. Seller contact details will be added shortly.");
      return;
    }

    const subject = encodeURIComponent(`Apartment enquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${name}\nEmail: ${email}`);
    window.location.href = `mailto:${property.contact.email}?subject=${subject}&body=${body}`;
    setStatus("Your email app is opening with your enquiry.");
  }

  return (
    <section className="contact-section section-pad" id="contact">
      <div className="contact-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> Start a conversation</div>
        <h2>Could this be<br /><em>your next chapter?</em></h2>
        <p>Curious to know more? Leave us a note and we’ll be in touch once seller contact details are available.</p>
        <div className="contact-options">
          <a className={`contact-option${property.contact.phone ? "" : " contact-option--disabled"}`} href={property.contact.phone ? `tel:${property.contact.phone}` : "#contact"} aria-disabled={!property.contact.phone}>
            <span className="contact-option-icon"><Phone size={17} /></span>
            <span><small>Call us</small>{property.contact.phone || "Phone details coming soon"}</span>
            {property.contact.phone && <ArrowUpRight size={15} />}
          </a>
          <a className={`contact-option${property.contact.whatsapp ? "" : " contact-option--disabled"}`} href={property.contact.whatsapp ? `https://wa.me/${property.contact.whatsapp}` : "#contact"} target={property.contact.whatsapp ? "_blank" : undefined} rel="noreferrer" aria-disabled={!property.contact.whatsapp}>
            <span className="contact-option-icon"><MessageCircle size={17} /></span>
            <span><small>WhatsApp</small>{property.contact.whatsapp || "WhatsApp details coming soon"}</span>
            {property.contact.whatsapp && <ArrowUpRight size={15} />}
          </a>
          <a className={`contact-option${property.contact.email ? "" : " contact-option--disabled"}`} href={property.contact.email ? `mailto:${property.contact.email}` : "#contact"} aria-disabled={!property.contact.email}>
            <span className="contact-option-icon"><Mail size={17} /></span>
            <span><small>Email</small>{property.contact.email || "Email details coming soon"}</span>
            {property.contact.email && <ArrowUpRight size={15} />}
          </a>
        </div>
      </div>
      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="form-heading">
          <span>ENQUIRE ABOUT THE APARTMENT</span>
          <p>Tell us a little about what you’re looking for.</p>
        </div>
        <label htmlFor="contact-name">Your name</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" placeholder="Name" required />
        <label htmlFor="contact-email">Email address</label>
        <input id="contact-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <label htmlFor="contact-message">Your message</label>
        <textarea id="contact-message" name="message" rows={3} placeholder="I’d love to know more about…" required />
        <button className="button button--dark form-submit" type="submit">Send an enquiry <ArrowUpRight size={16} /></button>
        <p className="form-status" role="status">{status}</p>
      </form>
    </section>
  );
}
