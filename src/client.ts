import { getPreferenceValues } from "@raycast/api";
import { Kosa8Client } from "./api";

export function client(): Kosa8Client {
  const { apiKey } = getPreferenceValues<Preferences>();
  return new Kosa8Client(apiKey.trim());
}
