import AppShell from "@/components/layout/AppShell";
import ZendeskSetup from "@/components/settings/ZendeskSetup";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="p-8 max-w-3xl space-y-8">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-0.5">Configure integrations and data sources.</p>
        </div>

        {/* Divider + Section */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
              {/* Zendesk green logo color */}
              <svg viewBox="0 0 28 28" className="w-4 h-4" fill="none">
                <circle cx="14" cy="14" r="14" fill="#03363D"/>
                <path d="M14 6C9.58 6 6 9.58 6 14s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 13.5c-3.03 0-5.5-2.47-5.5-5.5S10.97 8.5 14 8.5s5.5 2.47 5.5 5.5-2.47 5.5-5.5 5.5z" fill="#fff"/>
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Zendesk</h2>
              <p className="text-xs text-gray-400">Import tickets · Auto-analyze · Real-time webhooks</p>
            </div>
          </div>
          <ZendeskSetup />
        </div>
      </div>
    </AppShell>
  );
}
