import { EmptyState } from "../ui/primitives";

export const NoBotsState = () => <EmptyState title="No bots configured" description="Create a dry-run bot to begin monitoring strategy behavior." />;
export const NoTradesState = () => <EmptyState title="No trades recorded" description="Dry-run trades will appear after the worker records proposal activity." />;
export const NoLogsState = () => <EmptyState title="No logs yet" description="Worker and API activity will appear here." />;
export const NotConnectedState = () => <EmptyState title="Deriv not connected" description="Add a demo Deriv token from settings to test account connectivity." />;
export const WorkerOfflineState = () => <EmptyState title="Worker offline" description="Start the worker process to stream ticks and evaluate active bots." />;
