import type { Metadata } from "next";
import messages from "@plms/shared/messages";
import { PushSettings } from "@/modules/push/push-settings";
import { DataExport } from "@/modules/settings/data-export";
import { DataRestore } from "@/modules/settings/data-restore";
import { PasswordForm } from "@/modules/settings/password-form";
import { PageFrame } from "@/shared/components/page-frame";
import { card } from "@/shared/components/styles";

const t = messages.settings;

export const metadata: Metadata = { title: t.title };

export default function SettingsPage() {
  return (
    <PageFrame title={t.title}>
      <div className="flex flex-col gap-10">
        <section aria-labelledby="notifications">
          <h2 id="notifications" className="mb-1 text-lg font-bold">
            {messages.push.title}
          </h2>
          <p className="mb-4 text-subtle">{messages.push.intro}</p>
          <PushSettings />
        </section>

        <section aria-labelledby="data">
          <h2 id="data" className="mb-1 text-lg font-bold">
            {t.data.title}
          </h2>
          <p className="mb-4 text-subtle">{t.data.intro}</p>
          <DataExport />
        </section>

        <section aria-labelledby="restore">
          <h2 id="restore" className="mb-1 text-lg font-bold">
            {t.restore.title}
          </h2>
          <p className="mb-4 text-subtle">{t.restore.intro}</p>
          <DataRestore />
        </section>

        <section aria-labelledby="password">
          <h2 id="password" className="mb-1 text-lg font-bold">
            {t.password.title}
          </h2>
          <p className="mb-4 text-subtle">{t.password.intro}</p>
          <div className={`${card} max-w-lg p-4`}>
            <PasswordForm />
          </div>
        </section>
      </div>
    </PageFrame>
  );
}
