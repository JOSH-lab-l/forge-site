import { AlertCircle, CheckCircle2, Mail, MapPin } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SITE_CONTENT } from '../data/forgeContent';
import {
  submitContactEnquiry,
  validateContactInput,
  VALIDATION_RULES,
} from '../services/forgeService';
import { ContactFormInput, EnquiryType, SiteContentRecord } from '../types/forge';

const ENQUIRY_TYPES: EnquiryType[] = [
  'Collaboration Enquiry',
  'Research Partnership',
  'Community & Mentorship',
  'General Question',
];

interface ContactPageProps {
  siteContent?: SiteContentRecord;
}

export function ContactPage({ siteContent = DEFAULT_SITE_CONTENT }: ContactPageProps) {
  const [form, setForm] = useState<ContactFormInput>({
    name: '',
    email: '',
    enquiryType: 'Collaboration Enquiry',
    organization: '',
    message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const emailDisplay = siteContent.contactEmailDisplay?.trim() || '';
  const locationDisplay = siteContent.hubLocationDisplay?.trim() || '';
  const hasRealEmail =
    emailDisplay.length > 0 &&
    !emailDisplay.toLowerCase().includes('pending configuration') &&
    !emailDisplay.toLowerCase().includes('.example');
  const hasRealLocation =
    locationDisplay.length > 0 &&
    !locationDisplay.toLowerCase().includes('to be confirmed');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateContactInput(form);
    setErrors(validationErrors);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await submitContactEnquiry(form);
      setSubmitted(true);
      setForm({
        name: '',
        email: '',
        enquiryType: 'Collaboration Enquiry',
        organization: '',
        message: '',
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to send your message right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-wider text-[#3B82F6] mb-3">
            Contact &amp; Partnerships
          </p>
          <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white max-w-3xl leading-[1.12]">
            Start a Conversation With INNOVATION FORGE
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            Reach out for academic partnerships, community workshops, research
            collaborations, or general organizational enquiries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="mx-auto max-w-3xl space-y-6">
          {(hasRealEmail || hasRealLocation) && (
            <div
              className={`grid grid-cols-1 ${
                hasRealEmail && hasRealLocation ? 'sm:grid-cols-2' : ''
              } gap-4`}
            >
              {hasRealEmail && (
                <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-5 flex items-start gap-3">
                  <Mail className="h-4 w-4 text-[#FF6B00] shrink-0 mt-1" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-white">
                      Contact Email
                    </p>
                    <p className="text-xs text-slate-300 break-all">
                      {emailDisplay}
                    </p>
                  </div>
                </div>
              )}

              {hasRealLocation && (
                <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-5 flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#3B82F6] shrink-0 mt-1" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-white">
                      Hub Location
                    </p>
                    <p className="text-xs text-slate-300">{locationDisplay}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Contact Form */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 sm:p-9">
            {submitted ? (
                <div className="space-y-5 py-4">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                    <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white">
                    Enquiry Submitted
                  </h2>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Thank you for contacting INNOVATION FORGE. Your message has
                    been submitted successfully. We appreciate your interest and
                    will get back to you.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-sm font-semibold text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-white">
                      Collaboration &amp; General Enquiries
                    </h2>
                    <p className="text-xs text-slate-400">
                      Share your enquiry and our team will follow up via your contact email.
                    </p>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-500/50 bg-red-950/30 p-4 flex items-start gap-3 text-xs text-red-200"
                    >
                      <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium text-slate-200 mb-1.5"
                      >
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={VALIDATION_RULES.contact.nameMax}
                        value={form.name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="Full name"
                        className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                      />
                      {errors.name && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-slate-200 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        maxLength={VALIDATION_RULES.contact.emailMax}
                        value={form.email}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, email: e.target.value }))
                        }
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                      />
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-type"
                        className="block text-xs font-medium text-slate-200 mb-1.5"
                      >
                        Enquiry Type
                      </label>
                      <select
                        id="contact-type"
                        value={form.enquiryType}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            enquiryType: e.target.value as EnquiryType,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                      >
                        {ENQUIRY_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-org"
                        className="block text-xs font-medium text-slate-200 mb-1.5"
                      >
                        Organization / School (Optional)
                      </label>
                      <input
                        id="contact-org"
                        type="text"
                        maxLength={VALIDATION_RULES.contact.orgMax}
                        value={form.organization}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            organization: e.target.value,
                          }))
                        }
                        placeholder="University, lab, or company"
                        className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                      />
                      {errors.organization && (
                        <p className="mt-1.5 text-xs text-red-400">
                          {errors.organization}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-slate-200 mb-1.5"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      maxLength={VALIDATION_RULES.contact.messageMax}
                      value={form.message}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      placeholder="Describe your collaboration idea, partnership proposal, or question..."
                      className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                    {errors.message && (
                      <p className="mt-1.5 text-xs text-red-400">{errors.message}</p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submitting ? 'Sending Message...' : 'Send Enquiry'}
                    </button>
                  </div>
                </form>
              )}
          </div>
        </div>
      </section>
    </div>
  );
}
