import { redirect } from "next/navigation";

/** Finance is the only module so far. The dashboard will replace this. */
export default function Home() {
  redirect("/finance");
}
