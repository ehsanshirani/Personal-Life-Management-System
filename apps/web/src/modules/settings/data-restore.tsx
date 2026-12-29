import { apiGet } from "@/shared/api";
import { RestoreForm } from "./restore-form";

export async function DataRestore() {
  const { isEmpty } = await apiGet<{ isEmpty: boolean }>("/import");
  return <RestoreForm isEmpty={isEmpty} />;
}
