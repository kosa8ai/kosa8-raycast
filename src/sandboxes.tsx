import { Action, ActionPanel, Alert, Color, confirmAlert, Icon, Keyboard, List, showToast, Toast } from "@raycast/api";
import { showFailureToast, usePromise } from "@raycast/utils";
import { dashboardUrl, Sandbox } from "./api";
import { client } from "./client";

const STATE_COLOR: Record<string, Color> = {
  running: Color.Green,
  sleeping: Color.Blue,
  starting: Color.Yellow,
  error: Color.Red,
};

export default function Command() {
  const { data, isLoading, revalidate } = usePromise(() => client().listSandboxes(), [], {
    onError: (error) => {
      showFailureToast(error, { title: "Could not list sandboxes" });
    },
  });

  async function act(label: string, fn: () => Promise<void>) {
    const toast = await showToast({ style: Toast.Style.Animated, title: label });
    try {
      await fn();
      toast.style = Toast.Style.Success;
      toast.title = `${label}: done`;
      revalidate();
    } catch (error) {
      toast.hide();
      await showFailureToast(error, { title: `${label} failed` });
    }
  }

  async function remove(s: Sandbox) {
    const ok = await confirmAlert({
      title: `Delete ${s.name || s.id}?`,
      message: "Its files and running processes are gone for good.",
      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
    });
    if (ok) await act("Deleting sandbox", () => client().remove(s.id));
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter sandboxes by name, id or template">
      <List.EmptyView
        title="No sandboxes"
        description="Start one with Run Command in Sandbox, the SDK or app.kosa8.com."
      />
      {(data ?? []).map((s) => (
        <List.Item
          key={s.id}
          title={s.name || s.id}
          subtitle={s.name ? s.id : undefined}
          keywords={[s.id, s.template ?? ""]}
          accessories={[
            { text: s.template ?? undefined },
            { text: s.region ?? undefined },
            { tag: { value: s.state, color: STATE_COLOR[s.state] ?? Color.SecondaryText } },
          ]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="Open in Dashboard" url={dashboardUrl(s.id)} />
              <Action.CopyToClipboard title="Copy Sandbox ID" content={s.id} />
              {s.state === "running" ? (
                <Action
                  title="Put to Sleep"
                  icon={Icon.Moon}
                  onAction={() => act("Putting sandbox to sleep", () => client().sleep(s.id))}
                />
              ) : null}
              <Action
                title="Delete Sandbox"
                icon={Icon.Trash}
                style={Action.Style.Destructive}
                shortcut={Keyboard.Shortcut.Common.Remove}
                onAction={() => remove(s)}
              />
              <Action
                title="Reload"
                icon={Icon.ArrowClockwise}
                shortcut={Keyboard.Shortcut.Common.Refresh}
                onAction={revalidate}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
