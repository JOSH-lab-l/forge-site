import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  RotateCcw,
  Save,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SOCIAL_LINKS,
  SOCIAL_PLATFORM_META,
} from '../data/forgeContent';
import {
  formatSocialHref,
  isValidSocialDestination,
  saveSocialLinks,
  VALIDATION_RULES,
  validateOrganizationSocialLinks,
} from '../services/forgeService';
import {
  OrganizationSocialLinks,
  SOCIAL_PLATFORM_IDS,
  SiteContentRecord,
  SocialPlatformId,
} from '../types/forge';
import { SocialPlatformIcon } from './SocialIcons';

interface SocialMediaManagementPanelProps {
  siteContent: SiteContentRecord;
  onSiteContentUpdated: (next: SiteContentRecord) => void;
}

export function SocialMediaManagementPanel({
  siteContent,
  onSiteContentUpdated,
}: SocialMediaManagementPanelProps) {
  const [draftLinks, setDraftLinks] = useState<OrganizationSocialLinks>(
    siteContent.socialLinks || DEFAULT_SOCIAL_LINKS
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<SocialPlatformId, string>>
  >({});
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraftLinks(siteContent.socialLinks || DEFAULT_SOCIAL_LINKS);
  }, [siteContent.socialLinks]);

  const isDirty = useMemo(() => {
    const baseline = siteContent.socialLinks || DEFAULT_SOCIAL_LINKS;
    return SOCIAL_PLATFORM_IDS.some(
      (id) =>
        (draftLinks[id]?.url || '') !== (baseline[id]?.url || '') ||
        Boolean(draftLinks[id]?.enabled) !== Boolean(baseline[id]?.enabled)
    );
  }, [draftLinks, siteContent.socialLinks]);

  const previewActiveItems = useMemo(() => {
    return SOCIAL_PLATFORM_IDS.map((id) => {
      const rawUrl = draftLinks[id]?.url?.trim() || '';
      const valid = isValidSocialDestination(id, rawUrl);
      const enabled = Boolean(draftLinks[id]?.enabled) && valid;
      const href = valid ? formatSocialHref(id, rawUrl) : '';
      return {
        id,
        label: SOCIAL_PLATFORM_META[id].label,
        url: href,
        enabled,
      };
    }).filter((item) => item.enabled);
  }, [draftLinks]);

  const handleUrlChange = (platform: SocialPlatformId, nextUrl: string) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    setDraftLinks((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        url: nextUrl,
      },
    }));
    setFieldErrors((prev) => {
      if (!prev[platform]) return prev;
      const copy = { ...prev };
      delete copy[platform];
      return copy;
    });
  };

  const handleToggleEnabled = (platform: SocialPlatformId) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    const current = draftLinks[platform] || { url: '', enabled: false };
    const nextEnabled = !current.enabled;

    if (nextEnabled && !isValidSocialDestination(platform, current.url)) {
      setFieldErrors((prev) => ({
        ...prev,
        [platform]:
          platform === 'gmail'
            ? `Enter a valid Gmail address, mailto: link, or https:// URL before enabling the Gmail icon.`
            : `Enter a valid https:// URL before enabling the ${SOCIAL_PLATFORM_META[platform].label} icon.`,
      }));
      return;
    }

    setDraftLinks((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        enabled: nextEnabled,
      },
    }));
    setFieldErrors((prev) => {
      if (!prev[platform]) return prev;
      const copy = { ...prev };
      delete copy[platform];
      return copy;
    });
  };

  const handleClearPlatform = (platform: SocialPlatformId) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    setDraftLinks((prev) => ({
      ...prev,
      [platform]: {
        url: '',
        enabled: false,
      },
    }));
    setFieldErrors((prev) => {
      if (!prev[platform]) return prev;
      const copy = { ...prev };
      delete copy[platform];
      return copy;
    });
  };

  const handleReset = () => {
    setDraftLinks(siteContent.socialLinks || DEFAULT_SOCIAL_LINKS);
    setFieldErrors({});
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const errors = validateOrganizationSocialLinks(draftLinks);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorMsg('Please fix the highlighted URL or visibility errors before saving.');
      return;
    }

    setSaving(true);
    try {
      const updated = await saveSocialLinks(draftLinks, siteContent);
      onSiteContentUpdated(updated);
      setSuccessMsg(
        'Social media links saved. Public website footer icons have been updated.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save social media configuration.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Configuration Form */}
      <form
        onSubmit={handleSave}
        noValidate
        className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B1221] p-6 sm:p-7 space-y-6"
      >
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-white">
            Social Media Management
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Configure official INNOVATION FORGE social media links and Gmail
            contact destination, and control which icons are clickable in the
            public website footer.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/50 bg-red-950/30 p-3.5 flex items-start gap-2.5 text-xs text-red-200"
          >
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3.5 flex items-start gap-2.5 text-xs text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-4">
          {SOCIAL_PLATFORM_IDS.map((platform) => {
            const meta = SOCIAL_PLATFORM_META[platform];
            const entry = draftLinks[platform] || { url: '', enabled: false };
            const fieldError = fieldErrors[platform];
            const inputId = `social-url-${platform}`;

            return (
              <div
                key={platform}
                className={`rounded-lg border p-4 space-y-3 transition-colors ${
                  fieldError
                    ? 'border-red-500/60 bg-[#050A14]'
                    : entry.enabled
                      ? 'border-[#3B82F6]/40 bg-[#050A14]'
                      : 'border-slate-800 bg-[#050A14]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1221] text-slate-200">
                      <SocialPlatformIcon platform={platform} className="h-4 w-4" />
                    </span>
                    <div>
                      <label
                        htmlFor={inputId}
                        className="block text-sm font-semibold text-white"
                      >
                        {meta.label}
                      </label>
                      <p className="text-[11px] text-slate-400">{meta.helper}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={entry.enabled}
                      aria-label={`${entry.enabled ? 'Disable' : 'Enable'} ${meta.label} icon`}
                      onClick={() => handleToggleEnabled(platform)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        entry.enabled
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          : 'border-slate-700 bg-[#0B1221] text-slate-400 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      {entry.enabled ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Enabled</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Disabled</span>
                        </>
                      )}
                    </button>

                    {(entry.url || entry.enabled) && (
                      <button
                        type="button"
                        onClick={() => handleClearPlatform(platform)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-800 text-[11px] text-slate-400 hover:text-red-300 hover:border-red-500/40 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <input
                    id={inputId}
                    type={platform === 'gmail' ? 'text' : 'url'}
                    maxLength={VALIDATION_RULES.siteContent.socialUrlMax}
                    value={entry.url}
                    onChange={(e) => handleUrlChange(platform, e.target.value)}
                    placeholder={meta.placeholder}
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1221] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                  {fieldError && (
                    <p className="mt-1.5 text-xs text-red-400">{fieldError}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving Links...' : 'Save Social Media Links'}</span>
          </button>

          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Changes</span>
            </button>
          )}
        </div>
      </form>

      {/* Live Footer Preview */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#3B82F6]">
              Live Footer Preview
            </p>
            <h3 className="text-base font-semibold text-white">
              Public Social Media Display
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Preview how enabled icons appear in the website footer before and
              after saving.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#050A14] p-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Follow INNOVATION FORGE
            </p>
            {previewActiveItems.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {previewActiveItems.map((item) => {
                  const isExternalHttps = item.url.startsWith('https://');
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target={isExternalHttps ? '_blank' : undefined}
                      rel={isExternalHttps ? 'noopener noreferrer' : undefined}
                      title={`${item.label}: ${item.url}`}
                      aria-label={`Preview ${item.label} link`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1221] text-slate-300 hover:border-[#3B82F6] hover:bg-[#101A2E] hover:text-[#FF6B00] hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <SocialPlatformIcon platform={item.id} className="h-4 w-4" />
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No social media icons are currently enabled. Add a valid URL or
                Gmail address and enable a platform to show it here.
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
            <p className="text-xs font-semibold text-white">
              Configured Links Summary
            </p>
            <ul className="space-y-2">
              {SOCIAL_PLATFORM_IDS.map((id) => {
                const meta = SOCIAL_PLATFORM_META[id];
                const entry = draftLinks[id] || { url: '', enabled: false };
                const trimmedUrl = entry.url.trim();
                const validUrl = isValidSocialDestination(id, trimmedUrl);
                const resolvedHref = validUrl ? formatSocialHref(id, trimmedUrl) : '';
                const statusLabel =
                  entry.enabled && validUrl
                    ? 'Visible'
                    : trimmedUrl.length > 0 && validUrl
                      ? 'Disabled'
                      : trimmedUrl.length > 0
                        ? 'Invalid URL'
                        : 'Not set';

                return (
                  <li
                    key={id}
                    className="rounded-lg border border-slate-800 bg-[#050A14] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SocialPlatformIcon
                        platform={id}
                        className="h-3.5 w-3.5 text-slate-400 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white">
                          {meta.label}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {trimmedUrl || 'No URL configured'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                          statusLabel === 'Visible'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : statusLabel === 'Invalid URL'
                              ? 'border-red-500/40 bg-red-500/10 text-red-300'
                              : 'border-slate-700 bg-[#0B1221] text-slate-400'
                        }`}
                      >
                        {statusLabel}
                      </span>
                      {validUrl && (
                        <a
                          href={resolvedHref}
                          target={resolvedHref.startsWith('https://') ? '_blank' : undefined}
                          rel={resolvedHref.startsWith('https://') ? 'noopener noreferrer' : undefined}
                          aria-label={`Open ${meta.label} link`}
                          className="text-slate-400 hover:text-[#3B82F6] transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
