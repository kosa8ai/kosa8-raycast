import { Tool } from "@raycast/api";
import { formatRun } from "../api";
import { client } from "../client";

type Input = {
  /** The shell command to run, e.g. python3 -c 'print(1 + 1)'. Runs in a fresh Linux sandbox with Python installed. */
  command: string;
};

export const confirmation: Tool.Confirmation<Input> = async (input) => ({
  message: "Run this command in a fresh kosa8 sandbox?",
  info: [{ name: "Command", value: input.command }],
});

export default async function tool(input: Input): Promise<string> {
  return formatRun(await client().run(input.command));
}
