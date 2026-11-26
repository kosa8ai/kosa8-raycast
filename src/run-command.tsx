import { Action, ActionPanel, Detail, Form, Icon, showToast, Toast, useNavigation } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useState } from "react";
import { RunResult, runMarkdown } from "./api";
import { client } from "./client";

function Result({ command, run }: { command: string; run: RunResult }) {
  return (
    <Detail
      markdown={runMarkdown(command, run)}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Output" content={run.stdout || run.stderr} />
          {run.view_url ? <Action.OpenInBrowser title="Open Run in Dashboard" url={run.view_url} /> : null}
        </ActionPanel>
      }
    />
  );
}

export default function Command() {
  const { push } = useNavigation();
  const [loading, setLoading] = useState(false);

  async function submit(values: { command: string }) {
    setLoading(true);
    const toast = await showToast({ style: Toast.Style.Animated, title: "Running in a fresh sandbox" });
    try {
      const run = await client().run(values.command);
      toast.style = run.exit === 0 ? Toast.Style.Success : Toast.Style.Failure;
      toast.title = `Exit ${run.exit ?? "?"}`;
      push(<Result command={values.command} run={run} />);
    } catch (error) {
      toast.hide();
      await showFailureToast(error, { title: "kosa8 could not run the command" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form
      isLoading={loading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Run in Sandbox" icon={Icon.Play} onSubmit={submit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="command"
        title="Command"
        placeholder={"python3 -c 'print(6 * 7)'"}
        info="Runs in a fresh kosa8 microVM sandbox, which is removed afterwards. It stops after 60 seconds."
      />
    </Form>
  );
}
