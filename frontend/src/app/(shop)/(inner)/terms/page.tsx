import type { Metadata } from "next";
import { PolicyView } from "@/components/policy/PolicyView";
import { site } from "@/config/site";
import { terms } from "@/content/policies";

export const metadata: Metadata = {
  title: `${terms.title} | ${site.brandName}`,
};

export default function TermsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 md:py-10">
      <PolicyView document={terms} />
    </main>
  );
}
