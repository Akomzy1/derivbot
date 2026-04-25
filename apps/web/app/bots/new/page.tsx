import { Alert, Badge, PageHeader } from "../../../components/ui/primitives";
import { CreateBotWizard } from "./wizard";

export default function NewBotPage() {
  return (
    <div className="grid gap-6">
      <Alert>
        New bots are created in demo/dry-run mode. This form does not enable live trading or claim guaranteed results.
      </Alert>
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow="Bot Setup"
          title="Create Bot"
          description="Configure a Deriv automation profile with strategy, trade, indicator, and risk settings before saving it as a dry-run bot."
        />
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning">Demo only</Badge>
          <Badge variant="danger">Dry-run locked</Badge>
        </div>
      </section>
      <CreateBotWizard />
    </div>
  );
}
