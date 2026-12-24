import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";

function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Card className="flex flex-col items-start">
        <TextLink to="/settings/categories">Categories</TextLink>
        <TextLink to="/settings/import">Import transactions</TextLink>
      </Card>
    </>
  );
}

export { SettingsPage as Component };
